#!/usr/bin/env node
/**
 * Builds the static connector page from a JSON file.
 *   node chooser.mjs three.json <outdir>     writes <outdir>/index.html
 * Paths inside the JSON are relative to <outdir>. Format: see example/three.json.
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
  const faces = versions.filter((v) => v.font.file).map((v) => `@font-face{font-family:"${css(v.font.family, "font.family")}";src:url("${css(v.font.file, "font.file")}");font-weight:${css(v.font.weight ?? 400, "font.weight")};font-display:swap}`)
  const looks = versions.map((v, i) => `.v${i}>div{background:${v.background};color:${v.ink}}.v${i} h2{font:${css(v.font.weight ?? 400, "font.weight")} ${css(v.font.size ?? "54px", "font.size")}/1 "${css(v.font.family, "font.family")}",${css(v.font.fallback ?? "sans-serif", "font.fallback")}}`)
  return `<!doctype html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(title)}</title><style>
${faces.join("\n")}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:flex;flex-direction:column;background:#111417;font:400 19px/1.4 system-ui,sans-serif}
h1{margin:0;padding:18px 28px;font-size:20px;font-weight:500;color:#fff}h2,p{margin:0}
main{flex:1;display:flex}section{flex:1 1 0;min-width:0;display:flex;flex-direction:column;transition:flex-grow .8s cubic-bezier(.2,.8,.2,1)}
section:is(:hover,:focus-within){flex-grow:1.45}
.view{flex:1;min-height:300px;position:relative;overflow:hidden}.view img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
section>div{min-height:270px;padding:26px 28px 24px;display:flex;flex-direction:column;gap:12px}section p{max-width:24em}
nav{margin-top:auto;display:flex;flex-wrap:wrap;gap:4px 24px}nav a{display:inline-flex;align-items:center;min-height:44px;color:inherit;font-weight:500;text-underline-offset:.3em}nav a:hover{text-decoration-thickness:3px}
:focus-visible{outline:3px solid currentColor;outline-offset:-3px}.view:focus-visible{outline-color:#fff;box-shadow:inset 0 0 0 6px #000}
${looks.join("\n")}
@media(max-width:800px){main{flex-direction:column}section,section:is(:hover,:focus-within){flex:none}.view{flex:none;height:44dvh}section>div{min-height:0}}
@media(prefers-reduced-motion:reduce){section{transition:none}}
</style></head><body><h1>${esc(title)}</h1><main>
${versions.map((v, i) => `<section class="v${i}"><a class="view" href="${esc(v.links[0].href)}" aria-label="Open ${esc(v.name)}"><img src="${esc(v.picture)}" alt=""></a><div><h2>${esc(v.name)}</h2><p>${esc(v.idea)}</p><nav aria-label="${esc(v.name)}">${v.links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join("")}</nav></div></section>`).join("\n")}
</main></body></html>
`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, out] = process.argv.slice(2)
  if (!file || !out) { console.error("Usage: node chooser.mjs three.json <outdir>"); process.exit(2) }
  try { const html = render(JSON.parse(readFileSync(file, "utf8"))); mkdirSync(out, { recursive: true }); writeFileSync(join(out, "index.html"), html); console.log(`Wrote ${join(out, "index.html")}`) }
  catch (e) { console.error(e.message); process.exit(1) }
}
