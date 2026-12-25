/** Draws the wheel in front of the page. The canvas is see-through and lies over the real words, so the shadow falls on them. */
import * as T from "../shared/three.js"
import { GAUGE, LACE, OWNER, bend, buildFork, buildWheel, studio, sway } from "./wheel.js"
import { TAG, makeTag } from "./tags.js"

const HALF = Math.tan(13 * Math.PI / 180), HANG = .76, UP = new T.Vector3(0, 1, 0), v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function createStage(canvas) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" }); if (!context) return null
  const gl = new T.WebGLRenderer({ canvas, context })
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NeutralToneMapping
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 40), sun = new T.DirectionalLight(0xffefd9, 3), rig = new T.Group(), wheel = buildWheel(), { fork, read } = buildFork()
  scene.environment = studio(gl); scene.environmentIntensity = .85; rig.add(wheel, fork); sun.castShadow = true; scene.add(rig, sun, sun.target)
  const tags = OWNER.map(makeTag), ticket = makeTag(); for (const t of [...tags, ticket]) scene.add(t.tag)
  // The wall: only its shade is drawn. Sunlight comes through a window, so the light on it has edges too.
  const pane = { uPane: { value: new T.Vector4() }, uLean: { value: 1 }, uSoft: { value: 20 }, uRatio: { value: 1 }, uDim: { value: .5 }, uEase: { value: new T.Vector4(0, 1, 1, 1) } }
  const shade = new T.ShadowMaterial({ color: 0x16242e, opacity: .4, toneMapped: false }), wall = new T.Mesh(new T.PlaneGeometry(1, 1), shade); wall.receiveShadow = true; scene.add(wall)
  shade.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, pane)
    s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform vec4 uPane; uniform vec4 uEase; uniform float uLean, uSoft, uRatio, uDim;\nfloat edge(float x){return smoothstep(-uSoft,uSoft,x);}\nvoid main() {").replace(/gl_FragColor = .*\n/, `
    vec2 p=gl_FragCoord.xy/uRatio; float across=p.y-p.x*uLean, k=inversesqrt(1.+uLean*uLean);
    float lit=edge(p.x-uPane.x)*edge(uPane.y-p.x)*edge((across-uPane.z)*k)*edge((uPane.w-across)*k);
    gl_FragColor=vec4(color,opacity*mix(uEase.z,uEase.w,smoothstep(uEase.x,uEase.y,p.x))*(1.-getShadowMask()*mix(1.-uDim,1.,lit)));\n`)
  }
  let W = 1, H = 1, map = 0
  const place = new Map(), right = v(), up = v(), dir = v(), c = v(), q = v(), at = v()
  /** Where a spoke is, `t` of the way from hub to rim, with its sag. In the rig's own space. */
  function along(n, t, spin, slack, own) {
    const l = LACE[n], belly = Math.sin(t * Math.PI), ax = -Math.sin(l.rim), ay = Math.cos(l.rim), sag = (-Math.sin(spin) * ax - Math.cos(spin) * ay) * belly * own * .075
    const x = l.a.x + (l.b.x - l.a.x) * t + ax * sag, y = l.a.y + (l.b.y - l.a.y) * t + ay * sag, z = l.a.z + (l.b.z - l.a.z) * t + belly * own * .03 + sway(l.rim, slack) * t, C = Math.cos(spin), S = Math.sin(spin)
    return v(x * C - y * S, x * S + y * C, z)
  }
  /** The shadow map covers exactly what can be seen, so shadows stay sharp at any distance. */
  function light(from, R, deep) {
    dir.set(...from).normalize(); right.crossVectors(UP, dir).normalize(); up.crossVectors(dir, right)
    const D = cam.position.z, half = (z) => [W / H * (D - z) * HALF, (D - z) * HALF], pts = []; for (const z of [-deep, Math.min(.42, D * .5)]) { const [a, b] = half(z); for (const x of [-a, a]) for (const y of [-b, b]) pts.push(v(x, y, z)) }
    let l = 9, r = -9, t = -9, b = 9; for (const p of pts) { const x = p.dot(right), y = p.dot(up); l = Math.min(l, x); r = Math.max(r, x); b = Math.min(b, y); t = Math.max(t, y) }
    c.copy(right).multiplyScalar((l + r) / 2).addScaledVector(up, (t + b) / 2); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(dir, 5); sun.target.updateMatrixWorld()
    Object.assign(sun.shadow.camera, { left: (l - r) / 2, right: (r - l) / 2, top: (t - b) / 2, bottom: (b - t) / 2, near: .05, far: 11 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = Math.max(r - l, t - b) / map * 1.6; sun.shadow.bias = -.00012; sun.shadow.radius = 1.6
  }
  return {
    tags, ticket, canvas,
    size(w, h, ratio) {
      W = w; H = h; gl.setPixelRatio(ratio); gl.setSize(w, h, false); pane.uRatio.value = ratio; cam.aspect = w / h
      const want = Math.min(gl.capabilities.maxTextureSize, w * ratio > 1500 ? 4096 : 2048); if (want !== map) { map = want; sun.shadow.mapSize.set(map, map); sun.shadow.map?.dispose(); sun.shadow.map = null }
    },
    texture(source) { const t = new T.CanvasTexture(source); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t },
    /** p: { x, y, R, yaw, spin, sun, deep, pane, dim, tags, warm }, s: { slack, red, ring, swing, flip, out, hover, story } */
    draw(p, s) {
      const { R, yaw, spin } = p, D = H / 2 / HALF / R; cam.position.z = D; cam.near = Math.max(.02, D * .06); cam.far = D + 8; cam.updateProjectionMatrix()
      rig.position.set((p.x - W / 2) / R, (H / 2 - p.y) / R, 0); rig.rotation.set(p.pitch ?? 0, yaw, 0); wheel.rotation.z = spin; rig.updateMatrixWorld(true)
      bend.uSlack.value.set(s.slack); bend.uRed.value.set(s.red); bend.uRing.value.set(s.ring); bend.uDown.value.set(-Math.sin(spin), -Math.cos(spin)); read(s.out, yaw, p.away)
      light(p.sun, R, p.deep); scene.environmentRotation.y = Math.atan2(p.sun[0], p.sun[2]) * 1.5 - 1.07; sun.color.setHex(0xffefd9).lerp(q2, p.warm ?? 0)
      const far = (D + p.deep) / D, wide = W / R * far; wall.scale.set(wide * 1.02, wide * H / W * 1.02, 1); wall.position.z = -p.deep
      const lean = p.sun[1] / p.sun[0]; pane.uLean.value = lean; pane.uPane.value.set(...p.pane); pane.uSoft.value = p.soft ?? 16; pane.uDim.value = p.dim ?? .5; const [l, r, k0, k1] = p.ease ?? [0, 1, 1, 1]; pane.uEase.value.set(l * W, r * W, k0, k1); shade.opacity = p.shade ?? .4
      tags.forEach(({ tag, body }, i) => {
        tag.visible = p.tags > .01; if (!tag.visible) return
        // Brought a little toward the reader along the line of sight: same place on the screen, but no spoke in front of the name
        const P = along(OWNER[i], HANG, spin, s.slack, s.slack[i]).applyMatrix4(rig.matrixWorld), near = Math.min(.21, (D - P.z) * .25), k = 1 - near / (D - P.z); P.x *= k; P.y *= k; P.z += near; tag.position.copy(P); tag.scale.setScalar(p.tags * k); tag.rotation.set(0, 0, s.swing[i]); body.rotation.set(s.hover[i] * -.16, -.1 + s.flip[i] * Math.PI + s.hover[i] * .2, 0)
      })
      const t = s.story; ticket.tag.visible = Boolean(t); if (t) { const P = along(t.spoke, t.at, spin, s.slack, t.slack).applyMatrix4(rig.matrixWorld), z = P.z + Math.min(.17, (D - P.z) * .25), k = (D - z) / (D - P.z); ticket.tag.position.set(P.x * k, P.y * k, z); ticket.tag.scale.setScalar(t.size * k); ticket.tag.rotation.set(0, 0, t.swing); ticket.body.rotation.set(0, -.1 + t.flip * Math.PI, 0) }
      gl.render(scene, cam)
    },
    /** The middle of a tag on the screen, in CSS pixels, and how big a rim radius is there. */
    middle(i) { const { tag } = tags[i]; at.set(0, -TAG.drop, 0).applyAxisAngle(new T.Vector3(0, 0, 1), tag.rotation.z).multiplyScalar(tag.scale.x).add(tag.position); const k = cam.position.z / (cam.position.z - at.z); at.project(cam); return [(at.x + 1) / 2 * W, (1 - at.y) / 2 * H, k] },
    /** A point on the screen as a place on the wheel, in the wheel's own turning space. */
    touch(x, y) {
      const D = cam.position.z, ray = v((x / W * 2 - 1) * HALF * W / H, (1 - y / H * 2) * HALF, -1), n = v(Math.sin(rig.rotation.y), 0, Math.cos(rig.rotation.y)), o = v(0, 0, D), k = rig.position.clone().sub(o).dot(n) / ray.dot(n), h = o.addScaledVector(ray, k).sub(rig.position)
      const u = h.x * Math.cos(rig.rotation.y) - h.z * Math.sin(rig.rotation.y), a = -wheel.rotation.z; return [u * Math.cos(a) - h.y * Math.sin(a), u * Math.sin(a) + h.y * Math.cos(a)]
    },
    /** Where the hub has to be so that a point on one spoke stands at `line` on the screen. */
    under(p, n, t, spin, s, line) { const q = along(n, t, spin, s.slack, s.slack[LACE[n].owner]), C = Math.cos(p.yaw), S = Math.sin(p.yaw), D = H / 2 / HALF / p.R, z = q.z * C - q.x * S; return W / 2 + ((line - W / 2) / p.R * (D - z) / D - q.x * C - q.z * S) * p.R },
    info: () => gl.info.render,
  }
}
const q2 = new T.Color(0xffd09c)
export { GAUGE }
