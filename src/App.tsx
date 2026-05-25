import { useState, type FormEvent } from 'react'
import './App.css'

type Message = {
  role: 'user' | 'assistant'
  text: string
  tools?: ToolUse[]
}

type ToolUse = {
  name: string
  input: string
}

const suggestions = [
  {
    label: 'Good-paying jobs in India',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8.5 3.5a3.2 3.2 0 0 0-3 4.4 3.7 3.7 0 0 0 .2 7.2 3.6 3.6 0 0 0 4.8 4.7" />
        <path d="M15.5 3.5a3.2 3.2 0 0 1 3 4.4 3.7 3.7 0 0 1-.2 7.2 3.6 3.6 0 0 1-4.8 4.7" />
        <path d="M10.5 4v16" />
        <path d="M13.5 4v16" />
      </svg>
    ),
  },
  {
    label: 'Explain my symptoms to me',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 7h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
        <path d="M9 4v5" />
        <path d="M15 4v5" />
        <path d="M8 12h8" />
        <path d="M12 10v5" />
        <path d="M9 17h.01" />
        <path d="M15 17h.01" />
      </svg>
    ),
  },
  {
    label: 'Turn my pet into a human',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 19V7.5A2.5 2.5 0 0 1 7.5 5h5" />
        <path d="M19 12v7H5" />
        <path d="m14 4 1.6 3.4L19 9l-3.4 1.6L14 14l-1.6-3.4L9 9l3.4-1.6L14 4Z" />
        <path d="m8 15 2.3-2.3a1 1 0 0 1 1.4 0L16 17" />
      </svg>
    ),
  },
]

function App() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const sendMessage = async (text: string) => {
    const trimmed = text.trim()

    if (!trimmed || isLoading) {
      return
    }

    const nextMessages: Message[] = [...messages, { role: 'user', text: trimmed }]

    setMessages(nextMessages)
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      })

      const data = (await response.json()) as { reply?: string; error?: string; tools?: ToolUse[] }

      if (!response.ok) {
        throw new Error(data.error ?? 'Gemini could not answer right now.')
      }

      setMessages([...nextMessages, { role: 'assistant', text: data.reply ?? '', tools: data.tools ?? [] }])
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Gemini could not answer right now.'
      setMessages([...nextMessages, { role: 'assistant', text }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void sendMessage(input)
  }

  return (
    <main className="chat-shell">
      <aside className="sidebar" aria-label="Chat navigation">
        <div className="sidebar-top">
          <button className="rail-button logo-button" type="button" aria-label="ChatGPT">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9.4 3.1a4.2 4.2 0 0 1 5.9 1.2 4.2 4.2 0 0 1 5 5.1 4.2 4.2 0 0 1-1.2 6 4.2 4.2 0 0 1-5 5.1 4.2 4.2 0 0 1-6-1.2 4.2 4.2 0 0 1-5-5.1 4.2 4.2 0 0 1 1.2-6 4.2 4.2 0 0 1 5.1-5.1Z" />
              <path d="M8 19.3v-6.1l5.3-3.1" />
              <path d="m4.3 8.2 5.3 3.1v6.1" />
              <path d="m9.4 3.1 5.3 3.1v6.1" />
              <path d="m19.7 9.4-5.3-3.1-5.3 3.1" />
              <path d="m14.6 20.5-5.3-3.1v-6.1" />
              <path d="m19.1 15.4-5.3-3.1-5.3 3.1" />
            </svg>
          </button>

          <nav className="rail-actions" aria-label="Primary">
            <button className="rail-button" type="button" aria-label="New chat">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5H7a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-5" />
                <path d="M14 4h6v6" />
                <path d="m20 4-9 9" />
              </svg>
            </button>
            <button className="rail-button" type="button" aria-label="Search chats">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M10.8 18a7.2 7.2 0 1 1 0-14.4 7.2 7.2 0 0 1 0 14.4Z" />
                <path d="m16.2 16.2 4.2 4.2" />
              </svg>
            </button>
            <button className="rail-button" type="button" aria-label="Library">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 8.5h10a2.5 2.5 0 0 1 2.5 2.5v8H7.5A2.5 2.5 0 0 1 5 16.5v-8Z" />
                <path d="M8.5 5h8A2.5 2.5 0 0 1 19 7.5v8" />
                <path d="m8.8 15.7 2.1-2.1a1 1 0 0 1 1.4 0l2.8 2.8" />
                <path d="M9.4 10.6h.01" />
              </svg>
            </button>
          </nav>
        </div>

        <button className="rail-button account-button" type="button" aria-label="Open account menu">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 12.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6Z" />
            <path d="M6.5 18.5a6.5 6.5 0 0 1 11 0" />
            <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" />
          </svg>
        </button>
      </aside>

      <header className="topbar">
        <button className="brand" type="button" aria-label="Open ChatGPT menu">
          <span>ChatGPT</span>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </button>

        <nav className="auth-actions" aria-label="Account actions">
          <button className="login-button" type="button">
            Log in
          </button>
          <button className="signup-button" type="button">
            Sign up for free
          </button>
        </nav>
      </header>

      <section className={`composer-area ${messages.length ? 'has-messages' : ''}`} aria-label="Chat start">
        <div className="composer-wrap">
          {!messages.length && <h1>What are you working on?</h1>}

          {messages.length > 0 && (
            <div className="conversation" aria-live="polite">
              {messages.map((message, index) => (
                <article className={`message ${message.role}`} key={`${message.role}-${index}`}>
                  <div className="message-label">{message.role === 'user' ? 'You' : 'Gemini'}</div>
                  <p>{message.text}</p>
                  {message.tools && message.tools.length > 0 && (
                    <div className="tool-strip" aria-label="Tools used">
                      {message.tools.map((usedTool, toolIndex) => (
                        <span key={`${usedTool.name}-${toolIndex}`}>
                          {usedTool.name.replaceAll('_', ' ')}: {usedTool.input}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}

              {isLoading && (
                <article className="message assistant">
                  <div className="message-label">Gemini</div>
                  <p className="typing">Thinking</p>
                </article>
              )}
            </div>
          )}

          <form className="composer" aria-label="Message composer" onSubmit={handleSubmit}>
            <button className="icon-button add-button" type="button" aria-label="Add attachment">
              <span></span>
            </button>

            <input
              aria-label="Message"
              disabled={isLoading}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask anything"
              value={input}
            />

            <div className="composer-actions">
              <button className="icon-button mic-button" type="button" aria-label="Start voice input">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3Z" />
                  <path d="M5 11a7 7 0 0 0 14 0" />
                  <path d="M12 18v3" />
                  <path d="M8 21h8" />
                </svg>
              </button>

              <button className="voice-button" disabled={isLoading || !input.trim()} type="submit" aria-label="Send message">
                <span className="voice-bars" aria-hidden="true">
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                </span>
                <span>{isLoading ? 'Wait' : input.trim() ? 'Send' : 'Voice'}</span>
              </button>
            </div>
          </form>

          {!messages.length && <div className="suggestion-panel">
            {suggestions.map((suggestion) => (
              <button
                className="suggestion-row"
                key={suggestion.label}
                onClick={() => void sendMessage(suggestion.label)}
                type="button"
              >
                <span className="suggestion-icon">{suggestion.icon}</span>
                <span>{suggestion.label}</span>
              </button>
            ))}
          </div>}
        </div>
      </section>

      <footer className="legal-note">
        By messaging ChatGPT, an AI chatbot, you agree to our <a href="#">Terms</a> and have read our{' '}
        <a href="#">Privacy Policy</a>.
      </footer>
    </main>
  )
}

export default App
