import { START, createStore, waiting, wondering, wireFoot, still, clamp, mix, settle, inOut } from "../shared/desk.js"
import { RATIO, createSky } from "./sky.js"
import * as prints from "./prints.js"
import { STEPS, dart, makeSheet } from "./fold.js"
import { RADIUS, picture } from "./drawing.js"

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, SVG = "http://www.w3.org/2000/svg"
const canvas = $("#sky"), sky = createSky(canvas), trail = $("#trail"), PAD = 170, FOLD = 1.25, LEAVE = .95
const TINT = { ines: "#ff6b4a", omar: "#ffc83d", june: "#ff9cc4", pavel: "#ffc83d", ruth: "#ff6b4a", kofi: "#ff9cc4", mei: "#ffc83d", tom: "#ff6b4a" }
const smooth = (t) => (t = clamp(t), t * t * (3 - 2 * t)), node = (name, attrs = {}, parent) => { const n = document.createElementNS(SVG, name); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.append(n); return n }
const slim = () => W < 700
let store, state = START, W = 1, V = 1, top = -PAD, ratio = 1, ride = null, bx = 0
if (sky) root.classList.add("gl"); else canvas.remove(); if (!sky || still) { root.classList.add("plain"); $(".hint").textContent = "Press a ticket to tell its owner." }

// ---- The wall: one real button for each ticket. With WebGL a folding sheet hangs over it, and the button is the copy that stays behind. ----
const far = node("g", {}, trail), bike = node("g", {}, trail), air = node("g", { "stroke-width": 2.5 }, trail)
const jobs = START.jobs.map((job, i) => {
  const li = document.createElement("li"), button = li.appendChild(document.createElement("button")); button.type = "button"; button.style.setProperty("--tint", TINT[job.id]); $("#desk").append(li)
  const j = { ...job, i, button, t: 0, goal: 0, hover: 0, over: false, gust: 0, beat: i, line: null, near: node("path", {}, air), off: node("path", {}, air), sheet: sky?.sheet({}) }
  button.addEventListener("pointermove", (e) => { if (j.goal || still) return; j.gust = Math.min(1.1, j.gust + Math.hypot(e.movementX, e.movementY) * .012); wake() })
  button.onclick = () => store.act({ type: "tell", id: job.id })
  const over = (on) => () => { j.over = on && !state.jobs[i].told; wake() }; button.addEventListener("pointerenter", over(true)); button.addEventListener("pointerleave", over(false)); button.addEventListener("focus", over(true)); button.addEventListener("blur", over(false))
  return j
})
$("[data-ride]").onclick = () => { ride = 0; wake() }
const foot = wireFoot($(".foot"), () => store)

function listen(next, how) {
  const before = state; state = next; let told = ""
  state.jobs.forEach((job, i) => {
    const j = jobs[i], [title, line] = job.told ? [`${job.owner} knows`, job.news] : [`Tell ${job.owner}`, job.bike]
    if (j.button.firstChild?.textContent !== title) j.button.replaceChildren(...[["b", title], ["span", line]].map(([tag, text]) => Object.assign(document.createElement(tag), { textContent: text })))
    j.button.setAttribute("aria-disabled", String(job.told)); j.goal = +job.told; if (job.told) j.over = false; if (job.told && !before.jobs[i].told && how.type === "tell") told = ` ${job.owner} got the text: ${job.news}`
  })
  const left = waiting(state).length; $(".foot output b").textContent = left ? wondering(state) : "Everyone knows."; $(".foot output span").textContent = told; foot(state); $("[data-ride]").hidden = left > 0 || still || !sky; if (left) ride = null; else if (how.type === "tell") ride = -1
  if (how.type === "start" || still || !sky) for (const j of jobs) j.t = j.goal ? 99 : 0
  if (how.type !== "start") still || !sky ? paint() : wake()
}

// ---- Layout: where every ticket hangs, and the path each one will fly ----
const table = (d, k, ox, oy) => { // An evenly spaced list of points along a path
  const p = node("path", { d }), l = p.getTotalLength(), n = Math.max(2, Math.ceil(l * k / 5)), out = []; for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(l * i / n); out.push([q.x * k + ox, q.y * k + oy]) }
  return { points: out, length: l * k, at: (s) => { const f = clamp(s / (l * k)) * n, i = Math.min(n - 1, Math.floor(f)), a = out[i], b = out[i + 1]; return [mix(a[0], b[0], f - i), mix(a[1], b[1], f - i)] } }
}
const curve = (a, b, c, d) => `M${a}C${b} ${c} ${d}`, unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l] }
function layout() {
  const home = $(".front").getBoundingClientRect(), y0 = home.top + scrollY, sky0 = $(".air").getBoundingClientRect(), h = home.height; W = root.clientWidth; trail.setAttribute("viewBox", `0 0 ${W} ${h}`)
  const ground = $(".wall").getBoundingClientRect().top + scrollY - y0 - 9, room = sky0.height, k = Math.min((room - parseFloat(getComputedStyle($("h1")).fontSize) * .17) / 306, W * .94 / 520), ox = sky0.left + sky0.width / 2, wide = Math.max(ox, W - ox) / k + 12, narrow = slim()
  const parts = picture({ wide, kite: narrow ? [-206, -262] : [-240, -236], cloud: narrow ? [226, -300] : [262, -238] }), oy = ground
  far.replaceChildren(); bike.replaceChildren(); Object.assign(bike, { k, reach: Math.max(ox, W - ox) + 300 * k })
  far.setAttribute("stroke-width", 3.2); bike.setAttribute("stroke-width", narrow ? 3.4 : 4.4)
  for (const j of jobs) {
    const r = j.button.getBoundingClientRect(); Object.assign(j, { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY, w: r.width, h: r.height })
    const part = parts[j.id], lift = j.h * .42, body = table(part.d, k, ox, oy), from = [j.x, j.y - y0 - lift], a = body.points[0], z = body.points.at(-1), ia = unit(a, body.points[2]), oz = unit(body.points.at(-3), z)
    const reach = Math.min(420, Math.max(90, Math.hypot(a[0] - from[0], a[1] - from[1]) * .62)), side = Math.abs(oz[0]) > .75, end = side ? [oz[0] > 0 ? W + 260 : -260, z[1] - 190] : [z[0] + oz[0] * 420, -y0 - 260]
    const near = curve(from, [from[0], from[1] - reach], [a[0] - ia[0] * reach, a[1] - ia[1] * reach], a), off = curve(z, [z[0] + oz[0] * 260, z[1] + oz[1] * 260], side ? [end[0] - oz[0] * 200, end[1]] : [end[0], end[1] + 260], end)
    j.near.setAttribute("d", near); j.off.setAttribute("d", off); const n = table(near, 1, 0, 0), o = table(off, 1, 0, 0), all = n.length + body.length + o.length
    j.flight = { near: n.length, body: body.length, off: o.length, all, y0, last: LEAVE + clamp(all / 900, 2, 3.4), at: (s) => s < n.length ? n.at(s) : s < n.length + body.length ? body.at(s - n.length) : o.at(s - n.length - body.length) }
    // The drawn line itself, a little finer than the flight. Wheels get a hub and spokes, and can turn.
    const g = node("g", {}, part.far ? far : bike); j.line = node("path", { d: `M${body.points.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}` }, g); j.wheel = part.wheel && { g, x: part.wheel[0] * k + ox, y: part.wheel[1] * k + oy, r: RADIUS * k, spokes: [] }
    if (j.wheel) { const { x, y, r } = j.wheel; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .13, l = node("path", { "stroke-width": 1.6, d: `M${x + Math.cos(a) * r * .1} ${y + Math.sin(a) * r * .1}L${x + Math.cos(a) * r * .94} ${y + Math.sin(a) * r * .94}`, pathLength: 1 }, g); j.wheel.spokes.push(l) } node("circle", { cx: x, cy: y, r: r * .1 }, g) }
    if (sky) { const q = Math.min(3, Math.max(2, ratio * 1.25)); j.sheet.print(sky.texture(prints.front(j, TINT[j.id], j.w, j.h, q)), sky.texture(prints.back(TINT[j.id], j.w, j.h, q))) }
  }
}
/** Shows the first `shown` pixels of a dashed line. The dashes always fit the line a whole number of times. */
function dashes(path, length, shown, dash, gap) {
  const n = Math.max(1, Math.round(length / (dash + gap))), step = length / n, d = step * dash / (dash + gap), full = Math.floor(shown / step), rest = shown - full * step, list = []
  if (shown >= length - .5) { path.setAttribute("stroke-dasharray", `${d} ${step - d}`); path.style.display = ""; return } path.style.display = shown > 1 ? "" : "none"
  for (let i = 0; i < full; i++) list.push(d.toFixed(2), (step - d).toFixed(2)); path.setAttribute("stroke-dasharray", [...list, Math.min(d, rest).toFixed(2), length * 2].join(" "))
}

// ---- One ticket at one moment. Everything follows from j.t, so undoing is simply running time backwards. ----
function pose(j) {
  const f = j.flight, t = Math.min(j.t, f.last), u = clamp((t - LEAVE) / (f.last - LEAVE)), s = f.all * u * u * (2 - u), size = j.w * mix(1, slim() ? .74 : .66, smooth(u / .4)), tail = s - size * .62
  dashes(j.near, f.near, clamp(tail, 0, f.near), 7, 9); dashes(j.off, f.off, clamp(tail - f.near - f.body, 0, f.off), 7, 9); for (const p of [j.near, j.off]) p.style.opacity = 1 - smooth((u - .6) / .4)
  const drawn = clamp(tail - f.near, 0, f.body); if (drawn !== j.drawn || j.of !== f) { j.drawn = drawn; j.of = f; dashes(j.line, f.body, drawn, slim() ? 8 : 12, slim() ? 7 : 9) }
  if (j.wheel) { const k = u >= 1 ? 1 : smooth((tail - f.near - f.body * .8) / (f.body * .4)); j.wheel.g.lastChild.style.opacity = k; for (const l of j.wheel.spokes) { l.setAttribute("stroke-dasharray", `${k} 2`); l.style.display = k ? "" : "none" } }
  if (!sky) return
  if (u >= 1) return j.sheet.show(false)
  if (t <= 0) return j.sheet.place({ x: j.x, y: j.y - top, z: 5 + j.hover * 16, size: j.w, curl: .1 + j.hover * .75, wind: j.gust, beat: j.beat })
  const high = clamp(j.w / 140, .5, 1), up = settle(t / .7), a = f.at(s - 26), b = f.at(s + 26), c = f.at(s), later = f.at(s + 70), before = f.at(s - 70), go = u ? unit(a, b) : [0, -1]
  const d0 = unit(before, c), d1 = unit(c, later), bend = s > 70 ? Math.atan2(d0[0] * d1[1] - d0[1] * d1[0], d0[0] * d1[0] + d0[1] * d1[1]) : 0, out = smooth((s - f.near - f.body) / f.off)
  j.sheet.place({
    x: c[0], y: (u ? c[1] : mix(j.y - f.y0, c[1], up)) + f.y0 - top + Math.sin(clamp(t / .3) * Math.PI) * 9 * (u ? 0 : 1), z: mix(mix(5, 210 * high, up), 84 * high, smooth(u / .3)) + out * 200 * high, size, toward: go,
    fold: clamp((t - .16) / (FOLD - .16)), curl: (.1 + j.hover * .75) * (1 - clamp(t / .3)) + Math.sin(clamp(t / .5) * Math.PI) * .5, wind: j.gust, beat: j.beat, roll: clamp(bend * 1.15, -1, 1) * smooth(u / .15), flap: Math.sin(t * 9 + j.i) * .05 * smooth(u * 4),
  })
}

// ---- When everyone knows, the bicycle rides out of one side of the page and in at the other, and the eight planes come back over in formation ----
const RIDE = 5.4
function parade(dt) {
  if (ride === null && !bx) return false
  if (ride !== null) {
    if (ride < 0) { if (jobs.every((j) => j.t >= j.flight.last - .2)) ride = 0; return true }
    ride += dt; const go = bike.reach, r = ride; bx = r < .5 ? -16 * Math.sin(r / .5 * Math.PI) : r < 2.2 ? go * ((r - .5) / 1.7) ** 2.1 : -go * (1 - clamp((r - 2.2) / 2.9)) ** 2.3; if (r >= RIDE) { ride = null; bx = 0 }
  } else bx = Math.abs(bx) < 1 ? 0 : bx * Math.exp(-dt * 9)
  bike.setAttribute("transform", `translate(${bx} 0)`); for (const j of jobs) if (j.wheel) j.wheel.g.setAttribute("transform", `rotate(${bx / j.wheel.r * 180 / Math.PI} ${j.wheel.x} ${j.wheel.y})`)
  return true
}
function formation() {
  const f = jobs[0].flight, w = Math.min(150, W * .2, V * .2), u = (ride - .45) / 3.7; if (ride === null || ride < 0 || u <= 0 || u >= 1) return
  jobs.forEach((j, i) => {
    const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, s = u - row * .012, lead = mix(-w * 1.5, W + w * 6.5, s), a = Math.PI * s, x = lead - row * w * 1.02, y = f.y0 + V * .43 - Math.sin(a) * V * .17 + side * row * w * .62 + Math.sin(ride * 3 + i * 1.7) * 5
    j.sheet.place({ x, y: y - top, z: w * 1.43, size: w, fold: 1, toward: [1, -Math.cos(a) * .3], roll: Math.sin(ride * 2.2 + i) * .16 - Math.cos(a) * .12, flap: Math.sin(ride * 8 + i) * .05 })
  })
}

// ---- How it works: one large ticket takes a fold at every step as you scroll, then glides down to the owner's door ----
const big = sky?.sheet({ fine: 14 }), stage = $(".stage"), steps = $$(".stage li"), door = $(".home"), scene = { q: 0 }
const step = (q, a, b) => smooth((q - a) / (b - a)), bezier = (p, t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t ** 3 * p[3][i]) }
const wanted = () => { const r = stage.getBoundingClientRect(), last = root.scrollHeight - innerHeight, s0 = r.top + scrollY, s1 = s0 + r.height - V; return scrollY < s1 ? (scrollY - s0) / (s1 - s0) * 4 : 4 + (scrollY - s1) / Math.max(1, last - s1) }
function lesson(dt) {
  if (still || !sky) return false
  const to = clamp(wanted(), -.6, 5), q = scene.q = scene.on ? scene.q + (to - scene.q) * (1 - Math.exp(-dt * 10)) : to, seen = q > -.55; scene.on = seen
  steps.forEach((li, i) => { const o = i ? step(q, i - .14, i + .06) : 1, gone = i < 3 ? step(q, i + .66, i + .84) : step(q, 3.86, 4); li.style.opacity = o * (1 - gone); li.style.visibility = o * (1 - gone) > .01 ? "" : "hidden" })
  root.classList.toggle("lit", q > 4.93)
  if (!seen) { big.show(false); return false }
  const small = slim(), size = small ? Math.min(W * .56, V * .36) : Math.min(W * .27, V * .52), swing = [1, 2, 3].map((k) => step(q, k - .28, k + .08)), left = swing[0] - swing[1] + swing[2], x = W * (small ? .5 : mix(.715, .285, left)), y = V * (small ? .38 : .5), rush = [1, 2, 3].reduce((s, k, i) => s + (i % 2 ? 1 : -1) * Math.sin(Math.PI * clamp((q - k + .28) / .36)), 0)
  const r = stage.getBoundingClientRect(), fold = STEPS[1] * step(q, .78, 1.05) + (STEPS[2] - STEPS[1]) * step(q, 1.78, 2.05) + (1 - STEPS[2]) * step(q, 2.72, 3.2), enter = Math.max(0, r.top)
  let at = [x, y + enter], toward = [Math.sin(.05 + rush * .16), -1], z = 60 + Math.abs(rush) * 80 + fold * 40, roll = rush * (small ? .1 : .32), scale = size
  if (q > 3.62) { // The glide: from where the plane hangs to the doorstep
    const t = clamp((q - 3.62) / 1.38), d = door.getBoundingClientRect(), goal = [d.left + d.width * .8, d.bottom + d.height * .02], start = [x, y], path = [start, [x + W * .04, y - V * .62], [goal[0] + W * (small ? .55 : .42), goal[1] - V * .42], goal], e = inOut(t) * .35 + t * .65, a = bezier(path, Math.max(0, e - .015)), b = bezier(path, Math.min(1, e + .015))
    at = bezier(path, e); toward = unit(a, b); const turn = clamp(Math.atan2(toward[0], -toward[1]), -2.6, 2.6); roll = Math.sin(Math.PI * Math.min(1, t * 1.15)) * .7 * Math.sign(turn || 1) * (t < .75 ? 1 : 0.6); z = mix(100, 7, smooth((t - .55) / .45)) + Math.sin(Math.PI * t) * 150; scale = mix(size, small ? 46 : 74, smooth(t / .8))
  }
  big.place({ x: at[0], y: at[1] + PAD, z, size: scale, fold, toward, roll, curl: .12 * (1 - fold), flap: Math.sin(q * 9) * .03 })
  return Math.abs(to - q) > .0015
}

// ---- The page is a sheet too: it arrives as a plane and unfolds, and folds itself up again when you leave ----
const whole = sky?.sheet({ ratio: 1, fine: 16, ink: "0.,0.,0.", soft: 14 }), ARRIVE = 2.45, GO = 1.75; let trip = null
function fold(kind, done) {
  for (const j of jobs) pose(j)
  whole.show(false); lesson(0); const k = Math.min(ratio, 3200 / Math.max(W, V)), shot = prints.photograph(k, (g) => { sky.draw(); g.drawImage(canvas, 0, -PAD, W, V + PAD * 2) })
  whole.recut(V / W); whole.print(sky.texture(shot), sky.texture(prints.plainBack(W, V, k * .6))); trip = { kind, done, t: 0 }; window.arriving = true; root.classList.add(kind); wake()
}
function travel(dt) {
  if (!trip) return false
  const come = trip.kind === "arrive", t = trip.t += dt; for (const j of jobs) j.sheet.show(false); big.show(false); for (const r of rails) r.show(false)
  if (t >= (come ? ARRIVE : GO)) { const { done } = trip; trip.done = null; if (come) { trip = null; whole.show(false); root.classList.remove("arrive") } for (const r of rails) r.set(); done?.(); return true }
  const open = come ? inOut((t - .7) / 1.65) : 1 - inOut(t / 1.15), away = come ? 1 - settle(t / 1.15) : clamp((t - .85) / .9) ** 2, side = come ? -1 : 1, bent = Math.sin(away * Math.PI * .5)
  whole.place({ x: W / 2 + side * bent * W * .95, y: V / 2 + PAD - side * away * V * .75, z: 2 + (1 - open) * 260, size: W * mix(.4, 1, open), fold: 1 - open, toward: [mix(0, come ? .75 : 1.05, bent), -1], roll: (come ? .75 : .6) * bent, curl: Math.sin(Math.PI * open) * .25 })
  sky.draw(); return true
}
for (const a of $$("[data-leave]")) a.addEventListener("click", (e) => { if (!sky || still || trip || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); fold("leave", () => { location.href = a.href }) })
addEventListener("pageshow", (e) => { if (e.persisted && trip) { trip = null; whole.show(false); root.classList.remove("leave"); fit() } })

// ---- Time ----
let raf = 0, last = 0
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }
function frame(now) {
  raf = 0; const dt = clamp((now - last) / 1000, 0, .05); last = now; if (travel(dt)) { raf = requestAnimationFrame(frame); return } let busy = false
  for (const j of jobs) {
    const end = j.flight.last; j.t = Math.min(j.t, end); if (j.goal ? j.t < end : j.t > 0) { j.t = j.goal ? Math.min(end, j.t + dt) : Math.max(0, j.t - dt * 1.9); busy = true }
    const to = +j.over; if (Math.abs(j.hover - to) > .004) { j.hover += (to - j.hover) * Math.min(1, dt * 11); busy = true } else j.hover = to
    if (j.gust > .004) { j.gust *= Math.exp(-dt * 2.1); j.beat += dt * 11; busy = true } else j.gust = 0
  }
  busy = parade(dt) || busy; paint(dt, (more) => { busy = more || busy }); if (busy) raf = requestAnimationFrame(frame)
}
function paint(dt = 0, more = () => {}) { for (const j of jobs) pose(j); formation(); more(lesson(dt)); sky?.draw() }
function follow() { top = scrollY - PAD; canvas.style.transform = `translateY(${top}px)`; for (const r of rails) r.set() }
const rails = sky ? [0, 4].map((n) => { const bar = sky.rail(prints.INK); return { show: bar.show, set() { const a = jobs[n].button.getBoundingClientRect(), b = jobs[n + 3].button.getBoundingClientRect(), on = !n || a.top > jobs[0].button.getBoundingClientRect().top + 9, c = n ? b : (jobs[4].button.getBoundingClientRect().top > a.top + 9 ? b : jobs[7].button.getBoundingClientRect()); bar.show(on); if (on) bar.place((a.left + c.right) / 2, a.top + PAD - 1, c.right - a.left + 30, 6) } } }) : []

store = createStore(listen)
function fit() {
  ratio = Math.min(2, devicePixelRatio || 1); W = root.clientWidth; V = innerHeight; if (sky) { canvas.style.height = `${innerHeight + PAD * 2}px`; sky.resize(W, innerHeight + PAD * 2, ratio) }
  layout()
  const w = Math.min(420, W * .56), k = Math.min(3, ratio * 1.2), front = prints.bigFront(w, w * RATIO, k), back = prints.bigBack("#ff6b4a", w, w * RATIO, k)
  if (sky) { big.print(sky.texture(front), sky.texture(back)); follow() }
  if (!sky || still) steps.forEach((li, i) => { // Without motion, each step shows its own finished fold
    const c = $("canvas", li) ?? document.createElement("canvas"), g = c.getContext("2d"), s = 250 * k; c.width = s; c.height = s * 1.5; c.setAttribute("aria-hidden", "true"); li.prepend(c); g.translate(s / 2, s * .75); if (i === 3) prints.plane(g, s * .86); else prints.folded(g, makeSheet(1, RATIO).facets(dart(STEPS[i])), front, back, s * .92, RATIO)
  })
  scene.q = wanted(); paint()
}
await document.fonts.ready; await Promise.all(["850 40px Besley", "800 20px Besley", "400 40px Grace", "600 16px Sometype"].map((f) => document.fonts.load(f)))
const first = sky && root.classList.contains("arrive"); if (first) jobs.filter((j) => j.goal).forEach((j, i, all) => { j.t = -.25 - i * Math.min(.55, 1.8 / all.length) })
fit(); const finger = matchMedia("(pointer: coarse)"); addEventListener("resize", () => { if (!finger.matches || root.clientWidth !== W || Math.abs(innerHeight - V) > 130) fit() }) // Not for a phone's address bar, which comes and goes while scrolling
if (sky) addEventListener("scroll", () => { follow(); wake() }, { passive: true })
if (first) {
  try { sessionStorage.setItem("papertrail", "seen") } catch { /* it will play again */ }
  fold("arrive", () => { for (const j of jobs) j.gust = .5 }); const skip = () => { if (trip?.kind === "arrive") trip.t = ARRIVE }
  for (const e of ["wheel", "touchmove", "keydown", "pointerdown"]) addEventListener(e, skip, { passive: true, once: true })
} else root.classList.remove("arrive")
