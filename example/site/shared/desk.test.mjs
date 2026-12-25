import assert from "node:assert/strict"
import test from "node:test"
globalThis.matchMedia = () => ({ matches: false })
const { START, changed, createStore, reduce, waiting, wondering } = await import("./desk.js")
const tell = (state, ...ids) => ids.reduce((s, id) => reduce(s, { type: "tell", id }), state)
test("telling an owner counts once", () => {
  const next = tell(START, "ines")
  assert.equal(waiting(START).length, 5); assert.equal(waiting(next).length, 4); assert.equal(changed(START), false); assert.equal(changed(next), true)
  assert.equal(tell(next, "ines"), next); assert.equal(tell(START, "nobody"), START); assert.equal(tell(START, "ruth"), START)
})
test("undo steps back, through a reset too", () => {
  const store = createStore(() => {}); store.act({ type: "tell", id: "ines" }); store.act({ type: "tell", id: "tom" }); store.act({ type: "reset" })
  assert.equal(waiting(store.state).length, 5); store.undo(); assert.equal(waiting(store.state).length, 3); store.undo(); assert.equal(waiting(store.state).length, 4)
  store.undo(); store.undo(); assert.equal(waiting(store.state).length, 5); assert.equal(store.canUndo, false); assert.equal(store.act({ type: "reset" }), false)
})
test("the sentence agrees with the count", () => {
  assert.equal(wondering(START), "Five owners are wondering.")
  assert.equal(wondering(tell(START, "ines", "omar", "kofi", "mei")), "One owner is wondering."); assert.equal(wondering(tell(START, "ines", "omar", "kofi", "mei", "tom")), "Nobody is wondering.")
})
