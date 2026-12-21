import { db, shell } from './store.js'
import { write, confirm } from './actions.js'

/* Tools added for the gaps found in testing. Each one calls the same function as the matching button. */

const money = (n) => `$${Number(n).toFixed(2)}`
const nowLabel = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const contactShow = (id) => ({ page: 'crm', tab: 'contacts', id })
const workflowShow = (id) => ({ page: 'crm', tab: 'workflows', id })
const funnelShow = (id) => ({ page: 'crm', tab: 'funnels', id })
const packageShow = (item) => ({ page: 'services', tab: item.kind === 'membership' ? 'subs' : 'passes', id: item.id })
const posOps = () => shell().posOps
const crmOps = () => shell().crmOps
const bulkTagUpTo25 = write['contacts.bulk_tag']

function person(id) {
  const p = shell().person(id)
  if (!p) throw new Error(`No contact ${id}. Use contacts.search to find the contact_id.`)
  return p
}
function pkg(id) {
  const item = db().ITEMS.find((i) => i.id === id)
  if (!item) throw new Error(`No package ${id}. Use packages.list.`)
  return item
}
function workflow(id) {
  const w = (db().workflows || []).find((x) => x.id === id)
  if (!w) throw new Error(`No workflow ${id}. Use workflows.list.`)
  return w
}
function funnel(id) {
  const f = (db().funnels || []).find((x) => x.id === id)
  if (!f) throw new Error(`No funnel ${id}. Use funnels.list.`)
  return f
}
const canText = (p) => p.textOk && p.phone
const names = (ppl) => `${ppl.slice(0, 5).map((p) => p.name).join(', ')}${ppl.length > 5 ? ` and ${ppl.length - 5} more` : ''}`
const STAGES = ['New', 'In conversation', 'Booked', 'Came in', 'Joined']
const FUNNEL_TYPES = ['Form', 'Website connection', 'Offer link', 'Meta lead ads']

function chargeCard(p, amount, what) {
  const DB = db()
  const row = shell().txRow(DB.TODAY, p.id, what, '', shell().you().name, 'Front desk', amount, 0, 0, 0, 0, 'Card')
  DB.tx.unshift(row)
  const entry = ['Today', what, `Card ${p.card}`, money(amount)]
  entry._l = true
  p.tx.unshift(entry)
  return () => {
    DB.tx.splice(DB.tx.indexOf(row), 1)
    p.tx.splice(p.tx.indexOf(entry), 1)
  }
}

function sendText(p, body) {
  const m = { k: 'out', ch: 'Text', day: 'Today', t: nowLabel(), body, by: 'Milton' }
  p.thread.push(m)
  return () => p.thread.splice(p.thread.indexOf(m), 1)
}

export const moreWrite = {
  'promos.create'(input) {
    return write['payments.create_promo'](input)
  },

  'packages.update_draft'({ package_id, name, price, sessions, expires_days }) {
    const item = pkg(package_id)
    if (item.status !== 'Draft') throw new Error(`${item.name} is live, not a draft. To change its price use packages.change_price.`)
    const before = { ...item }
    if (name) item.name = name
    if (price != null) item.price = price
    if (sessions != null) item.size = sessions
    if (expires_days != null) item.expires = expires_days
    return {
      result: { package_id, status: 'Draft', name: item.name, price: item.price },
      summary: `Updated the draft ${item.name}`,
      show: packageShow(item),
      undo: () => Object.assign(item, before),
    }
  },

  'members.invite_to_app'({ contact_ids }) {
    const ppl = contact_ids.map(person)
    const missing = ppl.filter((p) => !canText(p))
    if (missing.length === ppl.length) throw new Error(`${names(missing)} cannot get texts, so no invite can be sent.`)
    const send = ppl.filter(canText)
    const run = () => {
      const undos = send.map((p) => {
        const was = p.appInvited
        p.appInvited = true
        const u = sendText(p, `Download the ${db().GYM?.name || 'gym'} app to book sessions and follow your program: {App link}`)
        return () => ((p.appInvited = was), u())
      })
      return {
        result: { invited: send.map((p) => p.id), skipped_no_text: missing.map((p) => p.id) },
        summary: `Invited ${send.length === 1 ? send[0].name : `${send.length} people`} to the app`,
        show: send.length === 1 ? { page: 'inbox', id: send[0].id } : { page: 'crm', tab: 'contacts', ids: send.map((p) => p.id) },
        undo: () => undos.forEach((u) => u()),
      }
    }
    if (send.length === 1) return run()
    return {
      needsConfirm: {
        title: `Invite ${send.length} people to the app?`,
        lines: [names(send), 'Each gets one text with the app link.', ...(missing.length ? [`Skipped, cannot get texts: ${names(missing)}`] : [])],
        action: 'Send invites',
        note: 'A card is on screen. Nothing has been sent yet. Tell the owner to tap Send invites.',
        apply: run,
      },
    }
  },

  'leads.update_stage'({ contact_id, stage }) {
    const p = person(contact_id)
    const custom = db().stages || []
    if (!STAGES.includes(stage) && !custom.includes(stage)) throw new Error(`No stage "${stage}". Stages are ${[...STAGES, ...custom].join(', ')}.`)
    const before = { stage: p.stage, custom: p.custom }
    shell().acts.pmoveto(`${p.id}|${stage}`)
    return {
      result: { contact_id, stage },
      summary: `Moved ${p.name} to ${stage}`,
      show: { page: 'crm', tab: 'leads', id: p.id },
      undo: () => Object.assign(p, before),
    }
  },

  'contacts.bulk_tag'(input) {
    if (input.contact_ids.length > 25) return { needsConfirm: { ...confirm['contacts.bulk_tag_many'](input), note: 'A card is on screen. Nothing has changed yet. Tell the owner to tap Add tag.' } }
    return bulkTagUpTo25(input)
  },

  'workflows.update_draft'({ workflow_id, name, description, trigger, steps }) {
    const w = workflow(workflow_id)
    if (w.status !== 'Draft') throw new Error(`${w.name} is ${w.status}, not a draft. Only drafts can be edited by Milton.`)
    const before = JSON.parse(JSON.stringify(w))
    if (name) w.name = name
    if (description) w.desc = description
    if (steps?.length || trigger) {
      /* Build the steps the same way the builder does, then move them onto this draft. */
      const tmp = shell().newWorkflow(w.name, w.desc, trigger || 'manual', steps || [])
      const list = db().workflows
      list.splice(list.indexOf(tmp), 1)
      if (steps?.length) w.steps = tmp.steps
      if (trigger) w.starts = tmp.starts
    }
    return {
      result: { workflow_id, status: 'Draft' },
      summary: `Updated the draft workflow ${w.name}`,
      show: workflowShow(w.id),
      undo: () => {
        Object.keys(w).forEach((k) => delete w[k])
        Object.assign(w, before)
      },
    }
  },

  'funnels.create_draft'({ name, type, title, thanks, questions }) {
    const f = {
      id: `f${Date.now()}`,
      name,
      type: type || 'Form',
      live: false,
      draft: true,
      last: 'No leads yet',
      opened: null,
      leads: 0,
      booked: 0,
      showed: 0,
      joined: 0,
      next: 'Milton texts the lead and books an intro class',
      title: title || name,
      thanks: thanks || 'Thanks. We will text you in a minute to find a time.',
      questions: (questions || []).map((q) => [q, 'Short answer', true]),
    }
    db().funnels.push(f)
    return {
      result: { funnel_id: f.id, status: 'Draft' },
      summary: `Saved the draft funnel ${name}`,
      show: funnelShow(f.id),
      undo: () => db().funnels.splice(db().funnels.indexOf(f), 1),
    }
  },

  'funnels.update_draft'({ funnel_id, name, title, thanks, questions }) {
    const f = funnel(funnel_id)
    if (f.live) throw new Error(`${f.name} is live. Only drafts can be edited by Milton.`)
    const before = JSON.parse(JSON.stringify(f))
    if (name) f.name = name
    if (title) f.title = title
    if (thanks) f.thanks = thanks
    if (questions) f.questions = questions.map((q) => [q, 'Short answer', true])
    return {
      result: { funnel_id, status: 'Draft' },
      summary: `Updated the draft funnel ${f.name}`,
      show: funnelShow(f.id),
      undo: () => Object.assign(f, before),
    }
  },
}

export const moreConfirm = {
  'memberships.pause'(input) {
    return confirm['payments.pause_membership'](input)
  },
  'memberships.resume'(input) {
    return confirm['payments.resume_membership'](input)
  },
  'memberships.cancel'(input) {
    return confirm['payments.cancel_membership'](input)
  },
  'contacts.merge_duplicates'({ dup_id, keep_id }) {
    const d = crmOps().dups().find((x) => x.dup_id === dup_id)
    if (!d || !d.keep || !d.drop) throw new Error(`No duplicate pair ${dup_id}. Use contacts.list_duplicates.`)
    const plan = confirm['contacts.merge']({ dup_id, keep_id })
    const keep = keep_id && keep_id === d.drop.id ? d.drop : d.keep
    const drop = keep === d.keep ? d.drop : d.keep
    const rec = (p) => [p.name, p.phone, p.email].filter(Boolean).join(' · ')
    return { ...plan, lines: [`Keep: ${rec(keep)}`, `Remove: ${rec(drop)}`, ...plan.lines] }
  },

  'payments.charge'({ contact_id, amount, description }) {
    const p = person(contact_id)
    if (!p.card) throw new Error(`${p.name} has no card on file. Send a payment link instead.`)
    const what = description || 'Charge'
    return {
      title: `Charge ${p.name} ${money(amount)}?`,
      lines: [`For: ${what}`, `Card on file: ${p.card}`],
      action: 'Charge',
      apply() {
        const undo = chargeCard(p, amount, what)
        return { result: { contact_id, charged: amount, card: p.card }, summary: `Charged ${p.name} ${money(amount)} for ${what}`, show: contactShow(p.id), undo }
      },
    }
  },

  'payments.send_payment_link'({ contact_id, items }) {
    const p = person(contact_id)
    if (!canText(p)) throw new Error(`${p.name} cannot get texts, so a payment link cannot be sent.`)
    const o = { cust: p.id, items: items.map((x) => ({ id: x.item_id, qty: x.qty || 1 })) }
    const q = posOps().quote(o)
    return {
      title: `Text ${p.name} a payment link for ${money(q.total)}?`,
      lines: [...q.lines.map((l) => `${l.qty} x ${l.name}, ${money(l.amount)}`), `To ${p.phone}. Nothing is charged until they pay.`],
      action: 'Send link',
      apply() {
        const r = posOps().sell(o, 'link')
        return { result: { contact_id, link_for: r.total, items: r.names }, summary: `Texted ${p.name} a payment link for ${money(r.total)}`, show: { page: 'payments', tab: 'overview' } }
      },
    }
  },

  'packages.change_price'({ package_id, price }) {
    const item = pkg(package_id)
    if (item.status === 'Archived') throw new Error(`${item.name} is archived.`)
    const old = item.price
    if (old === price) throw new Error(`${item.name} is already ${money(price)}.`)
    const per = item.per ? '/month' : ''
    return {
      title: `Change the price of ${item.name}?`,
      lines: [`Old price: ${money(old)}${per}`, `New price: ${money(price)}${per}`, item.per ? 'Current members keep their price until you change it on their record.' : 'Applies to new sales.'],
      action: 'Change price',
      apply() {
        item.price = price
        return { result: { package_id, old_price: old, price }, summary: `Changed ${item.name} from ${money(old)} to ${money(price)}`, show: packageShow(item), undo: () => (item.price = old) }
      },
    }
  },

  'packages.archive'({ package_id }) {
    const item = pkg(package_id)
    if (item.status === 'Archived') throw new Error(`${item.name} is already archived.`)
    const before = { status: item.status, online: item.online }
    return {
      title: `Archive ${item.name}?`,
      lines: ['It can no longer be bought. People who already have it keep it.'],
      action: 'Archive',
      apply() {
        Object.assign(item, { status: 'Archived', online: false })
        return { result: { package_id, status: 'Archived' }, summary: `Archived ${item.name}`, show: packageShow(item), undo: () => Object.assign(item, before) }
      },
    }
  },

  'inbox.send_broadcast'({ contact_ids, body }) {
    const ppl = contact_ids.map(person)
    const send = ppl.filter(canText)
    const skipped = ppl.filter((p) => !canText(p))
    if (!send.length) throw new Error('None of these people can get texts.')
    return {
      title: `Text ${send.length} ${send.length === 1 ? 'person' : 'people'}?`,
      lines: [`"${body}"`, `Goes to ${send.length}: ${names(send)}`, ...(skipped.length ? [`Skipped, cannot get texts: ${skipped.length}`] : [])],
  action: 'Send broadcast',
  say: `Nothing has been sent yet. The card texts ${send.length} ${send.length === 1 ? 'person' : 'people'}${skipped.length ? ` and skips ${skipped.length} who cannot get texts` : ''}. Tap Send broadcast to send it.`,
  apply() {
        const undos = send.map((p) => sendText(p, body))
        return { result: { sent: send.length, skipped: skipped.length }, summary: `Texted ${send.length} people`, show: { page: 'inbox' }, undo: () => undos.forEach((u) => u()) }
      },
    }
  },

  'workflows.delete'({ workflow_id }) {
    const w = workflow(workflow_id)
    if (w.status === 'Live')
      throw new Error(`${w.name} is live, so it can't be deleted until it is paused or archived. Ask the owner which they want; do not pause or archive it yourself.`)
    return {
      title: `Delete ${w.name}?`,
      lines: [`It is ${w.status}. It is removed for good and cannot run again.`],
      action: 'Delete',
      apply() {
        const list = db().workflows
        const at = list.indexOf(w)
        list.splice(at, 1)
        return { result: { workflow_id, deleted: true }, summary: `Deleted the workflow ${w.name}`, show: { page: 'crm', tab: 'workflows' }, undo: () => list.splice(at, 0, w) }
      },
    }
  },

  'funnels.publish'({ funnel_id }) {
    const f = funnel(funnel_id)
    if (f.live) throw new Error(`${f.name} is already live.`)
    if (f.type === 'Meta lead ads') throw new Error('Meta lead ads go live from Facebook once the account is connected on the Funnels screen.')
    return {
      title: `Publish ${f.name}?`,
      lines: [`${f.type}. New leads start arriving as soon as it is live.`, `Then: ${f.next}`],
      action: 'Publish',
      apply() {
        Object.assign(f, { live: true, draft: false })
        return { result: { funnel_id, status: 'Live' }, summary: `Published the funnel ${f.name}`, show: funnelShow(f.id), undo: () => Object.assign(f, { live: false, draft: true }) }
      },
    }
  },
}

export const moreRead = {
  'funnels.list'() {
    return (db().funnels || []).map((f) => ({ funnel_id: f.id, name: f.name, type: f.type, status: f.live ? 'Live' : 'Draft', leads: f.leads, booked: f.booked, joined: f.joined }))
  },
  'funnels.get'({ funnel_id }) {
    const f = funnel(funnel_id)
    return { funnel_id: f.id, name: f.name, type: f.type, status: f.live ? 'Live' : 'Draft', title: f.title, thanks: f.thanks, questions: (f.questions || []).map((q) => q[0]), then: f.next, opened: f.opened, leads: f.leads, booked: f.booked, showed: f.showed, joined: f.joined }
  },
}

export { FUNNEL_TYPES, STAGES }
