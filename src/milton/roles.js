/*
 * Role profiles from the Team card (public/legacy/team.js ACCESS). Shared by the server, which hides
 * tools a role cannot use, and the browser, which checks every call again and scopes a Coach to
 * their own clients and classes.
 *
 * Admin: everything.
 * Manager: everything a Coach can, for all clients. Never gym settings or full financial reports.
 *   Refunds and price changes (prices, promos, discounts) are off unless an Admin turns them on.
 * Coach: their own clients and classes. No billing, prices, promos or discounts.
 */

export const NEEDS_ADMIN = 'That needs an admin.'

/* The team member each role signs in as in the prototype. */
export const ROLE_MEMBER = { Admin: 'mj', Manager: 'rc', Coach: 'tl' }

const COACH_BLOCKED =
  /^(payments\.|pos\.|packages\.|memberships\.|promos\.|reports\.revenue$|schedule\.take_payment$|schedule\.renew_package$|households\.move_credits$|templates\.|leads\.|funnels\.|workflows\.|setup\.skip_step$|contacts\.(import|merge|merge_duplicates|bulk_tag|bulk_tag_many|list_duplicates)$|inbox\.send_broadcast$)/
const MANAGER_BLOCKED = /^(reports\.revenue$|setup\.skip_step$|templates\.approve$)/
const REFUND_TOOLS = /^payments\.refund$/
const PRICE_TOOLS = /^(packages\.change_price$|promos\.create$|payments\.create_promo$)/

/* managerCan: { refund, prices } from the Admin's switches on the Team card. */
export function allowedFor(role, name, managerCan = {}) {
  if (role === 'Admin' || !role) return true
  if (role === 'Coach') return !COACH_BLOCKED.test(name)
  if (role === 'Manager') {
    if (MANAGER_BLOCKED.test(name)) return false
    if (REFUND_TOOLS.test(name)) return !!managerCan.refund
    if (PRICE_TOOLS.test(name)) return !!managerCan.prices
    return true
  }
  return false
}

/* Every contact a tool call names, so a Coach can be held to their own clients. */
export function contactsNamed(input) {
  const i = input || {}
  return [i.contact_id, i.client_id, ...(Array.isArray(i.contact_ids) ? i.contact_ids : [])].filter(Boolean)
}
