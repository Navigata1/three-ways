/** The four sewn badges, one for each message a ticket carries. Drawn in a box of 200 by 200. */
import { arc, curve, pen } from "./art.js"
import { Y } from "./rider.js"
const round = (x, y, w, h, r) => [...arc(x + w - r, y + r, r, -Math.PI / 2, 0, 6), ...arc(x + w - r, y + h - r, r, 0, Math.PI / 2, 6), ...arc(x + r, y + h - r, r, Math.PI / 2, Math.PI, 6), ...arc(x + r, y + r, r, Math.PI, Math.PI * 1.5, 6)]
const line = (x, y, w) => [[x, y], [x + w, y]]
const DRAW = {
  ticket(p) {
    p.area([[62, 66], [84, 44], [118, 44], [140, 66], [140, 160], [62, 160]], Y.cream, 0, { angle: .1, longest: 28 }); p.layer()
    p.satin(arc(101, 66, 9, 0, Math.PI * 2, 24), 7, Y.red, 0, { gap: 2 }); p.run(line(76, 98, 52), Y.navy, 0, { len: 50, w: 4.4 }); p.run(line(76, 115, 52), Y.navy, 0, { len: 11, gap: 4 }); p.run(line(76, 129, 38), Y.navy, 0, { len: 11, gap: 4 }); p.run(line(76, 143, 46), Y.navy, 0, { len: 11, gap: 4 })
    p.run(curve([[101, 66], [92, 40], [112, 28], [124, 40]], 10), Y.mustard, 0, { len: 7, gap: -1, w: 3.6 })
  },
  quote(p) {
    p.area([...round(46, 54, 108, 74, 20).slice(0, 14), [92, 128], [70, 154], [72, 128], ...round(46, 54, 108, 74, 20).slice(14)], Y.celeste, 0, { angle: .1, longest: 30 }); p.layer()
    p.run(line(66, 78, 68), Y.navy, 0, { len: 12, gap: 4, w: 3.6 }); p.run(line(66, 92, 68), Y.navy, 0, { len: 12, gap: 4, w: 3.6 }); p.run(line(66, 106, 40), Y.navy, 0, { len: 12, gap: 4, w: 3.6 })
  },
  parts(p) {
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.satin([[100 + Math.cos(a) * 44, 100 + Math.sin(a) * 44], [100 + Math.cos(a) * 64, 100 + Math.sin(a) * 64]], (t) => 15 - 6 * t, Y.mustard, 0, { gap: 2.1, slant: 0 }) } p.layer()
    p.satin(arc(100, 100, 41, 0, Math.PI * 2, 60), 20, Y.mustard, 0, { slant: .1 }); p.layer(); p.satin(arc(100, 100, 14, 0, Math.PI * 2, 30), 13, Y.steel, 0, { gap: 2 })
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - .3; p.satin([[100 + Math.cos(a) * 18, 100 + Math.sin(a) * 18], [100 + Math.cos(a) * 34, 100 + Math.sin(a) * 34]], 7, Y.steel, 0, { gap: 2 }) }
  },
  bell(p) {
    p.satin([[100, 124], [100, 150]], (t) => 40 - 12 * t, Y.mustard, 0); p.layer()
    p.area(arc(100, 124, 55, Math.PI, Math.PI * 2, 36), Y.steel, 0, { angle: 1.45, longest: 70, w: 3.2 }); p.layer()
    p.satin([[42, 125], [158, 125]], 12, Y.mustard, 0, { gap: 2.2 }); p.satin(arc(100, 66, 5, 0, Math.PI * 2, 14), 9, Y.red, 0, { gap: 1.8 }); p.layer()
    for (const s of [-1, 1]) { p.run(arc(100, 112, 72, -Math.PI / 2 + s * .5, -Math.PI / 2 + s * 1.1, 12), Y.cream, 0, { len: 26, gap: 3, w: 4 }) }
  },
}
export function badge(kind) {
  const p = pen(); p.area(arc(100, 100, 88, 0, Math.PI * 2, 60), kind === "bell" || kind === "parts" ? Y.navy : Y.red, 0, { angle: .55, gap: 2.5, longest: 34, w: 3.2 }); p.layer(); DRAW[kind](p); p.layer()
  p.satin(arc(100, 100, 90, 0, Math.PI * 2, 90), 15, Y.cream, 0, { gap: 2.7, slant: .5, w: 3.4 }); return p.done()
}
