// Decides who comes from which door, and when. Same seed, same climb.
import { barNotes, slope, ready } from './songs.js'
export const LANES = 8
export const rng = seed => { let s = (seed * 48271 + 11) % 2147483647 || 1; return () => (s = s * 48271 % 2147483647) / 2147483647 }
const mod = a => ((a % 8) + 8) % 8, dist = (a, b) => { const d = mod(a - b); return Math.min(d, 8 - d) }

// What a tower teaches, storey by storey
const LESSONS = [
  [{ mason: 1 }, { mason: 2, twins: 2 }, { mason: 3, twins: 2, owl: 1.6 }],
  [{ mason: 3, twins: 1, bell: 2.4 }, { mason: 3, bell: 1.5, owl: 1.6 }, { mason: 3, twins: 2, bell: 1.4, owl: 1.6 }],
  [{ mason: 2, skip: 2.6 }, { mason: 2, skip: 2, twins: 1.4, owl: 1 }, { mason: 2, skip: 2.2, bell: 1.1, owl: 1.5, twins: 1 }],
  [{ mason: 2, twins: 1.6, skip: 1.2 }, { mason: 2, twins: 1.4, skip: 1.4, owl: 1.4 }, { mason: 2, twins: 1.6, skip: 1.6, bell: 1.2, owl: 1.4 }],
  // everyone is known by now; the speed is the news
  [{ mason: 3, twins: 1.6 }, { mason: 3, twins: 1.4, skip: 1.4, owl: 1 }, { mason: 2.4, twins: 1.4, skip: 1.4, bell: 1.2, owl: 1.4 }],
  [{ mason: 3, ring: 1.6 }, { mason: 2, ring: 1.4, skip: 1.6, twins: 1.4 }, { mason: 2, ring: 1.5, skip: 1.4, bell: 1, owl: 1.5, twins: 1 }],
  [{ mason: 2, twins: 1.4, skip: 1.4 }, { mason: 2, twins: 1.4, skip: 1.6, ring: 1.2, owl: 1 }, { mason: 2, twins: 1.4, skip: 1.6, ring: 1.4, bell: 1, owl: 1.4 }],
  [{ mason: 2, twins: 1.6, skip: 1.2, owl: 1 }, { mason: 2, twins: 1.4, skip: 1.4, bell: 1, owl: 1, ring: 1 }, { mason: 2, twins: 1.8, skip: 1.8, bell: 1, owl: 1.6, ring: 1.3 }]
]
export const NEW = [['mason', 'twins', 'owl'], ['bell'], ['skip'], [], [], ['ring'], [], []]

export function chart(tw, ti, parts, { seed, hard = false, endless = false } = {}) {
  seed ??= hard || endless ? 1 : tw.seed // chosen so that every storey asks a little more than the last
  const R = rng(seed * 97 + ti * 13 + (hard ? 5 : 0)), pick = a => a[Math.floor(R() * a.length)], notes = [], doors = []
  let lane = 0, all = false
  for (const p of parts) {
    const s = p.storey
    if (p.kind === 'rise') {
      all = endless ? s > 1 : ti > 1 || s > 1 || (ti === 1 && s > 0) || hard; if (!hard) all = endless ? s > 3 : ti > 1 || (ti === 1 && s > 1); if (!all) lane = lane & 6; doors.push({ b: p.b + p.bars * 4 - ready(p), all, boss: p.boss || (endless && s % 4 === 3) }); continue
    }
    if (p.kind === 'end') continue
    const th = k => (p.bars === 8 ? (s % 2 ? tw.b : tw.a) : s === 1 ? (k < 8 ? tw.a : tw.b) : s === 2 ? (k < 8 ? tw.b : tw.a) : tw.a)
    if (p.kind === 'boss') { boss(p, s); continue }
    const lesson = endless ? mixFor(s) : LESSONS[ti][s], fresh = endless ? [] : NEW[ti].filter((_, i) => ti ? s === 0 : i === s)
    const level = endless ? Math.min(1, .3 + s * .06) : Math.min(1, .16 + ti * .07 + s * .17 + (hard ? .25 : 0))
    // a two-bar figure is danced, danced again mirrored, then answered by a new one
    let prev = -9, prevType = '', figure = null; const at = k => slope(ti, s, k / p.bars, endless)
    for (let k = 0; k < p.bars; k += 2) {
      const again = k % 4 === 2 && figure, mir = again ? -1 : 1, shape = again ? figure : makeFigure(p, k)
      if (!again) figure = shape
      let anchor = lane
      for (const q of shape) {
        let b = p.b + k * 4 + q.at, type = q.type, l
        const x = at(k), first = !hard && !endless && !ti && !s
        if (!hard && b - prev < ({ bell: 4, twins: 2, owl: 2, ring: 2 }[prevType] || 1)) continue
        if (!hard && ['owl', 'ring', 'skip'].includes(type) && b - prev < 2) type = 'mason'
        if (b - prev < (prevType === 'bell' ? 3 : prevType === 'twins' ? (hard && type === 'mason' ? 1 : 1.5) : prevType === 'ring' ? 1 : .5)) continue
        if (b > p.b + p.bars * 4 - 1.5 || (k === 0 && q.at < 0)) continue
        if (type === 'bell' && b + 2 > p.b + p.bars * 4 - 1) type = 'mason'
        if ((type === 'owl' || type === 'ring') && (b - prev < 1 || prev < p.b || prevType === type)) type = 'mason'
        if (type === 'owl') l = lane
        else {
          l = mod(anchor + q.off * mir); const gap = b - (prevType === 'bell' ? prev + 2 : prevType === 'twins' ? prev + .5 : prev), max = gap < .75 ? 0 : gap < 1.25 ? (all ? (level > .6 ? 3 : 2) : 2) : 4, most = hard ? max : first && k < 4 ? 0 : gap < 1.75 ? (x < .5 || !all ? 0 : x < .72 ? 1 : 2) : x < .16 ? 2 : 4
          while (dist(l, lane) > most) l = mod(l + (mod(lane - l) < 4 ? 1 : -1) * (all ? 1 : 2))
          if ((prevType === 'owl' || type === 'ring') && l === lane) l = mod(lane + (all ? pick([-2, -1, 1, 2]) : pick([-2, 2])) * 1)
          if (!all) l &= 6
        }
        const n = { b, lane: l, type }
        if (type === 'skip') { n.dir = R() < .5 ? -1 : 1; n.from = mod(l - n.dir) }
        if (type === 'bell') n.hold = 2
        notes.push(n); prev = b; prevType = type; if (type !== 'owl') lane = l
      }
      // a breath at the end of a figure
      if (k % 4 === 2 && k + 2 < p.bars && (hard ? s + ti > 0 : (at(k) > .15 && k % 8 === 6) || at(k) > .5)) { const e = p.b + (k + 2) * 4 - 1; while (notes.length && notes[notes.length - 1].b + (notes[notes.length - 1].hold || 0) > e - .6) notes.pop(); prev = notes.length ? notes[notes.length - 1].b : -9; prevType = notes.length ? notes[notes.length - 1].type : ''; const last = [...notes].reverse().find(n => n.type !== 'owl'); if (last) lane = last.lane }
    }
    function makeFigure(p, k) {
      const o = [], gentle = !endless && fresh.length && k < 4, move = pick(['stay', 'sweep', 'cross', 'zig', 'corner']), st = all ? 1 : 2, d = R() < .5 ? -1 : 1
      const x = at(k), per = !hard ? (gentle ? 1 : 1 + x * 2.1 + (ti || s || k > 7 ? .25 : 0)) : gentle ? 2 : level < .35 ? 2.6 : level < .55 ? 3 : level < .8 ? 3.5 : 4.4
      let off = pick([0, 2, -2]), i = 0
      for (let bar = 0; bar < 2; bar++) {
        const on = new Set(barNotes(tw, th(k % 16)[`mel`][(k + bar) % 8]).map(n => n.s)), slots = []
        for (let e = 0; e < 8; e++) { if (e % 2 && (hard ? level < .62 : x < .75)) continue; if (!hard && x < .4 && e % 4) { if (e % 2 || R() > x) continue } slots.push({ e, w: (on.has(e) ? 1.4 : .4) + (e === 0 ? 2 : e === 4 ? 1 : e % 2 ? -.5 : .4) + R() * .7 }) }
        slots.sort((x, y) => y.w - x.w); const n = Math.min(slots.length, Math.floor(per + R() * (gentle ? .5 : 1))), sel = slots.slice(0, n).sort((x, y) => x.e - y.e)
        for (const q of sel) {
          off += { stay: i % 3 === 2 ? d * 2 : 0, sweep: d * st, cross: 4, zig: (i % 2 ? -1 : 1) * d * 2, corner: i % 2 ? d * 2 : 0 }[move]; i++
          let type = 'mason'; if (gentle ? i % 2 === 1 || ti === 0 : true) { const w = gentle ? { [fresh[0]]: 1 } : lesson; let r = R() * Object.values(w).reduce((a, b) => a + b); for (const t in w) if ((r -= w[t]) <= 0) { type = t; break } }
          if (q.e % 2 && type !== 'mason') type = 'mason'; o.push({ at: bar * 4 + q.e / 2, off, type })
        }
      }
      return o
    }
  }
  // The master strikes a rhythm in one bar, his fists fall in the next
  function boss(p, s) {
    const lv = endless ? Math.min(3, s >> 2) : Math.min(4, (ti >> 1) + (hard ? 1 : 0))
    const R1 = [[0, 1, 2], [0, 2, 3], [0, 1, 3], [0, 1, 2, 3]], R2 = [[0, 1.5, 3], [0, 1, 1.5, 3], [0, .5, 2, 3], [0, 1, 2, 2.5, 3]]
    const EASY = [[[0, 2]], [[0, 2], [0, 2, 3]], [[0, 2, 3], [0, 1, 2], [0, 2]], [[0, 1, 2], [0, 2, 3], [0, 1, 3], [0, 1, 2, 3]], [[0, 1, 2, 3], [0, 1, 3], [0, 1.5, 3], [0, 1, 1.5, 3]]]
    for (let k = 0; k + 1 < p.bars; k += 2) {
      const late = k / p.bars, x = slope(ti, s, late, endless), pat = !hard ? pick(EASY[Math.min(4, Math.max(0, Math.floor((x - .22) * 5.4 + (late > .5 ? .5 : 0))))]) : pick(late * 2 + lv * .5 > 1.4 && R() < .35 + lv * .12 ? R2 : R1.slice(late < .3 ? 0 : 1)), mel = barNotes(tw, (k % 8 < 4 ? tw.a : tw.b).mel[k % 8]), d = R() < .5 ? -1 : 1, st = all ? pick([1, 2, 2]) : 2
      const turnFast = x > .55; let l = k ? mod(lane + pick([0, 2, -2])) : 0, prev = null; const kind = pick(['walk', 'pair', 'cross'])
      pat.forEach((x, i) => { if (i && x - prev >= (hard || turnFast ? .75 : 1.75)) l = mod(l + (kind === 'walk' ? d * st : kind === 'pair' ? (i % 2 ? d * 2 : 0) : (i % 2 ? 2 * d : -2 * d) * (x - prev > 1.4 ? 2 : 1))); if (!all) l &= 6; prev = x; const m = mel.reduce((a, n) => Math.abs(n.s / 2 - x) < Math.abs(a.s / 2 - x) ? n : a, mel[0]); notes.push({ b: p.b + k * 4 + 4 + x, lane: l, type: 'fist', m: m.m }) }); lane = l
    }
  }
  function mixFor(s) { const m = { mason: 3 }; if (s > 0) m.twins = 1.6; if (s > 2) m.owl = 1.5; if (s > 3) m.bell = 1; if (s > 5) m.skip = 1.6; if (s > 6) m.ring = 1.4; return m }
  notes.sort((a, b) => a.b - b.b); return { notes, doors }
}
