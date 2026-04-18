const BASE = '/api'

export async function fetchQuotes(symbols) {
  const res = await fetch(`${BASE}/quotes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbols }),
  })
  return res.json()
}

export async function fetchChart(symbol, range = '1mo') {
  const res = await fetch(`${BASE}/chart/${symbol}?range=${range}`)
  const data = await res.json()
  if (!res.ok || data.error) throw new Error(data.error || 'Failed to load chart')
  return data
}

export async function fetchNews(query = 'stock market') {
  const res = await fetch(`${BASE}/news?query=${encodeURIComponent(query)}`)
  return res.json()
}

export async function fetchSearch(query) {
  const res = await fetch(`${BASE}/search/${encodeURIComponent(query)}`)
  return res.json()
}

/**
 * Streams chat response from the AI bot.
 * onChunk(text) is called for every streamed token.
 * Returns the full response text.
 */
export async function streamChat(message, history, onChunk) {
  const res = await fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history }),
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error || 'Chat failed')
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let full = ''
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() // keep incomplete line

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const payload = line.slice(6).trim()
      if (payload === '[DONE]') break
      try {
        const parsed = JSON.parse(payload)
        if (parsed.text) {
          full += parsed.text
          onChunk(parsed.text)
        }
      } catch {}
    }
  }

  return full
}
