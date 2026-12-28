// Turns the state of a run into a picture: tower, platform, figures, chips and signs.
import { FLOOR, rgba, BPPU } from './gfx.js'
const TAU = Math.PI * 2, PR = 3.4, HIT = 1.95, DOOR = 6.7, AP = Math.PI / 8
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) ** 3
export const TYPES = { mason: '#d8461f', twins: '#efae34', bell: '#2f8a75', owl: '#140e0c', skip: '#2c66a0', ring: '#f0dfb4', fist: '#d8461f' }
const reach = left => HIT + (DOOR - HIT) * cl(left / 4) // where an enemy stands, that many beats before it strikes

// Words, figures and signs, drawn once on one sheet
export function sheet(pl) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'), at = {}; x.fillStyle = '#fff'; x.fillRect(0, 0, 8, 8); let X = 16, Y = 6, H = 0
  // the signs wear the colours of this tower's own figures
  const hue = k => { const m = pl.foes[k + '_0'], q = document.createElement('canvas'); q.width = 24; q.height = 24; const y = q.getContext('2d', { willReadFrequently: true }); y.drawImage(pl.img.foes, m[0], m[1] + m[3] * .45, m[2], m[3] * .5, 0, 0, 24, 24); const d = y.getImageData(0, 0, 24, 24).data, n = {}; let top = 0, best = TYPES[k]; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200 || d[i] + d[i + 1] + d[i + 2] < 150) continue; const h = [d[i], d[i + 1], d[i + 2]].map(v => v >> 5).join(), e = n[h] ||= [0, 0, 0, 0]; e[0]++; for (let j = 0; j < 3; j++) e[j + 1] += d[i + j]; if (e[0] > top) { top = e[0]; best = '#' + e.slice(1).map(v => Math.round(v / e[0]).toString(16).padStart(2, '0')).join('') } } return best }
  const TY = { ...TYPES }; for (const k of ['mason', 'twins', 'bell', 'skip']) TY[k] = hue(k); pl.ty = TY
  const word = (k, s, px, col, bg) => { x.font = `${px}px "Wendingen Block"`; const w = Math.ceil(x.measureText(s).width) + 16, h = Math.ceil(px * .72) + 18; if (X + w > 1020) { X = 6; Y += H + 4; H = 0 } if (bg) { x.fillStyle = bg; x.fillRect(X, Y, w, h) } if (!bg) { x.lineJoin = 'miter'; x.miterLimit = 3; x.lineWidth = 11; x.strokeStyle = pl.black; x.strokeText(s, X + 8, Y + h - 9) } x.fillStyle = col; x.fillText(s, X + 8, Y + h - 9); at[k] = [X, Y, w, h]; X += w + 4; H = Math.max(H, h) }
  for (const d of '0123456789×') word(d, d, 58, pl.paper)
  for (const [k, s, col, bg] of [['perfect', 'PERFECT', pl.black, pl.lane], ['good', 'GOOD', pl.black, pl.paper], ['ok', 'EARLY', pl.paper, pl.black], ['late', 'LATE', pl.paper, pl.black], ['miss', 'MISS', pl.paper, '#b3200f'], ['away', 'TURN AWAY!', pl.paper, '#b3200f'], ['hold', 'HOLD', pl.black, pl.paper], ['now', 'LET GO', pl.black, pl.lane], ['go', 'GO', pl.black, pl.lane], ['turn', 'DRAG TO TURN', pl.black, pl.paper], ['kturn', 'ARROWS OR MOUSE: TURN', pl.black, pl.paper], ['kstrike', 'SPACE OR CLICK: STRIKE', pl.black, pl.paper], ['strike', 'STRIKE', pl.black, pl.paper], ['listen', 'LISTEN', pl.black, pl.paper], ['answer', 'ANSWER', pl.black, pl.lane]]) word(k, s, 44, col, bg)
  const sign = (k, f) => { if (X + 68 > 1020) { X = 6; Y += H + 4; H = 0 } x.save(); x.translate(X + 32, Y + 32); x.lineJoin = 'miter'; x.lineWidth = 5; x.strokeStyle = pl.paper; f(); x.restore(); at[k] = [X, Y, 64, 64]; X += 68; H = Math.max(H, 64) }
  const P = (pts, col) => { x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.closePath(); x.stroke(); x.fillStyle = col; x.fill() }
  sign('mason', () => { P([[-22, -14], [22, -14], [22, 24], [-22, 24]], TY.mason); P([[-13, -29], [13, -29], [13, -14], [-13, -14]], TY.mason) }); sign('fist', () => { x.strokeStyle = pl.black; P([[-20, -14], [20, -14], [20, 24], [-20, 24]], pl.paper); x.fillStyle = pl.black; for (const i of [-11, -2, 7]) x.fillRect(i, 2, 4, 20); P([[-9, -28], [9, -28], [9, -14], [-9, -14]], TYPES.fist) })
  sign('twins', () => { P([[-13, -26], [13, -26], [13, -3], [-13, -3]], TY.twins); P([[-18, 3], [18, 3], [18, 26], [-18, 26]], TY.twins) }); sign('twin', () => P([[-18, -12], [18, -12], [18, 12], [-18, 12]], TY.twins))
  sign('bell', () => P([[0, -27], [13, -16], [17, 8], [25, 24], [-25, 24], [-17, 8], [-13, -16]], TY.bell))
  sign('owl', () => { P([...Array(16)].map((_, i) => { const a = i / 16 * TAU, r = i % 2 ? 13 : 28; return [Math.cos(a) * r, Math.sin(a) * r] }), TYPES.owl); x.fillStyle = pl.lane; x.fillRect(-9, -4, 7, 7); x.fillRect(2, -4, 7, 7) })
  for (const d of [1, -1]) sign(d > 0 ? 'skip' : 'piks', () => { x.scale(d, 1); P([[-22, 20], [-22, -4], [-12, -20], [6, -20], [6, -28], [27, -12], [6, 4], [6, -5], [-3, -5], [-6, 2], [-6, 20]], TY.skip) })
  sign('heart', () => P([[0, 24], [-24, 0], [-24, -14], [-13, -22], [0, -12], [13, -22], [24, -14], [24, 0]], '#d8461f')); sign('gone', () => { x.globalAlpha = .55; P([[0, 24], [-24, 0], [-24, -14], [-13, -22], [0, -12], [13, -22], [24, -14], [24, 0]], pl.black) }); sign('door', () => P([[-18, 22], [-18, -6], [0, -24], [18, -6], [18, 22]], pl.lane))
  return { c, at }
}

export class Stage {
  constructor(g) { this.g = g; this.reset() }
  reset() { this.bits = []; this.pops = []; this.shake = 0; this.flash = 0; this.pose = 'idle'; this.poseT = -9; this.aim = 0; this.hurtT = -9; this.climb = 0; this.zoom = 0; this.gang = Array(8).fill(0); this.boss = 0; this.bossHit = -9; this.turn = 0; this.swings = 0; this.press = 0 }
  use(pl) { this.pl = pl; const s = sheet(pl); this.ic = s.at; this.g.use(pl); this.g.ui(s.c); this.col = { lane: rgba(pl.lane), ink: rgba(pl.black), paper: rgba(pl.paper) } }
  at(l, r, y = 0) { const a = l * Math.PI / 4 + this.turn; return [Math.sin(a) * r, y, -Math.cos(a) * r] }
  ang(l) { return ((Math.round((l * Math.PI / 4 + this.turn) / TAU * 16) % 16) + 16) % 16 }
  // flat figures never turn fully edge-on
  flat(k, l) { const i = this.ang(l); return k === 'skip' || k === 'piks' || k === 'owl' ? [0, 1, 2, 2, 2, 6, 6, 7, 8, 9, 10, 10, 14, 14, 14, 15][i] : i }
  // what just happened in the run
  event(o, t) {
    const n = o.n, now = t
    if (o.k === 'swing') { this.poseT = now; this.pose = this.swings++ % 2 ? 'hit' : 'hit2' }
    if (o.k === 'grab') { this.pose = 'hold'; this.poseT = now; this.pop(o.q === 'ok' ? (o.e < 0 ? 'ok' : 'late') : o.q, now); this.shake = .25 }
    if (o.k === 'hit') {
      this.pose = this.swings++ % 2 ? 'hit' : 'hit2'; this.poseT = now; this.shake = o.q === 'perfect' ? .8 : .45; if (o.q === 'perfect') this.flash = 1; this.pop(o.q === 'ok' ? (o.e < 0 ? 'ok' : 'late') : o.q, now)
      const r = n.type === 'fist' ? HIT : reach(Math.max(0, n.type === 'bell' ? 0 : -o.e * 1.2)), P = this.at(n.lane, r), key = n.type === 'twins' ? (o.part === 1 ? 'twins' : 'twin') : n.type === 'skip' ? (n.dir > 0 ? 'piks' : 'skip') : n.type, d = [P[0] / r, P[2] / r]
      if (n.type === 'fist') this.bossHit = now
      const m = n.type === 'fist' ? this.pl.boss.fist_0 : this.pl.foes[`${key}_${this.flat(key, n.lane)}`], sh = n.type === 'fist' ? 'boss' : 'foes'; for (const c of [1, -1]) this.bits.push({ m, sh, cut: c, x: P[0], y: 0, z: P[2], vx: d[0] * 5 + c * d[1] * 2.6 + c * 1.6, vy: c > 0 ? 6.5 : 3.2, vz: d[1] * 5, rot: 0, vr: c * 5 + d[0] * 3, t0: now, life: .75, s: 1, sl: this.swings % 2 ? .22 : -.22 })
      const col = rgba((pl => pl.ty[n.type])(this.pl)); for (let i = 0; i < (o.q === 'perfect' ? 16 : 9); i++) { const a = Math.random() * TAU, v = 2 + Math.random() * 5; this.bits.push({ x: P[0], y: .7, z: P[2], vx: Math.cos(a) * v + d[0] * 3, vy: 2 + Math.random() * 6, vz: Math.sin(a) * v + d[1] * 3, rot: a, vr: 9, t0: now, life: .4 + Math.random() * .4, s: .06 + Math.random() * .12, col: i % 3 ? col : this.col.paper }) }
    }
    if (o.k === 'dodge' || o.k === 'pass') { this.pop('good', now); if (o.k === 'pass') this.shake = .5 }
    if (o.k === 'hurt') { this.hurtT = now; this.pose = 'hurt'; this.poseT = now; this.shake = 1.5; this.pop('miss', now) }
    if (o.k === 'slip' && (n || o.streak > 3)) this.pop('miss', now)
    if (o.k === 'dead') this.fell = now
  }
  pop(k, t) { this.pops = [{ k, t }] }
  // S: { t, b (beat), run, lanes (all 8?), climb, turn, boss (0..1), face }
  draw(S, dt) {
    const g = this.g, t = S.t, b = S.b, ph = b - Math.floor(b), kick = Math.max(0, 1 - ph * 3.2), run = S.run, C = this.col, pl = this.pl, beatLen = S.len || .5; this.turn = S.turn; this.climb = S.climb
    this.shake *= Math.exp(-dt * 9); this.flash *= Math.exp(-dt * 11); this.boss += ((S.boss || 0) - this.boss) * Math.min(1, dt * 3.5)
    const target = run.face * Math.PI / 4; let d = (target - this.aim) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; this.aim += d * Math.min(1, dt * 26)
    const dead = this.fell != null ? cl((t - this.fell) / 1.4) : 0, sx = this.shake * .16 * Math.sin(t * 61), sy = this.shake * .13 * Math.sin(t * 47), wide = cl((g.asp - 1.3) / .8)
    g.camera(sx, 11.4 + sy - kick * .06 + dead * 3, 12.9 - kick * .1, sx, .25 + sy - dead * 1 + this.boss * .75, -.35, (.63 - .015 * wide - kick * .004), this.shake * .012 * Math.sin(t * 39))
    g.begin(); g.walls(S.turn, S.climb, .3 + kick * .25, this.flash > .55 ? .85 : 0)
    // the master looks over the far side
    if (this.boss > .02) { const open = S.call, hit = Math.max(0, 1 - (t - this.bossHit) / .18); g.sprite('boss', open ? pl.boss.bossopen_0 : pl.boss.boss_0, Math.sin(b * Math.PI / 4) * .25, -8 + out(this.boss) * 7.1 + kick * .16 - (S.bossDown || 0) * 9, -5.6, { s: 1.42 + kick * .03, ppu: BPPU, f: hit * .8, rot: Math.sin(b * Math.PI / 2) * .02 + hit * .06 }) }
    // gangways slide out to the doors in use
    const T = (x, z) => [(x / FLOOR + 1) / 2, (z / FLOOR + 1) / 2], y0 = -dead * dead * 0
    for (let i = 0; i < 8; i++) {
      const want = (S.all || i % 2 === 0) && !S.rising && !S.boss ? 1 : 0; this.gang[i] += (want - this.gang[i]) * Math.min(1, dt * 9); const e = this.gang[i]; if (e < .02) continue; const a0 = i * Math.PI / 4, L = PR - .15 + (DOOR + .05 - PR) * e, w = .82, r0 = PR - .15
      const q = [[-w, r0], [w, r0], [w, L], [-w, L]].map(([x, r]) => { const X = Math.cos(a0) * x + Math.sin(a0) * r, Z = Math.sin(a0) * x - Math.cos(a0) * r, c = Math.cos(S.turn), s = Math.sin(S.turn); return { p: [X * c - Z * s, y0, X * s + Z * c], u: T(X, Z) } })
      g.tx('floor'); for (const k of [0, 1, 2, 0, 2, 3]) g.p3(...q[k].p, ...q[k].u, 0xffffffff, 0)
    }
    { const c = Math.cos(S.turn), s = Math.sin(S.turn), rr = PR / Math.cos(AP) + .06, O = [...Array(8)].map((_, i) => { const a = (i + .5) * Math.PI / 4; return [Math.sin(a) * rr, -Math.cos(a) * rr] })
      const solid = C.ink; for (let i = 0; i < 8; i++) { const [ax, az] = O[i], [bx, bz] = O[(i + 1) % 8], A = [ax * c - az * s, 0, ax * s + az * c], B = [bx * c - bz * s, 0, bx * s + bz * c]; if (A[2] + B[2] > 0) g.solid(A, B, [B[0] * .93, -.7, B[2] * .93], [A[0] * .93, -.7, A[2] * .93], solid) }
      g.tx('floor'); for (let i = 0; i < 8; i++) { const p = O[i], q = O[(i + 1) % 8]; g.p3(0, y0, 0, .5, .5, 0xffffffff, 0); for (const [x, z] of [p, q]) g.p3(x * c - z * s, y0, x * s + z * c, ...T(x, z), 0xffffffff, 0) } }
    // the side you face, with a bar for every beat
    const fa = this.aim + S.turn, fs = Math.sin(fa), fc = -Math.cos(fa), px = Math.cos(fa), pz = Math.sin(fa), F = (r, w) => [fs * r + px * w, .02, fc * r + pz * w], tn = Math.tan(AP * .92)
    const near = [...run.live(t, beatLen * 4.2)].filter(n => n.s < 2)
    if (!dead) {
      const owl = near.find(n => n.type === 'owl' && n.lane === run.face && n.t - t < beatLen * 2.2), lc = owl ? rgba('#c22a14', .75) : rgba(pl.lane, .62 + kick * .2)
      g.tri(F(.55, 0), F(PR, -PR * tn), F(PR, PR * tn), lc); const e = this.gang[run.face]; if (e > .5) g.solid(F(PR, -.5), F(PR, .5), F(PR + (DOOR - PR) * e, .5), F(PR + (DOOR - PR) * e, -.5), lc)
      for (let k = 0; k < (e > .5 ? 4 : 1); k++) { const r = reach(k) + (k ? 0 : 0), w = k ? .5 : .72; g.solid(F(r - (k ? .06 : .12), -w), F(r - (k ? .06 : .12), w), F(r + (k ? .06 : .12), w), F(r + (k ? .06 : .12), -w), k ? C.ink : C.paper) }
    }
    // figures, far to near
    const L = []; const blob = (x, z, r, a = .5) => { const o = [...Array(6)].map((_, i) => [x + Math.cos(i * TAU / 6) * r, .015, z + Math.sin(i * TAU / 6) * r * .8]), c = rgba(pl.black, a); for (let i = 1; i < 5; i++) g.tri(o[0], o[i], o[i + 1], c) }
    for (const n of near) {
      const left = (n.t - t) / beatLen; if (left > 4.05) continue
      if (n.type === 'ring') { this.ring(n, left, L, t); continue }
      if (n.type === 'fist') { const up = left > 0 ? cl((4 - left) * 2.4) : 1, fall = cl(1 - left / .28), [x, , z] = this.at(n.lane, HIT + .25), y = 3.1 * out(up) * (1 - fall * fall) + (1 - out(up)) * 7 + (left > .4 ? Math.abs(Math.sin(b * Math.PI)) * .12 : 0), glow = left < 1.02 && left > .3 ? .28 * kick : 0; blob(x, z, .5 + .3 * fall, .35 + .4 * fall); this.mark(n, left, t); L.push([z, () => g.sprite('boss', pl.boss.fist_0, x, y, z, { ppu: BPPU, s: .95, f: glow })]); continue }
      const k = Math.ceil(left - 1e-4), fr = left - (k - 1), hop = 1 - cl(fr / .42); let pos = left > 0 ? k - ease(hop) : Math.max(-.45, left * 1.4), y = left > 0 && hop > 0 && hop < 1 ? Math.sin(hop * Math.PI) * .42 : 0, lane = n.lane
      let key = n.type, r = reach(pos), lean = 0; if (pos < 0) r = HIT + pos * 1.6
      if (n.type === 'twins' && n.s === 1) { key = 'twin'; const l2 = (n.t2 - t) / beatLen; r = HIT + (l2 > 0 ? Math.sin(cl(l2 * 2) * Math.PI) * .5 : l2 * 2); y = Math.sin(cl(l2 * 2) * Math.PI) * .5 }
      if (n.type === 'skip') { key = n.dir > 0 ? 'piks' : 'skip'; if (left > 1) { lane = n.from + n.dir * .2 * Math.sin(hop * Math.PI); lean = n.dir * (.1 + .1 * Math.sin(hop * Math.PI)) * Math.cos(n.from * Math.PI / 4); const at = reach(k), now = left < 2.05; L.push([this.at(n.from, at)[2] + .01, () => this.arrow(n, at, now, kick)]) } else { const q = ease(cl((1 - left) / .45)); lane = n.from + n.dir * q; y = Math.sin(q * Math.PI) * 1.1; r = reach(1) + (reach(Math.max(0, pos)) - reach(1)) * (left < .45 ? 1 : 0) + (pos < 0 ? pos * 1.6 : 0) } }
      if (n.type === 'owl') { y = .55 + Math.sin(b * Math.PI * 2) * .1; if (left < .1) r = HIT - (1 - cl(left * 10 + 0, 0, 1)) * .3 }
      if (n.type === 'bell' && n.s === 1) { r = HIT; y = 0; this.count(n, t, beatLen) } else if (n.type !== 'owl') this.mark(n, left, t)
      const [x, , z] = this.at(lane, r), m = pl.foes[`${key}_${this.flat(key, lane)}`], sq = left > 0 && fr > .8 ? 1 - (fr - .8) * .6 : 1, warn = left < .9 && left > .45 ? .22 * (1 - Math.abs(left - .67) / .23) : 0
      blob(x, z, .62 - y * .12); L.push([z, () => g.sprite('foes', m, x, y, z, { s: 1.02 * (left > 3.6 ? cl((4.05 - left) / .4, .4) : 1), sx: 2 - sq, f: warn, rot: n.s === 1 && n.type === 'bell' ? Math.sin(t * 34) * .05 : -lean })])
    }
    // you
    const since = t - this.poseT; if (this.pose !== 'hold' && since > .17) this.pose = S.win ? 'win' : 'idle'; if (this.pose === 'hold' && !run.held && since > .05) this.pose = 'idle'
    const ha = ((Math.round((this.aim + S.turn) / TAU * 16) % 16) + 16) % 16, inv = t - this.hurtT, bounce = this.pose === 'idle' ? kick * .05 : 0, hy = -dead * dead * 26, lunge = this.pose.startsWith('hit') ? .28 * Math.max(0, 1 - since / .17) : 0
    if (!dead) blob(0, 0, .6); L.push([.01, () => { g.sprite('hero', pl.hero[`hero-${this.pose}_${ha}`], fs * lunge, hy, fc * lunge, { s: 1.18, sx: 1 + bounce, f: inv < .5 && inv % .14 < .07 ? .9 : 0, rot: dead * 5 }) }])
    L.sort((a, c) => a[0] - c[0]); for (const [, f] of L) f()
    // chips and halves
    this.bits = this.bits.filter(o => { const a = t - o.t0; if (a > o.life || a < -1) return false; const x = o.x + o.vx * a, y = o.y + o.vy * a - 12 * a * a, z = o.z + o.vz * a, k = cl((o.life - a) / .2); if (o.m) g.sprite(o.sh, o.m, x, y, z, { rot: o.rot + o.vr * a * .5, cut: o.cut, slant: o.sl, s: 1.02, ppu: o.sh === 'boss' ? BPPU : undefined, f: a < .06 ? 1 : 0, col: (Math.round(k * 255) << 24 | 0xffffff) >>> 0 }); else { const R = g.R, U = g.Up, w = o.s, q = o.rot + o.vr * a, c = Math.cos(q) * w, s = Math.sin(q) * w, p = (i, j) => [x + R[0] * i + U[0] * j, y + R[1] * i + U[1] * j, z + R[2] * i + U[2] * j]; g.solid(p(-c, -s), p(s * .5, -c * .5), p(c, s), p(-s * .5, c * .5), o.col) } return true })
    if (S.hud !== false) this.hud(S, t, near, beatLen); g.end()
  }
  // a bracket that closes on the strike line exactly on the beat
  mark(n, left, t) { if (left > 2 || left < -.3) return; const g = this.g, a = n.lane * Math.PI / 4 + this.turn, s = Math.sin(a), c = -Math.cos(a), px = Math.cos(a), pz = Math.sin(a), k = cl(left / 2), w = .78 + k * .5, col = left < .3 ? this.col.lane : rgba(this.pl.paper, 1 - k * .6), F = (r, x) => [s * r + px * x, .03, c * r + pz * x]; for (const e of [-1, 1]) { g.solid(F(HIT - .5 - k * .4, e * w), F(HIT - .5 - k * .4, e * (w + .1)), F(HIT + .5 + k * .4, e * (w + .1)), F(HIT + .5 + k * .4, e * w), col) } }
// which door the skipper steps to: a small arrow all the way in, the whole step just before he takes it
  arrow(n, r, now, kick) {
    const g = this.g, C = this.col, a0 = n.from * Math.PI / 4 + this.turn, a1 = a0 + n.dir * Math.PI / 4, P = (f, q, y = .03) => { const a = a0 + (a1 - a0) * f; return [Math.sin(a) * q, y, -Math.cos(a) * q] }, end = now ? 1 : .2 + Math.min(.55, 2 / r), neck = end - (now ? .34 : .95 / r), w = now ? .13 + kick * .05 : .1, h = now ? .44 + kick * .1 : .34
    for (const [e, col] of [[.17, C.ink], [.1, C.paper], [0, rgba(this.pl.ty.skip)]]) { const m = (neck + .12) / 2; g.solid(P(.12, r - w - e), P(.12, r + w + e), P(m, r + w + e), P(m, r - w - e), col); g.solid(P(m, r - w - e), P(m, r + w + e), P(neck, r + w + e), P(neck, r - w - e), col); g.tri(P(neck - e / r, r - h - e), P(neck - e / r, r + h + e), P(end + e / r, r), col) }
  }
  count(n, t, len) { const g = this.g, k = cl((n.t2 - t) / (n.t2 - n.t)), [x, , z] = this.at(n.lane, HIT), s = 24, hot = (n.t2 - t) < len * .3; for (let i = 0; i < s * k; i++) { const a = i / s * TAU - Math.PI / 2, a1 = (i + .8) / s * TAU - Math.PI / 2, R = 1.05, q = .82; g.solid([x + Math.cos(a) * q, .03, z + Math.sin(a) * q], [x + Math.cos(a) * R, .03, z + Math.sin(a) * R], [x + Math.cos(a1) * R, .03, z + Math.sin(a1) * R], [x + Math.cos(a1) * q, .03, z + Math.sin(a1) * q], hot ? this.col.lane : this.col.paper) } }
  // a wall of brick closing in, with one doorway
  ring(n, left, L, t) {
    if (left < -.25) return; const g = this.g, k = Math.ceil(left - 1e-4), hop = 1 - cl((left - (k - 1)) / .5), pos = left > 0 ? k - ease(hop) : left, r = left > 0 ? .95 + pos * 1.42 : .95 + left, h = .85, tn = Math.tan(AP), C = this.col, brick = rgba(this.pl.rim || TYPES.mason), dark = rgba(this.pl.black, .97)
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + this.turn, s = Math.sin(a), c = -Math.cos(a), px = Math.cos(a), pz = Math.sin(a), F = (q, x, y) => [s * q + px * x, y, c * q + pz * x], w = r * tn, W = (r + .28) * tn
      if (i === n.lane) { g.solid(F(r - .1, -w, .025), F(r - .1, w, .025), F(r + .4, W, .025), F(r + .4, -W, .025), C.lane); continue }
      L.push([c * r, () => {
        const front = c < 0 ? r : r + .28, fw = c < 0 ? w : W; g.solid(F(front, -fw, 0), F(front, fw, 0), F(front, fw, h), F(front, -fw, h), brick)
        for (let j = 1; j < 4; j++) { const y = h * j / 4; g.solid(F(front, -fw, y - .025), F(front, fw, y - .025), F(front, fw, y + .025), F(front, -fw, y + .025), dark); }
        const nb = Math.max(1, Math.round(fw * 2 / .7)); for (let j = 0; j < 4; j++) for (let q = 0; q < nb; q++) { const x = -fw + (q + (j % 2 ? .5 : .02)) * fw * 2 / nb; g.solid(F(front, x - .025, h * j / 4), F(front, x + .025, h * j / 4), F(front, x + .025, h * (j + 1) / 4), F(front, x - .025, h * (j + 1) / 4), dark) }
        g.solid(F(r, -w, h), F(r, w, h), F(r + .28, W, h), F(r + .28, -W, h), C.paper)
      }])
    }
  }
  num(str, x, y, s, al = 'l', col) { let w = 0; for (const c of str) w += this.ic[c][2] * s * .84; let X = al === 'r' ? x - w : al === 'c' ? x - w / 2 : x; for (const c of str) { const m = this.ic[c]; this.g.icon(m, X + m[2] * s / 2, y, s, col); X += m[2] * s * .84 } return w }
  hud(S, t, near, len) {
    const g = this.g, W = 200 * g.asp, r = S.run, C = this.col, ic = this.ic, pad = S.pad || 14, D = S.dial, on = S.fade ?? 1; if (on < .02) return
    this.num(String(r.score), W - pad - 46, -200 + 26, .5, 'r'); if (r.combo > 3) { const pulse = 1 + .1 * Math.max(0, 1 - (S.b % 1) * 4); this.num(String(r.combo), W - pad, -200 + 62, .42 * pulse, 'r', C.lane); if (r.mult > 1) this.num('×' + r.mult, W - pad, -200 + 88, .32, 'r') }
    for (let i = 0; i < r.max; i++) { const low = r.hp === 1 && i === 0 ? 1 + .25 * Math.max(0, 1 - (S.b % 1) * 3) : 1; g.icon(i < r.hp ? ic.heart : ic.gone, -W + pad + 14 + i * 27, -200 + 26, .4 * low) }
    // how far up the tower: storeys as blocks
    const n = S.storeys || 0, bw = 34; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (bw + 4), f = cl(S.progress - i); g.poly2([[x - bw / 2 - 3, -191], [x + bw / 2 + 3, -191], [x + bw / 2 + 3, -178], [x - bw / 2 - 3, -178]], C.ink); g.poly2([[x - bw / 2, -188], [x + bw / 2, -188], [x + bw / 2, -181], [x - bw / 2, -181]], rgba(this.pl.paper, .28)); if (f) g.poly2([[x - bw / 2, -188], [x - bw / 2 + bw * f, -188], [x - bw / 2 + bw * f, -181], [x - bw / 2, -181]], i === n - 1 && n === 4 ? rgba('#d8461f') : C.paper) }
    if (S.floor) this.num(String(S.floor), 0, -174, .5, 'c')
    for (const p of this.pops) { const py = this.boss > .5 ? 112 : -126, a = t - p.t; if (a > .55 || a < -.1) continue; const m = ic[p.k]; g.icon(m, 0, py - out(cl(a * 5)) * 8, .62 * (1 + .35 * Math.max(0, 1 - a * 9)), rgba('#ffffff', cl((.55 - a) * 6)), p.k === 'miss' ? .06 : -.03) }
    if (S.word && ic[S.word]) g.icon(ic[S.word], 0, 160, .6)
    const hint = r.held ? (r.held.t2 - t < len * .3 ? 'now' : 'hold') : near.some(q => q.type === 'owl' && q.lane === r.face && q.t - t < len * 1.6) ? 'away' : null; if (hint) g.icon(ic[hint], 0, 168, .6)
    // the dial: the tower from above, in the left thumb
    if (D) {
      const { x, y, R } = D, pt = (a, q) => [x + Math.sin(a) * q, y - Math.cos(a) * q], O = q => [...Array(8)].map((_, i) => pt((i + .5) * Math.PI / 4 + S.turn, q)); if (D.knob) g.poly2(O(R), rgba(this.pl.black, .5)); else { g.poly2(O(R + 4), rgba(this.pl.paper, .9)); g.poly2(O(R), rgba(this.pl.black, .94)) }
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + S.turn, o = !S.rising && (S.all || i % 2 === 0); if (o || i === r.face) g.poly2([pt(a, R * .24), pt(a - AP * .9, R * .985), pt(a + AP * .9, R * .985)], i === r.face ? rgba(this.pl.lane, D.knob ? .8 : 1) : rgba(this.pl.paper, .13)) }
      g.poly2(O(R * .24), C.paper); for (const n of near) { const l = (n.t - t) / len; if (l > 4) continue; const ln = n.type === 'skip' && l > 1 ? n.from : n.lane, a = ln * Math.PI / 4 + S.turn, q = R * (.36 + .56 * cl(l / 4)), key = n.type === 'skip' ? (n.dir > 0 ? 'skip' : 'piks') : n.type === 'twins' && n.s ? 'twin' : n.type; if (n.type === 'ring') { g.icon(ic.door, ...pt(a, q), R / 190); continue } g.icon(ic[key], ...pt(a, q), R / 175 * (l < 1 ? 1.15 : 1), 0xffffffff, n.type === 'skip' ? a : 0) }
    }
    if (S.teach && S.keys) { g.icon(ic.kturn, -W + pad + ic.kturn[2] * .17, 178, .34); g.icon(ic.kstrike, W - pad - ic.kstrike[2] * .17, 178, .34) }
    if (D?.knob) { const [kx, ky] = D.knob, e = 1.2, o = q => [...Array(8)].map((_, i) => { const a = (i + .5) * Math.PI / 4; return [D.x + kx * e + Math.sin(a) * q, D.y + ky * e + Math.cos(a) * q] }); g.poly2(o(21), C.ink); g.poly2(o(17), rgba('#d8461f')) }
    if (S.teach && D) { g.icon(ic.turn, D.x, D.y - D.R - 22, .36); g.icon(ic.strike, S.button.x, S.button.y - S.button.R - 24, .5) }
    const B = S.button; if (B) { const p = this.press *= .82, k = 1 - p * .12, O = [...Array(8)].map((_, i) => { const a = (i + .5) * Math.PI / 4; return [Math.sin(a), Math.cos(a)] }), o = q => O.map(([a, c]) => [B.x + a * q * k, B.y + c * q * k]); g.poly2(o(B.R + 4), rgba(this.pl.black, .9)); g.poly2(o(B.R), r.held ? C.lane : rgba('#d8461f')); const q = B.R * k; g.poly2([[-.42, -.42], [.42, -.42], [.42, -.02], [-.42, -.02]].map(([a, c]) => [B.x + a * q, B.y + c * q]), C.paper); g.poly2([[-.09, .02], [.09, .02], [.09, .6], [-.09, .6]].map(([a, c]) => [B.x + a * q, B.y + c * q]), C.paper) }
  }
}
