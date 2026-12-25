import { changed, clamp, createStore, inOut, mix, settle, still, waiting, wondering } from "../shared/desk.js"
import { curve, letters, pen, track, walk, yarn } from "./art.js"
import { badge } from "./badges.js"
import { createLoom } from "./loom.js"
import { ALWAYS, chalk, PART, rider, START_PHASE, TAIL, Y } from "./rider.js"
import { bow, sun, things } from "./scenery.js"

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
const canvas = $("#cloth"), pic = $(".pic"), list = $(".tapes"), says = $("output"), undo = $("[data-undo]"), reset = $("[data-reset]"), rideButton = $("[data-ride]")
const COLOR = { ...Y, gold: Y.mustard }, OWNERS = 8, NODES = 26
const OVER = 170 // The canvas reaches this far past the window, so that a fast scroll never shows its edge.

let loom = null; try { loom = createLoom(canvas) } catch (e) { console.warn("Drawing without WebGL:", e.message) }

// What is sewn: `sew` runs from 0 (a loose thread) to 1 (all in the picture).
let told = Array(OWNERS).fill(false), awake = 0, frame = 0, last = 0, opening = 0, V = null
const sew = new Float32Array(OWNERS), ropes = [], tug = { x: 0, y: 0, t: 9 }, light = { x: 0, y: 0, tx: 0, ty: 0 }
const ride = { far: 0, show: 0, speed: 0, phase: START_PHASE, wait: 0, n: 0, off: false }
const wake = (seconds = .6) => { awake = Math.max(awake, seconds); if (loom && !frame) { last = performance.now(); frame = requestAnimationFrame(tick) } }

// ---- The desk ----
const tapes = Array.from({ length: OWNERS }, (_, i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.append(document.createElement("b"), document.createElement("span")); b.onclick = () => store.act({ type: "tell", id: store.state.jobs[i].id }); b.onpointerenter = b.onfocus = () => twitch(i); li.append(b); list.append(li); return b })
const store = createStore((state, how) => {
  state.jobs.forEach((job, i) => {
    const [big, small] = job.told ? [`${job.owner} knows`, job.news] : [`Tell ${job.owner}`, job.bike]
    tapes[i].firstChild.textContent = big; tapes[i].lastChild.textContent = small; tapes[i].setAttribute("aria-disabled", String(job.told))
  })
  told = state.jobs.map((j) => j.told)
  const done = !waiting(state).length; says.textContent = !done ? wondering(state) : loom && !still ? "Nobody is wondering. Off they ride." : "Nobody is wondering."; rideButton.hidden = !done || !loom || still
  if (how.type === "start" || still) told.forEach((t, i) => { sew[i] = +t })
  queueMicrotask(() => { undo.setAttribute("aria-disabled", String(!store.canUndo)); reset.setAttribute("aria-disabled", String(!changed(state))); if (!loom) drawFlat() }); wake()
})
undo.onclick = () => store.undo(); reset.onclick = () => store.act({ type: "reset" })
rideButton.onclick = () => { ride.off = !ride.off; rideButton.textContent = ride.off ? "Ride on" : "Stop the ride"; wake() }

// ---- Pieces of embroidery ----
const art = { rider: rider(START_PHASE), chalk: chalk() }, tracks = Array.from({ length: OWNERS }, (_, i) => track(art.rider, i))
const piece = loom && { rider: loom.piece(), chalk: loom.piece(), marks: loom.piece(), road: loom.piece() }
if (loom) { piece.rider.load(art.rider); piece.sun = loom.piece(); piece.sun.load(sun()); piece.passing = things().map((a) => { const q = loom.piece(); q.load(a); return q }) }
const sewn = $$("[data-sewn]").map((el, i) => ({ el, first: i === 0, piece: loom?.piece(), done: 0, box: null }))
const badges = $$("[data-badge]").map((el) => ({ el, piece: loom?.piece(), done: 0, at: 0 }))
if (loom) badges.forEach((b) => b.piece.load(badge(b.el.dataset.badge)))

const pageBox = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } }
/** Finds each printed line of an element and its baseline, so that the stitches land exactly on the real text. */
function linesOf(el, box, g) {
  const lines = [], walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange()
  while (walker.nextNode()) for (const m of walker.currentNode.data.matchAll(/\S+\s?/g)) {
    range.setStart(walker.currentNode, m.index); range.setEnd(walker.currentNode, m.index + m[0].trimEnd().length); const r = range.getBoundingClientRect(), y = r.top + scrollY - box.y, line = lines.at(-1)
    if (line && Math.abs(line.top - y) < 4) line.text += ` ${m[0].trimEnd()}`; else lines.push({ top: y, x: r.left + scrollX - box.x, text: m[0].trimEnd() })
  }
  const up = g.measureText("x").fontBoundingBoxAscent; return lines.map((l) => ({ text: l.text, x: l.x, y: l.top + up }))
}
const probe = document.createElement("canvas").getContext("2d")
function layout() {
  const w = document.documentElement.clientWidth, inner = canvas.clientHeight ? innerHeight : 800, tall = document.body.offsetHeight, h = Math.min(tall, inner + OVER * 2), ratio = Math.min(devicePixelRatio || 1, 2)
  V = { w, h, inner, tall, ratio, top: 0 }; canvas.style.height = `${h}px`; loom.resize(w, h, ratio)
  // Bands knitted into the wool
  const band = pageBox($(".band")), end = pageBox($(".end")), s = clamp(w / 1440, .6, 1)
  V.bands = [[band.y, band.y + 12 * s, Y.navy], [band.y + 12 * s, band.y + 25 * s, Y.mustard], [band.y + 25 * s, band.y + band.h - 25 * s, Y.cream], [band.y + band.h - 25 * s, band.y + band.h - 12 * s, Y.mustard], [band.y + band.h - 12 * s, band.y + band.h, Y.navy], [end.y, end.y + 18 * s, Y.cream], [end.y + 18 * s, end.y + 36 * s, Y.mustard], [end.y + 36 * s, tall + 40, Y.navy]].map(([from, to, color]) => ({ from, to, color }))
  V.labels = $$("[data-label]").concat(tapes).map((el) => { const b = pageBox(el), kind = el.dataset.label ?? "cream pinked"; return { ...b, color: kind.includes("navy") ? Y.navy : LINEN, pinked: kind.includes("pinked") } })
  // Lettering
  for (const t of sewn) {
    const css = getComputedStyle(t.el), size = parseFloat(css.fontSize), box = pageBox(t.el), pad = size * .3, font = `${size}px Leckerli`; probe.font = font; probe.letterSpacing = css.letterSpacing
    const [fill, edge] = t.el.dataset.sewn.split(" ").map((n) => COLOR[n]), k = clamp(size / 170, .5, 1), lines = linesOf(t.el, box, probe).map((l) => ({ ...l, x: l.x + pad, y: l.y + pad }))
    t.art = letters({ lines, font, spacing: css.letterSpacing === "normal" ? "0px" : css.letterSpacing, width: box.w + pad * 2, height: box.h + pad * 2, fill, edge, gap: 2.35 * k, w: 3.15 * k, longest: 46 * k, trim: 2.7 * k }); t.piece.load(t.art); t.piece.origin = [box.x - pad, box.y - pad]; t.box = box; t.size = size; if (t.first) t.path = track(t.art, 0)
  }
  // The picture, and the name tapes its threads hang from
  const p = pageBox(pic), scale = Math.min(p.w / 612, p.h / 490); V.pic = { scale, x: p.x + (p.w - 600 * scale) / 2, y: p.y + (p.h - 484 * scale) / 2 }
  piece.chalk.load(chalk((y) => { const at = V.pic.y + y * scale; return at > band.y && at < band.y + band.h - 14 }))
  for (const q of [piece.rider, piece.chalk, piece.sun]) { q.origin = [V.pic.x, V.pic.y]; q.scale = scale }
  V.floor = Math.min(...tapes.map((b) => pageBox(b).y)); const m = pen(); tapes.forEach((b, i) => {
    const t = pageBox(b), x = t.x + 21, y = t.y + Math.min(25, t.h / 2); m.area([[x - 8, y - 8], [x + 8, y - 8], [x + 8, y + 8], [x - 8, y + 8]], TAIL[i], 8, { angle: .8, gap: 2, longest: 30, w: 2.7 })
    for (const [cx, cy, thread] of [[t.x + 9, t.y + 7, 8], [t.x + t.w - 11, t.y + 7, 8], [t.x + 9, t.y + t.h - 8, i], [t.x + t.w - 11, t.y + t.h - 8, i]]) { m.put(cx - 4, cy - 3, cx + 4, cy + 3, 2.2, Y.red, thread); m.put(cx + 4, cy - 3, cx - 4, cy + 3, 2.2, Y.red, thread) }
  }); piece.marks.load(m.done())
  // One thread runs from the ground under the wheels, through the four badges, to the last line
  const ground = V.pic.y + 471 * scale, right = V.pic.x + 610 * scale, spots = badges.map((b) => { const r = pageBox(b.el); b.piece.origin = [r.x, r.y]; b.piece.scale = r.w / 200; b.box = r; return [r.x + r.w / 2, r.y + r.h / 2] }), tie = sewn.at(-1).box, knot = V.knot = { x: w * (w > 860 ? .73 : .78), y: tie.y + tie.h * .42, size: clamp(w * .115, 46, 176) }, title = sewn[1].box, across = Math.abs(spots[0][1] - spots[1][1]) < 40
  // The ends of the bow hang down a long way: beside the last label where there is room, else above it, never over its words
  { const last = pageBox($(".end .label")), edge = last.x + last.w, fits = Math.min(knot.size, (w - edge - 20) / 2.4); if (knot.x - knot.size * .62 < edge) { if (fits > 70) { knot.size = fits; knot.x = edge + fits * .75 } else { knot.size = Math.min(knot.size, (last.y - pageBox($(".end")).y - 16) / 1.9); knot.y = Math.min(knot.y, last.y - knot.size * 1.36) } } }
  const way = across ? [[right, ground], [w - 26, ground + 60], [w - 30, title.y - 60], [w * .8, title.y + title.h * .5], [w * .56, title.y + title.h + 14], [spots[0][0] - 60, spots[0][1] - 130], [Math.max(24, spots[0][0] - 170), spots[0][1] - 10], spots[0], spots[1], spots[2], spots[3], [Math.min(w - 26, spots[3][0] + 160), spots[3][1] + 40], [w - 40, spots[3][1] + 330], [w - 50, knot.y - 60], [knot.x + knot.size * .9, knot.y - 34], [knot.x + 14, knot.y]]
    : [[right, ground], [w - 12, ground + 60], [w - 14, title.y - 50], [w * .5, title.y - 34], [14, title.y + 10], [16, spots[0][1] - 90], ...spots, [26, spots[3][1] + 120], [30, tie.y - 120], [w * .5, tie.y - 66], [w - 24, tie.y - 34], [knot.x + 8, knot.y]]
  const line = curve(way, 26), road = pen(); road.run(line, Y.cream, 0, { len: 20 * mix(.7, 1, s), gap: 10 * mix(.7, 1, s), w: 4 * mix(.75, 1, s) }); piece.road.load(road.done())
  V.road = walk(line, 6); V.roadFrom = ground; V.roadTo = knot.y; badges.forEach((b, i) => { let best = 1e9; V.road.forEach(([x, y], k) => { const d = Math.hypot(x - spots[i][0], y - spots[i][1]); if (d < best) { best = d; b.at = k / V.road.length } }) })
  if (!ropes.length) for (let i = 0; i < OWNERS; i++) ropes.push({ x: new Float32Array(NODES), y: new Float32Array(NODES), px: new Float32Array(NODES), py: new Float32Array(NODES), laid: false })
  ropes.forEach(hang); wake()
}
const LINEN = yarn("#fdf3dd")
const ease = (t) => t * t * (3 - 2 * t)
/** Where thread i leaves the cloth right now. */
function needle(i) { const t = tracks[i], k = Math.min(t.length / 2 - 1, Math.floor(ease(sew[i]) * t.length / 2)); return [V.pic.x + t[k * 2] * V.pic.scale, V.pic.y + t[k * 2 + 1] * V.pic.scale] }
/** How much thread hangs loose: short enough to stay clear of the name tapes. */
const slackOf = (i) => { const y = V.pic.y + tracks[i][1] * V.pic.scale, room = V.floor - y - 10; return clamp(room, 60, (190 + (i * 53) % 110) * V.pic.scale) }
/** Lets a thread hang from the cloth, already at rest. */
function hang(r, i) { const [x, y] = needle(i); r.long = slackOf(i); for (let k = 0; k < NODES; k++) { r.x[k] = r.px[k] = x + sin(k * .5 + i * 2) * k * .16; r.y[k] = r.py[k] = y + r.long * k / (NODES - 1) } r.laid = true }
/** A thread stirs when its owner's name is pointed at. */
function twitch(i) { const r = ropes[i]; if (!r || still || sew[i] > 0) return; for (let k = 4; k < NODES; k++) { r.px[k] -= sin(k * .32) * 3.4; r.py[k] += k * .05 } wake(.5) }
const { sin, hypot } = Math
function swing(r, i, dt) {
  const [ax, ay] = needle(i), seg = Math.max(.4, r.long * (1 - ease(sew[i])) / (NODES - 1)), n = NODES - 1; let moved = 0
  for (let k = 0; k <= n; k++) { const vx = (r.x[k] - r.px[k]) * .986, vy = (r.y[k] - r.py[k]) * .986; moved = Math.max(moved, Math.abs(vx) + Math.abs(vy)); r.px[k] = r.x[k]; r.py[k] = r.y[k]; r.x[k] += clamp(vx, -40, 40); r.y[k] += clamp(vy, -40, 40) + 1500 * dt * dt }
  for (let pass = 0; pass < 14; pass++) {
    r.x[0] = ax; r.y[0] = ay;
    for (let k = 0; k < n; k++) { const dx = r.x[k + 1] - r.x[k], dy = r.y[k + 1] - r.y[k], d = hypot(dx, dy) || 1e-6; if (d < seg) continue; const f = (d - seg) / d / (k ? 2 : 1); if (k) { r.x[k] += dx * f; r.y[k] += dy * f } r.x[k + 1] -= dx * f; r.y[k + 1] -= dy * f }
  } return moved
}

// ---- Time ----
let spare = 0
const LONG = 3.1 // seconds of opening
function tick(now) {
  frame = 0; const dt = clamp((now - last) / 1000, 0, .05); last = now; if (!V) return
  let busy = awake > 0; awake -= dt
  if (opening < 1) { opening = still ? 1 : Math.min(1, opening + dt / LONG); busy = true; if (opening >= 1) try { sessionStorage.setItem("looseends", "1") } catch { /* private window */ } }
  const T = opening * LONG
  // Threads sew in when an owner is told, and come out again on undo
  for (let i = 0; i < OWNERS; i++) {
    const was = sew[i]; sew[i] = clamp(sew[i] + (told[i] ? dt / 1.25 : -dt / .55))
    if (was !== sew[i]) { busy = true; if (told[i] && sew[i] === 1) { const n = needle(i); Object.assign(tug, { x: n[0], y: n[1], t: 0 }) } }
  }
  if (tug.t < .7) { tug.t += dt; busy = true }
  const ends = opening < 1 ? T > 1.75 : true
  if (ends && !still) { spare = Math.min(spare + dt, .05); while (spare >= 1 / 120) { spare -= 1 / 120; ropes.forEach((r, i) => { if (sew[i] < 1 && swing(r, i, 1 / 120) > .03) busy = true }) } }
  const k = 1 - Math.exp(-dt * 7); light.x += (light.tx - light.x) * k; light.y += (light.ty - light.y) * k; if (hypot(light.tx - light.x, light.ty - light.y) > .004) busy = true
  // Lettering and badges sew themselves in when they come into view
  const seen = scrollY + V.inner * .82; sewn.forEach((t) => { const to = t.first ? clamp((T - .12) / 1.95) : t.box.y + t.size * .5 < seen || still ? 1 : 0, was = t.done; t.done = t.first || still ? to : clamp(t.done + (to ? dt / 1.5 : 0)); if (t.done !== was) busy = true })
  const road = still ? 1 : clamp((scrollY + V.inner * .66 - V.roadFrom) / (V.roadTo - V.roadFrom)); if (Math.abs(V.at - road) > .0004) busy = true; V.at = V.at === undefined ? road : Math.abs(V.at - road) < .0004 ? road : mix(V.at, road, 1 - Math.exp(-dt * 9))
  badges.forEach((b) => { const was = b.done; b.done = still ? 1 : clamp(b.done + (V.at >= b.at - .012 ? dt / 1.1 : 0)); if (was !== b.done) busy = true })
  const tied = V.tied ?? 0; V.tied = still ? 1 : clamp(tied + (V.at > .985 ? dt / 1.9 : 0)); if (V.tied !== tied) busy = true
  // When everyone has heard, the stitches ride
  const go = told.every(Boolean) && sew.every((s) => s === 1) && !still && !ride.off && opening >= 1; ride.speed = clamp(ride.speed + (go ? dt / 1.2 : -dt / .8)); let redraw = busy
  if (ride.speed > 0) { ride.wait -= dt; if (ride.wait <= 0) { ride.wait = 1 / 11; ride.phase += .52 * ride.speed; ride.far += 22 * ride.speed; ride.n = (ride.n + 1) % 6; if (V.top < V.pic.y + 500) { piece.rider.load(rider(ride.phase, ride.n * 7, ride.far)); redraw = true } } }
  const all = told.every(Boolean) && sew.every((s) => s === 1), shown = ride.show; ride.show = still ? +all : clamp(ride.show + (all ? dt / 1.6 : -dt / .5)); if (ride.show !== shown) redraw = busy = true
  if (redraw || V.moved !== scrollY) draw(T)
  if (busy || ride.speed > 0) frame = requestAnimationFrame(tick)
}
function draw(T) {
  V.moved = scrollY; V.top = clamp(Math.round(scrollY) - OVER, 0, Math.max(0, V.tall - V.h)); canvas.style.transform = `translateY(${V.top}px)`
  const shake = tug.t < .7 ? sin(tug.t * 26) * Math.exp(-tug.t * 7) * .5 : 0
  const f = { scroll: V.top, light: [-.5 + light.x * .75, -.72 + light.y * .5, .78], base: WOOL, bands: V.bands, tug: [tug.x, tug.y, 2600, shake], rib: V.tall - 84 }, near = (b, pad = 40) => b.y + b.h + pad > V.top && b.y - pad < V.top + V.h
  loom.cloth(f)
  piece.road.laid[0] = V.at * 1.001; loom.stitches(piece.road, f)
  if (V.at > .004 && V.at < .996) { const [x, y, tx, ty] = V.road[Math.min(V.road.length - 1, Math.floor(V.at * V.road.length))]; loom.ropes([pointed(x + tx * 40, y + ty * 40, Math.atan2(-ty, -tx), 58)], f) }
  if (ride.show > 0 && V.top < V.pic.y + 700) {
    const { x, y, scale } = V.pic; piece.sun.laid.fill(settle(ride.show) * 1.001); loom.stitches(piece.sun, f)
    const from = V.w > 860 ? x - 330 * scale : -90 * scale, wide = V.w - from + 260 * scale, gap = Math.max(250 * scale, wide / piece.passing.length)
    piece.passing.forEach((q, i) => { const run = gap * piece.passing.length; q.scale = scale * .98; q.origin = [from - 90 * scale + ((V.w - from + 120 * scale + i * gap - ride.far * scale) % run + run) % run, y]; q.laid.fill(still ? 0 : settle(ride.show * 1.3 - .3) * 1.001); if (!still) loom.stitches(q, f) })
  }
  loom.labels(V.labels.filter((l) => near(l)), f)
  const chalked = clamp((T - .7) / 1.1); for (let i = 0; i < OWNERS; i++) { piece.chalk.laid[i] = sew[i] > 0 ? 0 : chalked * 1.01; piece.rider.laid[i] = ease(sew[i]) * 1.001 * (opening < 1 ? clamp((T - .6) / 1.6) : 1); piece.marks.laid[i] = sew[i] * 1.01 } piece.marks.laid[ALWAYS] = 2; piece.rider.laid[ALWAYS] = (still ? 1 : clamp((T - .5) / 1.2)) * 1.01
  sewn.forEach((t) => { if (!near(t.box, t.size)) return; const e = t.first ? t.done : inOut(t.done); t.piece.laid[0] = clamp(e * 1.18) * 1.001; t.piece.laid[1] = clamp(e * 1.18 - .18) * 1.001; loom.stitches(t.piece, f) })
  if (V.top < V.pic.y + 700) { loom.stitches(piece.chalk, f); loom.stitches(piece.rider, f); loom.stitches(piece.marks, f) }
  badges.forEach((b) => { if (near(b.box) && b.done) { b.piece.laid.fill(settle(b.done) * 1.001); loom.stitches(b.piece, f) } })
  // Loose thread, and the needles
  const lines = [], rad = 1.4 + V.pic.scale * .9
  if (T > 1.7) ropes.forEach((r, i) => {
    if (sew[i] >= 1 || !r.laid) return; const drop = still ? 1 : clamp((T - 1.75 - i * .06) / .7), n = Math.max(2, Math.ceil(NODES * settle(drop))), p = []; for (let k = 0; k < n; k++) { const curl = (k / NODES) ** 1.5 * Math.min(15, r.long * .09) * (1 - sew[i]); p.push(r.x[k] + sin(k * .62 + i * 1.7) * curl, r.y[k] + Math.cos(k * .62 + i * 1.7) * curl * .5) }
    lines.push({ points: smooth(p), radius: rad, color: TAIL[i], lift: 1 })
    if (sew[i] > 0) { const [x, y] = needle(i), a = -.9 + sin(sew[i] * 90) * .35, l = 46 * clamp(V.pic.scale, .6, 1); lines.push(pointed(x, y, a, l)) }
  })
  const head = sewn[0]; if (T < 2.2 && T > .1 && head.path) { const t = head.path, k = Math.min(t.length / 2 - 1, Math.floor(clamp(head.done * 1.18) * t.length / 2)), x = head.piece.origin[0] + t[k * 2], y = head.piece.origin[1] + t[k * 2 + 1]; if (head.done < .86) { lines.push({ points: curve([[x, y], [x + 60, y - 50], [x + 110, y + 30], [x - 60, y + 150], [x - 200, y + 120]], 10).flat(), radius: 1.9, color: Y.navy }); lines.push(pointed(x, y, -.95 + sin(T * 60) * .2, 74)) } }
  if (near({ y: V.knot.y - 200, h: 400 })) lines.push(...bow(V.knot.x, V.knot.y, V.knot.size, V.tied ?? 0, Y.cream))
  loom.ropes(lines, f)
}
const WOOL = yarn("#c8401f")
/** A steel needle with its point at x, y. */
function pointed(x, y, angle, long) { const c = Math.cos(angle), s = Math.sin(angle), points = []; for (let i = 0; i <= 8; i++) points.push(x + c * long * i / 8, y + s * long * i / 8); return { points, radius: 3, color: Y.steel, metal: 1, lift: 1.6, taper: (t) => t < .1 ? .25 + t * 6 : t > .96 ? .7 : .86 + t * .14 } }
/** Rounds the corners between rope nodes. */
function smooth(p) { const out = []; for (let i = 0; i + 3 < p.length; i += 2) { const a = Math.max(0, i - 2), d = Math.min(p.length - 2, i + 4); for (let j = 0; j < 3; j++) { const t = j / 3; for (const k of [0, 1]) { const A = p[a + k], B = p[i + k], C = p[i + 2 + k], D = p[d + k]; out.push(.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t ** 3)) } } } out.push(p.at(-2), p.at(-1)); return out }

/** Without WebGL: the same stitches as plain lines, and the page's own lettering. `list` holds [art, which threads to show]. */
function flat(host, w0, h0, list) {
  let c = host.querySelector("canvas"); if (!c) { c = document.createElement("canvas"); c.setAttribute("aria-hidden", "true"); host.append(c) }
  const w = host.clientWidth, h = host.clientHeight, k = Math.min(devicePixelRatio || 1, 2), g = c.getContext("2d"), s = Math.min(w / w0, h / h0); c.width = w * k; c.height = h * k; g.scale(k * s, k * s); g.translate((w / s - w0) / 2, (h / s - h0) / 2); g.lineCap = "round"
  for (const [{ data: d }, show, edged] of list) {
    const sew = (i, edge) => { g.strokeStyle = edge ? "#1f2c50" : d[i + 11] ? "#0007" : `rgb(${[8, 9, 10].map((o) => Math.round(255 * d[i + o] ** .4545))})`; g.lineWidth = d[i + 4] * .92 + (edge ? 4.6 : 0); g.beginPath(); g.moveTo(d[i], d[i + 1]); g.lineTo(d[i + 2], d[i + 3]); g.stroke() }
    const all = (edge, only) => { for (let i = 0; i < d.length; i += 12) if (show(d[i + 6]) && (!only || only(d, i))) sew(i, edge) }
    all(false); if (edged) { all(true, edged); all(false, edged) }
  }
}
function drawFlat() { flat(pic, 600, 484, [[art.chalk, (i) => !told[i]], [art.rider, (i) => told[i] || i === ALWAYS, (d, i) => d[i + 6] === PART.head && d[i + 8] > .6]]) } // The cap is as pale as the wool behind it, so here it gets an outline

// ---- Start ----
const finish = () => { if (opening < 1 && V) { opening = 1; ropes.forEach(hang); wake() } }
if (loom) {
  document.documentElement.classList.add("gl"); let seen = false; try { seen = !!sessionStorage.getItem("looseends") } catch { /* private window */ } if (seen || still || scrollY > 200) opening = 1
  let size = ""; const relay = () => { const now = `${innerWidth}`; if (now === size && Math.abs(innerHeight - V.inner) < 130) return; size = now; layout() }
  document.fonts.load("100px Leckerli").then(() => document.fonts.load("500 20px Asap")).catch(() => {}).then(() => { size = `${innerWidth}`; layout() })
  addEventListener("resize", relay); addEventListener("scroll", () => { if (scrollY > 30) finish(); wake(.1) }, { passive: true })
  for (const e of ["pointerdown", "keydown", "wheel"]) addEventListener(e, finish, { passive: true })
  document.fonts.addEventListener?.("loadingdone", () => V && layout()); new ResizeObserver(() => { if (V && Math.abs(document.body.offsetHeight - V.tall) > 2) layout() }).observe(document.body)
  let mx = 0, my = 0; addEventListener("pointermove", (e) => {
    if (still || !V || e.pointerType === "touch") return; light.tx = e.clientX / V.w - .5; light.ty = e.clientY / V.inner - .5; const x = e.pageX, y = e.pageY, dx = clamp(e.clientX - mx, -30, 30), dy = clamp(e.clientY - my, -30, 30); mx = e.clientX; my = e.clientY
    ropes.forEach((r) => { for (let k = 1; k < NODES; k++) { const d = hypot(r.x[k] - x, r.y[k] - y); if (d < 46) { const f = (1 - d / 46) * .34; r.x[k] += dx * f; r.y[k] += dy * f } } }); wake(.3)
  }, { passive: true })
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); location.reload() })
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake() })
} else { const all = () => { drawFlat(); badges.forEach((b) => flat(b.el, 200, 200, [[badge(b.el.dataset.badge), () => true]])) }; canvas.remove(); all(); addEventListener("resize", all) }
