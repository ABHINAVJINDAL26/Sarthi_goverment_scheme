import { useState, useRef, useEffect, useCallback } from 'react'
import { useI18n } from '../../i18n'
import './chat.css'

/* ── Sarthi wheel logo (same as site logo, reused inline) ── */
function WheelMark({ size = 28, inverted = false }: { size?: number; inverted?: boolean }) {
  const spokes = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4)
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="20" cy="20" r="18" fill={inverted ? 'rgba(255,255,255,0.15)' : '#fff7ed'} stroke={inverted ? '#fff' : '#c2410c'} strokeWidth="3" />
      {spokes.map((a) => (
        <line key={a} x1="20" y1="20" x2={20 + 14 * Math.cos(a)} y2={20 + 14 * Math.sin(a)}
          stroke={inverted ? '#fff' : '#c2410c'} strokeWidth="2.2" strokeLinecap="round" />
      ))}
      <circle cx="20" cy="20" r="4.5" fill={inverted ? '#fff' : '#0f2a4a'} />
    </svg>
  )
}

interface Message { role: 'user' | 'assistant'; content: string; pending?: boolean }

const SUGGESTIONS: Record<string, string[]> = {
  en: ['Am I eligible for PM-KISAN?', 'What is Ayushman Bharat?', 'Old age pension schemes', 'Housing scheme for poor'],
  hi: ['PM-KISAN ke liye eligible hoon?', 'Ayushman Bharat kya hai?', 'Budhape ki pension kaise milegi?', 'Garib ke liye ghar yojana'],
}

const PLACEHOLDER: Record<string, string> = {
  en: 'Ask about any government scheme…',
  hi: 'Koi bhi sarkari yojana ke baare mein poochein…',
}

const GREETING: Record<string, string> = {
  en: 'Namaste! 🙏 I\'m Sarthi — your guide to government schemes.\n\nAsk me about any scheme — eligibility, benefits, or how to apply.',
  hi: 'Namaste! 🙏 Main Sarthi hoon — aapka sarkari yojanaon ka guide.\n\nKisi bhi yojana ke baare mein poochein — eligibility, benefits, ya kaise apply karen.',
}

/* ── Drag hook ── */
function useDrag(initialX: number, initialY: number) {
  const [pos, setPos] = useState({ x: initialX, y: initialY })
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
      const dx = e.clientX - origin.current.mx
      const dy = e.clientY - origin.current.my
      setPos({ x: origin.current.px + dx, y: origin.current.py + dy })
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
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: GREETING[lang] ?? GREETING.hi },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const { pos, onMouseDown } = useDrag(0, 0) // offset from default CSS position

  // Update greeting when language changes (only if still at initial state)
  useEffect(() => {
    setMessages(prev => {
      if (prev.length === 1 && prev[0].role === 'assistant') {
        return [{ role: 'assistant', content: GREETING[lang] ?? GREETING.hi }]
      }
      return prev
    })
  }, [lang])

  useEffect(() => {
    if (open) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
      inputRef.current?.focus()
    }
  }, [open, messages.length])

  async function send(text?: string) {
    const content = (text ?? input).trim()
    if (!content || loading) return
    setInput('')

    const userMsg: Message = { role: 'user', content }
    const pendingMsg: Message = { role: 'assistant', content: '', pending: true }
    const nextMessages = [...messages, userMsg, pendingMsg]
    setMessages(nextMessages)
    setLoading(true)

    const history = nextMessages
      .filter(m => !m.pending)
      .map(m => ({ role: m.role, content: m.content }))

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
      })
      if (!res.ok || !res.body) throw new Error('Server error')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let reply = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        for (const line of decoder.decode(value, { stream: true }).split('\n')) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.error) throw new Error(parsed.error)
            if (parsed.text) {
              reply += parsed.text
              setMessages(prev => prev.map((m, i) =>
                i === prev.length - 1 ? { ...m, content: reply, pending: false } : m
              ))
              bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
            }
          } catch { /* skip malformed */ }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kuch galat hua. Dobara koshish karein.'
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 ? { ...m, content: msg, pending: false } : m
      ))
    } finally {
      setLoading(false)
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const suggestions = SUGGESTIONS[lang] ?? SUGGESTIONS.hi
  const placeholder = PLACEHOLDER[lang] ?? PLACEHOLDER.hi

  // Panel style: offset from default bottom-right position
  const panelStyle = pos.x || pos.y
    ? { transform: `translate(${pos.x}px, ${pos.y}px)` }
    : undefined

  return (
    <>
      {/* FAB */}
      <button
        className={`cw-fab ${open ? 'cw-fab--open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close Sarthi chat' : 'Open Sarthi AI chat'}
        style={pos.x || pos.y ? { transform: `translate(${pos.x}px, ${pos.y}px)` } : undefined}
      >
        {open ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" width="20" height="20">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        ) : (
          <WheelMark size={26} inverted />
        )}
        {!open && <span className="cw-fab__label">Sarthi AI</span>}
      </button>

      {/* Panel */}
      <div
        className={`cw-panel ${open ? 'cw-panel--open' : ''}`}
        style={panelStyle}
        role="dialog"
        aria-label="Sarthi AI chat"
        aria-hidden={!open}
      >
        {/* Header — drag handle */}
        <div className="cw-header" onMouseDown={onMouseDown} title="Drag to move">
          <div className="cw-header__logo">
            <WheelMark size={32} inverted />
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
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Messages */}
        <div className="cw-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`cw-row cw-row--${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="cw-avatar"><WheelMark size={20} /></div>
              )}
              <div className={`cw-bubble cw-bubble--${msg.role}`}>
                {msg.pending ? (
                  <span className="cw-typing"><span /><span /><span /></span>
                ) : (
                  msg.content.split('\n').map((line, j, arr) => (
                    <span key={j}>{line}{j < arr.length - 1 && <br />}</span>
                  ))
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Quick suggestions */}
        {messages.length === 1 && (
          <div className="cw-suggestions">
            {suggestions.map(s => (
              <button key={s} className="cw-chip" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="cw-input-row">
          <textarea
            ref={inputRef}
            className="cw-input"
            placeholder={placeholder}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            disabled={loading}
            aria-label="Your message"
          />
          <button className="cw-send" onClick={() => send()} disabled={loading || !input.trim()} aria-label="Send">
            <svg viewBox="0 0 24 24" fill="currentColor" width="17" height="17">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
        <p className="cw-note">
          {lang === 'hi' ? 'आवेदन से पहले आधिकारिक पोर्टल पर जाँचें' : 'Always verify on official portals before applying'}
        </p>
      </div>
    </>
  )
}
