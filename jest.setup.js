// Jest setup file
// Add global test configuration here

// Set test timeout
jest.setTimeout(30000);

// Mock environment variables
process.env.MONGODB_URI = 'mongodb://localhost:27017/test';
process.env.GOOGLE_AI_API_KEY = 'test-key';
process.env.NEWS_API_KEY = 'test-key';
process.env.CRAWL_URLS = 'https://example.com';
