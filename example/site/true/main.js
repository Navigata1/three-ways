import { START, clamp, createStore, inOut, mix, settle, still, waiting, wireFoot, wondering } from "../shared/desk.js"
import { GAUGE, LACE, OWNER, SPOKES, sway } from "./wheel.js"
import { createStage } from "./stage.js"
import { TAG, enamel, ticket } from "./tags.js"
import { flat } from "./flat.js"
import { createSound } from "./sound.js"

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, { sin, cos, exp, abs, sign, PI, hypot } = Math, TAU = PI * 2
/** Which owner sits on which of the eight owner spokes. The three who know are side by side, so the bend is on the side of the words. */
const SEAT = { june: 0, pavel: 1, ruth: 2, ines: 3, omar: 4, kofi: 5, mei: 6, tom: 7 }, HOME = -28 * PI / 180, STORY = SEAT.ines
// The tyre, the dial and the tags are printed in this font, so it has to be there first. If it is slow, the page starts without it.
await Promise.race([document.fonts.load("800 20px Mona"), new Promise((r) => setTimeout(r, 1500))]).catch(() => {})
const canvas = $("#wheel"), stage = createStage(canvas), calm = still || !stage, sound = createSound(), list = (n = 8) => new Float32Array(n), smooth = (t) => (t = clamp(t), t * t * (3 - 2 * t))
if (calm) root.classList.add("calm"); if (!stage) canvas.remove()

// ---- What moves. Every owner has a spoke (slack), a tag (flip, swing) and a colour; `want` is where the desk says it should be. ----
let state = START, store, W = 1, H = 1, V = 1, keys = [], hung = false, awake = false, last = 0, letters = []
const now = { slack: list(), red: list(), flip: list(), hover: list(), swing: list(), ring: list(SPOKES), out: 0, story: null }, speed = { slack: list(), flip: list(), swing: list(), out: 0 }, want = list(), pointed = list(), rings = Array.from({ length: SPOKES }, () => ({ size: 0, time: 0, slow: false }))
const tale = { slack: 1, fast: 0, flip: 0, turn: 0, swing: 0, sway: 0 }, clock = { open: 99, rate: 1, ride: 99, met: false }
let angle = HOME, whirl = 0, shown = HOME, before = HOME, rush = 0, slide = 0, pose = null

const buttons = START.jobs.map((job) => {
  const button = document.createElement("button"), li = document.createElement("li"), seat = SEAT[job.id]; button.type = "button"; li.append(button); $("#desk").append(li)
  button.onclick = () => store.act({ type: "tell", id: job.id }); const over = (on) => () => { pointed[seat] = on; if (on && !calm) strike(OWNER[seat], .25); wake() }
  button.addEventListener("pointerenter", over(1)); button.addEventListener("pointerleave", over(0)); button.addEventListener("focus", over(1)); button.addEventListener("blur", over(0)); return { button, seat, id: job.id }
})
const foot = wireFoot($(".foot"), () => store), rideButton = $("[data-ride]"), soundButton = $("[data-sound]")
rideButton.onclick = () => { clock.ride = 0; wake() }
soundButton.onclick = () => { const on = sound.toggle(); soundButton.textContent = `Sound: ${on ? "on" : "off"}`; soundButton.setAttribute("aria-pressed", String(on)); if (on) for (let i = 0; i < 5; i++) setTimeout(() => sound.pluck(i * 3, .5, true), i * 70) }
if (calm || !window.AudioContext) soundButton.hidden = true

function listen(next, how) {
  const was = state; state = next; let told = ""; const start = how.type === "start"
  state.jobs.forEach((job, i) => {
    const { button, seat } = buttons[i], [title, line] = job.told ? [`${job.owner} knows`, job.bike] : [`Tell ${job.owner}`, job.bike]
    if (button.firstChild?.textContent !== title) button.replaceChildren(...[["b", title], ["span", line]].map(([tag, text]) => Object.assign(document.createElement(tag), { textContent: text }))); button.setAttribute("aria-disabled", String(job.told)); want[seat] = +!job.told
    if (start || job.told === was.jobs[i].told) return
    strike(OWNER[seat], job.told ? 1 : .5, job.told); speed.swing[seat] += job.told ? 5 : -3; if (how.type === "tell") told = `${job.owner} got the text: ${job.news}`
  })
  const left = waiting(state).length; $(".foot output b").textContent = left ? wondering(state) : "Everyone knows. The wheel is true."; $(".foot output span").textContent = told; foot(state)
  $(".live").textContent = calm ? left ? wondering(state) : "Everyone knows." : left ? `${wondering(state)} Watch the needle.` : "Everyone knows. The needle stays put."; rideButton.hidden = left > 0 || calm
  if (left) brake(); else if (!start && how.type === "tell") { clock.ride = -.55 }
  if (start || calm) { now.slack.set(want); now.red.set(want); want.forEach((w, i) => { now.flip[i] = 1 - w }); now.ring.fill(0) }
  if (!start) calm ? stills() : wake()
}
/** Sets a spoke ringing (tight) or flopping (loose), and plays it. */
function strike(n, loud, tight = LACE[n].owner < 0 || now.slack[LACE[n].owner] < .4) { const r = rings[n]; r.size = Math.max(r.size, loud * (tight ? .013 : .03)); r.time = 0; r.slow = !tight; sound.pluck(n, loud, tight) }

// ---- Where the wheel is for every scroll position ----
const lock = (() => { const l = LACE[OWNER[STORY]], a = -PI / 2 - Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x), aim = HOME - TAU * 1.9; return a + TAU * Math.round((aim - a) / TAU) })()
function layout() {
  W = root.clientWidth; V = calm ? innerHeight : $(".gauge .pin").clientHeight; H = stage && !calm ? Math.max(1, canvas.clientHeight) : V; const top = (s) => $(s).getBoundingClientRect().top + scrollY, low = V <= 520 && W < 1000, wide = W >= 1000 || low, slim = W < 700 && !low
  const M = Math.round(clamp(V * (wide ? 2.7 : 2.3), 1500, 3000)); root.style.setProperty("--m", `${M}px`)
  const A = wide ? { R: Math.min(low ? W * .2 : Math.max(W * .265, 287), V * (low ? .42 : .425)), x: W * (low ? .8 : .705), y: V * (low ? .56 : .535) } : { R: slim ? Math.min(W * .37, V * .19) : Math.min(W * .4, V * .27), x: W * (slim ? W < 350 ? .515 : .575 : .56), y: 0 }
  if (!wide) { A.y = A.R * 1.12 + (slim ? 40 : 44); $(".words").style.marginTop = `${Math.round(A.y + A.R * 1.14 - 54)}px`; A.y += top("header") /* the header starts lower under a phone's notch */ } else $(".words").style.marginTop = ""
  hung = Boolean(stage) && A.R >= 262; root.classList.toggle("hung", hung); if (!hung) for (const { button } of buttons) button.style.cssText = ""
  const hub = top(".spoke") + V * 1.25, l = LACE[OWNER[STORY]], off = l.a.x * cos(lock) - l.a.y * sin(lock), yaw = .3, line = W * (wide ? .58 : .5), size = Math.min(470, W * (wide ? .4 : .86)) / (TAG.w * M)
  const B = wide ? { R: V * .64, x: W * .65, y: V * .5 } : { R: V * (slim ? .34 : .36), x: W * .44, y: V * .19 }, D = wide ? { R: Math.min(W * (low ? .19 : .24), V * .42), x: W * .305, y: V * .53 } : { R: Math.min(W * .4, V * .26), x: W * .52, y: V * .315 }
  // On a narrow screen the wheel hangs above the words, however many lines they take
  if (!wide) for (const [p, s] of [[B, ".gauge .pin"], [D, ".end"]]) p.y = Math.min(p.y, V - ($(s).getBoundingClientRect().bottom - $("h2", $(s)).getBoundingClientRect().top) - 10 - p.R * 1.08)
  const read = wide ? [.34, .54, .5, 1] : [0, 1, 1, 1] // The shadow is lighter where there is small print to read: from, to (across the window), strength left and right
  const a = { ease: read, yaw: .5, sun: [3.6, 3, 5], deep: .9, dim: .5, pane: [-.2, 1.4, .2, .8], tags: 1, warm: 0, true: 0, ...A }, b = { ease: read, yaw: 1.42, sun: [3.1, 3.2, 4.8], deep: 1, dim: .5, pane: [-.2, 1.4, .1, .9], tags: 0, warm: .1, true: 0, ...B }
  const c = { ease: [.34, .54, 1, 1], yaw, sun: [2, 3.6, 5], deep: .6, dim: 0, pane: [-.2, 1.4, 0, 1], tags: 0, warm: .25, true: 0, R: M, x: line - off * M * cos(yaw) - .02 * M, hub }, d = { ease: wide ? [.5, .62, 1, .5] : [0, 1, 1, 1], yaw: -.5, sun: [-3.9, 2.5, 4.8], deep: .9, dim: .5, pane: [-.4, 1.2, .16, .84], tags: 0, warm: 1, true: 1, ...D }
  const g = top(".gauge"), s = top(".spoke"), e = top(".end"), rim = hub + M * .92 - V * .55, full = root.scrollHeight - H, late = wide ? 0 : g - V * .1
  keys = [[0, a, HOME], [late ? g + V * .1 : Math.min(g, V) - V * .12, b, HOME - TAU * .3], [s - V * .3, b, HOME - TAU * 1.55], [s + V * .62, c, lock], [rim, c, lock], [Math.min(e, full) - V * (wide ? .25 : .06), d, lock - TAU * .5], [Math.max(e, full) + V, d, lock - TAU * 1.1]]
  Object.assign(keys, { hub, M, line, size, wide, a, late, go: s - V * 1.14, look: low ? .24 : .46 })
  if (stage && !calm) stage.size(W, H, Math.min(devicePixelRatio || 1, W * H > 2.2e6 ? 1.5 : 2)); if (stage) printTags()
}
const texture = (cv) => stage.texture(cv)
let printed = 0
function printTags() {
  const k = Math.round(clamp(keys.a.R * Math.min(2, devicePixelRatio || 1) * 1.6, 500, 1500)); if (abs(k / printed - 1) < .2 && printTags.hung === hung) return; printed = k; printTags.hung = hung
  for (const [i, { seat }] of buttons.entries()) { const j = START.jobs[i]; stage.tags[seat].print(...[[`Tell ${j.owner}`, true], [`${j.owner} knows`, false]].map(([title, red]) => texture(hung ? enamel(title, j.bike, red, k) : enamel(j.owner[0], "", red, k)))) }
  tale.prints = $$(".spoke li").map((li, i) => texture(ticket("Ines, blue tourer", $("h3", li).textContent, $("p", li).textContent, i < 3, 1240))); tale.up = null
}
function where(y) {
  let i = 0; while (i < keys.length - 2 && y > keys[i + 1][0]) i++; const [y0, a, r0] = keys[i], [y1, b, r1] = keys[i + 1], late = i ? 0 : keys.late, u = clamp((y - y0 - late) / Math.max(1, y1 - y0 - late)), e = smooth(u), m = (k) => mix(a[k], b[k], e), v = (k) => a[k].map((n, j) => mix(n, b[k][j], e)), hy = (p) => p.hub ? p.hub - y : p.y - (p === a ? Math.min(y, late) : 0) // Above the words, the wheel leaves with the first screen and comes back from the top, so it never covers them
  const turn = i === 1 || i === 5 ? u : e, sun = v("sun"), zoom = (b.hub ? 1 : 0) - (a.hub ? 1 : 0), near = a.hub && b.hub ? 1 : zoom > 0 ? e : zoom < 0 ? 1 - e : 0
  const R = exp(mix(Math.log(a.R), Math.log(b.R), e)), up = i === 4 ? mix(hy(a) + a.R, hy(b) + b.R, e) - R : mix(hy(a), hy(b), e) // Coming away from the rim, the rim stays in the picture
  return { x: m("x"), y: up, R, yaw: m("yaw"), sun, deep: m("deep"), dim: m("dim"), warm: m("warm"), tags: i ? 0 : 1 - inOut(u / .42), true: m("true"), away: near, turn: mix(r0, r1, turn), near, leg: i, u, light: v("pane"), ease: v("ease") }
}
/** The window's light on the wall, from fractions of the window to the slanted edges the shader wants. */
function panes(p) { const lean = p.sun[1] / p.sun[0], [l, r, t, b] = p.light, right = lean > 0; return [l * W, r * W, H - b * H - (right ? W : 0) * lean, H - t * H - (right ? 0 : W) * lean] }

// ---- Time ----
/** A push and a long coast: from 0 to 1, fastest near the start. */
const coast = (u) => { const a = .1, all = a / 2 + (1 - a) / 3; u = clamp(u); return (u < a ? u * u / (2 * a) : a / 2 + (1 - a) / 3 * (1 - ((1 - u) / (1 - a)) ** 3)) / all }
const RIDE = 8, OPEN = 2.4, turned = () => TAU * 2 * (clock.ride > 0 && clock.ride < RIDE ? coast(clock.ride / RIDE) : 0)
/** Somebody undoes it while the wheel still spins: what is left of the spin becomes a swing back to rest, not a jump. */
function brake() { const far = turned(); if (far) { angle += far - TAU * 2; whirl = rush } clock.ride = 99 }
function step(dt) {
  const p = pose, damp = (x, v, to, k, c) => { v += (-(x - to) * k - v * c) * dt; return [x + v * dt, v] }
  clock.open += dt * clock.rate; clock.ride += dt
  if (p.leg >= 5 && p.u > .0 && !clock.met) { clock.met = true; clock.ride = Math.max(0, clock.ride < RIDE ? clock.ride : 0) } if (p.leg < 4) clock.met = false
  ;[angle, whirl] = damp(angle, whirl, p.turn, 34, 7)
  shown = angle + turned() - TAU * .95 * (1 - settle(clock.open / OPEN)); const moved = shown - before, spin = abs(moved) > 1 ? 0 : clamp(moved / dt, -30, 30), jolt = clamp((spin - rush) / dt, -60, 60); before = shown; rush = spin
  for (let i = 0; i < 8; i++) {
    ;[now.slack[i], speed.slack[i]] = damp(now.slack[i], speed.slack[i], want[i], 260, 13); now.red[i] += (want[i] - now.red[i]) * (1 - exp(-dt * 11)); [now.flip[i], speed.flip[i]] = damp(now.flip[i], speed.flip[i], 1 - want[i], 95, 11); now.hover[i] += (pointed[i] - now.hover[i]) * (1 - exp(-dt * 12))
    const a = LACE[OWNER[i]].rim + shown, r = .72, ax = -spin * spin * r * cos(a) - jolt * r * sin(a) + slide, ay = -spin * spin * r * sin(a) + jolt * r * cos(a), s = now.swing[i]; speed.swing[i] += (-((29 + ay) * sin(s) + ax * cos(s)) / .26 - speed.swing[i] * 2.4) * dt; now.swing[i] += speed.swing[i] * dt
    if (!p.tags) now.swing[i] = speed.swing[i] = 0; else if (abs(now.swing[i]) > PI) now.swing[i] -= TAU * sign(now.swing[i]) // A tag that went right round hangs down again
  }
  for (let n = 0; n < SPOKES; n++) { const r = rings[n]; if (!r.size) { now.ring[n] = 0; continue } r.time += dt; const left = r.size * exp(-r.time * (r.slow ? 5 : 3.2)); now.ring[n] = left * sin(r.time * (r.slow ? 24 : 88)); if (left < .0002) { r.size = 0; now.ring[n] = 0 } }
  ;[now.out, speed.out] = damp(now.out, speed.out, reading(mixed(p), shown), 520, 24)
  // The ticket on its way down one spoke
  const at = clamp((scrollY + V * keys.look - keys.hub) / keys.M, .09, .86), go = [.33, .58, .82].filter((t) => at > t).length; tale.at = at
  if (p.near > .5 && go !== tale.step) { if (tale.step !== undefined) { if (go === 3) strike(OWNER[STORY], 1, true); else if (tale.step !== 3) sound.pluck(go * 2, .3, true) } tale.step = go }
  ;[tale.flip, tale.turn] = damp(tale.flip, tale.turn, tale.step ?? 0, 60, 10.5); [tale.slack, tale.fast] = damp(tale.slack, tale.fast, tale.step === 3 ? 0 : 1, 230, 11); [tale.swing, tale.sway] = damp(tale.swing, tale.sway, 0, 70, 3.4)
}
/** What the dial says. Its pin feels the rim where the two touch. While the wheel rests it also counts the loose spokes, so the needle never stands on "true" while somebody is wondering. */
let side = -1
function reading(slack, spin, rest = 1 - clamp(abs(rush) / .5)) { const at = sway(GAUGE - spin, slack), loose = slack.reduce((s, x) => s + Math.max(0, x), 0); if (abs(at) > .002 * rest) side = sign(at); return side * hypot(at, rest * (.0075 * Math.min(1, loose) + .0012 * loose)) }
/** Slack as the story needs it: one loose spoke while we travel along it, and none at the end. */
const mixed = (p) => now.slack.map((s, i) => { s = mix(s, i === STORY ? tale.slack : s, p.near); return s * (1 - p.true) })
function restless() {
  const p = pose, moving = (x, to, v = 0, e = .0008) => abs(x - to) > e || abs(v) > e * 4; if (clock.open < OPEN + .1 || clock.ride < RIDE || moving(angle, p.turn, whirl, .0004)) return true
  for (let i = 0; i < 8; i++) if (moving(now.slack[i], want[i], speed.slack[i]) || moving(now.flip[i], 1 - want[i], speed.flip[i]) || moving(now.red[i], want[i], 0, .004) || moving(now.hover[i], pointed[i], 0, .004) || moving(now.swing[i], 0, speed.swing[i], .0016)) return true
  return rings.some((r) => r.size) || moving(now.out, reading(mixed(p), shown), speed.out, .0002) || p.near > .02 && (moving(tale.flip, tale.step ?? 0, tale.turn) || moving(tale.slack, tale.step === 3 ? 0 : 1, tale.fast) || moving(tale.swing, 0, tale.sway, .0016))
}
let slid = 0, slidBefore = 0
function draw() {
  const p = pose, w = settle(clock.open / 1.55), x = p.x + (1 - w) * (W - p.x + p.R * 1.7), near = p.near
  const s = { ...now, slack: mixed(p), red: now.red.map((r, i) => mix(r, i === STORY ? clamp(tale.slack * 1.2 - .1) : r, near) * (1 - p.true)), swing: now.swing }
  if (near > .3 && tale.prints) {
    const f = tale.flip, a = f < 1 ? 0 : 2, b = f < 2 ? 1 : 3, id = a * 10 + b; if (tale.up !== id) { stage.ticket.print(tale.prints[a], tale.prints[b]); tale.up = id }
    s.story = { spoke: OWNER[STORY], at: tale.at, slack: s.slack[STORY], size: keys.size * smooth((near - .5) / .5), swing: tale.swing, flip: f }
  }
  stage.draw({ ...p, x: near ? mix(x, stage.under(p, OWNER[STORY], tale.at, shown, s, keys.line), smooth(near)) : x, spin: shown, pane: panes(p) }, s)
  if (hung && p.tags > .3) seats(p, scrollY)
  if (p.leg < 1) type(s.slack, shown)
  // Words that would end up behind the wheel fade before it reaches them
  fade(".gauge .pin", keys.wide ? 1 : clamp(1 - (scrollY - keys.go) / (V * .18))); fade(".spoke h2", p.leg < 2 ? 1 : p.leg > 2 ? 0 : clamp(1 - (p.u - .1) / .16))
}
const faded = {}, fade = (part, o) => { if (faded[part] !== o) $(part).style.opacity = faded[part] = o }
/** Puts each real button exactly over the tag that is drawn for it. */
function seats(p, y0) { for (const { button, seat } of buttons) { const [x, y, k] = stage.middle(seat), w = TAG.w * p.R * k, h = TAG.h * p.R * k; button.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2 + y0).toFixed(1)}px) rotate(${(-now.swing[seat]).toFixed(3)}rad)` } }
/** The headline is the rim, laid out flat: every letter stands as far out of line as the rim does there. */
function type(slack, spin) { letters.forEach(({ node, a }) => { const y = sway(a - spin, slack), lean = (sway(a + .12 - spin, slack) - sway(a - .12 - spin, slack)); node.style.transform = `translateY(${(-y * 1.7).toFixed(4)}em) rotate(${(-lean * 2.1).toFixed(4)}rad)` }) }
function frame(time) {
  const all = Math.min(.05, Math.max(.001, (time - last) / 1000)); last = time; pose = where(scrollY); const n = Math.ceil(all * 125)
  slid = (1 - settle(clock.open / 1.55)) * (W / pose.R); const v = (slid - slidBefore) / all; slide = clock.open < 1.7 ? clamp((v - (frame.v ?? v)) / all, -40, 40) : 0; frame.v = v; slidBefore = slid
  const dy = clamp(scrollY - (frame.y ?? scrollY), -90, 90); frame.y = scrollY; tale.sway -= dy * .012 * pose.near; if (pose.leg === 0) for (let i = 0; i < 8; i++) speed.swing[i] += dy * .004 * (i % 2 ? 1 : -1)
  for (let i = 0; i < n; i++) step(all / n); if (clock.ride > .1 && clock.ride < RIDE * .8) chime(); draw(); awake = restless(); if (awake) requestAnimationFrame(frame)
}
let rung = 0
/** While the wheel spins, spokes sound as they pass the gauge. */
function chime() { const n = Math.floor(shown / TAU * SPOKES / 2); if (n !== rung) { rung = n; sound.pluck(((n % SPOKES) + SPOKES) % SPOKES, .16 + .2 * clamp(abs(rush) / 5), true) } }
function wake() { if (awake || !stage || calm || !store) return; awake = true; last = performance.now() - 8; requestAnimationFrame(frame) }

// ---- Strumming: the pointer plucks every spoke it crosses ----
let hand = null
addEventListener("pointermove", (e) => {
  if (calm || !pose || !(pose.leg === 0 && pose.u < .5 || pose.leg >= 5 || pose.leg === 4 && pose.u > .8)) { hand = null; return }
  const q = stage.touch(e.clientX, e.clientY), p = hand; hand = q; if (!p || hypot(...q) > 1.1 && hypot(...p) > 1.1) return; const dx = q[0] - p[0], dy = q[1] - p[1], far = hypot(dx, dy); if (far > .9 || far < 1e-4) return
  LACE.forEach(({ a, b }, n) => { const ux = b.x - a.x, uy = b.y - a.y, k = dx * uy - dy * ux; if (abs(k) < 1e-6) return; const t = ((a.x - p[0]) * uy - (a.y - p[1]) * ux) / k, s = ((a.x - p[0]) * dy - (a.y - p[1]) * dx) / k; if (t >= 0 && t < 1 && s > .04 && s < .97) { strike(n, clamp(.25 + far * 3, 0, .9)); const o = LACE[n].owner; if (o >= 0) speed.swing[o] += sign(dx) * clamp(far * 14, 0, 2.4) } }); wake()
}, { passive: true })
document.addEventListener("pointerleave", () => { hand = null })

// ---- Without motion or without WebGL: a still picture for each part ----
function stills() {
  const none = list(), shot = (host, key, slack, red, hang = 0, shift = 0, grow = 1) => {
    const box = $(host), r = box.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), k = Math.min(2, devicePixelRatio || 1); let c = $(":scope>.still", box); if (!c) { c = document.createElement("canvas"); c.className = "still"; c.setAttribute("aria-hidden", "true"); box.append(c) }
    const p = { ...key, y: host === ".front" ? key.y : key.y / V * h }
    if (!stage) return flat(c, w, h, { x: p.x + shift * w, y: p.y, R: p.R * grow, slack, spin: HOME, sun: sign(p.sun[0]) })
    W = w; H = h; stage.size(w, h, k); p.light = p.pane; stage.draw({ ...p, tags: hang, spin: HOME, pane: panes(p) }, { swing: none, hover: none, ring: list(SPOKES), flip: now.flip, slack, red, out: reading(slack, HOME, 1), story: null }); c.width = w * k; c.height = h * k; c.getContext("2d").drawImage(canvas, 0, 0)
    if (hang) seats(p, 0)
  }
  const wide = keys.wide; shot(".front", keys[0][1], now.slack, now.red, +hung, wide ? .03 : 0); shot(".gauge .pin", keys[1][1], now.slack, now.red, 0, wide ? .1 : 0, wide ? .55 : 1); shot(".end", keys[5][1], none, none, 0, 0, wide ? .92 : 1); type(now.slack, HOME)
}

// ---- Start ----
$$("h1 s").forEach((word) => { word.replaceChildren(...[...word.textContent].map((l) => l === " " ? " " : Object.assign(document.createElement("i"), { textContent: l }))) }); $("h1").setAttribute("aria-label", "Tell the owner. True the wheel."); for (const b of $$("h1 b")) b.setAttribute("aria-hidden", "true")
letters = $$("h1 i").map((node, i, all) => ({ node, a: i / all.length * TAU + .4 }))
store = createStore(listen); layout(); pose = where(scrollY); angle = shown = before = pose.turn; tale.step = undefined; now.out = reading(mixed(pose), shown)
const first = !calm && scrollY < 40 && !location.hash && !(() => { try { const s = sessionStorage.getItem("true"); sessionStorage.setItem("true", "1"); return s } catch { return null } })()
if (first) { clock.open = 0; for (const e of ["pointerdown", "keydown", "wheel", "touchmove"]) addEventListener(e, () => { clock.rate = 5 }, { passive: true, once: true }) } // Whoever starts using the page does not wait for the wheel
if (calm) stills(); else { addEventListener("scroll", wake, { passive: true }); wake() }
// A phone's address bar comes and goes while scrolling. The pinned part keeps its height through that, so the picture does too.
let size = ""; const relay = () => { const s = [root.clientWidth, calm ? innerHeight : $(".gauge .pin").clientHeight, document.body.offsetHeight, devicePixelRatio].join(); if (s === size) return; size = s; layout(); calm ? stills() : wake() }; new ResizeObserver(relay).observe(document.body); addEventListener("resize", relay)
