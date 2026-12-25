/** The embroidered rider. `phase` turns the pedals, `distance` moves the road; every owner's thread sews one part. Drawn in a box of 600 by 500. */
import { arc, curve, outline, pen, walk, yarn } from "./art.js"
export const Y = { cream: yarn("#f6e7c8"), navy: yarn("#1f2c50"), celeste: yarn("#7dd3c6"), mustard: yarn("#f0b429"), pink: yarn("#f59a94"), ink: yarn("#17161f"), skin: yarn("#9a5a34"), tan: yarn("#c98a4b"), steel: yarn("#aab4bd"), chalk: yarn("#ffffff"), tailor: yarn("#3d63b8"), red: yarn("#d8341f"), green: yarn("#2c8069") }
/** Whose thread sews what. The order is the order of the owners in the desk. */
export const PART = { chain: 0, arms: 1, front: 2, frame: 3, rear: 4, head: 5, legs: 6, jersey: 7 }
/** The road under the wheels is sewn from the start. */
export const ALWAYS = 8, START_PHASE = .9
export const TAIL = [Y.mustard, Y.cream, Y.pink, Y.celeste, Y.steel, Y.tan, Y.navy, Y.mustard]
const REAR = [150, 360], FRONT = [430, 360], CRANK = [286, 378], R = 102, HIP = [238, 164], SHOULDER = [350, 80]
const TAU = Math.PI * 2; const add = ([x, y], dx, dy) => [x + dx, y + dy], polar = ([x, y], r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r]
function knee(hip, ankle, thigh, shin) {
  const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], d = Math.min(Math.hypot(dx, dy), thigh + shin - .5), a = (thigh ** 2 - shin ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, thigh ** 2 - a * a))
  return [hip[0] + dx / d * a + dy / d * h, hip[1] + dy / d * a - dx / d * h]
}
export function rider(phase = 0, jitter = 0, distance = 0) {
  const p = pen(jitter), { satin, run, put, layer, turn } = p, marks = []
  /** Satin that is also marked in chalk while nobody has sewn it. */
  const part = (points, width, color, thread, more) => { marks[thread] = [...(marks[thread] ?? []), outline(points, width)]; satin(points, width, color, thread, more) }
  const wheel = (hub, thread, spin) => {
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + spin, [x, y] = polar(hub, 9, a + (i % 2 ? .5 : -.5)), [u, v] = polar(hub, R - 11, a); put(x, y, u, v, 1.7, Y.cream, thread) }
    layer(); satin(arc(...hub, R - 12, spin, spin + TAU, 90), 6, Y.steel, thread, { gap: 2.3, slant: .6, w: 2.4 }); layer()
    part(arc(...hub, R, spin, spin + TAU, 90), 13, Y.ink, thread, { gap: 2.35, slant: .25 }); satin(arc(...hub, 5, 0, TAU, 14), 9, Y.mustard, thread, { gap: 1.8 }); layer()
  }
  const leg = (far) => {
    const foot = polar(CRANK, 50, phase + (far ? Math.PI : 0)), ankle = add(foot, -15, -19), k = knee(HIP, ankle, 136, 126), dim = (c) => far ? c.map((v) => v * .55) : c, limb = far ? satin : part
    const crank = () => { turn(1); satin([CRANK, foot], 8, dim(Y.steel), PART.chain, { gap: 2 }); layer() }
    if (!far) crank()
    turn(far ? 3 : 0); limb([k, ankle], (t) => 29 - 15 * t + Math.sin(t * 3.1) * 5, (t) => dim(t > .66 ? t > .74 && t < .8 ? Y.red : Y.cream : Y.skin), PART.legs); layer()
    turn(far ? 3 : 2); limb([HIP, k], (t) => 48 - 17 * t, (t) => dim(t < .62 ? Y.navy : t < .67 ? Y.cream : Y.skin), PART.legs); layer()
    turn(far ? 3 : 1); limb(curve([add(foot, -25, -8), add(foot, -8, -8), add(foot, 13, -1)], 6), (t) => 17 - 8 * t, dim(Y.ink), PART.legs, { gap: 2 }); layer()
    if (far) crank(); turn(0)
  }
  run([[-10, 471], [610, 471]], Y.cream, ALWAYS, { len: 38, gap: 22, w: 4.4, shift: distance % 60 }); layer()
  leg(true); wheel(REAR, PART.rear, phase * 2); wheel(FRONT, PART.front, phase * 2 + .3)
  // Chain, ring and cog
  const links = { len: 6, gap: 1.6, w: 3.4, shift: (phase * 23) % 7.6 }; satin(arc(...REAR, 9, 0, TAU, 20), 7, Y.mustard, PART.chain, { gap: 1.8 }); run([[150, 350], [286, 355]], Y.mustard, PART.chain, links); run([[286, 401], [150, 370]], Y.mustard, PART.chain, links); layer()
  // Frame and saddle
  const tube = (a, b, w = 11.5) => part([a, b], w, Y.celeste, PART.frame, { gap: 2.2, slant: .35 })
  tube([232, 206], REAR, 7); tube(CRANK, REAR, 8); layer(); tube([228, 190], CRANK); tube([232, 216], [378, 208]); tube([386, 238], CRANK, 13); layer()
  part(arc(...CRANK, 21, phase, phase + TAU, 30), 8, Y.mustard, PART.chain, { gap: 2 }); layer()
  turn(2); part(curve([[374, 196], [387, 240], [402, 288], FRONT], 8), (t) => 13 - 6 * t, (t) => t < .32 ? Y.celeste : Y.steel, PART.head, { gap: 2.1 }); turn(0); layer()
  satin(curve([[202, 170], [222, 168], [262, 176]], 8), (t) => 17 - 11 * t, Y.ink, PART.frame, { gap: 2 }); layer()
  turn(3); part(curve([[376, 198], [380, 184], [408, 180], [436, 181], [449, 196], [443, 216], [420, 222]], 8), 8, (t) => t < .4 ? Y.steel : Y.cream, PART.arms, { gap: 2 }); turn(0); layer()
  // Body
  part(curve([[230, 168], [252, 124], [296, 88], [352, 74]], 10), (t) => 46 + 16 * Math.sin(t * 2.9) - 8 * t, (t) => t > .44 && t < .7 ? t > .49 && t < .65 ? Y.cream : Y.navy : Y.mustard, PART.jersey, { gap: 2.15, slant: .12 }); layer()
  leg(false)
  // Head and cap
  turn(1); satin([[356, 66], [374, 44]], 19, Y.skin, PART.head); layer()
  turn(0); part([[364, 33], [412, 33]], (t) => 48 * Math.sqrt(Math.max(.06, 1 - (t * 2 - 1) ** 2)), Y.skin, PART.head, { gap: 2, slant: .1 }); satin([[407, 31], [417, 37]], (t) => 11 - 5 * t, Y.skin, PART.head, { gap: 2 }); layer()
  turn(1); part(curve([[362, 30], [370, 12], [390, 5], [408, 14], [411, 23]], 8), (t) => 20 - 5 * t, (t) => t > .42 && t < .58 ? Y.red : Y.cream, PART.head, { gap: 2.1 }); part(curve([[404, 21], [418, 21], [431, 26]], 6), (t) => 9 - 4 * t, Y.cream, PART.head, { gap: 2 }); layer()
  // Near arm
  turn(0); part(curve([[384, 142], [408, 166], [437, 181]], 8), (t) => 21 - 8 * t, Y.skin, PART.arms); layer()
  turn(2); part(curve([SHOULDER, [364, 116], [386, 146]], 8), (t) => 34 - 11 * t, (t) => t > .72 ? t > .84 ? Y.skin : Y.navy : Y.mustard, PART.arms); layer()
  turn(1); satin(curve([[430, 178], [440, 180], [448, 188]], 5), 14, Y.skin, PART.arms, { gap: 2 })
  return { ...p.done(), marks }
}
/** The chalk marks a sewer follows, for the parts nobody has sewn yet: blue on pale wool, white on the rest. `pale(y)` says which. */
export function chalk(pale = () => true) {
  const p = pen(); rider(START_PHASE).marks.forEach((lines, thread) => lines.forEach((line) => { const w = walk(line, 8); for (let i = 0; i + 1 < w.length; i++) { const [a, b] = [w[i], w[i + 1]]; p.put(a[0], a[1], mixed(a[0], b[0]), mixed(a[1], b[1]), 3.4, pale(a[1]) ? Y.tailor : Y.chalk, thread, 1) } })); return p.done()
}
const mixed = (a, b) => a + (b - a) * .9
