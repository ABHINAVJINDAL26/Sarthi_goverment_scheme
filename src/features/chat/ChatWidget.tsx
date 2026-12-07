import { useState, useRef, useEffect, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import { useI18n } from '../../i18n'
import { navigate } from '../../lib/router'
import './chat.css'

/* ── Sarthi AI robot avatar ─────────────────────────── */
function SarthiBot({ size = 28, inverted = false }: { size?: number; inverted?: boolean }) {
  if (inverted) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="6" y="12" width="28" height="21" rx="7" fill="rgba(255,255,255,0.18)" />
        <rect x="6" y="12" width="28" height="8" rx="7" fill="rgba(255,255,255,0.08)" />
        <rect x="18.5" y="5" width="3" height="8" rx="1.5" fill="rgba(255,255,255,0.65)" />
        <circle cx="20" cy="4.5" r="2.5" fill="rgba(255,255,255,0.9)" />
        <g className="cw-bot-eye-grp">
          <circle cx="14.5" cy="21" r="3.8" fill="rgba(255,255,255,0.95)" />
          <circle cx="14.5" cy="21" r="1.9" fill="rgba(249,115,22,0.95)" />
          <circle className="cw-bot-pupil-l" cx="15.1" cy="20.4" r="0.85" fill="rgba(10,31,56,0.7)" />
        </g>
        <g className="cw-bot-eye-grp cw-bot-eye-grp--r">
          <circle cx="25.5" cy="21" r="3.8" fill="rgba(255,255,255,0.95)" />
          <circle cx="25.5" cy="21" r="1.9" fill="rgba(249,115,22,0.95)" />
          <circle className="cw-bot-pupil-r" cx="26.1" cy="20.4" r="0.85" fill="rgba(10,31,56,0.7)" />
        </g>
        <path d="M 14 29 Q 20 32.5 26 29" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="2" y="18.5" width="4.5" height="6" rx="2.2" fill="rgba(255,255,255,0.12)" />
        <rect x="33.5" y="18.5" width="4.5" height="6" rx="2.2" fill="rgba(255,255,255,0.12)" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id="sb-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d3b60" />
          <stop offset="100%" stopColor="#0a1f38" />
        </linearGradient>
        <radialGradient id="sb-eye" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#c2410c" />
        </radialGradient>
      </defs>
      <rect x="6" y="12" width="28" height="21" rx="7" fill="url(#sb-bg)" />
      <rect x="6" y="12" width="28" height="8" rx="7" fill="rgba(255,255,255,0.1)" />
      <rect x="18.5" y="5" width="3" height="8" rx="1.5" fill="#c2410c" />
      <circle cx="20" cy="4.5" r="2.8" fill="#c2410c" />
      <circle cx="20" cy="4.5" r="1.3" fill="#fff7ed" />
      <g className="cw-bot-eye-grp">
        <circle cx="14.5" cy="21" r="4" fill="url(#sb-eye)" />
        <circle cx="14.5" cy="21" r="2.2" fill="white" />
        <circle className="cw-bot-pupil-l" cx="15.2" cy="20.3" r="1" fill="#0a1f38" />
      </g>
      <g className="cw-bot-eye-grp cw-bot-eye-grp--r">
        <circle cx="25.5" cy="21" r="4" fill="url(#sb-eye)" />
        <circle cx="25.5" cy="21" r="2.2" fill="white" />
        <circle className="cw-bot-pupil-r" cx="26.2" cy="20.3" r="1" fill="#0a1f38" />
      </g>
      <path d="M 14.5 29 Q 20 32.5 25.5 29" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="2" y="18.5" width="5" height="6" rx="2.5" fill="url(#sb-bg)" />
      <rect x="3.5" y="20.5" width="2" height="2" rx="1" fill="#c2410c" />
      <rect x="33" y="18.5" width="5" height="6" rx="2.5" fill="url(#sb-bg)" />
      <rect x="34.5" y="20.5" width="2" height="2" rx="1" fill="#c2410c" />
    </svg>
  )
}

interface Message {
  role: 'user' | 'assistant'
  content: string
  pending?: boolean
  feedback?: 'up' | 'down'
}

const SUGGESTIONS: Record<string, string[]> = {
  en: ['Am I eligible for PM-KISAN?', 'What is Ayushman Bharat?', 'Old age pension scheme', 'Housing scheme for poor'],
  hi: ['PM-KISAN के लिए पात्र हूँ?', 'आयुष्मान भारत क्या है?', 'वृद्धावस्था पेंशन कैसे मिलेगी?', 'गरीबों के लिए आवास योजना'],
}

const CHIP_SCHEME_IDS: Record<string, string> = {
  'Am I eligible for PM-KISAN?': 'pm-kisan',
  'What is Ayushman Bharat?': 'ab-pmjay',
  'Old age pension scheme': 'ignoaps',
  'Housing scheme for poor': 'pmay-g',
  'PM-KISAN के लिए पात्र हूँ?': 'pm-kisan',
  'आयुष्मान भारत क्या है?': 'ab-pmjay',
  'वृद्धावस्था पेंशन कैसे मिलेगी?': 'ignoaps',
  'गरीबों के लिए आवास योजना': 'pmay-g',
}

const PLACEHOLDER: Record<string, string> = {
  en: 'Ask about any scheme…',
  hi: 'कोई योजना पूछें…',
}

const GREETING: Record<string, string> = {
  en: 'Namaste! 🙏  I\'m Sarthi — your guide to government schemes.\n\nAsk me about eligibility, benefits, or how to apply for any scheme.',
  hi: 'नमस्ते! 🙏  मैं सारथी हूँ — आपका सरकारी योजनाओं का मार्गदर्शक।\n\nकिसी भी योजना के बारे में पूछें — पात्रता, लाभ, या आवेदन कैसे करें।',
}

const STORAGE_KEY = 'sarthi-chat-v1'
const STORAGE_TS_KEY = 'sarthi-chat-ts'
const SESSION_TTL = 24 * 60 * 60 * 1000 // 24 hours

function loadMessages(fallback: Message[]): Message[] {
  try {
    const ts = localStorage.getItem(STORAGE_TS_KEY)
    if (!ts || Date.now() - parseInt(ts) > SESSION_TTL) return fallback
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed: Message[] = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0) return parsed
  } catch { /* ignore */ }
  return fallback
}

/* ── Drag hook ── */
function useDrag() {
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const dragging = useRef(false)
  const origin = useRef({ mx: 0, my: 0, px: 0, py: 0 })

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, textarea, a')) return
    dragging.current = true
    origin.current = { mx: e.clientX, my: e.clientY, px: pos.x, py: pos.y }
    e.preventDefault()
  }, [pos])

  useEffect(() => {
    function onMove(e: MouseEvent) {
      if (!dragging.current) return
      setPos({ x: origin.current.px + (e.clientX - origin.current.mx), y: origin.current.py + (e.clientY - origin.current.my) })
    }
    function onUp() { dragging.current = false }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [])

  return { pos, onMouseDown }
}

export default function ChatWidget() {
  const { lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>(() =>
    loadMessages([{ role: 'assistant', content: GREETING[lang] ?? GREETING.en }])
  )
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null)
  const [showScrollBtn, setShowScrollBtn] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recRef = useRef<any>(null)
  const { pos, onMouseDown } = useDrag()

  // Persist messages to localStorage (skip pending)
  useEffect(() => {
    const toSave = messages.filter(m => !m.pending)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
      localStorage.setItem(STORAGE_TS_KEY, Date.now().toString())
    } catch { /* quota exceeded etc */ }
  }, [messages])

  // Update greeting when language switches (only if still at initial state)
  useEffect(() => {
    setMessages(prev => {
      if (prev.length === 1 && prev[0].role === 'assistant') {
        return [{ role: 'assistant', content: GREETING[lang] ?? GREETING.en }]
      }
      return prev
    })
  }, [lang])

  // Scroll to bottom + focus on open
  useEffect(() => {
    if (open) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
      setTimeout(() => inputRef.current?.focus(), 80)
    }
  }, [open, messages.length])

  function handleMessagesScroll() {
    const el = messagesRef.current
    if (!el) return
    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 80)
  }

  function scrollToBottom() {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  function resetInputHeight() {
    if (inputRef.current) {
      inputRef.current.style.height = '38px'
      inputRef.current.style.overflowY = 'hidden'
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value)
    const el = e.target
    el.style.height = 'auto'
    const newH = Math.min(el.scrollHeight, 90)
    el.style.height = `${newH}px`
    el.style.overflowY = el.scrollHeight > 90 ? 'auto' : 'hidden'
  }

  function copyMessage(content: string, idx: number) {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedIdx(idx)
      setTimeout(() => setCopiedIdx(null), 2000)
    }).catch(() => { /* clipboard denied */ })
  }

  function giveFeedback(idx: number, fb: 'up' | 'down') {
    setMessages(prev => prev.map((m, i) =>
      i === idx ? { ...m, feedback: m.feedback === fb ? undefined : fb } : m
    ))
  }

  function stop() {
    abortRef.current?.abort()
    recRef.current?.stop()
    setListening(false)
  }

  async function send(text?: string) {
    const content = (text ?? input).trim()
    if (!content || loading) return
    setInput('')
    resetInputHeight()

    const userMsg: Message = { role: 'user', content }
    const pendingMsg: Message = { role: 'assistant', content: '', pending: true }
    const nextMessages = [...messages, userMsg, pendingMsg]
    setMessages(nextMessages)
    setLoading(true)

    const history = nextMessages
      .filter(m => !m.pending)
      .map(m => ({ role: m.role, content: m.content }))

    const ctrl = new AbortController()
    abortRef.current = ctrl

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
        signal: ctrl.signal,
      })

      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => '')
        throw new Error(errText || `Server error (${res.status})`)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let reply = ''
      let done = false

      while (!done) {
        const { done: streamDone, value } = await reader.read()
        if (streamDone) break
        for (const line of decoder.decode(value, { stream: true }).split('\n')) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') { done = true; break }
          try {
            const parsed: { text?: string; error?: string } = JSON.parse(data)
            if (parsed.error) throw new Error(parsed.error)
            if (parsed.text) {
              reply += parsed.text
              setMessages(prev => prev.map((m, i) =>
                i === prev.length - 1 ? { ...m, content: reply, pending: false } : m
              ))
              bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue
            throw e
          }
        }
      }

      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 && m.pending ? { ...m, pending: false } : m
      ))

    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setMessages(prev => prev.map((m, i) =>
          i === prev.length - 1 ? { ...m, pending: false } : m
        ))
        return
      }
      const msg = err instanceof Error ? err.message : 'Kuch galat hua. Dobara koshish karein.'
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 ? { ...m, content: `⚠ ${msg}`, pending: false } : m
      ))
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }

  function toggleMic() {
    if (listening) {
      recRef.current?.stop()
      setListening(false)
      return
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
    if (!SR) return
    const rec = new SR()
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
    rec.continuous = false
    rec.interimResults = false
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      const transcript: string = e.results?.[0]?.[0]?.transcript ?? ''
      if (transcript) setInput(prev => (prev ? `${prev} ${transcript}` : transcript))
      setListening(false)
    }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)
    try { rec.start(); recRef.current = rec; setListening(true) } catch { setListening(false) }
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const suggestions = SUGGESTIONS[lang] ?? SUGGESTIONS.en
  const placeholder = PLACEHOLDER[lang] ?? PLACEHOLDER.en

  return (
    <>
      {/* FAB — always shows robot icon (no X), acts as toggle */}
      <button
        className={`cw-fab ${open ? 'cw-fab--open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close Sarthi chat' : 'Open Sarthi AI chat'}
        title={open ? 'Close chat' : 'Sarthi AI'}
      >
        <span className="cw-fab__icon">
          <SarthiBot size={22} inverted />
        </span>
        {!open && (
          <span className="cw-fab__label">
            Sarthi AI
            <span className="cw-fab__live" aria-hidden="true" />
          </span>
        )}
      </button>

      {/* Panel wrapper — drag position only */}
      <div
        className="cw-panel-wrap"
        style={pos.x || pos.y ? { transform: `translate(${pos.x}px, ${pos.y}px)` } : undefined}
      >
        {/* Panel — open/close animation */}
        <div
          className={`cw-panel ${open ? 'cw-panel--open' : ''} ${lang === 'hi' ? 'cw--lang-hi' : ''}`}
          role="dialog"
          aria-label="Sarthi AI chat"
          aria-hidden={!open}
        >
          {/* Header */}
          <div className="cw-header" onMouseDown={onMouseDown} title="Drag to move">
            <div className="cw-header__logo">
              <SarthiBot size={34} />
            </div>
            <div className="cw-header__info">
              <div className="cw-header__name">Sarthi AI</div>
              <div className="cw-header__sub">
                <span className="cw-header__dot" />
                {lang === 'hi' ? 'योजना गाइड · हिंदी & English' : 'Scheme guide · Hindi & English'}
              </div>
            </div>
            <button className="cw-header__close" onClick={() => setOpen(false)} aria-label="Close chat">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" width="15" height="15">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="cw-messages" ref={messagesRef} onScroll={handleMessagesScroll}>
            {messages.map((msg, i) => (
              <div key={i} className={`cw-row cw-row--${msg.role}`}>
                {msg.role === 'assistant' && (
                  <div className="cw-avatar"><SarthiBot size={20} /></div>
                )}
                <div className={`cw-bubble cw-bubble--${msg.role} ${msg.content.startsWith('⚠') ? 'cw-bubble--error' : ''}`}>
                  {msg.pending ? (
                    <span className="cw-typing">
                      <span className="cw-typing__dots"><span /><span /><span /></span>
                      <span className="cw-typing__label">
                        {lang === 'hi' ? 'सारथी लिख रहा है…' : 'Sarthi is typing…'}
                      </span>
                    </span>
                  ) : msg.role === 'assistant' ? (
                    <div className="cw-md">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <span>{msg.content}</span>
                  )}

                  {/* Copy + feedback actions (only on complete bot messages) */}
                  {msg.role === 'assistant' && !msg.pending && !msg.content.startsWith('⚠') && (
                    <div className="cw-actions">
                      <button
                        className={`cw-action cw-action--copy ${copiedIdx === i ? 'cw-action--copied' : ''}`}
                        onClick={() => copyMessage(msg.content, i)}
                        title={lang === 'hi' ? 'कॉपी करें' : 'Copy'}
                        aria-label="Copy message"
                      >
                        {copiedIdx === i ? (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="12" height="12">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="12" height="12">
                            <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                        )}
                      </button>
                      <button
                        className={`cw-action cw-action--fb ${msg.feedback === 'up' ? 'cw-action--fb-active' : ''}`}
                        onClick={() => giveFeedback(i, 'up')}
                        title={lang === 'hi' ? 'अच्छा जवाब' : 'Good response'}
                        aria-label="Good response"
                      >
                        <svg viewBox="0 0 24 24" fill={msg.feedback === 'up' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="12" height="12">
                          <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z" />
                          <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
                        </svg>
                      </button>
                      <button
                        className={`cw-action cw-action--fb ${msg.feedback === 'down' ? 'cw-action--fb-active cw-action--fb-down' : ''}`}
                        onClick={() => giveFeedback(i, 'down')}
                        title={lang === 'hi' ? 'बेहतर हो सकता था' : 'Could be better'}
                        aria-label="Could be better"
                      >
                        <svg viewBox="0 0 24 24" fill={msg.feedback === 'down' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="12" height="12">
                          <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z" />
                          <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Scroll-to-bottom button */}
          {showScrollBtn && (
            <button className="cw-scroll-btn" onClick={scrollToBottom} aria-label="Scroll to bottom">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" width="14" height="14">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          )}

          {/* Quick suggestions */}
          {messages.length === 1 && (
            <div className="cw-suggestions">
              {suggestions.map(s => (
                <div key={s} className="cw-chip-wrap">
                  <button className="cw-chip" onClick={() => send(s)}>{s}</button>
                  {CHIP_SCHEME_IDS[s] && (
                    <button
                      className="cw-chip-link"
                      onClick={() => { setOpen(false); navigate(`/explore?scheme=${CHIP_SCHEME_IDS[s]}`) }}
                      title={lang === 'hi' ? 'योजना देखें' : 'View scheme'}
                      aria-label="View scheme page"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="10" height="10">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                        <polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Input row */}
          <div className="cw-input-row">
            <button
              className={`cw-mic ${listening ? 'cw-mic--active' : ''}`}
              onClick={toggleMic}
              disabled={loading}
              aria-label={listening ? 'Stop recording' : 'Voice input'}
              title={listening ? 'Stop recording' : 'Speak your question'}
            >
              {listening ? (
                <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15">
                  <circle cx="12" cy="12" r="6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              )}
            </button>

            <textarea
              ref={inputRef}
              className="cw-input"
              placeholder={placeholder}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKey}
              rows={1}
              disabled={loading}
              aria-label="Your message"
            />

            {loading ? (
              <button className="cw-stop" onClick={stop} aria-label="Stop generating" title="Stop">
                <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15">
                  <rect x="4" y="4" width="16" height="16" rx="2.5" />
                </svg>
              </button>
            ) : (
              <button className="cw-send" onClick={() => send()} disabled={!input.trim()} aria-label="Send">
                <svg viewBox="0 0 24 24" fill="currentColor" width="17" height="17">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              </button>
            )}
          </div>

          <p className="cw-note">
            {lang === 'hi' ? 'आवेदन से पहले आधिकारिक पोर्टल पर जाँचें' : 'Always verify on official portals before applying'}
          </p>
        </div>
      </div>
    </>
  )
}
