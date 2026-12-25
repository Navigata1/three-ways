/** Fettle's sample repair desk: one set of data and rules for all three versions. Pure except for createStore. Every bike is ready; five of the eight owners have not heard yet. */
export const START = Object.freeze({
  jobs: [
    ["ines", "Ines", "blue tourer", "New chain is on. Ready to ride."], ["omar", "Omar", "cargo bike", "New brake pads are in. Ready."],
    ["june", "June", "red fixie", "Wheel is straight again. Ready."], ["pavel", "Pavel", "gravel bike", "The new hanger is on. Ready."],
    ["ruth", "Ruth", "folding bike", "Hub is serviced. Ready to ride."], ["kofi", "Kofi", "steel racer", "New headset is in. Ready."],
    ["mei", "Mei", "kids' bike", "Training wheels are off. Ready!"], ["tom", "Tom", "old roadster", "New tire is on. Ready to ride."],
  ].map(([id, owner, bike, news]) => Object.freeze({ id, owner, bike, news, told: ["june", "pavel", "ruth"].includes(id) })),
})
/** Returns the same object when nothing changed. */
export function reduce(state, action) {
  if (action.type === "reset") return START
  if (action.type !== "tell") return state
  const job = state.jobs.find((j) => j.id === action.id)
  return !job || job.told ? state : { jobs: state.jobs.map((j) => (j === job ? { ...j, told: true } : j)) }
}
export const waiting = (state) => state.jobs.filter((j) => !j.told)
const WORDS = ["Nobody", "One owner", "Two owners", "Three owners", "Four owners", "Five owners", "Six owners", "Seven owners", "Eight owners"]
export const wondering = (state) => { const n = waiting(state).length; return `${WORDS[n]} ${n > 1 ? "are" : "is"} wondering.` }

const KEY = "fettle:three-ways:v2"
function saved() { try { const ids = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(ids) ? ids.reduce((s, id) => reduce(s, { type: "tell", id }), START) : START } catch { return START } }
/** True when somebody has been told since the start of the day, so that starting over would change something. */
export const changed = (state) => state.jobs.some((j, i) => j.told !== START.jobs[i].told)
/** `listen(state, how)` runs at once and after every change; `how` is the action, or `{type:"start"}`. */
export function createStore(listen) {
  let state = saved(); const past = []
  const put = (next, how) => { state = next; try { localStorage.setItem(KEY, JSON.stringify(state.jobs.filter((j) => j.told).map((j) => j.id))) } catch { /* kept in memory */ } listen(state, how) }
  listen(state, { type: "start" })
  return {
    get state() { return state }, get canUndo() { return past.length > 0 },
    act(action) { const next = reduce(state, action); if (next === state) return false; past.push(state); put(next, action); return true },
    undo() { const last = past.pop(); if (last) put(last, { type: "undo" }) },
  }
}
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t
export const settle = (t) => 1 - (1 - clamp(t)) ** 4, inOut = (t) => { t = clamp(t); return t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 }
/** The three buttons under every desk, and the line that says what just happened. */
export function wireFoot(root, store) {
  const undo = root.querySelector("[data-undo]"), reset = root.querySelector("[data-reset]")
  undo.onclick = () => store().undo(); reset.onclick = () => store().act({ type: "reset" })
  return (state) => { undo.setAttribute("aria-disabled", String(!store()?.canUndo)); reset.setAttribute("aria-disabled", String(!changed(state))) }
}
