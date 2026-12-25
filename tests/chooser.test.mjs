import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"
import { contrast, render } from "../scripts/chooser.mjs"

const root = new URL("../", import.meta.url), three = () => JSON.parse(readFileSync(new URL("example/three.json", root), "utf8"))

test("the example page is what the script makes from the example file", () => {
  assert.equal(readFileSync(new URL("example/site/index.html", root), "utf8"), render(three()))
})
test("every picture, font and page the example names exists", () => {
  for (const v of three().versions) for (const p of [v.picture, v.font.file, ...v.links.map((l) => l.href.split("#")[0])]) assert.ok(existsSync(new URL(`example/site/${p}`, root)), p)
})
test("text is escaped and CSS cannot be broken out of", () => {
  const t = three(); t.versions[0].idea = '<script>alert("x")</script>'; assert.ok(!render(t).includes("<script>"))
  const u = three(); u.versions[0].font.family = 'x"}body{display:none'; assert.throws(() => render(u), /not allowed/)
})
test("two versions, faint text and missing links are refused", () => {
  const t = three(); t.versions.pop(); assert.throws(() => render(t), /exactly three/)
  const u = three(); u.versions[0].ink = "#c0c8cc"; assert.throws(() => render(u), /too faint/)
  const v = three(); v.versions[1].links = []; assert.throws(() => render(v), /no links/)
  assert.equal(Math.round(contrast("#000000", "#ffffff")), 21)
})
test("the skill points only at files it ships", () => {
  for (const f of ["SKILL.md", "README.md", "references/critique.md", "references/showcase.md"]) for (const [, p] of readFileSync(new URL(f, root), "utf8").matchAll(/`((?:references|scripts|example|assets)\/[\w./-]+)`/g)) assert.ok(existsSync(new URL(p, root)), `${f}: ${p}`)
})
