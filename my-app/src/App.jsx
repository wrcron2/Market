import { useState } from 'react'
import Dashboard from './components/Dashboard'
import AskBot from './components/AskBot'
import './App.css'

export default function App() {
  const [botOpen, setBotOpen] = useState(true)
  const [activeTab, setActiveTab] = useState('dashboard')

  return (
    <div className="app">
      {/* ── Sidebar Nav ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">📈</span>
          <span className="logo-text">FinanceAI</span>
        </div>
        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <span className="nav-icon">⬛</span>
            Dashboard
          </button>
          <button
            className={`nav-item ${activeTab === 'watchlist' ? 'active' : ''}`}
            onClick={() => setActiveTab('watchlist')}
          >
            <span className="nav-icon">⭐</span>
            Watchlist
          </button>
          <button
            className={`nav-item ${activeTab === 'news' ? 'active' : ''}`}
            onClick={() => setActiveTab('news')}
          >
            <span className="nav-icon">📰</span>
            News
          </button>
        </nav>
        <div className="sidebar-footer">
          <button
            className={`bot-toggle-btn ${botOpen ? 'active' : ''}`}
            onClick={() => setBotOpen(v => !v)}
          >
            <span>🤖</span>
            <span>Ask AI</span>
            <span className="badge">qwen3</span>
          </button>
          <div className="ollama-badge">
            <span className="dot" />
            Ollama Local
          </div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className={`main-content ${botOpen ? 'bot-open' : ''}`}>
        <Dashboard activeTab={activeTab} />
      </main>

      {/* ── AskBot Panel ── */}
      {botOpen && (
        <aside className="bot-panel">
          <AskBot onClose={() => setBotOpen(false)} />
        </aside>
      )}
    </div>
  )
}
