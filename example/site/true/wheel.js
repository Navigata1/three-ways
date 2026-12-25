/** A bicycle wheel in its fork, with a dial gauge on the rim. 32 steel spokes, of which eight belong to owners. Lengths are in rim radii; the axle points at the reader. */
import * as T from "../shared/three.js"

/** Where the dial gauge touches the rim, a little below nine o'clock. */
export const GAUGE = Math.PI * 1.045
export const SPOKES = 32, OWNER = [0, 5, 8, 13, 16, 21, 24, 29] // Neighbours pull to opposite sides, so slack ones bend the rim into an S.
const { sin, cos, PI } = Math, TAU = PI * 2, RIM = .935, FLANGE = .112, SPREAD = .118, SWAY = .05
const v3 = (x, y, z) => new T.Vector3(x, y, z)
/** Where each spoke starts on the hub and ends at the rim: three crosses, like a real 32-hole wheel. `out` is the side of the flange it runs on. */
export const LACE = Array.from({ length: SPOKES }, (_, i) => {
  const rim = i / SPOKES * TAU, side = i % 2 ? 1 : -1, out = (i >> 1) % 2 ? 1 : -1, hub = rim + out * 3 * TAU / 16
  return { rim, side, out, a: v3(cos(hub) * FLANGE, sin(hub) * FLANGE, side * (SPREAD + out * .0125)), b: v3(cos(rim) * RIM, sin(rim) * RIM, side * .012), owner: OWNER.indexOf(i) }
})
/** How far the rim is pushed sideways at an angle. The shader below does the same sum. */
export const sway = (angle, slack) => OWNER.reduce((s, n, i) => { const d = ((angle - n / SPOKES * TAU) % TAU + TAU + PI) % TAU - PI; return s + slack[i] * (i % 2 ? -1 : 1) * Math.exp(-d * d * 5) }, 0) * SWAY

/** Every material on the wheel shares these numbers, so rim, spokes and shadow always bend together. */
export const bend = { uSlack: { value: new Float32Array(8) }, uRed: { value: new Float32Array(8) }, uRing: { value: new Float32Array(SPOKES) }, uDown: { value: new T.Vector2(0, -1) } }
const WARP = `
uniform float uSlack[8], uRed[8], uRing[32]; uniform vec2 uDown; attribute vec4 aSpoke; varying float vRed;
float swayAt(float a){float z=0.;${OWNER.map((n, i) => `{float d=mod(a-${(n / SPOKES * TAU).toFixed(4)}+3.14159265,6.2831853)-3.14159265;z${i % 2 ? "-" : "+"}=uSlack[${i}]*exp(-d*d*5.);}`).join("")}return z*${SWAY};}`
/** aSpoke = (spoke number or -1, owner or -1, 0 at the hub to 1 at the rim, how much the rim's bend moves this point) */
const MOVE = `
{ float at=atan(position.y,position.x); vRed=0.;
  if(aSpoke.x>=0.){ int n=int(aSpoke.x+.5); at=float(n)/32.*6.2831853; float belly=sin(clamp(aSpoke.z,0.,1.)*3.14159265); vec2 along=vec2(cos(at),sin(at)), across=vec2(-along.y,along.x); transformed.xy+=across*belly*uRing[n];
    if(aSpoke.y>=0.){ int k=int(aSpoke.y+.5); vRed=uRed[k]; transformed.xy+=across*dot(uDown,across)*belly*uSlack[k]*.075; transformed.z+=belly*uSlack[k]*.03; } }
  transformed.z+=swayAt(at)*aSpoke.w; }`
function follow(material) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, bend)
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${WARP}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${MOVE}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n if(aSpoke.w>0.){float a=atan(position.y,position.x),e=.02;float slope=(swayAt(a+e)-swayAt(a-e))/(2.*e)/max(length(position.xy),.2)*aSpoke.w;objectNormal=normalize(objectNormal-vec3(-sin(a),cos(a),0.)*slope*objectNormal.z);}`)
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vRed;").replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.012,.008),vRed);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor*=1.-vRed;").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.5,vRed);")
  }
  material.customProgramCacheKey = () => "true-wheel"; return material
}
const tag = (geo, fill) => { const n = geo.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(fill(i), i * 4); geo.setAttribute("aSpoke", new T.BufferAttribute(a, 4)); return geo }, still = [-1, -1, 0, 0]
/** Turns a profile of [radius, z] pairs round the axle. */
const turned = (profile, seg, carry) => tag(new T.LatheGeometry(profile.map(([r, z]) => new T.Vector2(r, z)), seg).rotateX(PI / 2), () => [-1, -1, 0, carry])
function merge(list) {
  const names = Object.keys(list[0].attributes), out = new T.BufferGeometry(), index = []; let base = 0
  for (const n of names) { const size = list[0].attributes[n].itemSize, a = new Float32Array(list.reduce((s, g) => s + g.attributes[n].count, 0) * size); let o = 0; for (const g of list) { a.set(g.attributes[n].array, o); o += g.attributes[n].array.length } out.setAttribute(n, new T.BufferAttribute(a, size)) }
  for (const g of list) { const n = g.attributes.position.count; if (g.index) for (const i of g.index.array) index.push(i + base); else for (let i = 0; i < n; i++) index.push(i + base); base += n }
  out.setIndex(index); return out
}
/** A round bar along a line, thinner in the middle like a butted spoke. */
function rod(a, b, radius, info, { seg = 28, round = 8, waist = 1, tip = 1 } = {}) {
  const len = a.distanceTo(b), g = new T.CylinderGeometry(1, 1, 1, round, seg, false), p = g.attributes.position, t = []
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) + .5, r = radius * (k > .1 && k < .9 ? waist : 1) * (k > .99 ? tip : 1); t.push(k); p.setXYZ(i, p.getX(i) * r, k * len, p.getZ(i) * r) }
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize())); g.translate(a.x, a.y, a.z); return tag(g, (i) => info(t[i]))
}
/** A flat plate with round holes, its edges softened. */
function plate(r, thick, holes) {
  const s = new T.Shape().absarc(0, 0, r, 0, TAU, false); for (const [x, y, q] of holes) s.holes.push(new T.Shape().absarc(x, y, q, 0, TAU, true))
  return new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .0022, bevelThickness: .0022, bevelSegments: 2, curveSegments: 28 }).translate(0, 0, -thick / 2)
}
/** Tan side walls with the threads of the casing showing, and the maker's name printed four times round. */
function sidewall() {
  const c = document.createElement("canvas"), g = c.getContext("2d"), w = c.width = 4096, h = c.height = 176; g.fillStyle = "#a38a64"; g.fillRect(0, 0, w, h); g.lineWidth = 1.2
  for (const [colour, lean] of [["#846c4a40", 1], ["#cbb38a40", -1]]) { g.strokeStyle = colour; g.beginPath(); for (let x = -h; x < w + h; x += 8) { g.moveTo(x, 0); g.lineTo(x + h * lean, h) } g.stroke() }
  g.fillStyle = "#17191a"; g.fillRect(0, 0, w, 5); g.font = "800 82px Mona, sans-serif"; g.letterSpacing = "10px"; g.textBaseline = "middle"; g.fillText("FETTLE", 300, h * .56); g.font = "700 44px Mona, sans-serif"; g.letterSpacing = "6px"; g.fillText("RUNS TRUE", 830, h * .58)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.set(4, 1); t.anisotropy = 16; return t
}
export const metal = (color, roughness, more = {}) => new T.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more })

export function buildWheel() {
  const wheel = new T.Group(), depth = follow(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }))
  const add = (geo, mat) => { const m = new T.Mesh(geo, follow(mat)); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depth; wheel.add(m) }
  // Rim: a box section, with the brake track turned on a lathe
  add(turned([[1.008, -.026], [1.012, -.033], [1.0, -.0345], [.958, -.0345], [.945, -.03], [.932, -.012], [.932, .012], [.945, .03], [.958, .0345], [1.0, .0345], [1.012, .033], [1.008, .026], [.985, .022], [.985, -.022], [1.008, -.026]], 288, 1), metal(0xd3d8dc, .22))
  add(merge([-1, 1].map((s) => turned([[.961, s * .0351], [1.0, s * .0351]], 288, 1))), metal(0x979da1, .36, { side: T.DoubleSide }))
  // Tyre: tan side walls, black tread with four ribs
  const ring = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [1.034 + cos(a) * .046, sin(a) * .046] })
  add(merge([[-2.55, -1], [1, 2.55]].map(([a, b]) => turned(ring(a, b, 12), 288, 1))), new T.MeshPhysicalMaterial({ map: sidewall(), roughness: .88, side: T.DoubleSide }))
  add(merge([turned([[1.0565, -.039], ...ring(-1, 1, 14).map(([r, z]) => [r + .0016, z * 1.03]), [1.0565, .039]], 288, 1), ...[-.02, -.0067, .0067, .02].map((z) => turned([[1.0795, z - .0018], [1.082 - Math.abs(z) * .16, z], [1.0795, z + .0018]], 288, 1))]), new T.MeshPhysicalMaterial({ color: 0x141618, roughness: .74, side: T.DoubleSide }))
  // Spokes, with their bends and heads at the hub and brass nipples at the rim
  const steel = metal(0xd9dee1, .2), ends = (l, i) => { const far = v3(l.a.x, l.a.y, l.side * (SPREAD - l.out * .013)); return [rod(l.a, far, .0062, () => [i, l.owner, 0, 0], { seg: 1 }), rod(far, v3(far.x, far.y, far.z - l.side * l.out * .006), .0112, () => [i, l.owner, 0, 0], { seg: 1, round: 26, tip: .62 })] }
  add(merge(LACE.flatMap((l, i) => [rod(l.a, l.b, .0062, (t) => [i, l.owner, t, t], { waist: .86 }), ...ends(l, i)])), steel)
  add(merge(LACE.map((l, i) => { const d = l.b.clone().sub(l.a).normalize(); return rod(l.b.clone().addScaledVector(d, -.05), l.b.clone().addScaledVector(d, .004), .0118, () => [i, l.owner, 1, 1], { seg: 2, round: 6 }) })), metal(0xc69a48, .26))
  // Hub: two drilled flanges on a polished shell
  const h = SPREAD, bores = [...LACE.filter((l) => l.side > 0).map((l) => [l.a.x, l.a.y, .0088]), ...Array.from({ length: 8 }, (_, i) => [cos(i / 8 * TAU) * .074, sin(i / 8 * TAU) * .074, .0165])], other = [...LACE.filter((l) => l.side < 0).map((l) => [l.a.x, l.a.y, .0088]), ...bores.slice(16)]
  add(tag(merge([plate(.131, .009, bores).translate(0, 0, h), plate(.131, .009, other).translate(0, 0, -h)]), () => still), metal(0x7b8186, .25))
  add(turned([[0, -h - .034], [.05, -h - .034], [.053, -h - .008], [.05, -h + .012], [.037, -h + .035], [.031, 0], [.037, h - .035], [.05, h - .012], [.053, h + .008], [.05, h + .034], [0, h + .034]], 72, 0), metal(0xe6e9ec, .13))
  add(tag(merge([-1, 1].map((s) => new T.CylinderGeometry(.033, .033, .02, 6).rotateX(PI / 2).translate(0, 0, s * (h + .046)))), () => still), metal(0x8f979d, .34))
  // Valve, halfway between two spokes
  const va = TAU / 64 * 3, at = (r) => v3(cos(va) * r, sin(va) * r, 0), carried = () => [-1, -1, 0, 1]
  add(rod(at(.93), at(.8), .0085, carried, { seg: 2 }), metal(0xc69a48, .26)); add(rod(at(.83), at(.775), .012, carried, { seg: 2, tip: .7 }), new T.MeshPhysicalMaterial({ color: 0x141618, roughness: .6 }))
  return wheel
}
/** A tube along a line of points, its two half-widths changing on the way. */
function sweep(points, wide, deep, round = 28) {
  const n = points.length, pos = [], idx = [], X = v3(1, 0, 0)
  points.forEach((p, i) => { const dir = points[Math.min(n - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize(), z = X.clone().cross(dir).normalize(), x = dir.clone().cross(z).normalize(); for (let k = 0; k <= round; k++) { const a = k / round * TAU, q = p.clone().addScaledVector(x, cos(a) * wide(i / (n - 1))).addScaledVector(z, sin(a) * deep(i / (n - 1))); pos.push(q.x, q.y, q.z) } })
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < round; k++) { const a = i * (round + 1) + k, b = a + round + 1; idx.push(a, a + 1, b, b, a + 1, b + 1) }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
/** The fork comes down from the top of the page and holds the axle. A dial gauge on a steel arm feels the rim as it passes. */
export function buildFork() {
  const fork = new T.Group(), paint = new T.MeshPhysicalMaterial({ color: 0x0e1315, roughness: .34, clearcoat: 1, clearcoatRoughness: .06 }), chrome = metal(0xe3e7ea, .1), brass = metal(0xc69a48, .24), dark = new T.MeshPhysicalMaterial({ color: 0x14191b, roughness: .5 })
  const add = (g, m, to = fork) => { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; to.add(x); return x }, disc = (r, len, z, seg = 48, r2 = r) => new T.CylinderGeometry(r2, r, len, seg).rotateX(PI / 2).translate(0, 0, z)
  const TOP = 1.2, RAKE = .13, ease = (t) => t * t * (3 - 2 * t), leg = (s, t) => v3(-RAKE * ease(Math.min(1, t / .62)), t * TOP, s * (.205 - .085 * ease(t))), cut = .36
  for (const s of [-1, 1]) {
    const part = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => leg(s, a + (b - a) * i / n)), wide = (t) => .023 + .041 * ease(t), deep = (t) => .021 + .021 * ease(t)
    add(sweep(part(.03, cut, 26), (t) => wide(.03 + t * (cut - .03)), (t) => deep(.03 + t * (cut - .03))), chrome); add(sweep(part(cut, 1, 34), (t) => wide(cut + t * (1 - cut)) + .0012, (t) => deep(cut + t * (1 - cut)) + .0012), paint)
    add(sweep(part(cut - .004, cut + .006, 1), () => wide(cut) + .0034, () => deep(cut) + .0034), brass) // A fine brass line where the paint starts
    add(plate(.046, .014, [[0, 0, .017]]).translate(0, 0, s * .205), chrome); add(disc(.03, .008, s * .218), chrome); add(disc(.031, .026, s * .234, 6), chrome); add(new T.SphereGeometry(.022, 24, 12).scale(1, 1, .8).translate(0, 0, s * .246), chrome); add(disc(.0135, .1, s * .18, 20), chrome)
  }
  add(sweep(Array.from({ length: 25 }, (_, i) => { const u = i / 12 - 1; return v3(-RAKE, TOP + .05 * Math.sqrt(1 - u * u * .92) - .012, u * .158) }).map((p) => p), () => .068, () => .046), paint); for (const s of [-1, 1]) add(new T.SphereGeometry(1, 32, 20).scale(.068, .05, .04).translate(-RAKE, TOP + .003, s * .152), paint) // Crown
  add(new T.CylinderGeometry(.078, .09, .035, 64).translate(-RAKE, TOP + .1, 0), chrome); add(new T.CylinderGeometry(.092, .078, .03, 64).translate(-RAKE, TOP + .14, 0), chrome); add(new T.CylinderGeometry(.088, .088, 6, 64, 1, true).translate(-RAKE, TOP + 3.155, 0), paint); add(new T.CylinderGeometry(.0915, .0915, .02, 64).translate(-RAKE, TOP + .18, 0), brass)
  // The gauge: an arm on the axle, a dial, and a plunger that rests on the rim
  const dial = new T.Group(), needle = new T.Group(), rod = new T.Group(), gauge = new T.Group(); gauge.rotation.z = GAUGE - PI; dial.position.set(-.975, 0, .37); fork.add(gauge); gauge.add(dial, rod); rod.position.set(-.975, 0, 0)
  const s = new T.Shape(); s.moveTo(.045, .03); s.lineTo(-.96, .017); s.absarc(-.975, 0, .02, PI / 2, -PI / 2, false); s.lineTo(.045, -.03); s.absarc(.0, 0, .054, -.58, .58, false); s.closePath(); s.holes.push(new T.Path().absarc(0, 0, .032, 0, TAU, true))
  add(new T.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, .272), metal(0x7a8085, .3), gauge); add(disc(.043, .014, .297, 60), dark); add(disc(.02, .024, .304, 6), brass)
  add(disc(.0085, .3, .19, 20), chrome, rod); add(new T.SphereGeometry(.0145, 20, 14).translate(0, 0, .046), brass, rod); add(disc(.017, .1, .318, 28).translate(-.975, 0, 0), chrome, gauge)
  const face = document.createElement("canvas"), g = face.getContext("2d"); face.width = face.height = 640; g.translate(320, 320); g.fillStyle = "#f8f6ef"; g.beginPath(); g.arc(0, 0, 320, 0, 7); g.fill(); g.fillStyle = "#12181a"
  for (let i = -20; i <= 20; i++) { g.save(); g.rotate(i * .125); const big = i % 5 === 0; g.fillRect(big ? -5 : -2.2, -282, big ? 10 : 4.4, big ? 58 : 30); g.restore() }
  g.strokeStyle = "#12181a"; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, 196, -PI / 2 - .19, -PI / 2 + .19); g.stroke(); g.font = "700 58px Mona, sans-serif"; g.textAlign = "center"; g.fillText("true", 0, 132)
  const print = new T.CanvasTexture(face); print.colorSpace = T.SRGBColorSpace; print.anisotropy = 8
  add(disc(.145, .05, 0, 80), chrome, dial); add(new T.CircleGeometry(.134, 72).translate(0, 0, .0258), new T.MeshPhysicalMaterial({ map: print, roughness: .55, clearcoat: .6, clearcoatRoughness: .03 }), dial); add(new T.TorusGeometry(.139, .0095, 16, 96).translate(0, 0, .027), chrome, dial); add(disc(.024, .03, 0, 40).rotateX(PI / 2).translate(0, .16, 0), chrome, dial)
  add(new T.BoxGeometry(.0052, .118, .003).translate(0, .043, .034), new T.MeshPhysicalMaterial({ color: 0x12181a, roughness: .4 }), needle); add(disc(.012, .01, .034, 28), dark, needle); dial.add(needle)
  return {
    fork,
    /** Turns the dial to the reader and shows how far the rim is out, in rim radii. */
    read(out, yaw, away = 0) { const turn = GAUGE - PI - away * 1.6; gauge.rotation.z = turn; dial.rotation.set(0, -yaw * .86, 0); dial.rotateZ(-turn); rod.position.z = Math.max(-.008, out); needle.rotation.z = -Math.max(-2.4, Math.min(2.4, out * 40)) },
  }
}
/** What the metal reflects: a dim workshop with one tall window on the sunny side, the pale wall, and a lamp behind. */
export function studio(renderer) {
  const room = new T.Scene(), glow = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m) }
  room.add(new T.Mesh(new T.BoxGeometry(24, 20, 24), new T.MeshBasicMaterial({ color: 0x23292b, side: T.BackSide })))
  for (const x of [-1, 1]) for (const y of [-1, 0, 1]) glow(2.7, 3.2, 8.4 - x * .5, 2.6 + y * 3.7, 4.6 + x * 1.55, 0xfff3e0, 5.6) // Window
  glow(20, 14, 0, 0, -10, 0xd5d9d4, .62); glow(16, 5, 0, -8.6, 2, 0xb59a78, .5) // The wall it hangs in front of, and the bench
  glow(1.1, 9, -9, 1.5, 3.5, 0xdfeaff, 4.2); glow(7, 1.2, -2, 9, 4, 0xffffff, 5) // A strip of sky, and a tube lamp
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(room, .008).texture; p.dispose(); return t
}
