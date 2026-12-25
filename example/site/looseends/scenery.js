/** What the rider passes once everyone has heard, and the sun that comes up behind. Everything stands on y = 471, like the rider. */
import { arc, curve, pen } from "./art.js"
import { Y } from "./rider.js"
const oval = (p, x, y, w, h, color, more) => p.satin([[x, y - h / 2], [x, y + h / 2]], (t) => w * Math.sqrt(Math.max(.02, 1 - (t * 2 - 1) ** 2)), color, 0, { slant: .25, ...more })
const make = (draw) => { const p = pen(); draw(p); return p.done() }
export const sun = () => make((p) => {
  const c = [300, 250], n = 150; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), ray = i % 6 < 3; for (const [from, to] of [[26, 84], [80, 142]]) if (from > 26 || i % 2) p.put(c[0] + x * from, c[1] + y * from, c[0] + x * (to + (i % 3) * 3), c[1] + y * (to + (i % 3) * 3), 5.4, Y.pink, 0); if (ray) p.put(c[0] + x * 154, c[1] + y * 154, c[0] + x * (178 + (i % 6 === 1 ? 26 : 8)), c[1] + y * (178 + (i % 6 === 1 ? 26 : 8)), 4.6, Y.pink, 0) }
})
export const things = () => [
  make((p) => { p.satin([[0, 471], [0, 392]], 9, Y.tan, 0); p.layer(); oval(p, 0, 352, 76, 128, Y.green) }),
  make((p) => { p.area([[-58, 471], [-58, 404], [58, 404], [58, 471]], Y.cream, 0, { angle: 1.5, longest: 34 }); p.layer(); p.area([[-70, 406], [-42, 362], [42, 362], [70, 406]], Y.navy, 0, { angle: 1.2, longest: 30 }); p.satin([[-20, 471], [-20, 428]], 20, Y.red, 0); p.satin([[18, 432], [42, 432]], 20, Y.mustard, 0) }),
  make((p) => { p.satin([[0, 471], [0, 410]], 8, Y.tan, 0); p.layer(); for (const [y, w] of [[404, 96], [372, 78], [342, 56]]) { p.satin([[0, y - 26], [0, y + 14]], (t) => 6 + w * t, Y.green, 0, { slant: .1 }); p.layer() } }),
  make((p) => { p.satin([[0, 471], [0, 396]], 7, Y.steel, 0); p.layer(); p.satin(arc(0, 380, 13, 0, Math.PI * 2, 40), 26, Y.celeste, 0, { slant: 0 }); p.satin(arc(0, 380, 28, 0, Math.PI * 2, 50), 7, Y.cream, 0) }),
  make((p) => { p.satin([[0, 471], [0, 420]], 8, Y.tan, 0); p.layer(); oval(p, -16, 402, 50, 58, Y.green); oval(p, 18, 392, 54, 66, Y.green); p.layer(); for (const [x, y] of [[-18, 398], [14, 380], [26, 404], [-4, 412]]) p.satin(arc(x, y, 3, 0, Math.PI * 2, 12), 6, Y.red, 0, { gap: 1.8 }) }),
]
/** A cord that ties itself into a bow, `t` from 0 to 1. Returns loose thread for the loom. */
export function bow(x, y, size, t, color) {
  if (t <= 0) return []
  const right = [0, 0, .3, .13, .82, .2, 1.18, -.1, .98, -.5, .4, -.36, 0, 0], left = [0, 0, -.36, -.4, -.96, -.52, -1.2, -.1, -.82, .2, -.3, .13, 0, 0], tails = [[0, 0, .24, .34, .5, .7, .44, 1.12], [0, 0, -.22, .4, -.56, .78, -.5, 1.2]]
  const loose = 1 + .32 * (1 - Math.min(1, Math.max(0, (t - .68) / .2))) + (t > .88 ? Math.sin((t - .88) * 60) * .035 * (1 - (t - .88) / .12) : 0), at = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
  const cord = (list, k) => { const p = []; for (let i = 0; i < list.length; i += 2) p.push([x + list[i] * size * loose, y + list[i + 1] * size * loose]); const line = curve(p, 14); return { points: line.slice(0, Math.max(2, Math.ceil(line.length * k))).flat(), radius: size * .052, color, lift: 1.8 } }
  const out = []; if (t > .5) tails.forEach((l) => out.push(cord(l, at(.5, .74)))); if (t > .26) out.push(cord(left, at(.26, .56))); out.push(cord(right, at(0, .32)))
  if (t > .56) out.push({ points: [x - size * .03, y - size * .13, x, y - size * .02, x + size * .03, y + size * .12], radius: size * .085 * at(.56, .66), color, lift: 1.4 }); return out
}
