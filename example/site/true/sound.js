/** Steel spokes, played. A tight one rings, a loose one thuds. Silent until somebody switches it on. */
export function createSound() {
  let ctx = null, out = null, on = false; const SCALE = [0, 2, 4, 7, 9], pitch = (n) => 262 * 2 ** ((SCALE[n % 5] + 12 * Math.floor(n / 5)) / 12)
  function voice(type, from, to, loud, long, at) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + long * .6)
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .003); g.gain.exponentialRampToValueAtTime(.0001, at + long); o.connect(g).connect(out); o.start(at); o.stop(at + long + .02)
  }
  return {
    get on() { return on },
    toggle() {
      on = !on
      if (on && !ctx) { ctx = new AudioContext(); out = ctx.createGain(); const press = ctx.createDynamicsCompressor(); out.gain.value = .5; out.connect(press).connect(ctx.destination) }
      if (on) void ctx.resume(); else void ctx.suspend(); return on
    },
    /** n picks the note, loud is 0 to 1. */
    pluck(n, loud, tight) {
      if (!on) return; const t = ctx.currentTime + .004, f = pitch(n * 7 % 13)
      if (tight) [[1, .5, 1.7], [2.003, .24, 1.1], [3.011, .13, .7], [5.43, .07, .28]].forEach(([k, g, long]) => voice("sine", f * k, f * k, g * loud * .5, long, t))
      else { voice("triangle", 132, 61, loud * .55, .17, t); voice("square", 310, 90, loud * .06, .05, t) }
    },
  }
}
