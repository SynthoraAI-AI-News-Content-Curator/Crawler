#!/usr/bin/env python3
"""
SynthoraAI Python Crawler
Alternative crawler implementation using Python + Playwright
"""

import os
import sys
import asyncio
import logging
from datetime import datetime
from typing import List, Dict, Optional
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from playwright.async_api import async_playwright
from pymongo import MongoClient
from dotenv import load_dotenv
import google.generativeai as genai

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[
        logging.FileHandler('crawler.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)


class ArticleCrawler:
    """Main crawler class using Playwright and BeautifulSoup"""

    def __init__(self):
        self.mongodb_uri = os.getenv('MONGODB_URI')
        self.crawl_urls = os.getenv('CRAWL_URLS', '').split(',')
        self.max_links = int(os.getenv('CRAWL_MAX_LINKS', '100'))

        # Initialize MongoDB
        self.client = MongoClient(self.mongodb_uri)
        self.db = self.client['synthoraai']
        self.articles_collection = self.db['articles']

        # Initialize Google AI
        genai.configure(api_key=os.getenv('GOOGLE_AI_API_KEY'))
        self.model = genai.GenerativeModel('gemini-pro')

        logger.info("Python Crawler initialized")

    async def crawl_with_playwright(self, url: str) -> List[Dict]:
        """Crawl a URL using Playwright for dynamic content"""
        articles = []

        try:
            async with async_playwright() as p:
                browser = await p.chromium.launch(headless=True)
                page = await browser.new_page()

                logger.info(f"Crawling {url} with Playwright")
                await page.goto(url, wait_until='networkidle', timeout=60000)

                # Get page content
                content = await page.content()
                await browser.close()

                # Parse with BeautifulSoup
                articles = self.extract_articles(content, url)
                logger.info(f"Found {len(articles)} articles from {url}")

        except Exception as e:
            logger.error(f"Playwright crawl failed for {url}: {str(e)}")

        return articles

    def crawl_with_requests(self, url: str) -> List[Dict]:
        """Crawl a URL using requests (faster for static content)"""
        articles = []

        try:
            logger.info(f"Crawling {url} with requests")
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }

            response = requests.get(url, headers=headers, timeout=30)
            response.raise_for_status()

            articles = self.extract_articles(response.text, url)
            logger.info(f"Found {len(articles)} articles from {url}")

        except Exception as e:
            logger.error(f"Requests crawl failed for {url}: {str(e)}")

        return articles

    def extract_articles(self, html: str, source_url: str) -> List[Dict]:
        """Extract article links and metadata from HTML"""
        soup = BeautifulSoup(html, 'lxml')
        articles = []
        seen_urls = set()

        # Common article selectors
        selectors = [
            'article a[href]',
            '.article a[href]',
            '.post a[href]',
            '.news-item a[href]',
            'a.article-link',
            'h2 a[href]',
            'h3 a[href]'
        ]

        for selector in selectors:
            for link in soup.select(selector):
                try:
                    href = link.get('href')
                    if not href or href in seen_urls:
                        continue

                    # Resolve relative URLs
                    absolute_url = urljoin(source_url, href)

                    # Validate URL
                    if not self.is_valid_article_url(absolute_url):
                        continue

                    seen_urls.add(absolute_url)

                    # Extract metadata
                    title = link.get_text(strip=True) or link.get('title', 'Untitled')
                    img = link.find('img')
                    image_url = img.get('src') if img else None

                    articles.append({
                        'url': absolute_url,
                        'title': self.clean_text(title),
                        'source': urlparse(source_url).hostname,
                        'fetchedAt': datetime.utcnow(),
                        'imageUrl': urljoin(source_url, image_url) if image_url else None,
                        'metadata': {
                            'crawlMethod': 'python-playwright',
                            'sourceUrl': source_url
                        }
                    })

                    if len(articles) >= self.max_links:
                        break

                except Exception as e:
                    logger.debug(f"Failed to parse article link: {str(e)}")

            if len(articles) >= self.max_links:
                break

        return articles[:self.max_links]

    def is_valid_article_url(self, url: str) -> bool:
        """Check if URL is a valid article URL"""
        try:
            parsed = urlparse(url)

            # Must be HTTP/HTTPS
            if parsed.scheme not in ['http', 'https']:
                return False

            # Exclude media files
            excluded_ext = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.zip', '.mp4', '.mp3']
            if any(parsed.path.lower().endswith(ext) for ext in excluded_ext):
                return False

            # Exclude common non-article paths
            excluded_paths = ['/share', '/print', '/email', '#']
            if any(path in url for path in excluded_paths):
                return False

            return True

        except Exception:
            return False

    def clean_text(self, text: str) -> str:
        """Clean and normalize text"""
        return ' '.join(text.split()).strip()

    async def summarize_article(self, content: str, title: str = None) -> str:
        """Generate AI summary for article content"""
        if not content or len(content) < 100:
            return ""

        try:
            prompt = f"Summarize the following article concisely in 150-200 words:\n\n"
            if title:
                prompt += f"Title: {title}\n\n"
            prompt += f"Content:\n{content[:10000]}"

            response = self.model.generate_content(prompt)
            summary = response.text.strip()

            logger.info(f"Generated summary for: {title}")
            return summary

        except Exception as e:
            logger.error(f"Failed to generate summary: {str(e)}")
            return content[:300] + "..."

    def save_article(self, article: Dict) -> bool:
        """Save article to MongoDB"""
        try:
            # Check if article exists
            existing = self.articles_collection.find_one({'url': article['url']})
            if existing:
                logger.debug(f"Article already exists: {article['url']}")
                return False

            # Insert new article
            self.articles_collection.insert_one(article)
            logger.info(f"Saved article: {article['title']}")
            return True

        except Exception as e:
            logger.error(f"Failed to save article: {str(e)}")
            return False

    async def run(self):
        """Main crawler execution"""
        logger.info(f"Starting crawl of {len(self.crawl_urls)} URLs")
        total_articles = 0
        saved_articles = 0

        for url in self.crawl_urls:
            if not url.strip():
                continue

            try:
                # Try requests first (faster)
                articles = self.crawl_with_requests(url)

                # Fallback to Playwright if needed
                if len(articles) == 0:
                    logger.info(f"Falling back to Playwright for {url}")
                    articles = await self.crawl_with_playwright(url)

                total_articles += len(articles)

                # Process and save articles
                for article in articles:
                    # Generate summary if content exists
                    if article.get('content'):
                        article['summary'] = await self.summarize_article(
                            article['content'],
                            article['title']
                        )

                    # Save to database
                    if self.save_article(article):
                        saved_articles += 1

            except Exception as e:
                logger.error(f"Failed to process {url}: {str(e)}")

        logger.info(f"Crawl complete. Found: {total_articles}, Saved: {saved_articles}")

        return {
            'success': True,
            'totalArticles': total_articles,
            'savedArticles': saved_articles,
            'timestamp': datetime.utcnow().isoformat()
        }


async def main():
    """Main entry point"""
    crawler = ArticleCrawler()
    result = await crawler.run()
    print(f"\nCrawl Result: {result}")


if __name__ == '__main__':
    asyncio.run(main())
