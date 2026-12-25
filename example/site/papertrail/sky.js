/** Sheets of paper over the page. One unit is one CSS pixel, z is the height above the page, and the canvas is clear, so shadows fall on the real words. */
import * as T from "../shared/three.js"
import { dart, makeSheet } from "./fold.js"
export const RATIO = 1.45
const SUN = [.5, -.74], FIELD = 26, MANY = 64, FEW = 9 // SUN: how far a shadow slides for each pixel of height
const sunlight = new T.Color(0xfff1d6), above = new T.Color(0xeaf6ff), below = new T.Color(0xbfdff2), POWER = [2.5, 1.85]

/** Flattens a sheet onto the page many times, a little apart: the higher the paper, the softer its shadow. */
const shade = (ink = ".02,.13,.36") => new T.ShaderMaterial({
  transparent: true, depthWrite: true, depthFunc: T.LessDepth, side: T.DoubleSide, uniforms: { uMany: { value: FEW } },
  vertexShader: `uniform float uMany;flat out float vPart;void main(){vec4 w=modelMatrix*vec4(position,1.);float h=max(w.z,0.),k=float(gl_InstanceID),a=k*2.39996,r=sqrt((k+.5)/uMany);vPart=exp(-2.6*r*r)/(.356*uMany);w.xy+=vec2(${SUN})*h+vec2(cos(a),sin(a))*r*h*.21;w.z=.05+k*.03;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `flat in float vPart;void main(){gl_FragColor=vec4(${ink},1.-pow(.6,vPart));}`,
})
/** Matte paper that lets a little sun through. A sheet lying flat shows its print in exactly the colours it was drawn in. */
function stock(print, side) {
  const cos = 1 / Math.hypot(1, ...SUN), flat = ["r", "g", "b"].map((c) => (sunlight[c] * POWER[0] * cos + (above[c] + below[c]) / 2 * POWER[1]) / Math.PI)
  const m = new T.MeshLambertMaterial({ side, flatShading: true, shadowSide: T.DoubleSide, map: print ?? null })
  m.color.setRGB(...flat.map((v) => 1 / v), T.LinearSRGBColorSpace)
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
    reflectedLight.directDiffuse+=max(-dot(normal,directionalLights[0].direction),0.)*directionalLights[0].color*.4*BRDF_Lambert(diffuseColor.rgb);`) }
  return m
}
const cut = new Map(), sheetOf = (ratio, fine) => { const k = ratio.toFixed(3) + fine; if (!cut.has(k)) cut.set(k, makeSheet(1, ratio, { longest: 1 / fine })); return cut.get(k) }

export function createSky(canvas) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" }); if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context }), scene = new T.Scene(), ground = new T.Scene(), camera = new T.PerspectiveCamera(FIELD, 1, 10, 100), sun = new T.DirectionalLight(sunlight, POWER[0])
  renderer.setClearColor(0, 0); renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 2; sun.shadow.normalBias = .6; sun.shadow.bias = -.0004
  scene.add(sun, sun.target, new T.HemisphereLight(above, below, POWER[1])); let w = 1, h = 1
  /** Shadows are drawn first, each on its own, and the paper over them. */
  const cast = (geometry, material) => { const x = new T.Mesh(geometry, material); x.frustumCulled = false; x.onBeforeRender = () => renderer.clearDepth(); ground.add(x); return x }
  const m = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), F = new T.Vector3()
  return {
    renderer,
    resize(width, height, ratio) {
      w = width; h = height; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); const D = h / 2 / Math.tan(FIELD * Math.PI / 360); camera.aspect = w / h; camera.near = D * .3; camera.far = D * 1.1; camera.position.z = D; camera.updateProjectionMatrix()
      const c = sun.shadow.camera, r = Math.hypot(w, h) / 2 + 40; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 3600 }); c.updateProjectionMatrix(); sun.position.set(-SUN[0] * 1400, -SUN[1] * 1400, 1400)
    },
    texture(drawing) { const t = new T.CanvasTexture(drawing); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t },
    /** A sheet with a print on each side. `fine` is how many pieces fit across it. */
    sheet({ ratio = RATIO, fine = 6, front, back, ink: tone, soft = MANY }) {
      let paper = sheetOf(ratio, fine), last = ""; const group = new T.Group(), ink = shade(tone), g = new T.BufferGeometry(), dark = new T.InstancedBufferGeometry(), face = new T.Mesh(g, stock(front, T.FrontSide)), rear = new T.Mesh(g, stock(back, T.BackSide)), under = cast(dark, ink); let at
      const shape = () => { at = new T.BufferAttribute(new Float32Array(paper.count * 3), 3).setUsage(T.DynamicDrawUsage); g.setAttribute("position", at); g.setAttribute("uv", new T.BufferAttribute(paper.uv, 2)); dark.setAttribute("position", at); last = "" }
      shape(); for (const x of [face, rear]) x.castShadow = x.receiveShadow = true; for (const x of [face, rear]) { x.frustumCulled = false; group.add(x) } scene.add(group); group.visible = under.visible = false
      return {
        print(front, back) { for (const [x, t] of [[face, front], [rear, back]]) if (t && x.material.map !== t) { x.material.map?.dispose(); x.material.map = t } },
        recut(taller) { ratio = taller; paper = sheetOf(ratio, fine); g.dispose(); dark.dispose(); shape() },
        show(on) { group.visible = under.visible = on },
        /** x, y: centre on the canvas. toward: where the nose points on the page. roll: 0 shows the print, PI the back. pitch: nose up. fold: 0 flat, 1 a plane. */
        place({ x, y, z = 6, size, toward = [0, -1], roll = 0, pitch = 0, fold = 0, curl = 0, wind = 0, beat = 0, flap = 0 }) {
          group.visible = under.visible = true; const key = [fold, curl, wind, wind && beat, flap].map((v) => v.toFixed(3)).join()
          if (key !== last) {
            last = key; const flat = Math.max(0, 1 - fold / .06), a = dart(fold); a.wings += flap * Math.max(0, fold * 8 - 7)
            paper.pose(at.array, a, flat && (curl || wind) ? (px, py) => { const k = .5 - py / ratio; return flat * (curl * k * k * (.2 + .12 * px) + wind * k * Math.sin(k * 4.4 - beat + px * 1.6) * .1) } : null); at.needsUpdate = true
          }
          Y.set(toward[0], -toward[1], 0).normalize(); X.set(Y.y, -Y.x, 0); Z.set(0, 0, 1)
          if (pitch) { F.copy(Y); Y.multiplyScalar(Math.cos(pitch)).addScaledVector(Z, Math.sin(pitch)); Z.multiplyScalar(Math.cos(pitch)).addScaledVector(F, -Math.sin(pitch)) }
          if (roll) { F.copy(X); X.multiplyScalar(Math.cos(roll)).addScaledVector(Z, -Math.sin(roll)); Z.multiplyScalar(Math.cos(roll)).addScaledVector(F, Math.sin(roll)) }
          m.makeBasis(X, Y, Z); group.quaternion.setFromRotationMatrix(m); group.position.set(x - w / 2, h / 2 - y, z); group.scale.setScalar(size); for (const k of ["position", "quaternion", "scale"]) under[k].copy(group[k]); dark.instanceCount = ink.uniforms.uMany.value = z > 14 || fold ? soft : FEW
        },
      }
    },
    /** A round rail across the page, for tickets to hang from. */
    rail(colour) {
      const round = new T.CylinderGeometry(1, 1, 1, 20).rotateZ(Math.PI / 2), many = new T.InstancedBufferGeometry(), body = new T.Mesh(round, new T.MeshStandardMaterial({ color: colour, roughness: .38 })), under = cast(many, shade())
      many.setIndex(round.index); many.setAttribute("position", round.getAttribute("position")); many.instanceCount = FEW; body.castShadow = true; body.frustumCulled = false; scene.add(body)
      return { place(x, y, length, r) { for (const o of [body, under]) { o.position.set(x - w / 2, h / 2 - y, 12); o.scale.set(length, r, r) } }, show(on) { body.visible = under.visible = on } }
    },
    draw() { renderer.autoClear = true; renderer.shadowMap.autoUpdate = false; renderer.render(ground, camera); renderer.autoClear = false; renderer.clearDepth(); renderer.shadowMap.autoUpdate = true; renderer.render(scene, camera) },
  }
}
