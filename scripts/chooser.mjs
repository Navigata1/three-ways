#!/usr/bin/env node
/**
 * Builds the static connector page from a JSON file.
 *   node chooser.mjs three.json <outdir>     writes <outdir>/index.html
 * Paths inside the JSON are relative to <outdir>. Format: see example/three.json. `film` is optional: a few
 * silent seconds of the version (see film.mjs), played while its panel has the pointer or the focus. On a
 * touch screen the films on screen take turns.
 * Dependency-free, Node >= 18.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** Values that go into CSS: refuse anything that could close a rule or a string. */
const css = (s, what) => { if (!/^[\w\s#%.,()/+-]+$/.test(String(s))) throw new Error(`three.json: ${what} has characters that are not allowed: ${s}`); return String(s) }

/** Contrast ratio of two #rrggbb colors. */
export function contrast(a, b) {
  const light = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0) }
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05)
}

/** Runs in the page. */
function life() {
  const panels = [...document.querySelectorAll("section")], root = document.documentElement, stop = document.querySelector("h1+button")
  const films = panels.map((panel) => {
    const film = panel.querySelector("video"); let on = false
    return film && ((now) => {
      if (now === on) return; on = now
      if (on) film.play().then(() => { if (on) panel.classList.add("on") }, () => { on = false })
      else { panel.classList.remove("on"); setTimeout(() => { if (!on) { film.pause(); film.currentTime = 0 } }, 400) }
    })
  })
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !films.some(Boolean)) { /* the pictures stay still */ }
  else if (matchMedia("(hover: none)").matches) {
    const seen = new Set(); let now = -1, off = false
    const next = () => { films[now]?.(false); const from = now; now = -1; if (!off) for (let i = 1; i <= 3 && now < 0; i++) if (seen.has((from + i + 3) % 3)) { now = (from + i + 3) % 3; films[now](true) } }
    const watch = new IntersectionObserver((list) => { for (const e of list) seen[e.intersectionRatio > .7 ? "add" : "delete"](panels.indexOf(e.target.closest("section"))); if (!seen.has(now)) next() }, { threshold: [0, .7, 1] })
    for (const film of document.querySelectorAll("video")) { film.loop = false; film.onended = next; watch.observe(film) }
    stop.hidden = false; stop.onclick = () => { off = !off; stop.textContent = off ? "Play the films" : "Stop the films"; next() }
  } else panels.forEach((panel, i) => { for (const type of ["pointerenter", "pointerleave", "focusin", "focusout"]) panel.addEventListener(type, () => setTimeout(() => films[i]?.(panel.matches(":hover,:focus-within")))) })
  /** Marks the panel that leads to `url`, so that it turns into that page, or that page into it. */
  const hold = (url) => {
    const to = url?.split("#")[0], mine = panels.find((p) => [...p.querySelectorAll("a")].some((a) => a.href.split("#")[0] === to))
    for (const p of panels) p.querySelector(".view").style.viewTransitionName = p === mine ? "root" : ""
    root.style.viewTransitionName = mine ? "none" : ""; document.body.style.viewTransitionName = mine ? "rest" : ""; root.classList.toggle("back", Boolean(mine))
  }
  addEventListener("pageswap", (e) => hold(e.activation?.entry?.url)); addEventListener("pagereveal", () => hold(window.navigation?.activation?.from?.url))
}

export function render(three) {
  const { title, versions, lang = "en" } = three
  if (!title) throw new Error("three.json: title is missing")
  if (versions?.length !== 3) throw new Error("three.json: versions must hold exactly three entries")
  versions.forEach((v, i) => {
    for (const k of ["name", "idea", "picture", "background", "ink", "font", "links"]) if (!v[k]) throw new Error(`three.json: versions[${i}].${k} is missing`)
    for (const k of ["background", "ink"]) if (!/^#[0-9a-f]{6}$/i.test(v[k])) throw new Error(`three.json: versions[${i}].${k} must look like #1a2b3c`)
    if (contrast(v.background, v.ink) < 4.5) throw new Error(`three.json: ${v.name}: ink on background is too faint to read (${contrast(v.background, v.ink).toFixed(1)}, needs 4.5)`)
    if (!v.links.length) throw new Error(`three.json: ${v.name} has no links`)
  })
  const wide = (v) => v.font.stretch ? `font-stretch:${css(v.font.stretch, "font.stretch")};` : ""
  const faces = versions.filter((v) => v.font.file).map((v) => `@font-face{font-family:"${css(v.font.family, "font.family")}";src:url("${css(v.font.file, "font.file")}");font-weight:${css(v.font.weight ?? 400, "font.weight")};${wide(v)}font-display:swap}`)
  const looks = versions.map((v, i) => `.v${i}>div{background:${v.background};color:${v.ink}}.v${i} h2{font:${css(v.font.weight ?? 400, "font.weight")} ${css(v.font.size ?? "54px", "font.size")}/1 "${css(v.font.family, "font.family")}",${css(v.font.fallback ?? "sans-serif", "font.fallback")};${wide(v)}}`)
  return `<!doctype html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(title)}</title><style>
${faces.join("\n")}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:flex;flex-direction:column;background:#111417;font:400 19px/1.4 system-ui,sans-serif}
header{display:flex;align-items:center;justify-content:space-between;min-height:64px;padding:0 28px;color:#fff}h1{margin:0;font-size:clamp(17px,5.4vw,20px);font-weight:500}button{flex:none;margin-left:16px;min-height:44px;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:clamp(15px,4.6vw,17px);text-decoration:underline;text-underline-offset:.3em}h2,p{margin:0}
main{flex:1;display:grid;grid-template:1fr auto/1fr 1fr 1fr;transition:grid-template-columns .8s cubic-bezier(.2,.8,.2,1)}section{min-width:0;display:grid;grid-row:span 2;grid-template-rows:subgrid}
${["1.45fr 1fr 1fr", "1fr 1.45fr 1fr", "1fr 1fr 1.45fr"].map((t, i) => `main:has(.v${i}:is(:hover,:focus-within)){grid-template-columns:${t}}`).join("")}
.view{min-height:300px;position:relative;overflow:hidden}.view :is(img,video){position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.view video{opacity:0;transition:opacity .4s}.on video{opacity:1}
section>div{padding:26px 28px 24px;display:flex;flex-direction:column;gap:12px}section p{max-width:24em}
nav{margin-top:auto;padding-top:10px;display:flex;flex-wrap:wrap;gap:4px 24px}nav a{display:inline-flex;align-items:center;min-height:44px;color:inherit;font-weight:500;text-underline-offset:.3em}nav a:hover{text-decoration-thickness:3px}
:focus-visible{outline:3px solid currentColor;outline-offset:-3px}.view:focus-visible{outline-color:#fff;box-shadow:inset 0 0 0 6px #000}
${looks.join("\n")}
@media(max-width:800px){main,section{display:block}.view{display:block;height:44dvh}}
@media(min-width:600px) and (max-width:1100px) and (orientation:portrait){main{display:grid;grid-template:repeat(3,1fr)/1fr!important}section{display:grid;grid-row:auto;grid-template:1fr/1fr 1fr}.view{height:auto}section>div{padding:34px 34px 28px}}
@media(max-height:520px) and (min-width:601px){header{min-height:50px}main{display:grid;grid-template:1fr auto/1fr 1fr 1fr}section{display:grid;grid-row:span 2;grid-template-rows:subgrid}.view{min-height:0;height:auto}section>div{padding:12px clamp(14px,2.4vw,20px) 10px;gap:0}section[class] h2{font-size:clamp(23px,3.9vw,34px)}section p{display:none}nav{padding-top:0;gap:0 clamp(12px,2vw,18px)}nav a{font-size:clamp(14.5px,2vw,17px)}}
@media(prefers-reduced-motion:reduce){main{transition:none}}
/* A panel opens into its page and closes again, when the page has the same @view-transition rule */
@media(prefers-reduced-motion:no-preference){
@view-transition{navigation:auto}
::view-transition-group(root){animation-duration:.55s;animation-timing-function:cubic-bezier(.2,.8,.2,1)}::view-transition-old(root),::view-transition-new(root){height:100%;object-fit:cover}
section{animation:up .9s cubic-bezier(.2,.8,.2,1) backwards}section+section{animation-delay:.1s}section+section+section{animation-delay:.2s}@keyframes up{from{translate:0 9vh;opacity:0}}.back section{animation:none}
}
</style></head><body><header><h1>${esc(title)}</h1><button type="button" hidden>Stop the films</button></header><main>
${versions.map((v, i) => `<section class="v${i}"><a class="view" href="${esc(v.links[0].href)}" aria-label="Open ${esc(v.name)}"><img src="${esc(v.picture)}" alt="">${v.film ? `<video src="${esc(v.film)}" muted loop playsinline preload="metadata" tabindex="-1" aria-hidden="true"></video>` : ""}</a><div><h2>${esc(v.name)}</h2><p>${esc(v.idea)}</p><nav aria-label="${esc(v.name)}">${v.links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join("")}</nav></div></section>`).join("\n")}
</main><script>(${life})()</script></body></html>
`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, out] = process.argv.slice(2)
  if (!file || !out) { console.error("Usage: node chooser.mjs three.json <outdir>"); process.exit(2) }
  try { const html = render(JSON.parse(readFileSync(file, "utf8"))); mkdirSync(out, { recursive: true }); writeFileSync(join(out, "index.html"), html); console.log(`Wrote ${join(out, "index.html")}`) }
  catch (e) { console.error(e.message); process.exit(1) }
}
