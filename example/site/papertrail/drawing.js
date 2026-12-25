/** The picture the planes draw in the sky. Units: 1 is about a millimetre of a small bicycle; 0,0 is on the ground between the wheels. */
const R = 102, REAR = [-140, -R], FRONT = [140, -R]
const ring = ([x, y], r, from, way) => { const p = (a) => `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; return `M${p(from)}${[1, 2, 3, 4].map((i) => `A${r} ${r} 0 0 ${way > 0 ? 1 : 0} ${p(from + way * i * Math.PI / 2)}`).join("")}` }
/** `wide` is how far the picture reaches to each side, in units; `kite` and `cloud` are where those two sit. */
export const picture = ({ wide, kite: [kx, ky], cloud: [cx, cy] }) => ({
  june: { d: "M-26-286C-44-290-60-296-88-294C-92-286-80-282-66-282L-4-84L96-226L88-256L-57-250" },
  pavel: { d: `M-58-246L-140-102L-30-90A26 26 0 1 1-29-76` },
  ruth: { d: "M140-102C134-128 118-160 108-190C102-208 96-224 92-240L84-268C84-282 96-284 118-284C140-286 160-284 160-268C160-250 148-244 130-242" },
  ines: { d: ring(REAR, R, Math.PI, 1), wheel: REAR }, omar: { d: ring(FRONT, R, Math.PI / 2, -1), wheel: FRONT },
  kofi: { d: `M${cx - 66} ${cy}c-26-2-30-34 0-38c2-34 48-42 62-14c26-16 52 2 46 24c28 0 30 28 4 28z` },
  mei: { d: `M${kx} ${ky - 46}l30 40l-30 52l-30-52l30-40l0 92C${kx + 6} ${ky + 90} ${kx + 60} ${ky + 60} ${kx + 40} ${ky + 104}S-190-120-140-102` },
  tom: { d: `M${wide}-24C${wide * .76}-84 ${wide * .54}-70 ${wide * .3}-44S${-wide * .22}-16 ${-wide * .42}-50S${-wide * .8}-82 ${-wide}-18`, far: true },
})
export const RADIUS = R
