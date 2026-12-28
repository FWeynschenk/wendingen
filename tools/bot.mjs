// Perfect, sloppy and idle players climb every tower through the real rules
import { TOWERS, plan, compose } from '../src/songs.js'
import { chart } from '../src/chart.js'
import { Run, Bot, rules } from '../src/run.js'
let bad = 0
for (const [ti, tw] of TOWERS.entries()) for (const o of [{}, { hard: true }, { endless: true, seed: 5 }]) {
  const parts = plan(tw, o), c = chart(tw, ti, parts, o), { tempo } = compose(tw, parts, c.notes), end = tempo.at(parts.at(-1).b), res = []
  for (const [name, j, fps] of [['perfect', 0, 60], ['30fps', .03, 30], ['sloppy', .13, 60], ['idle', null, 60]]) {
    const r = new Run({ notes: c.notes, tempo, rule: rules(ti, o) }), b = new Bot(r, j || 0); let t = 0; for (; t < end && !r.dead; t += 1 / fps) { if (j !== null) b.update(t, 1 / fps); r.update(t) }
    res.push(`${name}: ${r.dead ? 'fell at ' + Math.round(t) + 's' : 'top'} ${(r.accuracy * 100).toFixed(0)}% miss ${r.n.miss} whiff ${r.n.whiff}`)
    if ((name === 'perfect' || name === '30fps') && (r.dead || r.n.miss || r.n.whiff)) { bad++; res.push('<< BAD') } if (name === 'idle' && !r.dead) { bad++; res.push('<< BAD') }
  }
  console.log(tw.key, JSON.stringify(o), res.join(' | '))
}
process.exit(bad ? 1 : 0)
