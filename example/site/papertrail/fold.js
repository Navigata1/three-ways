/**
 * A sheet of paper that can fold itself into a dart. Pure geometry: give it four angles, get the corners in space.
 * The flat sheet is `width` by `height`, centred on 0,0, with the nose at the middle of the top edge and the print facing +z.
 */
const flip = (line, [x, y]) => { const { px, py, dx, dy } = line, t = (x - px) * dx + (y - py) * dy; return [2 * (px + dx * t) - x, 2 * (py + dy * t) - y] }
/** How far a point lies beyond a crease, on the side that moves. */
const side = (line, x, y) => (y - line.py) * line.dx - (x - line.px) * line.dy
/** The part of a shape on one side of a crease: way 1 is the side that moves, -1 the side that stays. Both keep a hair more than their share, so no gap shows at the crease. */
function clip(shape, line, way, hair) {
  const out = [], d = ([x, y]) => side(line, x, y) * way + hair
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length], a = d(p), b = d(q); if (a >= 0) out.push(p)
    if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) }
  })
  const area = Math.abs(out.reduce((s, p, i) => { const q = out[(i + 1) % out.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
  return area > hair * hair * 700 ? out : null
}
/** Splits long edges, the same way on both sides of an edge, so that the sheet can bend without tearing. */
function refine(tris, longest) {
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > longest, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  for (let again = true; again;) {
    again = false; const out = []
    for (const [a, b, c] of tris) {
      const e = [far(a, b), far(b, c), far(c, a)], n = e.filter(Boolean).length
      if (!n) { out.push([a, b, c]); continue } again = true
      const [p, q, r] = e[0] && (n < 3 ? !(e[2] && !e[1]) : true) ? [a, b, c] : e[1] && !e[0] ? [b, c, a] : [c, a, b], m = mid(p, q)
      if (n === 3) { const s = mid(q, r), t = mid(r, p); out.push([p, m, t], [m, q, s], [t, s, r], [m, s, t]) }
      else if (n === 2) { const s = mid(q, r); out.push([p, m, s], [m, q, s], [p, s, r]) }
      else out.push([p, m, r], [m, q, r])
    }
    tris = out
  }
  return tris
}
export function makeSheet(width, height, { longest = width / 6 } = {}) {
  const nose = height / 2, ray = (deg) => { const a = deg * Math.PI / 180; return { px: 0, py: nose, dx: Math.sin(a), dy: -Math.cos(a) } }, hair = width * .0016, LAYER = width * .0035
  const lines = [ray(45), ray(22.5), { px: width * .085, py: 0, dx: 0, dy: -1 }] // Corners, edges, wings
  // Only the right half is worked out; the left half is its mirror image. `mask` says which creases a part lies beyond.
  let parts = [{ flat: [[0, nose], [0, -nose], [width / 2, -nose], [width / 2, nose]], mask: 0, now: (p) => p, back: (p) => p }]
  lines.forEach((line, i) => { parts = parts.flatMap((part) => {
    const here = part.flat.map(part.now), stays = clip(here, line, -1, hair), moves = clip(here, line, 1, hair)
    return [stays && { ...part, flat: stays.map(part.back) }, moves && { flat: moves.map(part.back), mask: part.mask | 1 << i, now: (p) => flip(line, part.now(p)), back: (p) => part.back(flip(line, p)) }].filter(Boolean)
  }) })
  const flat = [], uv = [], masks = [], mirror = []
  for (const m of [1, -1]) for (const { flat: f, mask } of parts) {
    const tris = []; for (let i = 1; i < f.length - 1; i++) tris.push([f[0], f[i], f[i + 1]])
    for (const [a, b, c] of refine(tris, longest)) {
      const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
      for (const [x, y] of ccw === (m === 1) ? [a, b, c] : [a, c, b]) { flat.push(x, y); uv.push(m * x / width + .5, y / height + .5); masks.push(mask); mirror.push(m) }
    }
  }
  /** Angles are { corners, edges, half, wings } in radians; 0 is flat. Every fold comes towards the reader; the wings then open outwards. */
  function folder({ corners = 0, edges = 0, half = 0, wings = 0 }) {
    const turn = [corners, edges, -wings], cs = turn.map(Math.cos), sn = turn.map(Math.sin), ch = Math.cos(half), sh = Math.sin(half), a = (1 - cs[0]) / 2, b = (1 - cs[1]) / 2
    const lift = [0, a, 3 * b, a * (1 - b) + 2 * b].map((v) => v * LAYER) // Paper has a thickness: folded layers lie on each other
    return (x, y, z, mask, m, out, at) => {
      for (let k = 0; k < 3; k++) {
        if (k === 2) z += lift[mask & 3]
        if (!(mask & 1 << k)) continue
        const l = lines[k], t = (x - l.px) * l.dx + (y - l.py) * l.dy, d = side(l, x, y), over = d * cs[k] - z * sn[k]; z = z * cs[k] + d * sn[k]; x = l.px + l.dx * t - l.dy * over; y = l.py + l.dy * t + l.dx * over
      }
      out[at] = m * (x * ch - z * sh); out[at + 1] = y; out[at + 2] = x * sh + z * ch
    }
  }
  return {
    count: masks.length, uv: new Float32Array(uv),
    /** Writes every corner into `out`. `bend(x, y)` may lift the flat sheet off its plane before it is folded. */
    pose(out, angles, bend) { const put = folder(angles); for (let i = 0; i < masks.length; i++) { const x = flat[i * 2], y = flat[i * 2 + 1], m = mirror[i]; put(x, y, bend ? bend(m * x, y) : 0, masks[i], m, out, i * 3) } return out },
    /** The folded sheet seen straight on, as flat pieces from back to front, for drawing without 3D. `map` takes a point of the flat sheet to the picture. */
    facets(angles) {
      const put = folder(angles), at = (x, y, part, m) => { const o = []; put(m * x, y, 0, part.mask, m, o, 0); return o }
      return [1, -1].flatMap((m) => parts.map((part) => {
        const o = at(0, 0, part, m), u = at(1, 0, part, m).map((v, i) => v - o[i]), v = at(0, 1, part, m).map((v, i) => v - o[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], shape = part.flat.map(([x, y]) => at(m * x, y, part, m))
        return { shape, map: [u[0], u[1], v[0], v[1], o[0], o[1]], front: n[2] > 0, facing: n.map((c) => c * Math.sign(n[2] || 1)), z: shape.reduce((s, p) => s + p[2], 0) / shape.length }
      })).sort((a, b) => a.z - b.z)
    },
  }
}
const ease = (t) => (t = Math.max(0, Math.min(1, t)), t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)
/** The whole fold as one number, 0 (flat) to 1 (a dart). */
export function dart(t) {
  const at = (a, b) => ease((t - a) / (b - a)), D = Math.PI / 180
  return { corners: (at(0, .3) * 175 + at(.27, .48) * 4.4) * D, edges: at(.27, .56) * 176 * D, half: at(.53, .82) * 86 * D, wings: at(.74, 1) * 79 * D }
}
/** Where the fold has got to at each step of a repair. */
export const STEPS = [0, .286, .548, 1]
