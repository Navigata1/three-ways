#!/usr/bin/env node
/**
 * Films a running page as a silent MP4 with every frame in place, however slowly this machine draws it.
 *   node film.mjs http://localhost:4173/one/ one.mp4 --seconds 8 --at 0.5 "document.querySelector('button').click()"
 * --at <second> <js>    do something at that moment; repeat it for each thing to do
 * --size 960x960        the window            --clip x,y,w,h   film only this part of it
 * --hide "h1,.copy"     make these invisible  --css "..."      any other change for the film
 * --warm 6              seconds that pass before the film starts, so that the opening is over (0 films the opening)
 * --width 960  --fps 30  --quality 26 (lower is better and bigger)
 * An out that ends in .jpg takes one picture at --seconds instead.
 * The page's clock is stepped by hand: performance.now and requestAnimationFrame. CSS animations still run in real time.
 * Needs ffmpeg, and Playwright from this project or installed globally.
 */
import { execSync, spawn } from "node:child_process"
import { createRequire } from "node:module"
import { join } from "node:path"

const args = process.argv.slice(2), [url, out] = args, flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1] }
if (!url || !out || url.startsWith("--")) { console.error("Usage: node film.mjs <url> <out.mp4> [--seconds 8] [--at 0.5 \"js\"] [--size 960x960]"); process.exit(2) }
const [width, height] = flag("--size", "960x960").split("x").map(Number), [x, y, w, h] = flag("--clip", `0,0,${width},${height}`).split(",").map(Number)
const fps = +flag("--fps", 30), seconds = +flag("--seconds", 8), wide = Math.round(+flag("--width", 960) / 2) * 2, tall = Math.round(wide * h / w / 2) * 2, still = /\.jpe?g$/.test(out)
const todo = args.flatMap((a, i) => a === "--at" ? [[+args[i + 1], args[i + 2]]] : []).sort((a, b) => a[0] - b[0])

function playwright() {
  for (const from of [() => process.cwd(), () => execSync("npm root -g", { encoding: "utf8" }).trim()]) for (const name of ["playwright", "@playwright/test"]) try { return createRequire(join(from(), "x.js"))(name) } catch { /* try the next place */ }
  console.error("Playwright was not found. Run: npm i -D playwright, then: npx playwright install chromium"); process.exit(2)
}
const browser = await playwright().chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Math.max(1, Math.min(3, wide / w)) })).newPage()
page.on("pageerror", (e) => console.error(`script error: ${e.message}`))
await page.addInitScript(() => {
  let now = 0, id = 0; const next = new Map()
  performance.now = () => now; window.requestAnimationFrame = (f) => { next.set(++id, f); return id }; window.cancelAnimationFrame = (i) => next.delete(i)
  window.stepClock = (ms) => { now += ms; const run = [...next.values()]; next.clear(); for (const f of run) f(now) }
})
await page.goto(url, { waitUntil: "load" })
const css = `${flag("--hide") ? `:is(${flag("--hide")}){visibility:hidden!important}` : ""}${flag("--css", "")}`; if (css) await page.addStyleTag({ content: css })
await page.evaluate(async () => { await document.fonts.ready; dispatchEvent(new Event("resize")) }); await page.waitForTimeout(600)
const step = (n, ms) => page.evaluate(([n, ms]) => { for (let i = 0; i < n; i++) window.stepClock(ms) }, [n, ms])
await step(Math.round(+flag("--warm", 6) * 25), 40)

const picture = () => page.screenshot({ type: "jpeg", quality: 93, clip: { x, y, width: w, height: h } })
const film = still ? null : spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(fps), "-i", "-", "-vf", `scale=${wide}:${tall}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "slow", "-crf", flag("--quality", "26"), "-movflags", "+faststart", "-an", out], { stdio: ["pipe", "inherit", "inherit"] })
film?.on("error", () => { console.error("ffmpeg was not found."); process.exit(2) })
const done = film && new Promise((resolve) => film.on("close", resolve))
for (let i = 0; i < Math.round(seconds * fps); i++) {
  while (todo.length && todo[0][0] <= i / fps) await page.evaluate(todo.shift()[1])
  await step(2, 500 / fps); if (!still && !film.stdin.write(await picture())) await new Promise((r) => film.stdin.once("drain", r))
}
if (still) await page.screenshot({ path: out, type: "jpeg", quality: 86, clip: { x, y, width: w, height: h } })
else { film.stdin.end(); process.exitCode = await done }
await browser.close(); console.log(`Wrote ${out}`)
