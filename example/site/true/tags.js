/** Enamel name tags, one hung on each owner's spoke. Red: has not heard. White: knows. */
import * as T from "../shared/three.js"
import { metal } from "./wheel.js"

export const TAG = { w: .35, h: .19, drop: .148 } // In rim radii; `drop` is from the spoke down to the middle of the tag
const RED = "#b4140c", WHITE = "#f6f4ec", INK = "#12181a", corner = .022

const outline = (s, w, h, r) => { s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false); s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, false); return s }
/** One side of a tag as a picture, `k` pixels to a rim radius. */
export function enamel(title, line, red, k) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), w = c.width = Math.round(TAG.w * k), h = c.height = Math.round(TAG.h * k), fg = red ? "#fff7ea" : INK
  g.fillStyle = red ? RED : WHITE; g.fillRect(0, 0, w, h)
  g.strokeStyle = fg; g.globalAlpha = .9; g.lineWidth = w * .008; g.beginPath(); g.roundRect(w * .035, w * .035, w * .93, h - w * .07, corner * k * .55); g.stroke(); g.globalAlpha = 1
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "alphabetic"
  const fit = (text, weight, size, room) => { g.font = `${weight} ${size}px Mona, sans-serif`; const wide = g.measureText(text).width; if (wide > room) g.font = `${weight} ${size * room / wide}px Mona, sans-serif` }
  if (!line) { fit(title, 800, h * .62, w * .7); g.fillText(title, w / 2, h * .76); return c }
  fit(title, 800, h * .33, w * .82); g.fillText(title, w / 2, h * .575); fit(line, 600, h * .195, w * .82); g.fillText(line, w / 2, h * .81)
  return c
}
/** A repair ticket at one step: whose bike it is, where it stands, and what that means. */
export function ticket(owner, title, words, red, w) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), h = c.height = Math.round(w * TAG.h / TAG.w), fg = red ? "#fff7ea" : INK, x = w * .075; c.width = w
  g.fillStyle = red ? RED : WHITE; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = fg; g.lineWidth = w * .005; g.beginPath(); g.roundRect(w * .026, w * .026, w * .948, h - w * .052, w * .034); g.stroke()
  g.font = `600 ${h * .092}px Mona, sans-serif`; g.fillText(owner, x, h * .205); let size = h * .27; g.font = `800 ${size}px Mona, sans-serif`; size *= Math.min(1, w * .85 / g.measureText(title).width); g.font = `800 ${size}px Mona, sans-serif`; g.fillText(title, x - size * .05, h * .515)
  g.font = `600 ${h * .098}px Mona, sans-serif`; let line = "", y = h * .69; for (const word of words.split(" ")) { if (g.measureText(line + word).width > w * .85) { g.fillText(line, x, y); line = ""; y += h * .128 } line += `${word} ` } g.fillText(line, x, y)
  return c
}
export function makeTag() {
  const { w, h, drop } = TAG, tag = new T.Group(), body = new T.Group(), hole = [0, h / 2 - .022, .0095], shape = outline(new T.Shape(), w, h, corner), face = outline(new T.Shape(), w - .008, h - .008, corner - .003)
  for (const s of [shape, face]) s.holes.push(new T.Path().absarc(...hole, 0, Math.PI * 2, true))
  const steel = metal(0xd5dade, .22), side = () => new T.MeshPhysicalMaterial({ roughness: .3, clearcoat: 1, clearcoatRoughness: .04 }), front = side(), back = side(), flat = new T.ExtrudeGeometry(face, { depth: 0, bevelEnabled: false, curveSegments: 10 })
  const uv = flat.attributes.uv, p = flat.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5)
  const add = (g, m, to) => { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; to.add(x); return x }
  add(new T.ExtrudeGeometry(shape, { depth: .005, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -.0025), steel, body)
  add(flat, front, body).position.z = .0049; const b = add(flat, back, body); b.position.z = -.0049; b.rotation.y = Math.PI
  body.position.y = -drop; add(new T.TorusGeometry(.0245, .0034, 10, 40).rotateY(Math.PI / 2 - .35).translate(0, -.0225, 0), steel, tag); tag.add(body)
  return { tag, body, /** `a` faces the reader at first, `b` after half a turn. */ print(a, b) { if (a) { front.map = a; front.needsUpdate = true } if (b) { back.map = b; back.needsUpdate = true } } }
}
