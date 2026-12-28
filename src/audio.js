// Sound. Every instrument is drawn into short buffers before a song starts; during play only finished
// buffers are started, which costs a phone almost nothing.
const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12)
let ctx, sr = 44100, out, comp, bus = {}, vol = { music: .8, fx: .9 }
export const audio = () => ctx
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = () => rnd() * 2 - 1

// one cycle of a sum of harmonics
const tables = {}, table = (k, amps) => tables[k] ||= (() => { const n = 2048, t = new Float32Array(n + 1); amps.forEach((a, h) => { if (a) for (let i = 0; i <= n; i++) t[i] += a * Math.sin(TAU * (h + 1) * i / n + h * .7) }); let m = 0; for (const v of t) m = Math.max(m, Math.abs(v)); return t.map(v => v / m) })()
const ORG = [1, .42, .5, .18, .22, .06, .12, .03], REED = [1, .8, .9, .7, .55, .5, .3, .28, .2, .15, .1, .08]
const osc = (o, t, f, g, env, vib = 0, vr = 6, ph = rnd()) => { const n = o.length; let p = ph; for (let i = 0; i < n; i++) { const s = i / sr; p += f * (1 + (vib ? vib * Math.sin(TAU * vr * s) * Math.min(1, s * 4) : 0)) / sr; p -= p | 0; const x = p * 2048, j = x | 0; o[i] += (t[j] + (t[j + 1] - t[j]) * (x - j)) * g * env(s) } }
const lp = (o, fc, q = .7, fEnd = fc) => { let l = 0, b = 0; const n = o.length; for (let i = 0; i < n; i++) { const c = Math.min(.9, 2 * Math.sin(Math.PI * Math.min(.22, (fc + (fEnd - fc) * Math.min(1, i / n * 3)) / sr))); l += c * b; const h = o[i] - l - b / q * .7; b += c * h; o[i] = l } }
const hp = (o, fc) => { const a = Math.exp(-TAU * fc / sr); let x = 0, y = 0; for (let i = 0; i < o.length; i++) { const v = o[i]; y = a * (y + v - x); x = v; o[i] = y } }
const drive = (o, k) => { for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) }
const norm = (o, g) => { let m = 1e-6; for (const v of o) m = Math.max(m, Math.abs(v)); m = g / m; for (let i = 0; i < o.length; i++) o[i] *= m; const e = Math.min(400, o.length >> 1); for (let i = 0; i < e; i++) o[o.length - 1 - i] *= i / e; return o }
const buf = s => new Float32Array(Math.ceil(s * sr)), ad = (a, d) => s => s < a ? s / a : Math.exp(-(s - a) / d), hold = (a, k = .0) => s => Math.min(1, s / a) * (1 - k * Math.min(1, s * 3))
const saw = n => [...Array(n)].map((_, i) => 1 / (i + 1)), odd = n => [...Array(n)].map((_, i) => i % 2 ? 0 : 1 / (i + 1))

// Pitched instruments: (midi) => samples. Long ones are cut to length while playing.
export const PITCHED = {
  // stopped and open pipes of a street organ, with the puff of the valve
  organ(m) { const o = buf(2.2), f = hz(m), t = table('org', ORG); osc(o, t, f, .5, hold(.012), .0035, 6.1); osc(o, t, f * 1.004, .4, hold(.02), .0035, 6.1); osc(o, table('sin', [1]), f * 2, .22, hold(.02)); let y = 0; for (let i = 0; i < .05 * sr; i++) { y += (noise() - y) * .35; o[i] += y * .5 * Math.exp(-i / sr / .014) } return norm(o, .5) },
  reed(m) { const o = buf(1.6), f = hz(m), t = table('reed', REED); osc(o, t, f, .5, hold(.018, .25), .002, 5); osc(o, t, f * 1.006, .35, hold(.03, .25)); lp(o, 2600, .8); return norm(o, .42) },
  stab(m) { const o = buf(.5), f = hz(m); osc(o, table('org', ORG), f, .5, ad(.008, .16)); osc(o, table('reed', REED), f * 1.003, .2, ad(.008, .1)); return norm(o, .32) },
  glock(m) { const o = buf(1.3), f = hz(m), t = table('sin', [1]); for (const [r, g, d] of [[1, .7, .5], [2.76, .35, .22], [5.4, .2, .09], [8.9, .1, .04]]) if (f * r < sr * .45) osc(o, t, f * r, g, ad(.001, d)); return norm(o, .34) },
  tower(m) { const o = buf(2.6), f = hz(m), t = table('sin', [1]); for (const [r, g, d] of [[.5, .5, 1.4], [1, .6, 1], [1.19, .4, .8], [1.5, .25, .6], [2, .5, .6], [2.67, .2, .3], [4.1, .15, .15]]) osc(o, t, f * r, g, ad(.002, d)); return norm(o, .5) },
  pluck(m) { return string(m, 1.4, .994, .55, 1) }, cimb(m) { const a = string(m, 1.5, .9965, .85, 2); return a },
  guitar(m) { const o = string(m, 1.7, .9955, .7, 2); osc(o, table('sin', [1]), hz(m) * 2, .05, ad(.002, .3)); return o },
  fiddle(m) { const o = buf(2), f = hz(m), t = table('saw', saw(18)); osc(o, t, f, .5, hold(.045), .006, 5.8); osc(o, t, f * 1.003, .3, hold(.06), .006, 5.4); lp(o, 3400, 1.1); hp(o, 240); return norm(o, .42) },
  glass(m) { const o = buf(2.4), f = hz(m), t = table('sin', [1]); osc(o, t, f, .6, ad(.03, 1.2), .002, 4); osc(o, t, f * 1.005, .35, ad(.05, 1)); osc(o, t, f * 3.01, .14, ad(.004, .25)); osc(o, t, f * 2, .2, ad(.02, .6)); return norm(o, .44) },
  lead(m) { const o = buf(1.6), f = hz(m), t = table('saw', saw(18)); for (const d of [.994, 1, 1.007]) osc(o, t, f * d, .3, ad(.004, .55)); lp(o, 5200, 1.3, 1500); return norm(o, .4) },
  pad(m) { const o = buf(3.4), f = hz(m), t = table('saw8', saw(8)), e = s => Math.min(1, s / .35); for (const d of [.995, 1, 1.006]) osc(o, t, f * d, .3, e, .002, 4); lp(o, 1300, .7); return norm(o, .2) },
  choir(m) { const o = buf(3.4), f = hz(m), t = table('cho', [1, .7, .35, .6, .3, .1, .16, .1]), e = s => Math.min(1, s / .3); for (const d of [.993, 1, 1.008]) osc(o, t, f * d, .3, e, .005, 5); lp(o, 1700, .8); return norm(o, .24) },
  bass(m) { const o = buf(.9), f = hz(m); osc(o, table('saw8', saw(8)), f, .55, ad(.003, .3), 0, 0, 0); osc(o, table('sin', [1]), f, .7, ad(.003, .45), 0, 0, 0); lp(o, 900, 1, 320); drive(o, 1.8); return norm(o, .62) },
  tuba(m) { const o = buf(.9), f = hz(m); osc(o, table('tub', [1, .7, .45, .3, .18, .1]), f, .6, ad(.02, .4)); osc(o, table('sin', [1]), f, .5, ad(.004, .4), 0, 0, 0); return norm(o, .6) },
  acid(m) { const o = buf(.6), f = hz(m); osc(o, table('saw', saw(18)), f, .6, ad(.002, .22), 0, 0, 0); lp(o, 2600, 2.6, 260); drive(o, 2); return norm(o, .5) }
}
function string(m, sec, loss, bright, courses) {
  const o = buf(sec); for (let c = 0; c < courses; c++) { const f = hz(m) * (1 + c * .0028), D = sr / f - .38, n = Math.ceil(D), fr = n - D, d = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { y += (noise() - y) * bright; d[i] = y } let p = 0, last = 0; for (let i = 0; i < o.length; i++) { const a = d[p], q = (p + 1) % n, b = d[q]; const v = a * (1 - fr) + b * fr; o[i] += v; last = (v * .5 + last * .5) ; d[p] = (v * .62 + last * .38) * loss; p = q } } hp(o, 60); return norm(o, .46)
}
const HITS = {
  kick() { const o = buf(.42); let p = 0; for (let i = 0; i < o.length; i++) { const s = i / sr, f = 46 + 170 * Math.exp(-s / .028); p += f / sr; o[i] = Math.sin(TAU * p) * Math.exp(-s / .15) + noise() * .35 * Math.exp(-s / .003) } drive(o, 2.1); return norm(o, .95) },
  snare() { const o = buf(.3); let p = 0; for (let i = 0; i < o.length; i++) { const s = i / sr; p += (185 + 80 * Math.exp(-s / .02)) / sr; o[i] = Math.sin(TAU * p) * .5 * Math.exp(-s / .07) + noise() * .8 * Math.exp(-s / .085) } hp(o, 160); drive(o, 1.5); return norm(o, .62) },
  march() { const o = buf(.2); for (let i = 0; i < o.length; i++) { const s = i / sr; o[i] = noise() * Math.exp(-s / .05) * (1 + .6 * Math.sin(TAU * 330 * s)) } hp(o, 900); return norm(o, .4) },
  hat() { const o = buf(.07); for (let i = 0; i < o.length; i++) o[i] = noise() * Math.exp(-i / sr / .014); hp(o, 6500); return norm(o, .24) },
  open() { const o = buf(.24); for (let i = 0; i < o.length; i++) o[i] = noise() * Math.exp(-i / sr / .075); hp(o, 6000); return norm(o, .24) },
  clap() { const o = buf(.26); for (let i = 0; i < o.length; i++) { const s = i / sr; let e = Math.exp(-Math.max(0, s - .03) / .06); if (s < .03) e = Math.exp(-(s % .011) / .003); o[i] = noise() * e } hp(o, 900); lp(o, 5200); return norm(o, .5) },
  block() { const o = buf(.12), t = table('sin', [1]); osc(o, t, 920, .6, ad(.001, .018)); osc(o, t, 1540, .4, ad(.001, .012)); return norm(o, .42) },
  low() { const o = buf(.12), t = table('sin', [1]); osc(o, t, 610, .6, ad(.001, .022)); osc(o, t, 1010, .3, ad(.001, .012)); return norm(o, .42) },
  tom() { const o = buf(.5); let p = 0; for (let i = 0; i < o.length; i++) { const s = i / sr; p += (82 + 60 * Math.exp(-s / .05)) / sr; o[i] = Math.sin(TAU * p) * Math.exp(-s / .17) + noise() * .12 * Math.exp(-s / .02) } drive(o, 1.6); return norm(o, .8) },
  crash() { const o = buf(1.8); for (let i = 0; i < o.length; i++) o[i] = noise() * Math.exp(-i / sr / .5); hp(o, 3800); return norm(o, .32) },
  riser() { const o = buf(2); let y = 0; for (let i = 0; i < o.length; i++) { const s = i / o.length; y += (noise() - y) * (.03 + .7 * s * s); o[i] = y * s * s } hp(o, 300); return norm(o, .4) },
  // effects
  chop() { const o = buf(.2); for (let i = 0; i < o.length; i++) { const s = i / sr; o[i] = noise() * Math.exp(-s / .012) + Math.sin(TAU * (240 - 500 * s) * s) * Math.exp(-s / .04) + noise() * .25 * Math.exp(-s / .05) } drive(o, 1.6); return norm(o, .7) },
  perfect() { const o = buf(.3), t = table('sin', [1]); osc(o, t, 2093, .5, ad(.001, .06)); osc(o, t, 3136, .4, ad(.001, .08)); return norm(o, .2) },
  swish() { const o = buf(.13); let y = 0; for (let i = 0; i < o.length; i++) { const s = i / o.length; y += (noise() - y) * (.15 + .4 * Math.sin(s * Math.PI)); o[i] = y * Math.sin(s * Math.PI) } hp(o, 700); return norm(o, .2) },
  hurt() { const o = buf(.5); let p = 0; for (let i = 0; i < o.length; i++) { const s = i / sr; p += (150 * Math.exp(-s / .2) + 40) / sr; o[i] = (p % 1 - .5) * Math.exp(-s / .13) + noise() * .4 * Math.exp(-s / .04) } lp(o, 1500); drive(o, 2); return norm(o, .75) },
  ring() { return norm(PITCHED.tower(74), .5) }, tick() { const o = buf(.03); osc(o, table('sin', [1]), 1800, 1, ad(.001, .006)); return norm(o, .25) }, slam() { const o = HITS.kick(); for (let i = 0; i < o.length; i++) o[i] += noise() * .4 * Math.exp(-i / sr / .06); lp(o, 2400); return norm(o, .9) },
  fall() { const o = buf(1.1); let p = 0; for (let i = 0; i < o.length; i++) { const s = i / sr; p += 330 * 2 ** (-s * 2.6) / sr; o[i] = (Math.sin(TAU * p) + .5 * Math.sin(TAU * p * 2)) * Math.exp(-s / .6) } return norm(o, .5) }, step() { const o = buf(.08); for (let i = 0; i < o.length; i++) o[i] = noise() * Math.exp(-i / sr / .01); lp(o, 700); return norm(o, .16) }
}

const bank = new Map()
const toBuffer = f => { const b = ctx.createBuffer(1, f.length, sr); b.copyToChannel(f, 0); return b }
const get = (i, m) => { const k = m == null ? i : i + m; let b = bank.get(k); if (!b) bank.set(k, b = toBuffer(m == null ? HITS[i]() : PITCHED[i](m))); return b }

export function wake() { // call from a tap
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sr = ctx.sampleRate
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .12
    // a little more air for small speakers, then a soft ceiling
    const air = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), top = ctx.createWaveShaper(), post = ctx.createGain(); air.type = 'highshelf'; air.frequency.value = 2200; air.gain.value = 5; low.type = 'lowshelf'; low.frequency.value = 110; low.gain.value = -3; post.gain.value = .62
    top.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1; return Math.tanh(x * 1.25) / Math.tanh(1.25) * .96 }); comp.connect(low); low.connect(air); air.connect(post); post.connect(top); top.connect(ctx.destination)
    out = ctx.createGain(); out.gain.value = vol.music; out.connect(comp); bus.fx = ctx.createGain(); bus.fx.gain.value = vol.fx; bus.fx.connect(comp)
    for (const k of ['drums', 'bass', 'chords', 'lead', 'more']) { bus[k] = ctx.createGain(); const lv = ctx.createGain(); lv.gain.value = { drums: .7, bass: .55, chords: 1.15, lead: 1.35, more: 1.1 }[k]; bus[k].connect(lv); lv.connect(out) }
    const d = bus.delay = ctx.createDelay(1), g = ctx.createGain(), f = ctx.createBiquadFilter(), s = ctx.createGain(); g.gain.value = .32; f.type = 'lowpass'; f.frequency.value = 2400; s.gain.value = .26; bus.lead.connect(s); bus.more.connect(s); s.connect(d); d.connect(f); f.connect(g); g.connect(d); f.connect(out)
    for (const k of ['chop', 'perfect', 'swish', 'hurt', 'tick', 'ring', 'slam', 'step']) get(k)
  }
  if (ctx.state !== 'running') ctx.resume(); return ctx
}
export function setVolume(m, f) { vol = { music: m, fx: f }; if (ctx) { out.gain.setTargetAtTime(m, ctx.currentTime, .02); bus.fx.gain.setTargetAtTime(f, ctx.currentTime, .02) } }
export function fx(k, g = 1, rate = 1) { if (!ctx || ctx.state !== 'running') return; const s = ctx.createBufferSource(), a = ctx.createGain(); s.buffer = get(k); s.playbackRate.value = rate; a.gain.value = g; s.connect(a); a.connect(bus.fx); s.start() }
export const latency = () => ctx ? (ctx.outputLatency || ctx.baseLatency || 0) : 0
// The melody falls silent after a miss and returns with the next hit
export function leadOn(on) { if (ctx) bus.lead.gain.setTargetAtTime(on ? 1 : .06, ctx.currentTime, on ? .008 : .02) }
export function moreOn(v) { if (ctx) bus.more.gain.setTargetAtTime(v, ctx.currentTime, .15) }

// Draw every sound a song needs, a little at a time, so the screen stays alive
export async function prepare(events, onProgress) {
  const need = new Map(); for (const e of events) { const k = e.m == null ? e.i : e.i + e.m; if (!bank.has(k)) need.set(k, e) } let n = 0, t = performance.now()
  for (const e of need.values()) { get(e.i, e.m); n++; if (performance.now() - t > 12) { onProgress?.(n / need.size); await new Promise(r => setTimeout(r)); t = performance.now() } } onProgress?.(1)
}
// Plays an event list [{ t (s), i, m, d (s), g, b (bus) }] from an offset in seconds
export class Player {
  constructor(events) { this.ev = events; this.live = new Set(); this.n = 0; this.t0 = 0; this.on = false }
  start(at = 0, delay = .12, delayTime = .28) { this.stop(); bus.delay.delayTime.value = Math.min(.95, delayTime); this.t0 = ctx.currentTime + delay - at; this.n = this.ev.findIndex(e => e.t >= at - .001); if (this.n < 0) this.n = this.ev.length; this.on = true; this.last = 0; this.pump() }
  // what the ear hears now, in seconds of song
  get time() { return ctx.currentTime - this.t0 }
  pump(ahead = .3) {
    if (!this.on) return; const now = ctx.currentTime, till = now + ahead
    while (this.n < this.ev.length) {
      const e = this.ev[this.n], at = this.t0 + e.t; if (at > till) break; this.n++; if (at < now - .03) continue
      const s = ctx.createBufferSource(), g = ctx.createGain(), T = Math.max(at, now); s.buffer = get(e.i, e.m); g.gain.setValueAtTime(e.g, T); if (e.d) { g.gain.setValueAtTime(e.g, T + e.d); g.gain.linearRampToValueAtTime(0, T + e.d + .05) }
      s.connect(g); g.connect(bus[e.b]); s.start(T); if (e.d) s.stop(T + e.d + .06); this.live.add(s); s.onended = () => { this.live.delete(s); g.disconnect() }
    }
  }
  stop() { this.on = false; for (const s of this.live) { try { s.stop() } catch { } } this.live.clear() }
}
