import { useState, useEffect } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts'
import { fetchChart } from '../api'

const RANGES = ['1d', '5d', '1mo', '3mo', '1y']

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="chart-tooltip">
        <div className="ct-date">{label}</div>
        <div className="ct-price">${payload[0].value?.toFixed(2)}</div>
      </div>
    )
  }
  return null
}

export default function StockChart({ symbol }) {
  const [data, setData] = useState([])
  const [range, setRange] = useState('1mo')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!symbol) return
    setLoading(true)
    setError(null)
    fetchChart(symbol, range)
      .then(d => { setData(d); setError(null) })
      .catch(e => { setData([]); setError(e.message) })
      .finally(() => setLoading(false))
  }, [symbol, range])

  const isUp = data.length > 1
    ? data[data.length - 1].close >= data[0].close
    : true
  const color = isUp ? '#22c55e' : '#ef4444'
  const gradientId = `grad-${symbol}`

  return (
    <div className="stock-chart-container">
      <div className="chart-header">
        <h3 className="chart-title">{symbol} — Price History</h3>
        <div className="range-buttons">
          {RANGES.map(r => (
            <button
              key={r}
              className={`range-btn ${range === r ? 'active' : ''}`}
              onClick={() => setRange(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="chart-loading">Loading chart…</div>
      ) : error ? (
        <div className="chart-loading" style={{ color: '#ef4444', fontSize: 13 }}>⚠ {error}</div>
      ) : data.length === 0 ? (
        <div className="chart-loading">No data available</div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis
              dataKey="date"
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              domain={['auto', 'auto']}
              tickFormatter={v => `$${v}`}
              width={60}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="close"
              stroke={color}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 4, fill: color }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
