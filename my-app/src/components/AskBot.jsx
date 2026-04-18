import { useState, useRef, useEffect } from 'react'
import { streamChat } from '../api'

const SUGGESTIONS = [
  'What is AAPL doing today?',
  'Compare NVDA vs AMD',
  'Explain the current market trends',
  'Should I buy TSLA right now?',
  'What is P/E ratio?',
  'How do interest rates affect stocks?',
]

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`message ${isUser ? 'user-msg' : 'bot-msg'}`}>
      <div className="msg-avatar">{isUser ? '👤' : '🤖'}</div>
      <div className="msg-bubble">
        {msg.content.split('\n').map((line, i) => (
          <span key={i}>
            {line}
            {i < msg.content.split('\n').length - 1 && <br />}
          </span>
        ))}
        {msg.streaming && <span className="cursor">▌</span>}
      </div>
    </div>
  )
}

export default function AskBot({ onClose }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm FinanceAI powered by Ollama (qwen3:4b). I have access to live Yahoo Finance data and market news. Ask me anything about stocks, markets, or investing!",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text) => {
    const userText = text || input.trim()
    if (!userText || loading) return

    setInput('')
    const history = messages
      .filter(m => !m.streaming)
      .map(m => ({ role: m.role, content: m.content }))

    setMessages(prev => [
      ...prev,
      { role: 'user', content: userText },
      { role: 'assistant', content: '', streaming: true },
    ])
    setLoading(true)

    try {
      await streamChat(userText, history, (chunk) => {
        setMessages(prev => {
          const updated = [...prev]
          const last = updated[updated.length - 1]
          if (last.streaming) {
            updated[updated.length - 1] = { ...last, content: last.content + chunk }
          }
          return updated
        })
      })
      // Mark streaming done
      setMessages(prev => {
        const updated = [...prev]
        const last = updated[updated.length - 1]
        if (last.streaming) updated[updated.length - 1] = { ...last, streaming: false }
        return updated
      })
    } catch (err) {
      setMessages(prev => {
        const updated = [...prev]
        const last = updated[updated.length - 1]
        updated[updated.length - 1] = { ...last, content: `Error: ${err.message}. Make sure Ollama is running.`, streaming: false }
        return updated
      })
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: "Chat cleared. Ask me anything about the markets!",
    }])
  }

  return (
    <div className="askbot">
      {/* ── Header ── */}
      <div className="bot-header">
        <div className="bot-title">
          <span className="bot-icon">🤖</span>
          <div>
            <div className="bot-name">FinanceAI</div>
            <div className="bot-model">qwen3:4b · Ollama Local</div>
          </div>
        </div>
        <div className="bot-actions">
          <button className="icon-btn" onClick={clearChat} title="Clear chat">🗑</button>
          <button className="icon-btn" onClick={onClose} title="Close">✕</button>
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="messages-area">
        {messages.map((msg, i) => (
          <Message key={i} msg={msg} />
        ))}
        {loading && messages[messages.length - 1]?.content === '' && (
          <div className="thinking">
            <span />
            <span />
            <span />
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── Suggestions ── */}
      {messages.length <= 1 && (
        <div className="suggestions">
          {SUGGESTIONS.map(s => (
            <button
              key={s}
              className="suggestion-chip"
              onClick={() => sendMessage(s)}
              disabled={loading}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* ── Input ── */}
      <div className="bot-input-area">
        <textarea
          ref={inputRef}
          className="bot-input"
          placeholder="Ask about stocks, markets, news…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          disabled={loading}
        />
        <button
          className={`send-btn ${loading ? 'loading' : ''}`}
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
        >
          {loading ? '⏳' : '➤'}
        </button>
      </div>
      <div className="bot-disclaimer">
        Not financial advice · Powered by Yahoo Finance + Ollama
      </div>
    </div>
  )
}
