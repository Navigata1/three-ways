import assert from "node:assert/strict"
import test from "node:test"
globalThis.matchMedia = () => ({ matches: false })
const { START, createStore, reduce, waiting, wondering } = await import("./desk.js")
test("telling an owner counts once", () => {
  const next = reduce(START, { type: "tell", id: "ines" })
  assert.equal(waiting(next).length, 7); assert.equal(waiting(START).length, 8)
  assert.equal(reduce(next, { type: "tell", id: "ines" }), next); assert.equal(reduce(START, { type: "tell", id: "nobody" }), START)
})
test("undo steps back, through a reset too", () => {
  const store = createStore(() => {}); store.act({ type: "tell", id: "ines" }); store.act({ type: "tell", id: "tom" }); store.act({ type: "reset" })
  assert.equal(waiting(store.state).length, 8); store.undo(); assert.equal(waiting(store.state).length, 6); store.undo(); assert.equal(waiting(store.state).length, 7)
  store.undo(); store.undo(); assert.equal(waiting(store.state).length, 8); assert.equal(store.canUndo, false)
})
test("the sentence agrees with the count", () => {
  assert.equal(wondering(START), "Eight owners are wondering.")
  const all = START.jobs.reduce((s, j) => reduce(s, { type: "tell", id: j.id }), START), one = START.jobs.slice(1).reduce((s, j) => reduce(s, { type: "tell", id: j.id }), START)
  assert.equal(wondering(all), "Nobody is wondering."); assert.equal(wondering(one), "One owner is wondering.")
})
