import { shell } from './store.js'

/* Milton tools for AI Workers. Each calls the M.workerOps function in public/legacy/workers.js.
   Workers live in chat, so nothing here opens a screen. A result with `card` is drawn in chat by WorkCard. */

const ops = () => shell().workerOps

/* Hidden workers (role) come back as the same refusal the rest of the tool layer uses. */
function guard(fn) {
  try {
    return fn()
  } catch (e) {
    if (e.message === 'NEEDS_ADMIN') throw new Error('That needs an admin. This worker is not part of this role.')
    throw e
  }
}

function jobView(j) {
  return {
    job_id: j.id,
    goal: j.t,
    kind: j.kind,
    permission: j.permission,
    progress: j.g ? { done: j.n, goal: j.g, unit: j.u, money: !!j.money } : null,
    next_step: j.x,
    recent: j.log.slice(0, 3),
    has_work_to_show: !!(j.work || j.review),
    waiting_for_ok: j.review
      ? { button: j.review.b, note: j.review.say, drafts: j.review.rows.map((r, row) => ({ row, for: r[0], about: r[1], text: r[2] })) }
      : null,
  }
}

function workerCard(w, jobs) {
  return {
    kind: 'worker',
    worker: w.id,
    title: w.t,
    sub: w.s,
    jobs: jobs.map((j) => ({ goal: j.t, done: j.n, goal_n: j.g, unit: j.u, money: !!j.money, waiting: !!j.review })),
  }
}

function changed(fn, summary) {
  const undo = ops().snapshot()
  const out = guard(fn)
  return { result: { ok: true, ...(out && typeof out === 'object' && out.id ? { job_id: out.id } : {}) }, summary: summary(out), undo }
}

export const workersRead = {
  'workers.list'() {
    const o = ops()
    const team = o.list().filter((w) => o.hired(w.id))
    return {
      card: team.length
        ? {
            kind: 'team',
            title: 'Your AI Workers',
            sub: `${team.length} hired`,
            workers: team.map((w) => {
              const jobs = o.jobsOf(w.id)
              return { worker: w.id, name: w.t, jobs: jobs.length, needs_ok: jobs.filter((j) => j.review).length }
            }),
          }
        : null,
      workers: o.list().map((w) => ({
        worker_id: w.id,
        name: w.t,
        focus: w.s,
        hired: o.hired(w.id),
        coming_later: !!w.later,
        jobs: o.jobsOf(w.id).length,
        needs_ok: o.jobsOf(w.id).filter((j) => j.review).length,
      })),
    }
  },
  'workers.get'({ worker_id }) {
    return guard(() => {
      const o = ops()
      const w = o.get(worker_id)
      const jobs = o.jobsOf(w.id)
      return {
        worker_id: w.id,
        name: w.t,
        focus: w.s,
        hired: o.hired(w.id),
        coming_later: !!w.later,
        reads_first: w.reads,
        connects_to: w.connects,
        always_asks_before: w.asks,
        jobs: jobs.map(jobView),
        card: o.hired(w.id) ? workerCard(w, jobs) : null,
      }
    })
  },
  'workers.show_work'({ job_id }) {
    return guard(() => {
      const work = ops().work(job_id)
      if (!work) return { job_id, nothing_yet: true }
      return {
        job_id,
        shown_in_chat: work.kind === 'link' ? `A link to ${work.title}` : `A card: ${work.title}`,
        card: work,
      }
    })
  },
}

export const workersWrite = {
  'workers.hire'({ worker_id }) {
    return changed(() => ops().hire(worker_id), (m) => m)
  },
  'workers.let_go'({ worker_id }) {
    return changed(() => ops().letGo(worker_id), (m) => m)
  },
  'workers.add_job'({ worker_id, goal, kind, permission }) {
    return changed(() => ops().addJob(worker_id, goal, kind, permission), (j) => `Gave the ${ops().byId[worker_id].t} the job "${j.t}".`)
  },
  'workers.set_job_permission'({ job_id, permission }) {
    return changed(
      () => ops().setPermission(job_id, permission),
      (j) => (j.permission === 'ask' ? `"${j.t}" now asks before each change.` : `"${j.t}" now goes ahead and tells you after. Money, publishing and group messages still ask.`),
    )
  },
  'workers.end_job'({ job_id }) {
    return changed(() => ops().endJob(job_id), (j) => `Ended "${j.t}".`)
  },
  'workers.edit_draft'({ job_id, row, text }) {
    return changed(() => ops().editRow(job_id, row, text), (j) => `Changed the draft for ${j.review.rows[row][0]}.`)
  },
}

export const workersConfirm = {
  'workers.approve'({ job_id }) {
    return guard(() => {
      const j = ops().job(job_id)
      const r = j.review
      if (!r) throw new Error('Nothing is waiting on that job.')
      const k = r.rows.length
      return {
        title: `${r.b} ${k} ${k === 1 ? r.one : r.many}?`,
        lines: [...r.rows.map((x) => `${x[0]}: ${x[2]}`), r.tier === 'program' ? 'Saves to the program.' : 'Prototype: nothing leaves the app.'],
        action: r.b,
        apply() {
          const undo = ops().snapshot()
          const o = ops().approve(job_id)
          return { result: { job_id, [o.done]: o.count }, summary: `${o.done === 'approved' ? 'Approved' : 'Sent'} ${o.count} ${o.word} for "${o.title}".`, undo }
        },
      }
    })
  },
}
