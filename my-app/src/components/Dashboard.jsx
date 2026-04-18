import { useState, useEffect, useCallback } from 'react'
import StockCard from './StockCard'
import StockChart from './StockChart'
import NewsFeed from './NewsFeed'
import { fetchQuotes } from '../api'

const DEFAULT_SYMBOLS = ['AAPL', 'TSLA', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META', 'AMD']
const REFRESH_MS = 60_000 // refresh every 60s

export default function Dashboard({ activeTab }) {
  const [quotes, setQuotes] = useState([])
  const [selected, setSelected] = useState('AAPL')
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [searchInput, setSearchInput] = useState('')
  const [symbols, setSymbols] = useState(DEFAULT_SYMBOLS)

  const loadQuotes = useCallback(async () => {
    try {
      const data = await fetchQuotes(symbols)
      setQuotes(data.filter(q => !q.error))
      setLastUpdated(new Date())
    } catch (e) {
      console.error('Failed to load quotes', e)
    } finally {
      setLoading(false)
    }
  }, [symbols])

  useEffect(() => {
    loadQuotes()
    const id = setInterval(loadQuotes, REFRESH_MS)
    return () => clearInterval(id)
  }, [loadQuotes])

  const handleAddSymbol = e => {
    e.preventDefault()
    const sym = searchInput.trim().toUpperCase()
    if (sym && !symbols.includes(sym)) {
      setSymbols(prev => [...prev, sym])
      setSelected(sym)
    }
    setSearchInput('')
  }

  const marketUp = quotes.filter(q => (q.regularMarketChangePercent || 0) >= 0).length
  const marketDown = quotes.length - marketUp

  if (activeTab === 'news') {
    return (
      <div className="dashboard">
        <div className="page-header">
          <h1>Finance News</h1>
          <p className="subtitle">Live market headlines</p>
        </div>
        <NewsFeed fullWidth />
      </div>
    )
  }

  return (
    <div className="dashboard">
      {/* ── Header ── */}
      <div className="page-header">
        <div>
          <h1>Market Dashboard</h1>
          <p className="subtitle">
            {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Loading…'}
          </p>
        </div>
        <form className="search-form" onSubmit={handleAddSymbol}>
          <input
            className="search-input"
            placeholder="Add ticker (e.g. NFLX)"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
          <button type="submit" className="search-btn">+ Add</button>
        </form>
      </div>

      {/* ── Market Summary ── */}
      <div className="market-summary">
        <div className="summary-pill up">▲ {marketUp} Advancing</div>
        <div className="summary-pill down">▼ {marketDown} Declining</div>
        <button className="refresh-btn" onClick={loadQuotes}>⟳ Refresh</button>
      </div>

      {/* ── Stock Cards Grid ── */}
      {loading ? (
        <div className="loading-grid">
          {DEFAULT_SYMBOLS.map(s => (
            <div key={s} className="stock-card skeleton">
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
              <div className="skeleton-line" />
            </div>
          ))}
        </div>
      ) : (
        <div className="stocks-grid">
          {quotes.map(q => (
            <StockCard
              key={q.symbol}
              quote={q}
              selected={selected === q.symbol}
              onClick={() => setSelected(q.symbol)}
            />
          ))}
        </div>
      )}

      {/* ── Chart + News Row ── */}
      <div className="bottom-row">
        <StockChart symbol={selected} />
        <NewsFeed query={selected} />
      </div>
    </div>
  )
}
