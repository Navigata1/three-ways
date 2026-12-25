#!/usr/bin/env node
/**
 * Looks at running pages the way a visitor would and reports what is measurably wrong.
 *   node check.mjs http://localhost:4173 --pages /,/one/,/two/,/three/ [--out shots] [--skip-film]
 * For each page: four window sizes, a notch, the opening filmed frame by frame, reduced motion, no WebGL.
 * Exits 1 when it finds a problem. Needs Playwright, from this project or installed globally.
 */
import { execSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"

const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1] }
const base = args[0]
if (!base || base.startsWith("--")) { console.error("Usage: node check.mjs <base-url> --pages /,/one/ [--out shots] [--skip-film]"); process.exit(2) }
const pages = (flag("--pages") ?? "/").split(",").filter(Boolean), out = resolve(flag("--out") ?? "shots"), film = !args.includes("--skip-film")

function playwright() {
  const tries = [() => createRequire(join(process.cwd(), "x.js"))("playwright"), () => createRequire(join(process.cwd(), "x.js"))("@playwright/test"), () => createRequire(join(execSync("npm root -g", { encoding: "utf8" }).trim(), "x.js"))("playwright")]
  for (const t of tries) try { return t() } catch { /* try the next place */ }
  console.error("Playwright was not found. Run: npm i -D playwright, then: npx playwright install chromium"); process.exit(2)
}
const SIZES = [["desktop", 1440, 900], ["tablet", 820, 1180], ["phone", 390, 844], ["phone-sideways", 844, 390]]
const FRAMES = [0, 200, 500, 900, 1400, 2000, 3000]
const problems = [], say = (page, size, text) => { const line = `${page}  [${size}]  ${text}`; if (!problems.includes(line)) problems.push(line) }

/** Runs in the page. */
function measure(touch) {
  const seen = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && +s.opacity > .05 && !el.closest("[aria-hidden=true],[inert]") }
  const name = (el) => `<${el.tagName.toLowerCase()}> "${(el.innerText || el.getAttribute("aria-label") || el.id || "").trim().replace(/\s+/g, " ").slice(0, 40)}"`, found = []
  const over = document.documentElement.scrollWidth - innerWidth; if (over > 1) found.push(`scrolls sideways by ${over}px`)
  const h1 = [...document.querySelectorAll("h1")].filter(seen).length; if (h1 !== 1) found.push(`${h1} visible h1 headings, expected 1`)
  const small = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) { const el = walk.currentNode.parentElement; if (walk.currentNode.data.trim() && seen(el) && parseFloat(getComputedStyle(el).fontSize) < 12) small.add(el) }
  for (const el of [...small].slice(0, 5)) found.push(`text under 12px: ${name(el)}`)
  for (const el of document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,[role=button]")) {
    if (!seen(el)) continue
    if (!(el.innerText || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.labels?.length || el.title || el.querySelector("img[alt]:not([alt=''])"))) found.push(`control without a name: <${el.tagName.toLowerCase()}>`)
    const r = el.getBoundingClientRect(), inline = getComputedStyle(el).display === "inline"
    if (touch && !inline && (r.height < 43.5 || r.width < 24)) found.push(`tap target ${Math.round(r.width)}x${Math.round(r.height)}: ${name(el)}`)
    el.scrollIntoView({ block: "center", behavior: "instant" }); const q = el.getBoundingClientRect(), top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)
    if (top && !inline && !el.contains(top) && !top.contains(el) && ![...(el.labels ?? [])].some((l) => l.contains(top))) found.push(`covered by <${top.tagName.toLowerCase()}>: ${name(el)}`)
    if (r.right < 1 || r.left > innerWidth - 1) found.push(`control outside the window: ${name(el)}`)
  }
  return found
}

/** Runs in the page, held sideways on a phone with a notch: words closer to the edge than the notch is deep. */
function covered(deep) {
  const found = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange()
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement; if (!walk.currentNode.data.trim() || el.closest("[aria-hidden=true],[inert]") || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue
    range.selectNodeContents(walk.currentNode); if ([...range.getClientRects()].some((r) => r.width > 1 && r.bottom + scrollY > 0 && r.right > 0 && r.left < innerWidth && (r.left < deep || r.right > innerWidth - deep))) found.add(`words under a phone's notch: "${el.textContent.trim().replace(/\s+/g, " ").slice(0, 40)}"`)
  }
  return [...found].slice(0, 5)
}

const { chromium } = playwright(), browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
mkdirSync(out, { recursive: true })
const slug = (p) => p.replace(/^\/|\/$/g, "").replace(/\W+/g, "-") || "home", links = new Set()

async function open(path, size, options = {}, prepare = null, at = size[0]) {
  const [label, width, height] = size, ctx = await browser.newContext({ viewport: { width, height }, hasTouch: label.startsWith("phone"), ...options }), page = await ctx.newPage()
  if (prepare) await page.addInitScript(prepare)
  page.on("pageerror", (e) => say(path, at, `script error: ${e.message.split("\n")[0]}`))
  page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) say(path, at, `console error: ${m.text().split("\n")[0].slice(0, 160)}`) })
  page.on("requestfailed", (r) => { if (r.failure()?.errorText !== "net::ERR_ABORTED") say(path, at, `request failed: ${r.url()}`) })
  page.on("response", (r) => { if (r.status() >= 400) say(path, at, `${r.status()} from ${r.url()}`) })
  try { await page.goto(new URL(path, base).href, { waitUntil: "load", timeout: 30000 }) } catch (e) { say(path, at, `did not open: ${e.message.split("\n")[0]}`); await ctx.close(); return null }
  return { page, ctx }
}
const shot = (page, name) => page.screenshot({ path: join(out, name), type: "jpeg", quality: 82 })

async function visit(path, size, filmed) {
  const o = await open(path, size); if (!o) return
  const { page, ctx } = o, key = `${slug(path)}-${size[0]}`
  if (filmed) { const t0 = Date.now(); for (const [i, ms] of FRAMES.entries()) { await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0))); await shot(page, `${key}-opening-${i}.jpg`) } } else await page.waitForTimeout(3200)
  await shot(page, `${key}.jpg`)
  // Walk down the page once, so that anything revealed by scrolling is there to be measured.
  const tall = await page.evaluate(() => document.documentElement.scrollHeight), step = size[2] * .9
  for (let y = step, i = 1; y < tall - size[2] * .1 && i < 12; y += step, i++) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(700); await shot(page, `${key}-down-${i}.jpg`) }
  for (const f of await page.evaluate(measure, size[0].startsWith("phone"))) say(path, size[0], f)
  // Only a page that asks for the whole screen reaches under the notch. The browser then keeps the rest clear.
  if (size[0] === "phone-sideways" && await page.evaluate(() => /viewport-fit=cover/.test(document.querySelector("meta[name=viewport]")?.content))) try {
    await (await ctx.newCDPSession(page)).send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, left: 59, right: 59, bottom: 21 } }); await page.waitForTimeout(300)
    for (const f of await page.evaluate(covered, 55)) say(path, size[0], f)
  } catch { /* an older browser cannot pretend to have a notch */ }
  if (size[0] === "desktop") for (const h of await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.href))) if (h.startsWith(new URL(base).origin)) links.add(h.split("#")[0])
  await ctx.close()
}
async function calm(path) {
  const o = await open(path, SIZES[0], { reducedMotion: "reduce" }, null, "reduced motion"); if (!o) return
  await o.page.waitForTimeout(1200); const a = await o.page.screenshot(); await o.page.waitForTimeout(700); const b = await o.page.screenshot()
  if (!a.equals(b)) say(path, "reduced motion", "the picture is still moving after 1.2 seconds"); writeFileSync(join(out, `${slug(path)}-reduced-motion.png`), b); await o.ctx.close()
}
async function flat(path) {
  const o = await open(path, SIZES[0], {}, () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl|webgpu/.test(kind) ? null : real.call(this, kind, ...rest) } }, "no WebGL"); if (!o) return
  await o.page.waitForTimeout(1500); if (!(await o.page.evaluate(() => [...document.querySelectorAll("h1")].some((h) => h.getBoundingClientRect().height > 1)))) say(path, "no WebGL", "no visible heading"); await shot(o.page, `${slug(path)}-no-webgl.jpg`); await o.ctx.close()
}
// Openings are filmed alone, so that nothing else slows them down. The rest runs three at a time.
if (film) for (const path of pages) await visit(path, SIZES[0], true)
const jobs = pages.flatMap((p) => [...SIZES.slice(film ? 1 : 0).map((s) => () => visit(p, s)), () => calm(p), () => flat(p)])
await Promise.all([1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await j() }))
const ctx = await browser.newContext()
for (const l of links) { try { const r = await ctx.request.get(l); if (r.status() >= 400) say(new URL(l).pathname, "link", `answers ${r.status()}`) } catch { say(l, "link", "does not answer") } }
await browser.close()
writeFileSync(join(out, "report.txt"), problems.length ? problems.join("\n") + "\n" : "No measurable problems.\n")
problems.sort()
console.log(problems.length ? `${problems.length} problem${problems.length > 1 ? "s" : ""}:\n${problems.join("\n")}` : "No measurable problems.")
console.log(`\nPictures: ${out}\nNow open them. This script cannot tell whether a page is any good.`)
process.exit(problems.length ? 1 : 0)
