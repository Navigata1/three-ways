/** The same wheel as a plain drawing, for browsers without WebGL. Sizes in CSS pixels; `sun` is 1 when it comes from the right, -1 from the left. */
import { LACE, sway } from "./wheel.js"

const TAU = Math.PI * 2, { sin, cos } = Math
/** Draws the wheel and fork round 0,0. With `shadow`, everything takes that one colour. */
function wheel(g, R, slack, spin, shadow) {
  const c = (colour) => shadow ?? colour, at = (r, a) => { const s = (r + sway(a - spin, slack) * 1.1) * R; return [cos(a) * s, -sin(a) * s] }
  const ring = (r, wide, colour) => { g.beginPath(); for (let i = 0; i <= 240; i++) g[i ? "lineTo" : "moveTo"](...at(r, i / 240 * TAU)); g.closePath(); g.lineWidth = wide * R; g.strokeStyle = c(colour); g.stroke() }
  const dot = (x, y, r, colour) => { g.beginPath(); g.arc(x * R, y * R, r * R, 0, TAU); g.fillStyle = c(colour); g.fill() }
  ring(1.045, .068, "#1a1c1e"); ring(1.012, .034, "#a9845a"); ring(.962, .062, "#eceeee"); if (!shadow) { ring(.932, .007, "#8d9599"); ring(.994, .005, "#8d9599") }
  g.lineCap = "round"
  for (const l of LACE) {
    const loose = l.owner >= 0 && slack[l.owner] > .5, hub = Math.atan2(l.a.y, l.a.x) + spin, a = [cos(hub) * .112 * R, -sin(hub) * .112 * R], b = at(.93, l.rim + spin), n = at(.885, l.rim + spin)
    g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (loose ? .15 * R : 0), ...b); g.lineWidth = Math.max(1.1, R * (loose ? .0135 : .0095)); g.strokeStyle = c(loose ? "#b4140c" : "#7f888d"); g.stroke()
    g.beginPath(); g.moveTo(...n); g.lineTo(...b); g.lineWidth = R * .022; g.strokeStyle = c(loose ? "#b4140c" : "#b98d3f"); g.stroke()
  }
  dot(0, 0, .131, "#d3d8da"); if (!shadow) for (let i = 0; i < 8; i++) dot(cos(i / 8 * TAU) * .08, sin(i / 8 * TAU) * .08, .0165, "#77848a")
  // The fork, up and out of the picture
  g.save(); g.scale(R, R); g.beginPath(); g.moveTo(-.022, 0); g.bezierCurveTo(-.03, -.4, -.19, -.5, -.195, -.9); g.lineTo(-.195, -1.2); g.lineTo(-.218, -1.24); g.lineTo(-.218, -6); g.lineTo(-.042, -6); g.lineTo(-.042, -1.24); g.lineTo(-.065, -1.2); g.lineTo(-.065, -.9); g.bezierCurveTo(-.07, -.55, .024, -.4, .022, 0); g.closePath(); g.fillStyle = c("#12181a"); g.fill(); g.restore()
  dot(0, 0, .05, "#dfe3e5"); dot(0, 0, .024, "#b98d3f")
}
export function flat(canvas, w, h, { x, y, R, slack, spin = 0, sun = 1 }) {
  const k = Math.min(2, devicePixelRatio || 1), sheet = document.createElement("canvas"); for (const c of [canvas, sheet]) { c.width = w * k; c.height = h * k }
  const s = sheet.getContext("2d"), g = canvas.getContext("2d"); s.setTransform(k, 0, 0, k, (x - .42 * R * sun) * k, (y + .34 * R) * k); wheel(s, R, slack, spin, "#16242e")
  g.globalAlpha = .34; g.drawImage(sheet, 0, 0); g.globalAlpha = 1; g.setTransform(k, 0, 0, k, x * k, y * k); wheel(g, R, slack, spin)
}
