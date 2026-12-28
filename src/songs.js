// The tunes, written as scale degrees. One bar is eight tokens: a degree, ' and , for the octave,
// # to raise it, - to hold and . to rest. compose() turns a tune and a plan into a list of sounds.
const MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], HUN = [0, 2, 3, 6, 7, 8, 11], MAJ = [0, 2, 4, 5, 7, 9, 11]
const CH = { i: [0, 3, 7], iv: [5, 8, 12], V: [7, 11, 14], v: [7, 10, 14], VI: [8, 12, 15], III: [3, 7, 10], VII: [10, 14, 17], II: [1, 5, 8], IV: [5, 9, 12], dim: [6, 9, 12], I: [0, 4, 7], vi: [9, 12, 16] }
const T = s => s.trim().split(/\s*\|\s*/), C = s => s.trim().split(/\s+/)

// The first four climbs share the woodcut (art: 'amsterdam') and teach nearly everyone at a walking pace.
// The style only changes where the speed steps up. pace: beats a minute on the first storey and against the master;
// from, step: where the climb starts on the difficulty slope and how much each storey adds; bpm is for hard and endless.
export const TOWERS = [
  {
    key: 'amsterdam', seed: 683, pace: [100, 104], from: 0, step: .065, name: 'The Ship', style: 'Amsterdam School', intro: 4, print: 'Woodcut', music: 'Street organ and hammers', bpm: 118, root: 62, scale: MIN,
    a: { ch: C('i i iv V i VI iv V'), mel: T(`1 . 1 3 5 - 3 5 | 1' - 7# 1' 5 - . . | 4 . 4 6 1' - 6 4 | 5 - 7# 2' 5 - . . | 1 . 1 3 5 - 3 5 | 6 - 1' 3' 1' - 6 . | 4 6 1' 6 5 4 3 2 | 1 - 5, - 1 - . .`) },
    b: { ch: C('III VII i V VI iv V i'), mel: T(`3' - - 2' 3' - 5 . | 2' - - 1' 2' - 7 . | 1' - 5 1' 3' - 1' . | 2' 1' 7# 6 5 - . . | 1' - 6 - 3' - 1' - | 6 - 4 - 1' - 6 - | 5 5 7# 7# 2' 2' 7# 5 | 1' - . 1' 1' - . .`) },
    lead: 'organ', chord: 'stab', low: 'bass', more: 'glock', call: 'tower', comp: '..x...x...x...x.', bass: 'r..r..r.r..rf.f.', dr: { kick: 'x...x...x...x...', snare: '....x.......x...', march: 'x.xxx.x.x.xxxxxx', open: '..x...x...x...x.' }
  }, {
    key: 'shipping', art: 'amsterdam', seed: 128, pace: [103, 108], from: .09, step: .065, name: 'The Shipping House', style: 'Amsterdam School', print: 'Woodcut', music: 'Harmonium and a rolling sea march', bpm: 116, root: 64, scale: DOR,
    a: { ch: C('i IV i VII i IV v i'), mel: T(`1 . 1 2 3 - 5 . | 6 - 1' 6 4 - . . | 5 . 5 4 3 - 1 . | 2 - 4 2 7, - . . | 1 . 1 2 3 - 5 . | 6 - 1' - 2' 1' 6 . | 7 5 7 2' 5 - 4 2 | 1 - 5 - 1 - . .`) },
    b: { ch: C('III VII i v III VII v i'), mel: T(`3' - 5 - 7 5 3' . | 2' - 7 - 4' - 2' . | 1' - 5 1' 3' - 1' . | 2' - 7 5 2' - . . | 3' - 3' 2' 3' - 5' . | 4' - 2' 4' 7 - 2' . | 5 7 2' 4' 2' 7 5 . | 1' - 5 - 1' - . .`) },
    lead: 'reed', chord: 'stab', low: 'tuba', more: 'glock', call: 'tower', comp: '....x..x....x..x', bass: 'r.....r.f.....r.', dr: { kick: 'x.....x.x.....x.', snare: '....x.......x...', march: 'x..xx..xx..xx.xx', low: 'x.......x.......' }
  }, {
    key: 'dawn', art: 'amsterdam', seed: 155, pace: [106, 111], from: .17, step: .065, name: 'The Dawn', style: 'Amsterdam School', print: 'Woodcut', music: 'Street organ in a good mood', bpm: 120, root: 65, scale: MAJ, swing: .08,
    a: { ch: C('I vi IV V I IV V I'), mel: T(`5 - 1' - 3' - 2' 1' | 1' - 6 - 3' - 1' . | 4' - 3' 2' 1' - 6 . | 2' - 7 - 5 - . . | 5 - 1' - 3' - 5' - | 4' - 1' - 6 - 1' 4' | 5' 4' 2' 4' 7 - 2' . | 1' - 5 3 1' - . .`) },
    b: { ch: C('IV I V vi IV I V I'), mel: T(`4' - - 1' 6 - 1' - | 3' - - 1' 5 - . . | 2' - - 3' 4' - 2' - | 3' - 1' - 6 - . . | 1' 1' 4' - 1' - 6 - | 3' 3' 5' - 3' - 1' - | 4' 2' 7 2' 5' - 7 . | 1' - - 3' 1' - . .`) },
    lead: 'organ', chord: 'pluck', low: 'tuba', more: 'glock', call: 'tower', comp: '..x...x...x...x.', bass: 'r...f...r...f...', dr: { kick: 'x.......x.......', clap: '....x.......x...', snare: '......x.......x.', march: 'x.x.x.x.x.x.x.xx', open: '..x...x...x...x.' }
  }, {
    key: 'beehive', art: 'amsterdam', seed: 810, pace: [109, 115], from: .25, step: .065, name: 'The Beehive', style: 'Amsterdam School', print: 'Woodcut', music: 'Organ pipes swarming over hammers', bpm: 122, root: 57, scale: MIN,
    a: { ch: C('i VII i V i iv V i'), mel: T(`1 2 3 1 5 - 3 . | 7, 1 2 7, 4 - 2 . | 3 4 5 3 1' - 5 . | 7# 5 7# 2' 5 - . . | 1' 7 1' 5 3 - 5 . | 4 5 6 4 1' - 6 . | 5 7# 2' 7# 4' - 2' 7# | 1' - 5 - 1' - . .`) },
    b: { ch: C('VI VII III i VI VII V i'), mel: T(`3' - 1' 3' 6 - 1' . | 4' - 2' 4' 7 - 2' . | 5' - 3' 5' 7 - 3' . | 5' 3' 1' 5 1' - . . | 6 1' 3' 1' 6 - 3' . | 7 2' 4' 2' 7 - 4' . | 5 7# 2' 4' 5' - 2' . | 1' - 1' . 1' - . .`) },
    lead: 'organ', chord: 'reed', low: 'bass', more: 'pluck', call: 'tower', comp: '..x..x....x..x..', bass: 'r.r.r.r.f.f.r.r.', dr: { kick: 'x...x...x...x...', snare: '....x.......x..x', march: 'xxx.x.xxxxx.x.xx', block: '...x..x....x..x.' }
  }, {
    key: 'cubism', seed: 811, pace: [124, 130], from: .46, step: .07, name: 'The Black Madonna', style: 'Czech Cubism', print: 'Reed pen', music: 'Cimbalom and breaking angles', bpm: 124, root: 64, scale: PHR,
    a: { ch: C('i II i II VI v II i'), mel: T(`1' . . 5 . . 1' . | 2' . . 1' . . 6 . | 1' . . 5 . . 3 . | 4 . 6 . 2' - . . | 3' . . 1' . . 6 . | 2' . . 7 . . 5 . | 2' 1' 6 4 2 4 6 2' | 1' - . 1' . 1' . .`) },
    b: { ch: C('VI VII i i iv VII II V'), mel: T(`1' - 6 3' - 1' 6 . | 2' - 7 4' - 2' 7 . | 5' - 3' 1' - 3' 5' . | 1' 5 3 5 1' - . . | 4' - 1' 6 - 1' 4' . | 2' - 7 4 - 7 2' . | 2' 2' . 6 6 . 4 4 | 5 - 7# - 2' - . .`) },
    lead: 'cimb', chord: 'reed', low: 'acid', more: 'pluck', call: 'reed', comp: 'x..x..x.x..x..x.', bass: 'r..r..r.r..r..f.', dr: { kick: 'x..x..x.x..x..x.', clap: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', block: '...x..x....x..x.' }
  }, {
    key: 'manueline', seed: 10, pace: [129, 135], from: .55, step: .07, name: 'The Drowned Cloister', style: 'Manueline', print: 'Copper engraving', music: 'Fado guitar under water', bpm: 116, root: 59, scale: MIN, swing: .1,
    a: { ch: C('i VII VI V i iv V i'), mel: T(`5 - 1' - 3' - 2' 1' | 2' - 7 - 2' - 4' - | 3' - 1' - 6 - 1' 3' | 2' - 1' 7# 5 - . . | 3' - 1' - 5' - 4' 3' | 4' - 1' - 6 - 1' - | 7# 2' 4' 2' 7# 5 4 2 | 1' - 5 - 1 - . .`) },
    b: { ch: C('VI III VII i VI iv V V'), mel: T(`3' - - - 1' - 3' 4' | 5' - - - 3' - 5 - | 4' - 2' - 7 - 2' 4' | 3' - 1' - 5 - . . | 6 - 1' - 3' - 6' - | 4' - 6 - 1' - 4' - | 5' - 4' - 2' - 7# - | 2' 1' 7# 2' 5 - . .`) },
    lead: 'guitar', chord: 'pluck', low: 'tuba', more: 'choir', call: 'tower', comp: 'x...x.x...x.x...', bass: 'r.....r.f.....r.', dr: { kick: 'x.....x.x.......', tom: '..........x...x.', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', low: '...x..x....x..x.' }
  }, {
    key: 'glass', seed: 1314, pace: [136, 143], from: .6, step: .07, name: 'The Glass Chain', style: 'Alpine crystal', print: 'Oil pastel', music: 'Glass and night machines', bpm: 132, root: 57, scale: DOR,
    a: { ch: C('i i VI VII i i IV VII'), mel: T(`5 . 1' . 3' . 5 1' | . 3' . 1' 5' - . . | 5 . 1' . 3' . 6 1' | . 4' . 2' 7 - . . | 5 . 1' . 3' . 5 1' | . 5' . 3' 1' - . . | 4' . 1' . 6 . 4' 6 | 7 . 2' . 4' - . .`) },
    b: { ch: C('VI VII i i VI VII III VII'), mel: T(`3' - - 1' - - 6 - | 4' - - 2' - - 7 - | 5' - - 3' - - 1' - | 5' - 3' - 1' - . . | 3' 1' 6 3' 1' 6 3' 1' | 4' 2' 7 4' 2' 7 4' 2' | 5' 3' 7 5' 3' 7 5' 3' | 4' - 2' - 7 - . .`) },
    lead: 'glass', chord: 'pad', low: 'acid', more: 'lead', call: 'glass', comp: 'x...............', bass: 'r.rrr.rrr.rfr.fo', dr: { kick: 'x...x...x...x...', clap: '....x.......x...', open: '..x...x...x...x.', hat: 'xxxxxxxxxxxxxxxx' }
  }, {
    key: 'secession', seed: 525, pace: [138, 150], from: .74, step: .08, name: 'The Serpent Roof', style: 'Hungarian Secession', print: 'Silk embroidery', music: 'A csárdás that will not slow down', bpm: 122, root: 57, scale: HUN, rush: 1.06,
    a: { ch: C('i i iv V i VI V i'), mel: T(`1' 1' 7 1' 3' - 2' 1' | 5 5 4 5 1' - . . | 3' 3' 2' 1' 6 - 1' . | 7 7 6 5 2' - . . | 1' 1' 7 1' 3' - 5' - | 6 1' 3' 1' 6 - . . | 5' 4' 3' 2' 1' 7 6 5 | 1' . 1' . 1' - . .`) },
    b: { ch: C('i V i V VI i V i'), mel: T(`5' - - 4' 3' - 1' - | 2' - - 1' 7 - 5 - | 1' - 3' - 5' - 4' 3' | 2' 3' 2' 7 5 - . . | 3' 1' 6 1' 3' 1' 6 1' | 5' 3' 1' 3' 5' 3' 1' 3' | 4' 3' 2' 7 5 7 2' 4' | 3' . 2' . 1' - . .`) },
    lead: 'fiddle', chord: 'cimb', low: 'tuba', more: 'cimb', call: 'cimb', comp: '..x...x...x...x.', bass: 'r...f...r...f...', dr: { kick: 'x...x...x...x...', snare: '..x...x...x...x.', clap: '....x.......x...', march: 'x.x.x.xxx.x.xxxx' }
  }
]

const degree = (tw, tok) => { const d = +tok[0] - 1; let m = tw.scale[d]; for (const c of tok.slice(1)) m += c === "'" ? 12 : c === ',' ? -12 : c === '#' ? 1 : 0; return tw.root + m }
// [{ s: step 0-7, len, m }] for one bar
export const barNotes = (tw, str) => { const t = str.trim().split(/\s+/), o = []; for (let i = 0; i < 8; i++) { if (t[i] === '-') { if (o.length) o[o.length - 1].len++ } else if (t[i] !== '.') o.push({ s: i, len: 1, m: degree(tw, t[i]) }) } return o }

// Beats to seconds, with a tempo for every part
export class Tempo {
  constructor(parts) { let t = 0; this.p = parts.map((p, i) => { const q = { b: p.b, t, s: 60 / p.bpm }; if (parts[i + 1]) t += (parts[i + 1].b - p.b) * q.s; return q }) }
  at(b) { let q = this.p[0]; for (const p of this.p) if (p.b <= b) q = p; else break; return q.t + (b - q.b) * q.s }
  beat(t) { let q = this.p[0]; for (const p of this.p) if (p.t <= t) q = p; else break; return q.b + (t - q.t) / q.s }
  len(b) { let q = this.p[0]; for (const p of this.p) if (p.b <= b) q = p; else break; return q.s }
}

// The shape of a climb. kind: rise (between storeys), play, boss
// One slope from the first door of the first tower (0) to the last master (1). Every tower starts a little below
// where the one before it ended, except at the first change of style, so there is room to learn what is new. Hard mode skips the slope.
export const slope = (ti, storey, within = 0, endless = false) => Math.min(1, endless ? storey * .055 : TOWERS[ti].from + TOWERS[ti].step * storey + within * .05)
export function plan(tw, { endless, hard } = {}) {
  const parts = [], ti = TOWERS.indexOf(tw), speed = s => hard ? tw.bpm * 1.12 * (tw.rush || 1) ** s : tw.pace[0] + (tw.pace[1] - tw.pace[0]) * s / 3; let b = 0; const base = tw.bpm
  const add = (kind, bars, storey, x = {}) => { parts.push({ kind, bars, b, storey, bpm: x.bpm || base, ...x }); b += bars * 4 }
  if (!endless) { for (let s = 0; s < 4; s++) { const bpm = speed(s); add('rise', !s ? tw.intro || 3 : ti === 0 || s === 3 ? 3 : 2, s, { bpm, boss: s === 3 }); add(s === 3 ? 'boss' : 'play', 16, s, { bpm }) } add('end', 2, 4, { bpm: parts[parts.length - 1].bpm }) }
  else for (let s = 0; s < 30; s++) { const bpm = tw.bpm * Math.min(1.5, .88 + s * .03); add('rise', s ? 1 : 2, s, { bpm }); add(s % 4 === 3 ? 'boss' : 'play', 8, s, { bpm }) }
  return parts
}
// how long before a storey starts the bridges are out, so the first enemy has something to walk on
export const ready = p => p.bars > 1 ? 4.3 : 2
export const tempoOf = parts => new Tempo(parts.map(p => ({ b: p.b, bpm: p.bpm })))

export function compose(tw, parts, notes) {
  const ev = [], tempo = tempoOf(parts), sw = tw.swing || 0
  const put = (b, i, m, g, bus, len = 0) => { const e = Math.floor(b * 2 + .01), off = e % 2 ? sw : 0, t = tempo.at(b + off * .5); ev.push({ t, i, m, g, b: bus, d: len ? Math.max(.08, tempo.at(b + len) - t - .02) : 0 }) }
  const long = { organ: 1, reed: 1, fiddle: 1, choir: 1, pad: 1, lead: 1, glass: 0, guitar: 0, cimb: 0, pluck: 0, stab: 0, bass: 1, tuba: 1, acid: 1 }
  const fold = (m, lo, hi) => { while (m < lo) m += 12; while (m > hi) m -= 12; return m }
  for (const p of parts) {
    for (let k = 0; k < p.bars; k++) {
      const B = p.b + k * 4, last = k === p.bars - 1, st = p.storey
      if (p.kind === 'end') { if (!k) { const c = tw.scale[2] === 4 ? CH.I : CH.i; for (const n of c) put(B, tw.lead, tw.root + n, .4, 'chords', 6); put(B, 'crash', null, .8, 'drums'); put(B, 'kick', null, 1, 'drums'); put(B, tw.low, fold(tw.root, 31, 42), .9, 'bass', 4); put(B, 'tower', tw.root + 12, .5, 'chords') } continue }
      if (p.kind === 'rise') {
        const c = tw.scale[2] === 4 ? CH.I : CH.i; if (!k) { put(B, 'crash', null, .5, 'drums'); if (p.bars > 1 || st) put(p.b + p.bars * 4 - 4, 'riser', null, .55, 'drums', 4) }
        for (let i = 0; i < 4; i++) { put(B + i, 'kick', null, .55 + .1 * i, 'drums'); if (last) put(B + i, i === 3 ? 'low' : 'block', null, .8, 'drums'); put(B + i, tw.low, fold(tw.root + c[0], 31, 42), .6, 'bass', .5) }
        if (last) for (let i = 0; i < 8; i++) put(B + 2 + i / 4, tw.dr.march ? 'march' : 'tom', null, .15 + i * .07, 'drums')
        for (let i = 0; i < 8; i++) put(B + i / 2, tw.chord === 'pad' ? 'glass' : tw.chord, tw.root + [c[0], c[1], c[2], 12, c[2], 12, 12 + c[1], 12 + c[2]][i], .22 + i * .02, 'chords', .4); continue
      }
      const th = p.kind === 'boss' ? (k % 8 < 4 ? tw.a : tw.b) : p.bars === 8 ? (st % 2 ? tw.b : tw.a) : st === 1 ? (k < 8 ? tw.a : tw.b) : st === 2 ? (k < 8 ? tw.b : tw.a) : tw.a
      const kk = k % 8, c = CH[th.ch[kk]], quiet = p.bars === 16 && (st === 2 && k < 8), boss = p.kind === 'boss', full = p.bars === 8 ? st > 1 : st > 0, fill = kk === 7
      // drums
      for (const [ins, pat] of Object.entries(tw.dr)) for (let i = 0; i < 16; i++) if (pat[i] === 'x') {
        if (quiet && (ins === 'open' || ins === 'march' || (ins === 'kick' && i % 8))) continue; if (!full && k < 4 && (ins === 'march' || ins === 'hat')) continue; if (fill && i > 11 && ins !== 'kick') continue
        put(B + i / 4, ins, null, ({ kick: 1, snare: .8, clap: .7, march: .32, hat: .5, open: .6, block: .5, low: .5, tom: .8 })[ins] * (i % 4 ? .8 : 1), 'drums')
      }
      if (fill) for (let i = 0; i < 4; i++) put(B + 3 + i / 4, i % 2 ? 'tom' : tw.dr.snare ? 'snare' : 'clap', null, .4 + i * .12, 'drums')
      if (kk === 0) put(B, 'crash', null, .5, 'drums')
      // bass
      for (let i = 0; i < 16; i++) { const q = tw.bass[i]; if (q === '.' || (quiet && i % 8)) continue; let n = i + 1; while (n < 16 && tw.bass[n] === '.') n++; put(B + i / 4, tw.low, fold(tw.root + c[q === 'f' ? 2 : 0], 29, 41) + (q === 'o' ? 12 : 0), .8, 'bass', Math.min(1, (n - i) / 4)) }
      // chords
      if (full || kk > 3) for (let i = 0; i < 16; i++) if (tw.comp[i] === 'x') c.forEach((n, j) => put(B + i / 4, tw.chord, fold(tw.root + n, 55, 67), tw.chord === 'pad' ? .5 : .34, 'chords', tw.chord === 'pad' ? 3.9 : long[tw.chord] ? .3 : 0))
      // tune: in a boss fight the master calls in odd bars, you answer in even ones
      if (!boss) {
        for (const n of barNotes(tw, th.mel[kk])) { put(B + n.s / 2, tw.lead, n.m + (tw.root > 60 ? 0 : 12), .62, 'lead', long[tw.lead] ? n.len / 2 : 0); if (full && !quiet && !(n.s % 2)) put(B + n.s / 2, tw.more, n.m + (tw.more === 'glock' ? 24 : tw.more === 'choir' ? 0 : 12), .4, 'more', long[tw.more] ? n.len / 2 : 0) }
        if (quiet) for (const n of c) put(B, 'choir', fold(tw.root + n, 52, 64), .5, 'chords', 3.9)
      } else for (const n of c) put(B, 'choir', fold(tw.root + n, 48, 60), .55, 'chords', 3.9)
    }
  }
  // enemies announce themselves
  for (const n of notes) {
    const r = tw.root
    if (n.type === 'fist') { put(n.b - 4, tw.call, fold(n.m, 60, 78), .62, 'chords', long[tw.call] ? .45 : 0); put(n.b, tw.lead, fold(n.m, 66, 86), .75, 'lead', long[tw.lead] ? .5 : 0) }
    else if (n.type === 'bell') put(n.b - 4, 'tower', r + 12, .3, 'chords')
    else if (n.type === 'owl') { put(n.b - 4, 'reed', r - 11, .4, 'chords', .3); put(n.b - 3, 'reed', r - 12, .4, 'chords', .3) }
    else if (n.type === 'skip') { put(n.b - 1, 'glock', r + 24, .4, 'chords'); put(n.b - .75, 'glock', r + (n.dir > 0 ? 31 : 19), .4, 'chords') }
    else if (n.type === 'ring') { put(n.b - 4, 'tom', null, .8, 'drums'); put(n.b, 'slam', null, .5, 'drums') }
    else if (n.type === 'twins') { put(n.b - 4, 'block', null, .35, 'drums'); put(n.b - 3.5, 'block', null, .35, 'drums') }
  }
  return { events: ev.sort((x, y) => x.t - y.t), tempo }
}
