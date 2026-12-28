/* What an AI Worker shares in chat: a link that opens outside Milton, a small card, or a worker summary. */

const money = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function Face({ worker }) {
  return <img className="mwork-face" src={`/workers/${worker}-face.webp`} alt="" width="36" height="36" />
}

function Progress({ job }) {
  if (!job.goal_n) return null
  const fmt = job.money ? money : (n) => n
  const pct = Math.min(100, Math.round((job.done / job.goal_n) * 100))
  return (
    <>
      <span className="mwork-bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </span>
      <span className="mwork-sub">
        {fmt(job.done)} of {fmt(job.goal_n)} {job.unit}
      </span>
    </>
  )
}

function WorkerSummary({ card }) {
  return (
    <div className="mwork">
      <div className="mwork-head">
        <Face worker={card.worker} />
        <div className="mwork-ttl">
          <span className="mwork-title">{card.title}</span>
          <span className="mwork-sub">{card.sub}</span>
        </div>
      </div>
      {card.jobs.length > 0 && (
        <ul className="mwork-jobs">
          {card.jobs.map((j, i) => (
            <li key={i}>
              <span className="mwork-goal">
                {j.goal}
                {j.waiting && <span className="chip mist">Needs your OK</span>}
              </span>
              <Progress job={j} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function TeamSummary({ card }) {
  return (
    <div className="mwork">
      <div className="mwork-ttl">
        <span className="mwork-title">{card.title}</span>
        <span className="mwork-sub">{card.sub}</span>
      </div>
      <ul className="mwork-jobs">
        {card.workers.map((w) => (
          <li key={w.worker} className="mwork-row">
            <Face worker={w.worker} />
            <span className="mwork-ttl">
              <span className="mwork-goal">{w.name}</span>
              <span className="mwork-sub">
                {w.jobs} {w.jobs === 1 ? 'job' : 'jobs'}
              </span>
            </span>
            {w.needs_ok > 0 && <span className="chip mist">{w.needs_ok} need your OK</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function WorkCard({ card }) {
  if (!card) return null
  if (card.kind === 'team') return <TeamSummary card={card} />
  if (card.kind === 'worker') return <WorkerSummary card={card} />
  const body = (
    <>
      {card.image && <img className="mwork-img" src={card.image} alt={card.title} />}
      <div className="mwork-head">
        {card.worker && <Face worker={card.worker} />}
        <div className="mwork-ttl">
          <span className="mwork-title">{card.title}</span>
          <span className="mwork-sub">{[card.by, card.sub].filter(Boolean).join(' · ')}</span>
        </div>
      </div>
      {card.lines?.length > 0 && (
        <ul className="mwork-lines">
          {card.lines.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
    </>
  )
  if (card.kind === 'link' && card.url) {
    return (
      <a className="mwork mwork-link" href={card.url} target="_blank" rel="noopener noreferrer">
        {body}
        <span className="mwork-open">
          Open {card.title}
          <span className="sr-only"> (opens in a new tab)</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
        </span>
      </a>
    )
  }
  return <div className="mwork">{body}</div>
}
