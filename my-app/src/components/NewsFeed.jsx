import { useState, useEffect } from 'react'
import { fetchNews } from '../api'

function timeAgo(timestamp) {
  const diff = Date.now() - timestamp * 1000
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function NewsFeed({ query = 'finance market', fullWidth = false }) {
  const [news, setNews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchNews(query)
      .then(setNews)
      .catch(() => setNews([]))
      .finally(() => setLoading(false))
  }, [query])

  return (
    <div className={`news-feed ${fullWidth ? 'full-width' : ''}`}>
      <div className="news-header">
        <h3>📰 Latest News</h3>
        {query !== 'finance market' && (
          <span className="news-tag">{query}</span>
        )}
      </div>

      {loading ? (
        <div className="news-loading">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="news-skeleton">
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
            </div>
          ))}
        </div>
      ) : news.length === 0 ? (
        <div className="news-empty">No news found</div>
      ) : (
        <div className="news-list">
          {news.map((item, i) => (
            <a
              key={i}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="news-item"
            >
              {item.thumbnail?.resolutions?.[0]?.url && (
                <img
                  className="news-thumb"
                  src={item.thumbnail.resolutions[0].url}
                  alt=""
                  onError={e => { e.target.style.display = 'none' }}
                />
              )}
              <div className="news-text">
                <div className="news-title">{item.title}</div>
                <div className="news-meta">
                  <span className="news-source">{item.publisher}</span>
                  <span className="news-time">
                    {item.providerPublishTime ? timeAgo(item.providerPublishTime) : ''}
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
