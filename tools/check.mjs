// Plays every chart without a screen: is it fair, and does it get harder evenly?
import { TOWERS, plan, compose } from '../src/songs.js'
import { chart } from '../src/chart.js'
let bad = 0; const fail = (...a) => { bad++; console.log('!!', ...a) }, avg = a => a.reduce((x, y) => x + y, 0) / a.length, ramp = []
for (const [ti, tw] of TOWERS.entries()) for (const o of [{}, { hard: true }, { endless: true, seed: 4 }, { endless: true, seed: 977 }]) {
  const parts = plan(tw, o), c = chart(tw, ti, parts, o), { events, tempo } = compose(tw, parts, c.notes), rows = [], name = tw.key + JSON.stringify(o)
  for (const p of parts) { if (p.kind !== 'play' && p.kind !== 'boss') continue; const from = tempo.at(p.b), to = tempo.at(p.b + p.bars * 4), N = c.notes.filter(n => n.b >= p.b && n.b < p.b + p.bars * 4 + (p.kind === 'boss' ? 4 : 0)); let turn = 9, crowd = 0, near = 0; N.forEach((q, i) => { const z = N[i - 1]; near = Math.max(near, N.filter(k => tempo.at(k.b) <= tempo.at(q.b) && tempo.at(k.b) > tempo.at(q.b) - tempo.len(q.b) * 4).length); if (z && z.lane !== q.lane && z.type !== 'owl') turn = Math.min(turn, tempo.at(q.b) - tempo.at(z.b + (z.hold || (z.type === 'twins' ? .5 : 0)))) }); rows.push({ rate: N.length / (to - from), turn, near, kind: p.kind }) }
  c.notes.forEach((q, i) => { const z = c.notes[i - 1]; if (!z) return; const g = tempo.at(q.b) - tempo.at(z.b + (z.hold || (z.type === 'twins' ? .5 : 0))); if (g <= 0) fail('overlap', name, z, q); if (q.lane !== z.lane && z.type !== 'owl' && g < (o.hard ? .2 : o.endless ? .3 : ti < 2 ? .85 : .38)) fail('no time to turn', name, g, z, q); if (q.type === 'owl' && q.lane !== z.lane && z.type !== 'owl') fail('pointless owl', name, z, q); if ((q.type === 'ring' || z.type === 'owl' && q.type !== 'owl') && q.lane === z.lane && q.b - z.b < 2.5) fail('no move', name, z, q) })
  if (events.some(e => !isFinite(e.t) || (e.m != null && !isFinite(e.m)))) fail('broken sound', name)
  for (const t of c.turns) if (c.notes.some(q => q.b > t.b - .3 && q.b < t.b + t.len)) fail('turn under a note', name, t)
  if (!o.hard && !o.endless) { ramp.push(rows.filter(r => r.kind === 'play').map(r => r.rate)); const seen = new Set(c.notes.filter(n => n.b < 40).map(n => n.type)); if (ti === 0 && seen.size > 1) fail('too much at once', [...seen]) }
  console.log(name.padEnd(40), 'enemies a second', rows.slice(0, 10).map(r => r.rate.toFixed(2)).join(' '), '| most at once', rows.slice(0, 10).map(r => r.near).join(' '), '| quickest turn', rows.slice(0, 10).map(r => r.turn.toFixed(1)).join(' '))
}
ramp.forEach((r, i) => { if (!(r[0] <= r[1] + .06 && r[1] <= r[2] + .06)) fail('storeys do not build up', TOWERS[i].key, r); if (i && avg(r) < avg(ramp[i - 1])) fail('tower easier than the last', TOWERS[i].key, r, ramp[i - 1]) })
console.log('steps between towers', ramp.map(r => avg(r).toFixed(2)).join(' ')); process.exit(bad ? 1 : 0)
