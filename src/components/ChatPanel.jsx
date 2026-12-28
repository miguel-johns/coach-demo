import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls } from 'ai'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { TOOL_BY_NAME, fromWire } from '../milton/catalog.js'
import Markdown from '../milton/Markdown.jsx'
import { currentContext } from '../milton/store.js'
import { applyPending, runTool } from '../milton/tools.js'
import { getPending, getVersion, resolvePending, subscribe, waitingPending } from '../milton/activity.js'
import { createVoice, voiceSupported } from '../milton/voice.js'
import { ActivityList, ConfirmCard, useActivityCount } from '../milton/AgentCards.jsx'
import { chatCoversScreen, reveal } from '../milton/reveal.js'
import WorkCard from '../milton/WorkCard.jsx'
import { getMode, setMode, subscribeMode } from '../milton/chatMode.js'

const transport = new DefaultChatTransport({
  api: '/api/chat',
  body: () => ({ context: currentContext() }),
})

const firstSentence = (s) => String(s || '').split(/(?<=\.)\s/)[0].replace(/\.$/, '')

/* Labels come from what actually happened, so a step that failed or is still waiting never reads as done. */
function stepLabel(part, tool, pending) {
  const wire = part.type.slice(5)
  const base = tool?.label || fromWire(wire)
  if (wire === 'load_skill') return `Read the ${part.input?.name || ''} notes`.replace('  ', ' ')
  if (part.state === 'output-error') return `Not done: ${base.toLowerCase()}`
  const out = part.output
  if (out?.error) return `Not done: ${firstSentence(out.error)}`
  if (pending) {
    if (pending.state === 'waiting') return tool?.askLabel || (pending.title ? `Waiting for you: ${pending.title}` : 'Waiting for you to confirm')
    if (pending.state === 'done') return pending.result || base
    if (pending.state === 'failed') return `Not done: ${firstSentence(pending.result)}`
    return `Canceled: ${base.toLowerCase()}`
  }
  if (typeof out?.done === 'string' && out.done) return out.done
  return base
}

function ToolStep({ part }) {
  useSyncExternalStore(subscribe, getVersion)
  const wire = part.type.slice(5)
  const done = part.state === 'output-available'
  const tool = TOOL_BY_NAME[fromWire(wire)]
  const pending = done && part.output?.confirmation_id ? getPending(part.output.confirmation_id) : null
  const failed = part.state === 'output-error' || (done && part.output?.error) || pending?.state === 'failed'
  const label = stepLabel(part, tool, pending)
  return (
    <li className={`mstep${done ? ' done' : ''}${failed ? ' fail' : ''}`}>
      {label}
      {!done && !failed && <span className="sr-only">, working</span>}
    </li>
  )
}

/* Each limit counts from the last step that finished, so a long turn that keeps making progress is not cut off. */
const STEP_LIMIT_MS = 60_000
const COACHING_STEP_LIMIT_MS = 5 * 60_000
const TURN_LIMIT_MS = 5 * 60_000
const COACHING_TURN_LIMIT_MS = 20 * 60_000

const isToolPart = (p) => p.type.startsWith('tool-') || p.type === 'dynamic-tool'

/* Parts from the assistant messages after the latest user message. */
/* Corrections the panel sends to the model only. The owner never sees them and they do not start a new turn. */
const isHidden = (m) => m.role === 'user' && m.metadata?.hidden === true

function turnParts(messages) {
  const out = []
  for (let i = messages.length - 1; i >= 0 && (messages[i].role !== 'user' || isHidden(messages[i])); i--) {
    if (!isHidden(messages[i])) out.unshift(...messages[i].parts)
  }
  return out
}

/* Program building writes whole weeks in one step, which is slow; those turns get the longer limits. */
function isCoachingTurn(parts) {
  return parts.some(
    (p) =>
      (p.type === 'tool-load_skill' && p.input?.name === 'coaching') ||
      (p.type?.startsWith('tool-') && fromWire(p.type.slice(5)).startsWith('programs.')),
  )
}

/* Writes that ran and confirm cards still waiting in this turn, so a timeout never hides them. */
function turnActions(parts) {
  const done = []
  const waiting = []
  parts.forEach((p) => {
    if (!p.type?.startsWith('tool-') || p.state !== 'output-available' || !p.output || p.output.repeat) return
    const tool = TOOL_BY_NAME[fromWire(p.type.slice(5))]
    if (!tool || tool.tier === 'read') return
    if (p.output.confirmation_id) {
      const pend = getPending(p.output.confirmation_id)
      if (pend?.state === 'done') done.push(pend.result)
      else if (pend?.state === 'waiting') waiting.push(`${pend.title} Tap ${pend.action || 'Confirm'} on the card above.`)
    } else if (typeof p.output.done === 'string' && p.output.done) done.push(p.output.done)
  })
  return { done, waiting }
}

/* The label of the tool call a finished turn ended on, when Milton never replied after it. */
function stalledStep(m) {
  if (m?.role !== 'assistant') return null
  const parts = m.parts.filter((p) => p.type !== 'step-start' && !(p.type === 'text' && !p.text.trim()))
  const lastPart = parts[parts.length - 1]
  if (!lastPart || !isToolPart(lastPart)) return null
  const wire = lastPart.type === 'dynamic-tool' ? lastPart.toolName : lastPart.type.slice(5)
  return TOOL_BY_NAME[fromWire(wire)]?.label || fromWire(wire)
}

/* After a write or confirm ran, "Try again" would redo it, so offer Continue and say what already happened. */
function StoppedNotice({ timedOut, actions, onRetry, onContinue }) {
  useSyncExternalStore(subscribe, getVersion)
  const ran = actions.done.length > 0 || actions.waiting.length > 0
  return (
    <div className="mcard plain merr" role="alert">
      <p>
        {timedOut ? 'Milton took too long and stopped before replying.' : 'Milton could not finish replying.'}
        {ran && ' These steps already ran, so do not do them again:'}
      </p>
      {ran && (
        <ul className="msteps">
          {actions.done.map((d, i) => (
            <li key={`d${i}`} className="mstep done">
              Done: {d}
            </li>
          ))}
          {actions.waiting.map((w, i) => (
            <li key={`w${i}`} className="mstep">
              Waiting for you: {w}
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="mlink" onClick={ran ? onContinue : onRetry}>
        {ran ? 'Continue' : 'Try again'}
      </button>
    </div>
  )
}

const textOf = (m) => m.parts.filter((p) => p.type === 'text').map((p) => p.text).join('')

const DONE_WORDING = /(^\s*(?:paused|resumed|canceled|cancelled|renewed|done)\b|\bi(?:'ve| have)? (?:paused|resumed|created|canceled|cancelled|renewed|set up|scheduled)\b|\b(?:is|has been) (?:now )?(?:paused|resumed|canceled|cancelled)\b)/im
const DATA_QUESTION = /\b(charge|charged|bill|billing|payment|paid|pay|owe|owes|due|balance|refund|plan|membership|package|credits?|booking|booked|session|class|renew|renewal|paused?|next|status|when|how (?:much|many))\b/i
const REFUSAL = /\b(i can(no|['’])t|i(?: am|['’]m) (?:not able|unable)|i don['’]?t have a (?:tool|way)|(?:is ?n['’]?t|is not|not) available (?:here|from here|in this)|(?:do|handle) (?:it|this|that) (?:by hand|manually))\b/i
const SAID_YES = /^(yes|yeah|yep|yup|sure|ok(ay)?|confirm(ed)?|do it|go ahead|please do|sounds good)\b/i
const SAID_NO = /^(no|nope|cancel|don'?t|stop|never ?mind|forget it)\b/i

const VOICE_LABEL = {
  starting: 'Starting the mic',
  listening: 'Listening',
  thinking: 'Milton is thinking',
  speaking: 'Milton is speaking. Talk to interrupt.',
}

function MicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  )
}

function VoiceBar({ state, meterRef, note, onEnd }) {
  return (
    <div className={`vbar ${state}`} role="status" aria-live="polite">
      <span className="vmeter" ref={meterRef} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="vlabel">{note || VOICE_LABEL[state] || ''}</span>
      <button type="button" className="btn sm quiet" onClick={onEnd}>
        End voice
      </button>
    </div>
  )
}

function Icon({ d }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const ICON_CLOSE = 'M6 6l12 12M18 6 6 18'
const ICON_SHRINK = 'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7'
const ICON_EXPAND = 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'

/* The workers waiting on the owner, read from the platform each time a screen renders. */
function useWaitingWorkers() {
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((n) => n + 1)
    window.addEventListener('milton:screen', f)
    return () => window.removeEventListener('milton:screen', f)
  }, [])
  const ops = typeof window !== 'undefined' ? window.M?.workerOps : null
  if (!ops) return []
  return ops.needs().map((w) => ({ worker: w, job: ops.waiting(w.id) })).filter((x) => x.job?.review)
}

function AskForm({ onAsk, id, autoFocus }) {
  const [text, setText] = useState('')
  return (
    <form
      className="cform"
      onSubmit={(e) => {
        e.preventDefault()
        const t = text.trim()
        if (!t) return
        setText('')
        onAsk(t)
      }}
    >
      <input
        id={id}
        type="text"
        autoComplete="off"
        placeholder="Ask Milton"
        aria-label="Message Milton"
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" aria-label="Send to Milton">
        {'\u2191'}
      </button>
    </form>
  )
}

function ChatPeek({ waiting, onAsk }) {
  const [later, setLater] = useState([])
  const left = waiting.filter((x) => !later.includes(x.job.id ?? x.job.t))
  const top = left[0]
  const r = top?.job.review
  return (
    <section className="mpeek" aria-label="Milton">
      <div className="mpeek-hd">
        {top ? (
          <img className="mpeek-face" src={`/workers/${top.worker.id}-face.webp`} alt="" width="32" height="32" />
        ) : (
          <img className="mpeek-face" src="/assets/milton.png" alt="" width="32" height="32" />
        )}
        <b>{top ? top.worker.t : 'Milton'}</b>
        {waiting.length > 1 && (
          <button type="button" className="mlink" onClick={() => window.M?.go({ page: 'workers' })}>
            See all {waiting.length}
          </button>
        )}
        <button type="button" className="mpeek-ic" aria-label="Open the full chat" onClick={() => setMode('open')}>
          <Icon d={ICON_EXPAND} />
        </button>
        <button type="button" className="mpeek-ic" aria-label="Close" onClick={() => setMode('closed')}>
          <Icon d={ICON_CLOSE} />
        </button>
      </div>
      {top ? (
        <>
          <p className="mpeek-q">
            {r.head ? `${r.head} ` : ''}
            {r.say}
          </p>
          <div className="mpeek-acts">
            <button
              type="button"
              className="btn sm"
              onClick={() => onAsk(`Approve what ${top.worker.t} has waiting on "${top.job.t}".`)}
            >
              {r.b || 'Do it'}
            </button>
            <button type="button" className="btn sm quiet" onClick={() => setLater((l) => [...l, top.job.id ?? top.job.t])}>
              Later
            </button>
          </div>
        </>
      ) : (
        <p className="mpeek-q">Nothing is waiting on you. What should we work on?</p>
      )}
      <AskForm id="peekInput" onAsk={onAsk} />
    </section>
  )
}

function ChatBubble({ count, peeking }) {
  return (
    <button
      type="button"
      className="mbubble"
      aria-label={count ? `Milton, ${count} waiting on you` : 'Milton'}
      aria-expanded={peeking}
      onClick={() => setMode(peeking ? 'closed' : 'peek')}
    >
      <img src="/assets/milton.png" alt="" width="60" height="60" />
      {count > 0 && <span className="mbubble-n" aria-hidden="true">{count}</span>}
    </button>
  )
}

function Message({ message, asked }) {
  if (message.role === 'user') return <div className="ubub">{textOf(message)}</div>
  const steps = message.parts.filter((p) => p.type.startsWith('tool-') && !p.output?.repeat)
  const confirms = steps.filter((p) => p.state === 'output-available' && p.output?.confirmation_id)
  const cards = steps.filter((p) => p.state === 'output-available' && p.output?.card)
  const text = message.parts.filter((p) => p.type === 'text').map((p) => p.text).join('\n\n')
  return (
    <div className="mcard plain mreply">
      {steps.length > 0 && <ul className="msteps">{steps.map((p) => <ToolStep key={p.toolCallId} part={p} />)}</ul>}
      {cards.map((p) => (
        <WorkCard key={p.toolCallId} card={p.output.card} />
      ))}
      {confirms.map((p) => (
        <ConfirmCard key={p.toolCallId} id={p.output.confirmation_id} asked={asked} />
      ))}
      {text && <Markdown text={text} />}
    </div>
  )
}

export default function ChatPanel() {
  const [input, setInput] = useState('')
  const [showActivity, setShowActivity] = useState(false)
  const mode = useSyncExternalStore(subscribeMode, getMode, getMode)
  const waiting = useWaitingWorkers()
  const activityCount = useActivityCount()
  const scrollRef = useRef(null)
  const askedRef = useRef('')
  const revealedRef = useRef(false)
  const runningRef = useRef(0)
  const turnIdRef = useRef('')
  const turnStartRef = useRef(0)

  const [timedOut, setTimedOut] = useState(false)
  const { messages, setMessages, sendMessage, addToolOutput, status, error, regenerate, stop } = useChat({
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    async onToolCall({ toolCall }) {
      if (toolCall.dynamic) return
      const name = fromWire(toolCall.toolName)
      if (!TOOL_BY_NAME[name]) return
      runningRef.current += 1
      let output
      try {
        output = await runTool(name, toolCall.input, askedRef.current, turnIdRef.current)
      } finally {
        runningRef.current -= 1
      }
      addToolOutput({ tool: toolCall.toolName, toolCallId: toolCall.toolCallId, output })
      if (output?.show && !chatCoversScreen()) {
        reveal(output.show, { replace: revealedRef.current })
        revealedRef.current = true
      }
    },
  })

  /* A tapped or canceled card only changes the local pending store; the model would still read "waiting" on its next turn. */
  const pendingVersion = useSyncExternalStore(subscribe, getVersion)
  useEffect(() => {
    setMessages((list) => {
      let changed = false
      const next = list.map((m) => {
        if (m.role !== 'assistant') return m
        let touched = false
        const parts = m.parts.map((part) => {
          const id = part.output?.status === 'waiting_for_owner' && part.output.confirmation_id
          const p = id && getPending(id)
          if (!p || p.state === 'waiting') return part
          touched = true
          return {
            ...part,
            output: {
              status: p.state === 'done' ? 'confirmed_and_done' : p.state,
              confirmation_id: id,
              shown_to_owner: part.output.shown_to_owner,
              result: p.result,
              note:
                p.state === 'done'
                  ? `The owner tapped ${part.output.action_button} and it is done: ${p.result}. The card is no longer waiting. Read fresh data before quoting dates.`
                  : `This card is closed (${p.state}): ${p.result || ''}. Nothing from it is waiting.`,
            },
          }
        })
        if (!touched) return m
        changed = true
        return { ...m, parts }
      })
      return changed ? next : list
    })
  }, [pendingVersion, setMessages])

  const busy = status === 'submitted' || status === 'streaming'
  const stalled =
    status === 'ready' && !error && runningRef.current === 0 && !lastAssistantMessageIsCompleteWithToolCalls({ messages })
      ? stalledStep(messages[messages.length - 1])
      : null
  const lastUser = [...messages].reverse().find((m) => m.role === 'user' && !isHidden(m))
  askedRef.current = lastUser ? textOf(lastUser) : ''
  if (lastUser && turnIdRef.current !== lastUser.id) {
    turnIdRef.current = lastUser.id
    turnStartRef.current = Date.now()
  }
  const thisTurn = turnParts(messages)
  const coaching = isCoachingTurn(thisTurn)
  /* Changes each time a step finishes: a tool result arrives or a new message starts. */
  const progress = `${messages.length}:${thisTurn.filter((p) => p.state === 'output-available' || p.type === 'step-start').length}`
  const actions = turnActions(thisTurn)

  useEffect(() => {
    const ask = (e) => sendMessage({ text: e.detail })
    window.addEventListener('milton:ask', ask)
    return () => window.removeEventListener('milton:ask', ask)
  }, [sendMessage])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, status])

  /* A request that never answers would leave "Milton is looking" up forever. The window restarts each time a
     step finishes; the whole turn also has a ceiling, which is longer for program building. */
  useEffect(() => {
    if (!busy) return
    setTimedOut(false)
    const stepLimit = coaching ? COACHING_STEP_LIMIT_MS : STEP_LIMIT_MS
    const turnLeft = (coaching ? COACHING_TURN_LIMIT_MS : TURN_LIMIT_MS) - (Date.now() - turnStartRef.current)
    const t = setTimeout(
      () => {
        stop()
        setTimedOut(true)
      },
      Math.max(0, Math.min(stepLimit, turnLeft)),
    )
    return () => clearTimeout(t)
  }, [busy, progress, coaching, stop])

  /* The server aborts a model call that streams nothing. Nothing has run yet when the very first call of a turn hangs,
     so resend it once rather than leaving the question unanswered. */
  const resentRef = useRef('')
  const lastRole = messages[messages.length - 1]?.role
  useEffect(() => {
    if (status !== 'ready' || error || timedOut || lastRole !== 'user') return
    if (resentRef.current === turnIdRef.current) return
    resentRef.current = turnIdRef.current
    regenerate()
  }, [status, error, timedOut, lastRole, regenerate])

  /* Milton may only refuse through milton.cant_do. A refusal written without a logged cant_do gets one correction. */
  const correctedRef = useRef('')
  useEffect(() => {
    if (status !== 'ready' || error || timedOut || lastRole !== 'assistant') return
    if (correctedRef.current === turnIdRef.current) return
    const last = messages[messages.length - 1]
    const text = last.parts.filter((p) => p.type === 'text').map((p) => p.text).join(' ')
    if (!REFUSAL.test(text)) return
    const logged = thisTurn.some(
      (p) => p.type?.startsWith('tool-') && fromWire(p.type.slice(5)) === 'milton.cant_do' && p.output?.logged === true,
    )
    if (logged) return
    /* Passing on a reason a tool returned ("Pause or archive it first") is a real rule, not a missing tool. */
    const toolSaidNo = thisTurn.some((p) => p.type?.startsWith('tool-') && (p.state === 'output-error' || p.output?.error))
    if (toolSaidNo) return
    correctedRef.current = turnIdRef.current
    sendMessage({
      text: 'You said you cannot do that without calling milton.cant_do. Check your tools and the tools line of every skill; if one fits the request, load its skill and use it. Only if none fits, call milton.cant_do. Do not change anything the owner did not ask for.',
      metadata: { hidden: true },
    })
  }, [status, error, timedOut, lastRole, messages, thisTurn, sendMessage])

  /* A question about a person, plan, booking or payment must be answered from a fresh read in this turn,
     never from earlier in the chat. An answer with no tool call gets one correction. */
  const rereadRef = useRef('')
  useEffect(() => {
    if (status !== 'ready' || error || timedOut || lastRole !== 'assistant') return
    if (rereadRef.current === turnIdRef.current) return
    if (thisTurn.some((p) => p.type?.startsWith('tool-'))) return
    const replied = thisTurn.filter((p) => p.type === 'text').map((p) => p.text).join(' ')
    if (/needs an admin/i.test(replied)) return
    const asked = [...messages].reverse().find((m) => m.role === 'user' && m.metadata?.hidden !== true)
    const q = (asked?.parts || []).filter((p) => p.type === 'text').map((p) => p.text).join(' ')
    if (!DATA_QUESTION.test(q)) return
    rereadRef.current = turnIdRef.current
    sendMessage({
      text: 'You answered without reading the record in this turn. Earlier answers and tool results in this chat may be out of date. Call the tools to read it again now, then answer from what they return.',
      metadata: { hidden: true },
    })
  }, [status, error, timedOut, lastRole, messages, thisTurn, sendMessage])

  /* Milton sometimes writes the same line before and after a tool call ("That needs an admin."). Show it once. */
  useEffect(() => {
    if (status !== 'ready' || lastRole !== 'assistant') return
    const last = messages[messages.length - 1]
    const seen = new Set()
    let dropped = false
    const parts = last.parts.filter((p) => {
      if (p.type !== 'text') return true
      const key = p.text.trim()
      if (!key) return true
      if (seen.has(key)) return !(dropped = true)
      seen.add(key)
      return true
    })
    if (dropped) setMessages((all) => all.map((m) => (m.id === last.id ? { ...m, parts } : m)))
  }, [status, lastRole, messages, setMessages])

  /* While a Confirm card waits, Milton must not describe the action as done. Done wording is replaced with a plain waiting line. */
  useEffect(() => {
    if (status !== 'ready' || error || timedOut || lastRole !== 'assistant') return
    const waiting = thisTurn.filter((p) => p.output?.status === 'waiting_for_owner')
    if (!waiting.length) return
    const last = messages[messages.length - 1]
    const text = last.parts.filter((p) => p.type === 'text').map((p) => p.text).join('\n')
    const says = waiting.map((p) => p.output.say).filter(Boolean)
    const buttons = [...new Set(waiting.map((p) => p.output.action_button))].join(' or ')
    const line = says.length ? says.join('\n\n') : `Nothing has changed yet. The card is waiting; check the details and tap ${buttons} to go ahead.`
    if (text === line || (!says.length && !DONE_WORDING.test(text))) return
    let swapped = false
    const parts = last.parts.flatMap((p) => {
      if (p.type !== 'text') return [p]
      if (swapped) return []
      swapped = true
      return [{ ...p, text: line }]
    })
    setMessages((all) => all.map((m) => (m.id === last.id ? { ...m, parts } : m)))
  }, [status, error, timedOut, lastRole, messages, thisTurn, setMessages])

  /* Once Milton says it cannot do something, drop the screen chip that offers it. */
  useEffect(() => {
    const said = messages
      .flatMap((m) => (m.role === 'assistant' ? m.parts : []))
      .filter((p) => p.type === 'tool-milton__cant_do' || (p.type?.startsWith('tool-') && fromWire(p.type.slice(5)) === 'milton.cant_do'))
      .map((p) => String(p.input?.request || '').toLowerCase())
    if (!said.length) return
    document.querySelectorAll('#sugg button').forEach((b) => {
      const words = b.textContent.toLowerCase().split(/\W+/).filter((w) => w.length > 3)
      if (words.length && said.some((r) => words.every((w) => r.includes(w)))) b.remove()
    })
  }, [messages])

  const [voiceState, setVoiceState] = useState('off')
  const [voiceNote, setVoiceNote] = useState('')
  const voiceRef = useRef(null)
  const meterRef = useRef(null)
  const spokenRef = useRef(null)
  const canVoice = typeof window !== 'undefined' && voiceSupported()

  /* A spoken "yes" or "no" answers a waiting confirm card the same way its buttons do. */
  function answerConfirm(text) {
    const waiting = waitingPending()
    if (waiting.length !== 1) return false
    const p = waiting[0]
    const yes = SAID_YES.test(text.trim())
    const no = SAID_NO.test(text.trim())
    if (!yes && !no) return false
    if (no) {
      resolvePending(p.id, 'canceled', 'Canceled')
      voiceRef.current.say('Okay, canceled. Nothing changed.')
      return true
    }
    const values = Object.fromEntries((p.fields || []).map((f) => [f.name, f.value ?? '']))
    if ((p.fields || []).some((f) => f.required && !String(values[f.name] ?? '').trim())) {
      voiceRef.current.say('That one needs a detail filled in on the card first.')
      return true
    }
    const out = applyPending(p.id, askedRef.current, values)
    if (out?.show && !chatCoversScreen()) reveal(out.show)
    const after = getPending(p.id)
    voiceRef.current.say(after?.state === 'done' ? `Done. ${after.result}.` : `I could not do that. ${after?.result || ''}`)
    return true
  }

  function onHeard(text) {
    if (answerConfirm(text)) return
    revealedRef.current = false
    setMode('open')
    sendMessage({ text })
  }
  const onHeardRef = useRef(onHeard)
  onHeardRef.current = onHeard

  async function startVoice() {
    if (!voiceRef.current) {
      voiceRef.current = createVoice({
        onState: (s) => {
          setVoiceState(s)
          if (s === 'listening') setVoiceNote('')
        },
        onTranscript: (t) => onHeardRef.current(t),
        onError: (m) => setVoiceNote(m),
        onLevel: (rms) => {
          const el = meterRef.current
          if (el) el.style.setProperty('--lvl', Math.min(1, rms * 14).toFixed(3))
        },
      })
    }
    spokenRef.current = messages[messages.length - 1]?.id ?? null
    setVoiceNote('')
    await voiceRef.current.start()
  }

  function endVoice() {
    voiceRef.current?.stop()
  }

  useEffect(() => () => voiceRef.current?.stop(), [])

  /* Speak each finished reply, then hand the mic back. */
  useEffect(() => {
    const v = voiceRef.current
    if (!v || v.state === 'off') return
    if (status === 'submitted' || status === 'streaming') {
      if (v.state !== 'thinking') v.hold()
      return
    }
    const last = messages[messages.length - 1]
    if (error && spokenRef.current !== 'error') {
      spokenRef.current = 'error'
      v.say('Sorry, I could not answer that. Try again.')
      return
    }
    if (status !== 'ready' || !last || last.role !== 'assistant' || spokenRef.current === last.id) return
    if (lastAssistantMessageIsCompleteWithToolCalls({ messages })) return
    spokenRef.current = last.id
    if (stalled) {
      v.say('Sorry, I stopped before I finished. Ask me to continue.')
      return
    }
    let reply = last.parts.filter((p) => p.type === 'text').map((p) => p.text).join('\n\n')
    if (waitingPending().length === 1) reply = `${reply}\n\nSay yes to confirm, or no to cancel.`
    v.say(reply || 'Done.')
  }, [messages, status, error])

  function submit(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    setInput('')
    revealedRef.current = false
    sendMessage({ text })
  }

  function askFromPeek(text) {
    revealedRef.current = false
    setMode('open')
    sendMessage({ text })
  }

  return (
    <>
    <aside className={`chat${mode === 'open' ? ' up' : ''}`} id="chat" aria-label="Milton chat" hidden={mode !== 'open'}>
      <div className="chead">
        <span className="nm">
          <img className="mav" src="/assets/milton.png" alt="" />
          <span className="nm-t">
            Milton
            <small>General Manager</small>
          </span>
        </span>
        <button
          className="btn sm quiet chead-act"
          type="button"
          aria-expanded={showActivity}
          onClick={() => setShowActivity((v) => !v)}
        >
          Activity{activityCount ? ` ${activityCount}` : ''}
        </button>
        <button className="chead-ic" type="button" aria-label="Shrink to pop-up" onClick={() => setMode('peek')}>
          <Icon d={ICON_SHRINK} />
        </button>
        <button className="chead-ic" type="button" aria-label="Close Milton" onClick={() => setMode('closed')}>
          <Icon d={ICON_CLOSE} />
        </button>
      </div>
      {showActivity && <ActivityList onClose={() => setShowActivity(false)} />}
      <div className="cbody" ref={scrollRef} hidden={showActivity}>
        {/* The screen brief. Platform modules write into this element directly. */}
        <div className="cstack" id="chatBody" />
        <div className="cstack" aria-live="polite">
          {messages
            .filter((m) => !isHidden(m))
            .map((m) => (
              <Message key={m.id} message={m} asked={askedRef.current} />
            ))}
          {status === 'submitted' && <div className="mthink">Milton is looking</div>}
          {stalled && (
            <div className="mcard plain merr" role="alert">
              Milton stopped after &ldquo;{stalled}&rdquo; without replying, so that step may not have finished.{' '}
              <button type="button" className="mlink" onClick={() => sendMessage({ text: 'Continue where you left off.' })}>
                Continue
              </button>
            </div>
          )}
          {(error || timedOut) && !busy && (
            <StoppedNotice
              timedOut={timedOut}
              actions={actions}
              onRetry={() => {
                setTimedOut(false)
                regenerate()
              }}
              onContinue={() => {
                setTimedOut(false)
                sendMessage({ text: 'Continue where you left off. Do not repeat anything that is already done or waiting on a card.' })
              }}
            />
          )}
        </div>
      </div>
      <div className="sugg" id="sugg" />
      {voiceState !== 'off' && <VoiceBar state={voiceState} meterRef={meterRef} note={voiceNote} onEnd={endVoice} />}
      {voiceState === 'off' && voiceNote && (
        <p className="vnote" role="alert">
          {voiceNote}
        </p>
      )}
      <form className="cform" id="miltonForm" onSubmit={submit}>
        {canVoice && (
          <button
            type="button"
            className={`vmic${voiceState !== 'off' ? ' on' : ''}`}
            aria-pressed={voiceState !== 'off'}
            aria-label={voiceState !== 'off' ? 'End voice conversation' : 'Talk to Milton'}
            onClick={() => (voiceState === 'off' ? startVoice() : endVoice())}
          >
            <MicIcon />
          </button>
        )}
        <input
          id="chatInput"
          type="text"
          autoComplete="off"
          aria-label="Message Milton"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" aria-label="Send to Milton" disabled={busy}>
          {'\u2191'}
        </button>
      </form>
    </aside>
    {mode === 'peek' && <ChatPeek waiting={waiting} onAsk={askFromPeek} />}
    {mode !== 'open' && <ChatBubble count={waiting.length} peeking={mode === 'peek'} />}
    </>
  )
}
