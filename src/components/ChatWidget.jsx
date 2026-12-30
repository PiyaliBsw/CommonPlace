import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import styles from './ChatWidget.module.css'

const suggestions = [
  'What are the newest stories?',
  'Show me posts about gardening.',
  'Who are the most popular authors?',
]

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [retryRequest, setRetryRequest] = useState(null)
  const messageListRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight
    }
  }, [messages, isLoading])

  useEffect(() => {
    if (!isOpen) return undefined
    function handleEscape(event) {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen])

  async function sendMessage(message, priorMessages = messages, appendUser = true) {
    if (isLoading || !message.trim()) return
    const text = message.trim()
    const history = priorMessages.slice(-10).map(({ role, content }) => ({ role, content }))
    setError('')
    setRetryRequest({ message: text, history })
    setIsLoading(true)
    if (appendUser) {
      setMessages((current) => [...current, { role: 'user', content: text }])
    }
    try {
      const result = await api.chat({ message: text, messages: history })
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: result.answer, sources: result.sources },
      ])
      setRetryRequest(null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsLoading(false)
      setDraft('')
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    void sendMessage(draft)
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void sendMessage(draft)
    }
  }

  return (
    <div className={styles.widget}>
      {isOpen && (
        <section id="journal-chat-panel" className={styles.panel} aria-label="Blog chat assistant">
          <header className={styles.header}>
            <div className={styles.headerIdentity}>
              <span className={styles.avatar} aria-hidden="true">c.</span>
              <div><h2>Journal guide</h2><p>Ask about stories & authors</p></div>
            </div>
            <button className={styles.close} type="button" onClick={() => setIsOpen(false)} aria-label="Close chat">×</button>
          </header>
          <div className={styles.messages} ref={messageListRef} aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && (
              <div className={styles.welcome}>
                <p className={styles.welcomeTitle}>A little help finding a story?</p>
                <p>Ask me about a topic, a tag, recent posts, or the authors in this journal.</p>
                <div className={styles.suggestions}>
                  {suggestions.map((question) => (
                    <button key={question} type="button" disabled={isLoading} onClick={() => void sendMessage(question, [], true)}>
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message, index) => (
              <article key={`${message.role}-${index}`} className={message.role === 'user' ? styles.userMessage : styles.assistantMessage}>
                <p>{message.content}</p>
                {message.sources?.length > 0 && (
                  <div className={styles.sources}>
                    <span>Stories mentioned</span>
                    {message.sources.map((source) => (
                      <Link key={source.id} to={`/posts/${encodeURIComponent(source.id)}`} onClick={() => setIsOpen(false)}>
                        {source.title}
                      </Link>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {isLoading && <p className={styles.loading} role="status"><span />Looking through the journal…</p>}
          </div>
          {error && (
            <div className={styles.error} role="alert">
              <p>{error}</p>
              {retryRequest && <button type="button" disabled={isLoading} onClick={() => void sendMessage(retryRequest.message, retryRequest.history, false)}>Retry</button>}
            </div>
          )}
          <form className={styles.composer} onSubmit={handleSubmit}>
            <label className={styles.srOnly} htmlFor="chat-message">Message the journal guide</label>
            <textarea
              id="chat-message"
              ref={inputRef}
              value={draft}
              maxLength={500}
              rows={2}
              placeholder="Ask about the journal…"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
            />
            <div className={styles.composerFooter}>
              <span>{draft.length}/500 · Enter to send</span>
              <button type="submit" disabled={isLoading || !draft.trim()} aria-label="Send message">↑</button>
            </div>
          </form>
        </section>
      )}
      <button
        className={styles.launcher}
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'journal-chat-panel' : undefined}
        aria-label={isOpen ? 'Close journal chat' : 'Open journal chat'}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span aria-hidden="true">{isOpen ? '×' : '✳'}</span>
        <span>{isOpen ? 'Close' : 'Ask the journal'}</span>
      </button>
    </div>
  )
}
