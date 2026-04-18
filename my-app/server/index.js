import express from 'express'
import cors from 'cors'
import ollama from 'ollama'

const app = express()
app.use(cors())
app.use(express.json())

const OLLAMA_MODEL = 'qwen3:4b'
const YF_HEADERS = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' }

// ── Helpers ───────────────────────────────────────────────────
// Common exchange suffixes to try when a bare symbol isn't found
const EXCHANGE_SUFFIXES = ['.L', '.TO', '.AX', '.DE', '.PA', '.HK', '.T', '.SW', '.MI']

async function yfChartRaw(symbol, interval, range) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=${interval}&range=${range}`
  const res = await fetch(url, { headers: YF_HEADERS })
  const data = await res.json()
  if (data.chart?.error || !data.chart?.result?.[0]) return null
  return data.chart.result[0]
}

async function yfChart(symbol, interval = '1d', range = '1mo') {
  // Try the symbol as-is first
  const result = await yfChartRaw(symbol, interval, range)
  if (result) return result

  // If it already has a dot (e.g. CSPX.L), don't try suffixes
  if (symbol.includes('.')) throw new Error(`No data found for ${symbol}`)

  // Try common exchange suffixes automatically
  for (const suffix of EXCHANGE_SUFFIXES) {
    const fallback = await yfChartRaw(symbol + suffix, interval, range)
    if (fallback) return fallback
  }

  throw new Error(`No data found for ${symbol}. Try adding an exchange suffix (e.g. ${symbol}.L for London).`)
}

async function yfNews(query, count = 15) {
  const q = encodeURIComponent(query)
  const url = `https://query2.finance.yahoo.com/v1/finance/search?q=${q}&newsCount=${count}&quotesCount=0`
  const res = await fetch(url, { headers: YF_HEADERS })
  const data = await res.json()
  return data.news || []
}

function buildQuoteFromChart(result) {
  const meta = result.meta
  const price = meta.regularMarketPrice
  const prev = meta.chartPreviousClose || price
  const change = price - prev
  const changePct = (change / prev) * 100
  return {
    symbol: meta.symbol,
    shortName: meta.shortName || meta.longName || meta.symbol,
    regularMarketPrice: price,
    regularMarketChange: change,
    regularMarketChangePercent: changePct,
    regularMarketDayHigh: meta.regularMarketDayHigh,
    regularMarketDayLow: meta.regularMarketDayLow,
    regularMarketVolume: meta.regularMarketVolume,
    fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: meta.fiftyTwoWeekLow,
    currency: meta.currency,
    exchangeName: meta.fullExchangeName,
  }
}

// ── Stock quote ───────────────────────────────────────────────
app.get('/api/quote/:symbol', async (req, res) => {
  try {
    const result = await yfChart(req.params.symbol.toUpperCase(), '1d', '1d')
    res.json(buildQuoteFromChart(result))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Multiple quotes ───────────────────────────────────────────
app.post('/api/quotes', async (req, res) => {
  try {
    const { symbols } = req.body
    const results = await Promise.allSettled(
      symbols.map(s => yfChart(s.toUpperCase(), '1d', '1d'))
    )
    const quotes = results.map((r, i) =>
      r.status === 'fulfilled'
        ? buildQuoteFromChart(r.value)
        : { symbol: symbols[i], error: true }
    )
    res.json(quotes)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Historical chart data ─────────────────────────────────────
app.get('/api/chart/:symbol', async (req, res) => {
  try {
    const { range = '1mo' } = req.query
    const intervalMap = {
      '1d': '5m', '5d': '15m', '1mo': '1d', '3mo': '1d', '1y': '1wk',
    }
    const interval = intervalMap[range] || '1d'
    const result = await yfChart(req.params.symbol.toUpperCase(), interval, range)

    const timestamps = result.timestamp || []
    const closes = result.indicators?.quote?.[0]?.close || []
    const opens = result.indicators?.quote?.[0]?.open || []
    const highs = result.indicators?.quote?.[0]?.high || []
    const lows = result.indicators?.quote?.[0]?.low || []
    const volumes = result.indicators?.quote?.[0]?.volume || []

    const chartData = timestamps
      .map((ts, i) => ({
        date: new Date(ts * 1000).toLocaleDateString(),
        close: closes[i] ? parseFloat(closes[i].toFixed(2)) : null,
        open: opens[i] ? parseFloat(opens[i].toFixed(2)) : null,
        high: highs[i] ? parseFloat(highs[i].toFixed(2)) : null,
        low: lows[i] ? parseFloat(lows[i].toFixed(2)) : null,
        volume: volumes[i],
      }))
      .filter(d => d.close !== null)

    res.json(chartData)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Finance news ──────────────────────────────────────────────
app.get('/api/news', async (req, res) => {
  try {
    const { query = 'stock market finance' } = req.query
    const news = await yfNews(query, 15)
    res.json(news)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Search ────────────────────────────────────────────────────
app.get('/api/search/:query', async (req, res) => {
  try {
    const q = encodeURIComponent(req.params.query)
    const url = `https://query2.finance.yahoo.com/v1/finance/search?q=${q}&quotesCount=6&newsCount=3`
    const response = await fetch(url, { headers: YF_HEADERS })
    const data = await response.json()
    res.json({ quotes: data.quotes || [], news: data.news || [] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── AI Chat with finance context ──────────────────────────────
app.post('/api/chat', async (req, res) => {
  const { message, history = [] } = req.body

  try {
    const knownTickers = ['AAPL', 'TSLA', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'NFLX', 'AMD', 'INTC', 'BABA', 'UBER', 'LYFT', 'COIN', 'SPY', 'QQQ', 'SNAP', 'PYPL', 'SHOP', 'SQ']
    const messageUpper = message.toUpperCase()
    const mentionedTickers = knownTickers.filter(t => messageUpper.includes(t))

    let contextParts = []

    // Live quotes for mentioned tickers
    if (mentionedTickers.length > 0) {
      const quoteResults = await Promise.allSettled(
        mentionedTickers.slice(0, 3).map(s => yfChart(s, '1d', '1d'))
      )
      const quotes = quoteResults
        .filter(r => r.status === 'fulfilled')
        .map(r => buildQuoteFromChart(r.value))

      if (quotes.length > 0) {
        const quoteSummary = quotes.map(q => {
          const sign = q.regularMarketChangePercent >= 0 ? '+' : ''
          return `${q.symbol} (${q.shortName}): $${q.regularMarketPrice.toFixed(2)} (${sign}${q.regularMarketChangePercent.toFixed(2)}% today), 52W range: $${q.fiftyTwoWeekLow?.toFixed(2)}–$${q.fiftyTwoWeekHigh?.toFixed(2)}`
        }).join('\n')
        contextParts.push(`LIVE STOCK DATA:\n${quoteSummary}`)
      }
    }

    // Relevant news
    const news = await yfNews(message.slice(0, 60), 5)
    if (news.length > 0) {
      const newsSummary = news.map((n, i) =>
        `${i + 1}. ${n.title} [${n.publisher}]`
      ).join('\n')
      contextParts.push(`RECENT FINANCE NEWS:\n${newsSummary}`)
    }

    const systemPrompt = `You are FinanceAI, an expert financial analyst assistant. Provide accurate, insightful analysis about stocks, markets, and economic trends. Be concise and professional.

${contextParts.length > 0 ? 'Use this real-time data to inform your answer:\n\n' + contextParts.join('\n\n') : ''}

Important:
- Cite specific numbers from the live data when available
- Reference relevant news headlines in your analysis
- End with a brief disclaimer that this is not financial advice`

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-6),
      { role: 'user', content: message },
    ]

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const stream = await ollama.chat({ model: OLLAMA_MODEL, messages, stream: true })

    for await (const chunk of stream) {
      const text = chunk.message?.content || ''
      if (text) res.write(`data: ${JSON.stringify({ text })}\n\n`)
    }

    res.write('data: [DONE]\n\n')
    res.end()
  } catch (err) {
    console.error('Chat error:', err.message)
    if (!res.headersSent) {
      res.status(500).json({ error: err.message })
    } else {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`)
      res.end()
    }
  }
})

// ── Health check ──────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ status: 'ok', model: OLLAMA_MODEL }))

const PORT = 3001
app.listen(PORT, () => {
  console.log(`\n🚀 FinanceAI API running on http://localhost:${PORT}`)
  console.log(`🤖 Ollama model: ${OLLAMA_MODEL}\n`)
})
