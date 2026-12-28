/*
 * How much of Milton is on screen: just the bubble ("closed"), the small pop-up above it ("peek"),
 * or the full side panel ("open").
 */
const subs = new Set()
let mode = 'peek'

export const getMode = () => mode

export function setMode(next) {
  if (next === mode) return
  mode = next
  subs.forEach((f) => f())
}

export function subscribeMode(f) {
  subs.add(f)
  return () => subs.delete(f)
}
