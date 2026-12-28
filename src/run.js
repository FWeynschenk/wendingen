// The rules, without a screen. Times are in seconds of song.
const TIGHT = [.05, .095, .145], ROOMY = [.07, .13, .19]
// How much the rules forgive. Hard mode is strict; otherwise the windows narrow slowly from tower to tower.
export const rules = (ti = 0, { hard, endless } = {}) => hard ? { win: TIGHT, hp: 5, heal: 24, mercy: 0 } : { win: ROOMY.map((v, i) => v + (TIGHT[i] - v) * (endless ? .3 : ti * .09)), hp: 6, heal: 10, mercy: 1.4 }
export class Run {
  constructor({ notes, tempo, from = 0, rule = rules(0, { hard: true }), hp = rule.hp }) {
    this.rule = rule; [this.P, this.G, this.L] = rule.win; this.kind = !!rule.mercy; this.safe = -9; this.now = 0
    this.T = tempo; this.all = notes; this.notes = notes.filter(n => n.b >= from).map(n => ({ ...n, t: tempo.at(n.b), t2: n.type === 'twins' ? tempo.at(n.b + .5) : n.hold ? tempo.at(n.b + n.hold) : 0, s: 0 }))
    this.i = 0; this.hp = this.max = hp; this.face = 0; this.faceT = -9; this.was = 0; this.score = 0; this.combo = 0; this.best = 0; this.heal = 0; this.n = { perfect: 0, good: 0, ok: 0, miss: 0, whiff: 0 }; this.err = []; this.out = []; this.held = null; this.dead = false
  }
  say(k, n, x) { this.out.push({ k, n, ...x }) }
  // the live notes: s 0 coming, 1 half done (twins, bell), 2 done, 3 missed
  *live(t, ahead) { for (let i = this.i; i < this.notes.length; i++) { const n = this.notes[i]; if (n.t - t > ahead) break; yield n } }
  turn(l, t) { if (l === this.face) return; this.was = this.face; this.face = l; this.faceT = t; this.say('turn') }
  facedAt(l, a, b) { return this.face === l || (this.was === l && this.faceT > a) } // was this lane faced at some moment since a
  win(n, e, g = 1) {
    const a = Math.abs(e), k = a <= this.P ? 'perfect' : a <= this.G ? 'good' : 'ok'; this.n[k]++; this.combo++; this.best = Math.max(this.best, this.combo); this.score += Math.round({ perfect: 100, good: 65, ok: 35 }[k] * g) * this.mult
    if (++this.heal >= this.rule.heal) { this.heal = 0; if (this.hp < this.max) { this.hp++; this.say('heal') } } return k
  }
  get mult() { return Math.min(8, 1 + Math.floor(this.combo / 12)) }
  lose(n, why, hurt = 1) { this.combo = 0; this.heal = 0; this.n.miss++; if (this.now < this.safe) hurt = 0; if (hurt) { this.safe = this.now + this.rule.mercy; this.hp--; this.say('hurt', n, { why }); if (this.hp <= 0 && !this.dead) { this.dead = true; this.say('dead', n) } } else this.say('slip', n, { why }) }
  press(t) {
    if (this.dead || this.held) return; this.now = t; let best = null, e = 9, near = 0, side = null
    for (const n of this.live(t, this.L)) { if (n.s > 1 || n.type === 'ring') continue; const nt = n.type === 'twins' && n.s === 1 ? n.t2 : n.t, d = t - nt; if (Math.abs(d) > (n.type === 'owl' && this.kind ? .1 : this.L) || (n.type === 'bell' && n.s === 1)) continue; if (n.type !== 'owl') near = d || 1e-4; if (n.lane !== this.face && !(this.was === n.lane && t - this.faceT < (this.kind ? .12 : .05))) { if (this.kind && n.type !== 'owl' && !(n.type === 'skip' && this.face === n.from) && [1, 7].includes((n.lane - this.face + 8) % 8)) side = side || n; continue } if (Math.abs(d) < Math.abs(e)) best = n, e = d }
    // one door off still counts
    if ((!best || best.type === 'owl') && side) { best = side; e = t - (best.type === 'twins' && best.s === 1 ? best.t2 : best.t); this.turn(best.lane, t) }
    if (!best) { this.say('swing'); if (!near) this.n.whiff++; if (this.combo) this.say('slip', null, { why: 'air', streak: this.combo }); this.combo = 0; return } // no heart lost, but any miss ends the streak
    if (best.type === 'owl') { best.s = 3; this.say('swing'); return this.lose(best, 'owl') }
    this.err.push(e); const k = this.win(best, e)
    if (best.type === 'twins') { best.s++; this.say('hit', best, { q: k, e, part: best.s }) }
    else if (best.type === 'bell') { best.s = 1; this.held = best; this.say('grab', best, { q: k, e }) }
    else { best.s = 2; this.say('hit', best, { q: k, e }) }
  }
  release(t) { const n = this.held; if (!n) return; this.held = null; this.now = t; const e = t - n.t2, w = this.L + (this.kind ? .1 : .03); if (Math.abs(e) <= w) { n.s = 2; this.say('hit', n, { q: this.win(n, Math.abs(e) < .07 ? 0 : e, 1.5), e }) } else { n.s = 3; this.lose(n, 'let go', this.kind ? 0 : 1) } }
  update(t) {
    if (this.dead) return; this.now = t; const slack = this.kind ? .16 : .06
    for (const n of this.live(t, 0)) {
      if (n.s > 1) continue
      if (n.type === 'owl') { if (t > n.t + slack) { if (this.face === n.lane && t - this.faceT > .12) { n.s = 3; this.lose(n, 'owl') } else { n.s = 2; this.win(n, 0, .6); this.say('dodge', n) } } }
      else if (n.type === 'ring') { if (t > n.t + .02 && this.facedAt(n.lane, n.t - .07)) { n.s = 2; this.win(n, 0, .8); this.say('pass', n) } else if (t > n.t + slack * 1.4 + .036) { n.s = 3; this.lose(n, 'wall') } }
      else if (n.type === 'bell' && n.s === 1) { if (t > n.t2 + this.L + (this.kind ? .1 : .03)) { this.held = null; n.s = 3; this.lose(n, 'held', this.kind ? 0 : 1) } }
      else if (t > (n.type === 'twins' && n.s === 1 ? n.t2 : n.t) + this.L) { n.s = 3; this.lose(n, 'late') }
      if (this.dead) return
    }
    while (this.i < this.notes.length && this.notes[this.i].s > 1 && this.notes[this.i].t < t - 2) this.i++
  }
  get accuracy() { const n = this.n, s = n.perfect + n.good + n.ok + n.miss; return s ? (n.perfect + n.good * .7 + n.ok * .4) / s : 0 }
}
// A player that never sleeps, for the title screen and for tests
export class Bot {
  constructor(run, jitter = 0) { this.r = run; this.j = jitter; this.k = new Map() }
  update(t, dt = .017) {
    const r = this.r; let next = null
    for (const n of r.live(t, 1.4)) { if (n.s > 1 || n.type === 'owl') continue; next = n; break }
    const owl = [...r.live(t, .3)].find(n => n.type === 'owl' && n.s < 2)
    if (next && !r.held) { const last = this.last || 0; const free = r.notes[r.notes.indexOf(next) - 1]; if ((!owl || next.lane !== owl.lane) && (!free || free.s > 1)) r.turn(next.lane, t) }
    if (owl && r.face === owl.lane && !(next && next.t - t < .1)) r.turn((owl.lane + 2) % 8, t)
    if (r.held) { if (t + dt / 2 >= r.held.t2 + this.off(r.held, 1)) r.release(t); return }
    if (next && next.type !== 'ring') { const nt = next.type === 'twins' && next.s === 1 ? next.t2 : next.t; if (t + dt / 2 >= nt + this.off(next, next.s)) r.press(t) }
  }
  off(n, s) { const k = n.b * 2 + s; if (!this.k.has(k)) this.k.set(k, (Math.random() - .5) * 2 * this.j); return this.k.get(k) }
}
