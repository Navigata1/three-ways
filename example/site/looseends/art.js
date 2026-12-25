/** Turns drawings and lettering into stitches. Nothing here touches the page, except `letters`, which needs a scratch canvas. */
import { STRIDE } from "./loom.js"
export const yarn = (hex) => [16, 8, 0].map((s) => ((parseInt(hex.slice(1), 16) >> s) & 255) / 255).map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4))
const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }
const lerp = (a, b, t) => a + (b - a) * t

/** Points at equal steps along a line, each with its direction: [x, y, tx, ty, t]. */
export function walk(points, step) {
  const out = [], sum = [0]; for (let i = 1; i < points.length; i++) sum.push(sum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const total = sum.at(-1), n = Math.max(1, Math.round(total / step)); let k = 1
  for (let i = 0; i <= n; i++) {
    const d = total * i / n; while (k < points.length - 1 && sum[k] < d) k++
    const a = points[k - 1], b = points[k], l = sum[k] - sum[k - 1] || 1, t = (d - sum[k - 1]) / l
    out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l, i / n])
  }
  return out
}
/** A smooth line through the given points. */
export function curve(points, per = 10, closed = false) {
  const n = points.length, at = (i) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))], out = []
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let j = 0; j < per; j++) { const t = j / per, f = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]) } }
  out.push(at(closed ? 0 : n - 1)); return out
}
export const arc = (x, y, r, from = 0, to = Math.PI * 2, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n); return [x + Math.cos(a) * r, y + Math.sin(a) * r] })

/** The outline of a satin column, as one closed line. */
export function outline(points, width) {
  const l = [], r = []; for (const [x, y, tx, ty, t] of walk(points, 5)) { const h = (typeof width === "function" ? width(t) : width) / 2; l.push([x - ty * h, y + tx * h]); r.unshift([x + ty * h, y - tx * h]) }
  return [...l, ...r, l[0]]
}
/** Collects stitches in layers. `thread` says whose thread sews the stitch, so that it can appear when that thread is pulled. */
export function pen(jitter = 0) {
  const s = [], layers = []; let from = 0, turn = 0
  const put = (ax, ay, bx, by, w, c, thread, style = 0) => { const i = s.length / STRIDE; s.push(ax, ay, bx, by, w, turn * 1e6 + i, thread, rnd(i, jitter), c[0], c[1], c[2], style) }
  const self = {
    put,
    /** What follows is sewn in this turn. Layers say what lies on top; turns say what is sewn first. */
    turn(n) { turn = n; return self },
    /** Satin: stitches side by side across a line. `width` and `color` may change along it (functions of 0..1). */
    satin(points, width, color, thread, { gap = 2.2, slant = .3, w = 3 } = {}) {
      walk(points, gap).forEach(([x, y, tx, ty, t], i) => {
        const h = (typeof width === "function" ? width(t) : width) / 2, c = typeof color === "function" ? color(t) : color, a = h + (rnd(i, jitter + 1) - .5) * 1.3, b = h + (rnd(i, jitter + 2) - .5) * 1.3, k = slant * h
        if (h > .4) put(x - ty * a - tx * k, y + tx * a - ty * k, x + ty * b + tx * k, y - tx * b + ty * k, w, c, thread)
      }); return self
    },
    /** Running stitch along a line, with a gap between stitches (a negative gap overlaps them). */
    run(points, color, thread, { len = 9, gap = 3, w = 3, style = 0, shift = 0 } = {}) {
      const p = walk(points, 1), total = p.length - 1
      for (let d = -shift; d < total; d += len + gap) { const a = Math.max(0, Math.round(d)), b = Math.min(total, Math.round(d + len)); if (b - a > 1) put(p[a][0], p[a][1], p[b][0], p[b][1], w, color, thread, style) } return self
    },
    /** Fills a closed shape with rows of stitches, laid like bricks. */
    area(poly, color, thread, { angle = 0, gap = 2.2, longest = 26, w = 3 } = {}) {
      const dx = Math.cos(angle), dy = Math.sin(angle), spin = poly.map(([x, y]) => [x * dx + y * dy, y * dx - x * dy]), ys = spin.map((q) => q[1]), top = Math.min(...ys), end = Math.max(...ys)
      for (let y = top + gap / 2, row = 0; y < end; y += gap, row++) {
        const hits = []; spin.forEach((a, i) => { const b = spin[(i + 1) % spin.length]; if (a[1] <= y !== b[1] <= y) hits.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) }); hits.sort((a, b) => a - b)
        for (let i = 0; i + 1 < hits.length; i += 2) { const a = hits[i], b = hits[i + 1], n = Math.max(1, Math.round((b - a) / longest)), slip = n > 1 ? (row % 3 - 1) * longest * .28 : 0; let from = a; for (let k = 1; k <= n; k++) { const to = k === n ? b : a + (b - a) * k / n + slip; put(from * dx - y * dy, from * dy + y * dx, to * dx - y * dy, to * dy + y * dx, w, color, thread); from = to } }
      } return self
    },
    /** Closes the current layer, so that the next one casts its shadow on it. */
    layer() { const n = s.length / STRIDE; if (n > from) layers.push([from, n - from]); from = n; return self },
    done() {
      self.layer(); const rows = []; for (let i = 0; i < s.length; i += STRIDE) (rows[s[i + 6]] ??= []).push(i)
      for (const row of rows) row?.sort((a, b) => s[a + 5] - s[b + 5]).forEach((i, k) => { s[i + 5] = (k + .5) / row.length }); return { data: new Float32Array(s), layers }
    },
  }
  return self
}

/** Where the needle is after each stitch of one thread, as [x, y, x, y, ...] in sewing order. */
export function track(art, thread) {
  const d = art.data, all = []; for (let i = 0; i < d.length; i += STRIDE) if (d[i + 6] === thread) all.push([d[i + 5], d[i + 2], d[i + 3]])
  return all.sort((a, b) => a[0] - b[0]).flatMap(([, x, y]) => [x, y])
}
/** Follows the edges of a mask (alpha above one half). Returns closed lines. */
export function edges(on, w, h) {
  const next = new Map(), key = (x, y) => y * (w + 1) + x
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
    if (on(x, y) && !on(x, y - 1)) add(x, y, x + 1, y); if (on(x, y) && !on(x + 1, y)) add(x + 1, y, x + 1, y + 1)
    if (on(x, y) && !on(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (on(x, y) && !on(x - 1, y)) add(x, y + 1, x, y)
  }
  function add(a, b, c, d) { const k = key(a, b); next.has(k) ? next.get(k).push([c, d]) : next.set(k, [[c, d]]) }
  const lines = []
  for (const [k, list] of next) while (list.length) { const line = [[k % (w + 1), Math.floor(k / (w + 1))]]; let p = list.pop(); while (p) { line.push(p); const more = next.get(key(p[0], p[1])); p = more?.pop() } lines.push(line) }
  return lines
}
const soften = (line, times) => { const n = line.length; for (let t = 0; t < times; t++) line = line.map((p, i) => { const a = line[(i - 1 + n) % n], b = line[(i + 1) % n]; return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4] }); return line }

/** Embroiders text. `lines` are `{ text, x, y }` with y on the baseline, inside a box of `width` by `height`. */
export function letters({ lines, font, width, height, fill, edge, spacing = "0px", angle = -.95, gap = 2.3, w = 3.1, longest = 46, trim = 2.7, thread = 0 }) {
  const k = 2, c = document.createElement("canvas"); c.width = Math.ceil(width * k); c.height = Math.ceil(height * k); const g = c.getContext("2d", { willReadFrequently: true })
  g.scale(k, k); g.font = font; g.letterSpacing = spacing; for (const l of lines) g.fillText(l.text, l.x, l.y)
  const a = g.getImageData(0, 0, c.width, c.height).data, on = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height && a[(y * c.width + x) * 4 + 3] > 127
  const inside = (x, y) => on(Math.round(x * k), Math.round(y * k)), dx = Math.cos(angle), dy = Math.sin(angle), reach = Math.hypot(width, height) / 2 + 4, found = []
  for (let o = -reach, row = 0; o < reach; o += gap, row++) for (let t = -reach, start = null; t <= reach; t += .5) {
    const x = width / 2 - dy * o + dx * t, y = height / 2 + dx * o + dy * t, now = inside(x, y)
    if (now && start === null) start = t
    if (!now && start !== null) {
      const len = t - start; if (len > 1.5) { const parts = Math.max(1, Math.ceil(len / longest)), slip = parts > 1 ? (row % 3 - 1) * len / parts * .22 : 0; let p = start
        for (let i = 1; i <= parts; i++) { const q = i === parts ? t : start + len * i / parts + slip; found.push([width / 2 - dy * o + dx * p, height / 2 + dx * o + dy * p, width / 2 - dy * o + dx * q, height / 2 + dx * o + dy * q]); p = q } }
      start = null
    }
  }
  const rowOf = (y) => lines.findIndex((l) => y < l.y + 1) * 1e5
  found.sort((p, q) => (lines.length > 1 ? rowOf((p[1] + p[3]) / 2) - rowOf((q[1] + q[3]) / 2) : 0) + (p[0] + p[2] - q[0] - q[2]) / 2)
  const out = pen(); for (const f of found) out.put(...f, w, fill, thread); out.layer()
  if (edge) { const small = edges(on, c.width, c.height).filter((l) => l.length > 24).map((l) => soften(l, 6).map(([x, y]) => [x / k, y / k])); const place = (l) => rowOf(Math.min(...l.map((z) => z[1])) + 9) + Math.min(...l.map((z) => z[0])); small.sort((p, q) => place(p) - place(q)); for (const l of small) out.run([...l, l[0]], edge, thread + 1, { len: trim * 2.4, gap: -trim * .22, w: trim }) }
  return out.done()
}
