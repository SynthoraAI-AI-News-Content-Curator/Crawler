import Head from 'next/head';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Head>
        <title>SynthoraAI Crawler - AI-Powered Content Aggregation</title>
        <meta name="description" content="Intelligent content crawler for government articles and news aggregation" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              SynthoraAI Crawler
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Intelligent Content Aggregation for Government Articles & News
            </p>
            <div className="inline-block px-4 py-2 bg-green-100 text-green-800 rounded-full">
              <span className="font-semibold">Status:</span> Active
            </div>
          </div>

          {/* Features */}
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Features</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex items-start">
                <div className="flex-shrink-0 bg-blue-500 rounded-lg p-3 mr-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Smart Crawling</h3>
                  <p className="text-gray-600 text-sm">
                    Axios + Cheerio for static content, Puppeteer fallback for dynamic sites
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex-shrink-0 bg-purple-500 rounded-lg p-3 mr-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">AI Summarization</h3>
                  <p className="text-gray-600 text-sm">
                    Google Generative AI (Gemini) for intelligent content summarization
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex-shrink-0 bg-green-500 rounded-lg p-3 mr-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Scheduled Updates</h3>
                  <p className="text-gray-600 text-sm">
                    Automated crawling twice daily (6:00 AM & 6:00 PM UTC)
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex-shrink-0 bg-yellow-500 rounded-lg p-3 mr-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">MongoDB Storage</h3>
                  <p className="text-gray-600 text-sm">
                    Efficient article storage with intelligent deduplication
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* API Endpoints */}
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">API Endpoints</h2>
            <div className="space-y-4">
              <div className="border-l-4 border-blue-500 pl-4">
                <code className="text-sm font-mono text-gray-700">GET /api/health</code>
                <p className="text-gray-600 text-sm mt-1">Health check and service status</p>
              </div>
              <div className="border-l-4 border-green-500 pl-4">
                <code className="text-sm font-mono text-gray-700">POST /api/crawl</code>
                <p className="text-gray-600 text-sm mt-1">Manual crawl trigger (requires URLs)</p>
              </div>
              <div className="border-l-4 border-purple-500 pl-4">
                <code className="text-sm font-mono text-gray-700">GET /api/scheduled/fetchAndSummarize</code>
                <p className="text-gray-600 text-sm mt-1">Scheduled crawl job (Vercel Cron)</p>
              </div>
              <div className="border-l-4 border-yellow-500 pl-4">
                <code className="text-sm font-mono text-gray-700">GET /api/scheduled/fetchLatest</code>
                <p className="text-gray-600 text-sm mt-1">Fetch latest articles (runs every 6 hours)</p>
              </div>
            </div>
          </div>

          {/* Links */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Related Services</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <a
                href="https://ai-content-curator-backend.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:shadow-md transition-all"
              >
                <h3 className="font-semibold text-gray-800 mb-2">Backend API</h3>
                <p className="text-gray-600 text-sm">RESTful API & Storage</p>
              </a>
              <a
                href="https://synthoraai.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:shadow-md transition-all"
              >
                <h3 className="font-semibold text-gray-800 mb-2">Frontend</h3>
                <p className="text-gray-600 text-sm">User Interface</p>
              </a>
              <a
                href="https://ai-content-curator-newsletters.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 border-2 border-gray-200 rounded-lg hover:border-green-500 hover:shadow-md transition-all"
              >
                <h3 className="font-semibold text-gray-800 mb-2">Newsletter</h3>
                <p className="text-gray-600 text-sm">Daily Updates</p>
              </a>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-12 text-gray-600">
            <p className="mb-2">
              Powered by <strong>SynthoraAI</strong> - Synthesizing the world&apos;s news through AI
            </p>
            <p className="text-sm">
              <a href="https://github.com/hoangsonww/AI-Gov-Content-Curator" className="text-blue-600 hover:underline">
                View on GitHub
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
