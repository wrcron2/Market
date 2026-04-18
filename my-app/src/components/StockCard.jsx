export default function StockCard({ quote, onClick, selected }) {
  if (!quote) return null

  const isUp = (quote.regularMarketChangePercent || 0) >= 0
  const price = quote.regularMarketPrice?.toFixed(2) ?? '—'
  const change = quote.regularMarketChange?.toFixed(2) ?? '—'
  const pct = quote.regularMarketChangePercent?.toFixed(2) ?? '—'

  return (
    <div
      className={`stock-card ${isUp ? 'up' : 'down'} ${selected ? 'selected' : ''}`}
      onClick={onClick}
      style={{ cursor: 'pointer' }}
    >
      <div className="stock-card-header">
        <div>
          <div className="stock-symbol">{quote.symbol}</div>
          <div className="stock-name">{quote.shortName || quote.longName || ''}</div>
        </div>
        <div className={`stock-badge ${isUp ? 'badge-up' : 'badge-down'}`}>
          {isUp ? '▲' : '▼'}
        </div>
      </div>
      <div className="stock-price">${price}</div>
      <div className={`stock-change ${isUp ? 'text-up' : 'text-down'}`}>
        {isUp ? '+' : ''}{change} ({isUp ? '+' : ''}{pct}%)
      </div>
      <div className="stock-meta">
        {quote.marketCap
          ? `Cap: $${(quote.marketCap / 1e9).toFixed(1)}B`
          : quote.regularMarketVolume
          ? `Vol: ${(quote.regularMarketVolume / 1e6).toFixed(1)}M`
          : ''}
      </div>
    </div>
  )
}
