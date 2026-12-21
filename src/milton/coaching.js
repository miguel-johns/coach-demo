/*
 * Coaching tool bodies. Program changes go through M.wbOps (workouts.js), the same saves the
 * Workout Builder's buttons make. Permissions are checked here on every call:
 * owner (Admin) and Manager can program for anyone; a Coach only for their own clients and classes;
 * only the owner approves templates and the programming note.
 */

const M = () => window.M
const DB = () => window.DB
const ops = () => {
  if (!window.M?.wbOps) throw new Error('The Workout Builder is still loading. Try again in a moment.')
  return window.M.wbOps
}

export const uploads = []
export function addUpload(name, text) {
  const id = `up_${Date.now().toString(36)}`
  uploads.unshift({ id, name: name || 'Pasted text', text: String(text || '').slice(0, 60000), on: new Date().toISOString().slice(0, 10), imported: false })
  return id
}

const me = () => M().you()
const isOwner = () => me().role === 'Admin'
const isCoach = () => me().role === 'Coach'
const today = () => DB().TODAY
const addDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

function client(id) {
  const p = M().person(id)
  if (!p) throw new Error(`No contact with id "${id}". Use clients.list_mine.`)
  return p
}
function mayCoach(pid) {
  if (!isCoach()) return true
  const p = M().person(pid)
  return !!p && p.coach === me().name
}
export function mustCoach(pid) {
  if (!mayCoach(pid)) {
    const p = M().person(pid)
    throw new Error(
      `Refused: ${p ? p.name : pid} is coached by ${p?.coach || 'another coach'}, not ${me().name}. Coaches see only their own clients, so that needs an admin. Tell the coach exactly that.`,
    )
  }
}
function mayProgram(p) {
  if (!isCoach()) return true
  const pid = p.type === 'person' ? p.assigned[0] || p.forPid : null
  return pid ? mayCoach(pid) : p.coach === me().name
}
export function mustProgram(id) {
  const p = ops().raw(id)
  if (!mayProgram(p)) throw new Error(`Refused: "${p.name}" belongs to ${p.coach}'s client. That needs an admin.`)
  return p
}
function clientsFor() {
  return DB().CP.clients().filter((p) => mayCoach(p.id))
}
const show = (id) => ({ page: 'workouts', id })

function exBrief(x) {
  if (!x) return null
  return { exercise_id: x.id, name: x.name, pattern: x.pattern, muscles: [x.primary, x.secondary].filter(Boolean).join(', '), equipment: x.equip, unit: x.unit, level: x.level, caution: x.caution || null }
}

function window_(from, to) {
  const t = to || today()
  return { from: from || addDays(t, -90), to: t }
}

export const coachRead = {
  'clients.list_mine'({ query }) {
    const q = (query || '').toLowerCase()
    const list = clientsFor()
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .map((p) => {
        const c = DB().CP.get(p.id)
        const cur = c && c.programs ? DB().CP.progOn(c, today()) : null
        return { client_id: p.id, name: p.name, coach: p.coach || null, current_program: cur ? cur.name : null, goal: c?.goals?.coach || c?.goals?.client || null }
      })
    return { you: { name: me().name, role: me().role }, scope: isCoach() ? 'Your clients only' : 'All clients', clients: list }
  },

  'clients.get_profile'({ client_id }) {
    const p = client(client_id)
    mustCoach(client_id)
    const c = DB().CP.get(client_id)
    if (!c) return { client_id, name: p.name, note: 'No training profile yet.' }
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return {
      client_id,
      name: p.name,
      age: c.age || null,
      coach: p.coach || null,
      goals: c.goals,
      health: c.health,
      intake: c.intake || null,
      notes: (c.notes || []).map((n) => ({ by: n.by, on: n.iso, text: n.text, pinned: !!n.pinned })),
      sessions_booked: (c.booked || []).map((b) => ({ day: days[b.dow], coach: b.coach })),
      solo_days: (c.solo || []).map((d) => days[d]),
    }
  },

  'clients.get_training_history'({ client_id }) {
    const p = client(client_id)
    mustCoach(client_id)
    const c = DB().CP.get(client_id)
    if (!c) return { client_id, name: p.name, programs: [], results: [], note: 'No training history yet.' }
    const recent = DB().CP.slots(c).filter((s) => s.iso <= today() && s.iso >= addDays(today(), -28))
    return {
      client_id,
      name: p.name,
      programs: (c.programs || []).map((g) => ({
        name: g.name,
        start: g.start,
        end: g.end,
        focus: g.focus,
        why_changed: g.why || null,
        workouts: Object.entries(g.workouts || {}).map(([k, w]) => ({ workout: k, name: w.name, exercises: (w.ex || []).map((e) => `${e[0]} ${e[1]}${e[2] ? ' @ ' + e[2] : ''}`) })),
      })),
      results: (c.results || []).map((r) => ({ measure: r.label, detail: r.sub, unit: r.unit, better: r.better, points: (r.pts || []).map(([d, v]) => ({ on: d, value: v })) })),
      last_4_weeks: recent.map((s) => ({ on: s.iso, workout: s.wname || s.workout || null, status: s.status, reason: s.reason || null })),
    }
  },

  'exercises.search'({ query, names, pattern, equipment, limit = 15 }) {
    const lib = ops().library()
    if (Array.isArray(names) && names.length) {
      const brief = (x) => {
        const l = ops().ladder(x.id)
        return { ...exBrief(x), easier: l.easier.slice(0, 2).map((y) => `${y.id} ${y.name}`), harder: l.harder.slice(0, 2).map((y) => `${y.id} ${y.name}`) }
      }
      const matches = names.slice(0, 60).map((raw) => {
        const n = String(raw).toLowerCase().trim()
        const exact = lib.find((x) => x.name.toLowerCase() === n || x.id.toLowerCase() === n || String(x.aliases).toLowerCase().split(/\s*[,;]\s*/).includes(n))
        if (exact) return { asked: raw, match: brief(exact) }
        const close = lib.filter((x) => x.name.toLowerCase().includes(n) || String(x.aliases).toLowerCase().includes(n)).slice(0, 3)
        return { asked: raw, match: null, closest: close.map(brief) }
      })
      return { matched: matches.filter((m) => m.match).length, not_matched: matches.filter((m) => !m.match).map((m) => m.asked), results: matches }
    }
    const q = (query || '').toLowerCase().trim()
    const hit = (x) =>
      (!q || x.name.toLowerCase().includes(q) || String(x.aliases).toLowerCase().includes(q) || x.id.toLowerCase() === q || String(x.primary).toLowerCase().includes(q)) &&
      (!pattern || String(x.pattern).toLowerCase().includes(pattern.toLowerCase())) &&
      (!equipment || String(x.equip).toLowerCase().includes(equipment.toLowerCase()))
    const found = lib.filter(hit)
    found.sort((a, b) => (a.name.toLowerCase().startsWith(q) ? 0 : 1) - (b.name.toLowerCase().startsWith(q) ? 0 : 1))
    return {
      total: found.length,
      exercises: found.slice(0, limit).map((x) => {
        const l = ops().ladder(x.id)
        return { ...exBrief(x), easier: l.easier.slice(0, 3).map((y) => `${y.id} ${y.name}`), harder: l.harder.slice(0, 3).map((y) => `${y.id} ${y.name}`), swaps: l.swaps.slice(0, 3).map((y) => `${y.id} ${y.name}`) }
      }),
    }
  },

  'programs.list'({ client_id, status }) {
    let list = ops().list()
    if (client_id) list = list.filter((p) => p.client_ids.includes(client_id) || p.intended_for === client_id)
    if (status) list = list.filter((p) => p.status === status)
    if (isCoach()) list = list.filter((p) => mayProgram(ops().raw(p.program_id)))
    return { programs: list, classes: ops().classes() }
  },

  'programs.get'({ program_id }) {
    const p = ops().raw(program_id)
    if (!mayProgram(p)) throw new Error(`"${p.name}" belongs to ${p.coach}.`)
    return ops().get(program_id)
  },

  'programs.list_templates'() {
    const all = ops().templates()
    const gym = all.filter((t) => t.source !== 'Milton Standard')
    const note = ops().note()
    return {
      gym_templates: gym,
      milton_standard: all.filter((t) => t.source === 'Milton Standard'),
      use: gym.some((t) => t.status === 'approved') ? "Start from the gym's approved templates." : 'The gym has no approved templates yet. Use the Milton Standard templates.',
      programming_note: note.status === 'approved' ? note.text : null,
      note_waiting_for_approval: note.status === 'draft',
    }
  },

  'reports.client_progress'({ client_id, from, to }) {
    const p = client(client_id)
    mustCoach(client_id)
    const w = window_(from, to)
    const c = DB().CP.get(client_id)
    const results = (c?.results || []).map((r) => {
      const pts = r.pts.filter(([d]) => d >= w.from && d <= w.to)
      return {
        measure: r.label,
        unit: r.unit,
        better: r.better,
        logged: pts.length,
        first: pts[0] ? { on: pts[0][0], value: pts[0][1] } : null,
        last: pts.length ? { on: pts[pts.length - 1][0], value: pts[pts.length - 1][1] } : null,
        change: pts.length > 1 ? pts[pts.length - 1][1] - pts[0][1] : null,
      }
    })
    return { client_id, name: p.name, window: w, results, note: results.some((r) => r.logged) ? null : 'Nothing logged in this window.' }
  },

  'reports.adherence'({ client_id, from, to }) {
    const p = client(client_id)
    mustCoach(client_id)
    const w = window_(from, to > today() ? today() : to)
    const c = DB().CP.get(client_id)
    if (!c) return { client_id, name: p.name, window: w, note: 'No training plan to measure against.' }
    const s = DB().CP.slots(c).filter((x) => x.iso >= w.from && x.iso <= w.to && x.status !== 'planned')
    const n = (k) => s.filter((x) => x.status === k).length
    const done = n('done')
    return {
      client_id,
      name: p.name,
      window: w,
      planned: s.length,
      done,
      late_cancel: n('late_cancel'),
      missed: n('missed'),
      rate: s.length ? Math.round((done / s.length) * 100) + '%' : null,
      misses: s.filter((x) => x.status === 'missed' || x.status === 'late_cancel').map((x) => ({ on: x.iso, status: x.status, reason: x.reason || null })),
    }
  },
}

function writeOut(restore, id, summary, result) {
  return { result: { program_id: id, ...result, ...ops().counts(id) }, summary, show: show(id), undo: restore }
}

function liveGuard(p, title, save) {
  if (p.status !== 'live' || p.archived) return save()
  const who = p.type === 'person' ? p.assigned.map((id) => M().person(id)?.name).filter(Boolean).join(', ') : 'the class'
  return {
    needsConfirm: {
      title: `"${p.name}" is live for ${who || 'its client'}. ${title} They see it on their next workout.`,
      action: 'Save change',
      apply: () => {
        const out = save()
        return { summary: out.summary, show: out.show, undo: out.undo }
      },
    },
  }
}
const pidsOf = (p) => (p.type === 'person' ? [...p.assigned, p.forPid].filter(Boolean) : [])

export const coachWrite = {
  'exercises.create'(o) {
    const restore = ops().capture([])
    const before = DB().EX.length
    const d = ops().createExercise(o)
    return {
      result: { exercise_id: d.xid, name: d.name, status: 'Needs review' },
      summary: `Added ${d.name} to the Exercise Library (Needs review)`,
      show: { page: 'library' },
      undo: () => {
        DB().EX.length = before
        restore()
      },
    }
  },

  'programs.create_draft'(o) {
    if (o.client_id) {
      client(o.client_id)
      mustCoach(o.client_id)
    }
    const restore = ops().capture([])
    const p = ops().createDraft({ ...o, coach: o.client_id ? M().person(o.client_id).coach || me().name : me().name })
    const who = o.client_id ? ` for ${M().person(o.client_id).name}` : o.class_id ? ` for ${o.class_id}` : ''
    return writeOut(restore, p.id, `Created draft "${p.name}"${who} (${p.weeks.length} weeks, not assigned)`, {
      status: 'draft',
      assigned_to: null,
      next: 'Write the weeks with programs.save_program. A long program can be saved in parts with week_numbers (for example 1-4, then 5-8, then 9-12). It stays Incomplete until every requested week is saved.',
    })
  },

  'programs.save_program'(o) {
    const p = mustProgram(o.program_id)
    const nums = o.week_numbers?.length ? o.week_numbers : null
    const which = nums ? `week${nums.length === 1 ? '' : 's'} ${[...nums].sort((a, b) => a - b).join(', ')}` : null
    return liveGuard(p, nums ? `Replace ${which} of it?` : `Replace every week of it?`, () => {
      const restore = ops().capture(pidsOf(p))
      try {
        ops().saveProgram(o)
      } catch (e) {
        restore()
        throw e
      }
      const c = ops().counts(p.id)
      const missing = c.weeks_without_workouts
      return writeOut(restore, p.id, nums ? `Saved ${which} of ${p.name}` : `Saved ${c.weeks} weeks of ${p.name}`, {
        ...(nums && { weeks_replaced: nums }),
        ...(c.weeks_saved < c.weeks_requested && {
          incomplete: `${c.weeks_saved} of ${c.weeks_requested} weeks are saved. Still missing: weeks ${missing.join(', ')}. Save them with programs.save_program and week_numbers before assigning.`,
        }),
        workouts_per_week: c.workouts_per_week,
        working_sets_per_week: c.working_sets_per_week,
        weeks_without_workouts: c.weeks_without_workouts,
      })
    })
  },

  'programs.save_workout'(o) {
    const p = mustProgram(o.program_id)
    return liveGuard(p, `Change workout ${o.slot} in week ${o.week}?`, () => {
      const restore = ops().capture(pidsOf(p))
      const r = ops().saveWorkout(o)
      return writeOut(restore, p.id, `Replaced workout ${r.slot} in week ${r.week} of ${p.name} with "${r.workout.name}"`, { week: r.week, slot: r.slot, workout: r.workout.name })
    })
  },

  'programs.add_workout'(o) {
    const p = mustProgram(o.program_id)
    return liveGuard(p, `Add "${o.workout.name}" to week ${o.week}?`, () => {
      const restore = ops().capture(pidsOf(p))
      const r = ops().addWorkout(o)
      return writeOut(restore, p.id, `Added "${r.workout.name}" to week ${r.week} of ${p.name}`, { week: r.week, slot: r.slot, workout: r.workout.name })
    })
  },

  'programs.copy_week'(o) {
    const p = mustProgram(o.program_id)
    const restore = ops().capture(pidsOf(p))
    ops().copyWeek(o)
    return writeOut(restore, p.id, `Copied week ${o.from_week} to week ${o.to_weeks.join(', ')} of ${p.name}`, { weeks: p.weeks.length })
  },

  'programs.set_options'(o) {
    const p = mustProgram(o.program_id)
    const restore = ops().capture(pidsOf(p))
    const r = ops().setOptions(o)
    return writeOut(restore, p.id, `Set options for ${r.exercise} in ${p.name} (${r.changed} places)`, { changed: r.changed })
  },

  'programs.save_template'(o) {
    const p = mustProgram(o.program_id)
    const restore = ops().capture([])
    const t = ops().saveTemplate(o)
    return { result: { template_id: t.id, name: t.name }, summary: `Saved "${t.name}" as a gym template`, show: { page: 'workouts', tab: 'templates' }, undo: restore }
  },

  'templates.import'({ upload_id }) {
    if (isCoach()) throw new Error('Only the owner or a manager can import templates.')
    const up = uploads.find((u) => u.id === upload_id)
    if (!up) throw new Error(`No upload with id "${upload_id}". Ask the owner to upload it in Customize Milton.`)
    const restore = ops().capture([])
    const r = ops().importUpload(up.text, up.name)
    if (!r.templates.length) {
      restore()
      throw new Error(`No workouts found in ${up.name}. Each workout needs a heading line, then exercises like "Goblet squat 3x10".`)
    }
    up.imported = true
    return {
      result: {
        templates: r.templates.map((t) => ({ template_id: t.id, name: t.name, workouts: t.workouts.map((w) => w.name), status: 'needs_approval' })),
        programming_note: r.note ? 'Draft created. It needs the owner\u2019s approval.' : null,
      },
      summary: `Imported ${r.templates.length} template${r.templates.length === 1 ? '' : 's'} from ${up.name} (needs approval)`,
      show: { page: 'customize' },
      undo: () => {
        up.imported = false
        restore()
      },
    }
  },
}

export const coachConfirm = {
  'programs.assign'(o) {
    const p = mustProgram(o.program_id)
    const cid = o.client_id || (p.type === 'person' ? p.forPid : null)
    const kid = o.class_id || (p.type === 'class' ? p.forClass : null)
    if (p.type === 'person') {
      if (!cid) throw new Error('Pass the client_id to assign this program to.')
      client(cid)
      mustCoach(cid)
    } else if (!kid) throw new Error('Pass the class_id to assign this program to.')
    const who = cid ? M().person(cid).name : (ops().classes().find((c) => c.class_id === kid) || {}).name || kid
    const gap = ops().counts(p.id).weeks_without_workouts
    if (gap.length) throw new Error(`Week ${gap.join(', ')} of "${p.name}" has no workouts. Write every week before assigning.`)
    if (o.start && o.start < today()) throw new Error(`${o.start} is in the past. Propose today (${today()}) or a later date.`)
    const start = o.start || null
    return {
      title: `Assign "${p.name}" to ${who}? It goes live${start ? ` on ${start}` : ' next Monday'} and shows on their Coaching card.`,
      action: 'Assign',
      apply: () => {
        const restore = ops().capture([cid].filter(Boolean))
        ops().assign({ program_id: p.id, client_id: cid, class_id: kid, start })
        return { summary: `Assigned "${p.name}" to ${who}`, show: show(p.id), undo: restore }
      },
    }
  },

  'programs.unassign'({ program_id }) {
    const p = mustProgram(program_id)
    if (p.status !== 'live') throw new Error(`"${p.name}" is not assigned.`)
    const who = p.type === 'person' ? p.assigned.map((id) => M().person(id)?.name).join(', ') : `${p.classes.length} class${p.classes.length === 1 ? '' : 'es'}`
    return {
      title: `Unassign "${p.name}" from ${who}? It stops showing on their Coaching card and goes back to Draft.`,
      action: 'Unassign',
      apply: () => {
        const restore = ops().capture(pidsOf(p))
        ops().unassign({ program_id })
        return { summary: `Unassigned "${p.name}" from ${who}`, show: show(p.id), undo: restore }
      },
    }
  },

  'programs.archive'({ program_id }) {
    const p = mustProgram(program_id)
    return {
      title: `Archive "${p.name}"?${p.status === 'live' ? ' It is live, so it also comes off its client or class.' : ''} You can restore it later.`,
      action: 'Archive',
      apply: () => {
        const restore = ops().capture(pidsOf(p))
        ops().archive({ program_id })
        return { summary: `Archived "${p.name}"`, show: { page: 'workouts' }, undo: restore }
      },
    }
  },

  'templates.approve'({ template_ids = [], note }) {
    if (!isOwner()) throw new Error(`Only the owner can approve templates. ${me().name} is a ${me().role}.`)
    const names = template_ids.map((id) => ops().templates().find((t) => t.template_id === id)?.name || id)
    if (!names.length && !note) throw new Error('Pass template_ids, note: true, or both.')
    return {
      title: `Approve ${[names.length ? names.map((n) => `"${n}"`).join(', ') : null, note ? 'the programming note' : null].filter(Boolean).join(' and ')}? Milton will build programs from ${names.length + (note ? 1 : 0) > 1 ? 'them' : 'it'}.`,
      action: 'Approve',
      apply: () => {
        if (!isOwner()) throw new Error('Only the owner can approve.')
        const restore = ops().capture([])
        ops().approve({ template_ids, note: !!note })
        return { summary: `Approved ${[...names, note ? 'programming note' : null].filter(Boolean).join(', ')}`, show: { page: 'customize' }, undo: restore }
      },
    }
  },
}
