/** Everything printed on paper, drawn with the page's own fonts. Sizes are CSS pixels. */
export const INK = "#1a2b72", PAPER = "#fbf6ea"
const drawing = (w, h, k, draw) => { const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext("2d"); g.scale(k, k); draw(g); return c }
/** Text at x, no wider than `room`. */
function write(g, text, x, y, size, font, room = 1e4, align = "left") {
  g.textAlign = align; g.font = font.replace("$", size); const w = g.measureText(text).width; if (w > room) g.font = font.replace("$", size * room / w); g.fillText(text, x, y)
}
const HAND = "400 $px Grace", SLAB = "800 $px Besley", TYPED = "600 $px Sometype"
/** Slanted stripes, like the edge of an airmail envelope, along a line from x0,y0 to x1,y1. */
function stripes(g, x0, y0, x1, y1, deep, colours) {
  const l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / (deep * 1.25)), s = l / n; g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.beginPath(); g.rect(0, 0, l, deep); g.clip()
  for (let i = -1; i <= n; i++) { g.fillStyle = colours[(i + 9) % colours.length]; g.beginPath(); g.moveTo(i * s, deep); g.lineTo(i * s + deep * .7, 0); g.lineTo((i + 1) * s + deep * .7, 0); g.lineTo((i + 1) * s, deep); g.fill() } g.restore()
}
/** A rubber stamp: worn, slightly crooked. */
export function stamp(g, text, x, y, size, turn, colour, plain) {
  g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = g.strokeStyle = colour; g.font = SLAB.replace("$", size); g.textAlign = "center"; g.textBaseline = "alphabetic"; const w = g.measureText(text).width / 2 + size * .42
  g.fillText(text, 0, size * .35); if (!plain) { g.lineWidth = size * .1; g.strokeRect(-w, -size * .66, w * 2, size * 1.32) } g.restore()
}
/** The front of a ticket on the wall. */
export const front = (job, tint, w, h, k) => drawing(w, h, k, (g) => {
  const small = w < 112, pad = small ? 8 : 13, band = small ? 13 : 20, tab = small ? 27 : 38
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h); stripes(g, 0, band - (small ? 1 : 2), w, band - (small ? 1 : 2), small ? 6 : 9, [tint, PAPER, INK, PAPER]); g.fillStyle = "#0000"
  g.strokeStyle = "#1a2b722e"; g.lineWidth = 1; for (const y of small ? [.5, .69] : [.45, .61]) { g.beginPath(); g.moveTo(pad, h * y); g.lineTo(w - pad, h * y); g.stroke() }
  g.fillStyle = INK; write(g, job.owner, pad, h * (small ? .47 : .43), small ? 33 : w * .33, HAND, w - pad * 2); write(g, job.bike, pad, h * (small ? .66 : .585), small ? 18 : w * .165, HAND, w - pad * 2)
  if (!small) stamp(g, "READY", w * .6, h * .705, w * .115, -.1, "#e2432b")
  g.fillStyle = INK; g.fillRect(0, h - tab, w, tab); g.fillStyle = "#fff"; let size = w < 78 ? 14 : small ? 13.6 : 19; const gap = w * (small ? .088 : .1), a = gap * .5; g.font = SLAB.replace("$", size); if (w >= 78) size *= Math.min(1, (w / 2 - gap - (small ? 3 : pad * .8)) / g.measureText(job.owner).width); const y = h - tab / 2 + size * .34
  if (w < 78) return write(g, "Tell", w / 2, y, size, SLAB, w, "center")
  write(g, "Tell", w / 2 - gap, y, size, SLAB, w, "right"); write(g, job.owner, w / 2 + gap, y, size, SLAB) // Apart, so that each wing carries one word and the crease between them hides none
  g.beginPath(); g.moveTo(w / 2, y - size * .82); g.lineTo(w / 2 + a, y + size * .1); g.lineTo(w / 2, y - size * .14); g.lineTo(w / 2 - a, y + size * .1); g.fill()
})
/** The back, which becomes the wings. */
export const back = (tint, w, h, k) => drawing(w, h, k, (g) => { g.fillStyle = tint; g.fillRect(0, 0, w, h); const d = w * .062, c = [INK, PAPER, "#fff0", PAPER].map((x) => x === "#fff0" ? tint : x); stripes(g, 0, h, 0, 0, d, c); stripes(g, w, 0, w, h, d, c) })
/** Draws on the back so that the words read the right way round once that part is folded over to the front. `deg` is the angle of the crease from the middle line, at the nose. */
function onFlap(g, w, deg, draw) {
  for (const side of [-1, 1]) { // Mirror in the crease: p goes to 2(p.d)d - p, measured from the nose
    const dx = Math.sin(deg * Math.PI / 180) * side, dy = Math.cos(deg * Math.PI / 180), n = w / 2; g.save(); g.transform(2 * dx * dx - 1, 2 * dx * dy, 2 * dx * dy, 2 * dy * dy - 1, n - (2 * dx * dx - 1) * n, -2 * dx * dy * n)
    g.beginPath(); g.rect(side > 0 ? n : 0, 0, n, w * 3); g.clip(); draw(); g.restore()
  }
}
/** The large ticket that folds as you scroll: one stamp on the front, and one on each set of flaps. */
export const bigFront = (w, h, k) => drawing(w, h, k, (g) => {
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = INK; write(g, "Fettle", w * .07, w * .145, w * .088, "850 $px Besley"); write(g, "Repair ticket", w * .93, w * .14, w * .045, TYPED, 1e4, "right"); stripes(g, 0, w * .2, w, w * .2, w * .034, ["#ff6b4a", PAPER, INK, PAPER])
  g.strokeStyle = "#1a2b7238"; g.lineWidth = 1.3; for (const y of [.53, .72, 1.19, 1.37]) { g.beginPath(); g.moveTo(w * .07, w * y); g.lineTo(w * .93, w * y); g.stroke() }
  g.fillStyle = INK; write(g, "Owner", w * .07, w * .325, w * .042, TYPED); write(g, "Ines", w * .07, w * .505, w * .2, HAND); write(g, "blue tourer", w * .07, w * .69, w * .125, HAND); stamp(g, "CHECKED IN", w * .54, w * .925, w * .098, -.09, "#e2432b")
  write(g, "new chain,", w * .07, w * 1.165, w * .115, HAND); write(g, "then ready to ride", w * .07, w * 1.345, w * .115, HAND)
})
export const bigBack = (tint, w, h, k) => drawing(w, h, k, (g) => {
  g.drawImage(back(tint, w, h, k), 0, 0, w, h); onFlap(g, w, 45, () => stamp(g, "QUOTED", w / 2, w * .4, w * .118, 0, INK, true)); onFlap(g, w, 22.5, () => { stamp(g, "ON", w * .5, w * .43, w * .085, 0, INK, true); stamp(g, "ORDER", w * .5, w * .57, w * .085, 0, INK, true) })
})

/** A picture of what is on screen now, so that the page itself can be folded. It knows the few things this page is made of: plain and shaded backgrounds, words, and drawn lines. `over` draws the layer on top. */
export const photograph = (k, over) => {
  const W = document.documentElement.clientWidth, H = innerHeight
  return drawing(W, H, k, (g) => {
    const ground = (s, r) => {
      const stops = [...s.backgroundImage.matchAll(/(rgba?\([^)]+\))(?:\s+([\d.]+)(deg|%))?/g)], n = stops.length - 1
      if (s.backgroundColor !== "rgba(0, 0, 0, 0)") { g.fillStyle = s.backgroundColor; g.fillRect(r.left, r.top, r.width, r.height) }
      if (n < 1) return
      const round = s.backgroundImage.startsWith("conic"), fill = round ? g.createConicGradient(0, r.left + r.width / 2, r.top) : g.createLinearGradient(0, r.top, 0, r.bottom)
      let last = 0; stops.forEach(([, colour, at], i) => fill.addColorStop(last = Math.max(last, at === undefined ? i / n : at / (round ? 360 : 100)), colour)); g.fillStyle = fill; g.fillRect(r.left, r.top, r.width, r.height)
    }
    const words = (node, s) => {
      g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = s.color; g.textAlign = "left"
      const spaced = "letterSpacing" in g, range = document.createRange(), m = g.measureText("x"), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent; if (spaced) g.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing
      for (const w of node.data.matchAll(spaced ? /\S+/g : /\S/g)) {
        range.setStart(node, w.index); range.setEnd(node, w.index + w[0].length); const b = range.getClientRects()[0]; if (!b || b.bottom < 0 || b.top > H) continue
        const y = b.top + (b.height - up - down) / 2 + up; g.fillText(w[0], b.left, y); if (s.textDecorationLine === "underline") g.fillRect(b.left, y + parseFloat(s.fontSize) * .2, b.width, 2)
      }
    }
    const line = (el, s, seen) => {
      const m = el.getScreenCTM(), round = el.tagName === "circle", p = round ? new Path2D() : new Path2D(el.getAttribute("d")), cast = s.filter.match(/(rgba?\([^)]+\)) (\S+)px (\S+)px (\S+)px/); if (round) p.arc(el.cx.baseVal.value, el.cy.baseVal.value, el.r.baseVal.value, 0, 7)
      g.save(); g.globalAlpha = seen; g.transform(m.a, m.b, m.c, m.d, m.e, m.f)
      if (cast) { g.shadowColor = cast[1]; g.shadowOffsetX = cast[2] * k; g.shadowOffsetY = cast[3] * k; g.shadowBlur = cast[4] * k * 2 }
      if (s.fill !== "none") { g.fillStyle = s.fill; g.fill(p) }
      if (s.stroke !== "none") {
        const whole = el.hasAttribute("pathLength") ? el.getTotalLength() : 1; g.strokeStyle = s.stroke; g.lineWidth = parseFloat(s.strokeWidth); g.lineCap = s.strokeLinecap
        g.setLineDash(s.strokeDasharray === "none" ? [] : s.strokeDasharray.split(/[ ,]+/).map((v) => parseFloat(v) * whole)); g.stroke(p)
      }
      g.restore()
    }
    const walk = (el, seen) => {
      const s = getComputedStyle(el), o = seen * s.opacity, on = s.visibility === "visible"; if (s.display === "none" || o < .01 || ["cover", "sky"].includes(el.id)) return
      if (el instanceof SVGGeometryElement) { if (on) line(el, s, o); return }
      if (on && el instanceof HTMLElement) { const r = el.getBoundingClientRect(); g.globalAlpha = o; if (r.bottom > 0 && r.top < H) ground(s, r) }
      for (const n of el.childNodes) if (n.nodeType === 1) walk(n, o); else if (n.nodeType === 3 && on && s.color !== "rgba(0, 0, 0, 0)" && n.data.trim()) { g.globalAlpha = o; words(n, s) }
    }
    g.fillStyle = getComputedStyle(document.documentElement).backgroundColor; g.fillRect(0, 0, W, H); walk(document.body, 1); g.globalAlpha = 1; over(g)
  })
}
/** The same folded sheet without 3D: each facet is flat, so the print can simply be stretched onto it. */
export function folded(g, facets, front, back, size, ratio) {
  const sun = [-.4, .6, .69]
  for (const { shape, map: [a, b, c, d, e, f], front: face, facing } of facets) {
    g.save(); g.scale(size, size); g.beginPath(); for (const [x, y] of shape) g.lineTo(x, -y); g.closePath(); g.clip(); g.transform(a, -b, -c, d, e - a / 2 + c * ratio / 2, b / 2 - f - d * ratio / 2); g.drawImage(face ? front : back, 0, 0, 1, ratio)
    const l = Math.hypot(...facing), light = facing.reduce((s, v, i) => s + v / l * sun[i], 0) / sun[2]; g.fillStyle = light < 1 ? `rgba(26,43,114,${Math.min(.5, (1 - light) * .5)})` : `rgba(255,255,255,${Math.min(.3, (light - 1) * .5)})`; g.fillRect(0, 0, 1, ratio); g.restore()
  }
}
/** The finished plane, seen from behind and a little above. For readers who get still pictures. */
export function plane(g, size) {
  const N = [.36, -.5], L = [-.5, .02], A = [-.13, .2], K = [-.03, .5], B = [.03, .27], R = [.36, .47], part = (fill, ...p) => { g.beginPath(); for (const [x, y] of p) g.lineTo(x * size, y * size); g.closePath(); g.fillStyle = fill; g.fill() }, along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
  part("#d9543a", N, B, R); part("#cfd6e6", N, A, K); part("#fbf6ea", N, K, B); part("#ff6b4a", N, L, A)
  for (const [from, to, inner] of [[N, L, A], [N, R, B]]) for (let i = 1; i < 9; i++) { const t = .2 + i * .085, a = along(from, to, t), b = along(from, to, t + .05), c = along(from, inner, t + .05), d = along(from, inner, t); part(i % 2 ? INK : "#fbf6ea", a, b, along(b, c, .16), along(a, d, .16)) }
}
export const plainBack = (w, h, k) => drawing(w, h, k, (g) => { g.fillStyle = "#eef7fc"; g.fillRect(0, 0, w, h); const d = Math.min(w, h) * .05, c = ["#ff6b4a", "#eef7fc", INK, "#eef7fc"]; stripes(g, 0, h, 0, 0, d, c); stripes(g, w, 0, w, h, d, c) })
