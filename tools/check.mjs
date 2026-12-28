// Plays every chart without a screen: is it fair, and does a perfect player always survive?
import { TOWERS, plan, compose } from '../src/songs.js'
import { chart } from '../src/chart.js'
const d = (a, b) => { const x = ((a - b) % 8 + 8) % 8; return Math.min(x, 8 - x) }; let bad = 0
for (const [ti, tw] of TOWERS.entries()) for (const o of [{}, { hard: true }, { endless: true, seed: 4 }, { endless: true, seed: 977 }]) {
  const parts = plan(tw, o), c = chart(tw, ti, parts, o), { events, tempo } = compose(tw, parts, c.notes), n = {}, per = {}; let tight = 9
  c.notes.forEach((q, i) => { n[q.type] = (n[q.type] || 0) + 1; const p = parts.find(p => q.b >= p.b && q.b < p.b + p.bars * 4); per[p.storey] = (per[p.storey] || 0) + 1; const z = c.notes[i - 1]; if (z) { const from = z.b + (z.hold || (z.type === 'twins' ? .5 : 0)), g = tempo.at(q.b) - tempo.at(from); if (g <= 0) { bad++; console.log('overlap', tw.key, z, q) } if (q.lane !== z.lane && z.type !== 'owl') { tight = Math.min(tight, g); if (g < .2) { bad++; console.log('no time to turn', tw.key, g, z, q) } } if (q.type === 'owl' && q.lane !== z.lane && z.type !== 'owl') { bad++; console.log('pointless owl', z, q) } if ((q.type === 'ring' || z.type === 'owl' && q.type !== 'owl') && q.lane === z.lane && q.b - z.b < 2.5) { bad++; console.log('no move', z, q) } } })
  if (events.some(e => !isFinite(e.t) || (e.m != null && !isFinite(e.m)))) { bad++; console.log('broken sound', tw.key) }
  for (const t of c.turns) if (c.notes.some(q => q.b > t.b - .3 && q.b < t.b + t.len)) { bad++; console.log('turn under a note', tw.key, t) }
  console.log(tw.key, JSON.stringify(o), Math.round(tempo.at(parts.at(-1).b)) + 's', c.notes.length, JSON.stringify(n), 'storeys', Object.values(per).slice(0, 8).join(' '), 'sounds', events.length, 'voices', new Set(events.map(e => e.i + e.m)).size, 'tightest turn', tight.toFixed(2))
}
process.exit(bad ? 1 : 0)
