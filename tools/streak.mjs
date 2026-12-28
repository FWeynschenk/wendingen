// Does every kind of miss end the streak, and does it cost a heart only when it should?
import { Run, rules } from '../src/run.js'
import { Tempo } from '../src/songs.js'
let bad = 0; const T = new Tempo([{ b: 0, bpm: 60 }]), M = b => ({ b, lane: 0, type: 'mason' })
for (const o of [{}, { hard: true }]) for (const [name, last, act, heart] of [
  ['clean hit', M(10), r => r.press(10), 0, true],
  ['strike at nothing', M(14), r => r.press(8), 0],
  ['strike at the wrong door', M(10), r => { r.turn(4, 9); r.press(10) }, 0],
  ['enemy gets through', M(10), r => r.update(10.5), 1],
  ['strike the owl', { b: 10, lane: 0, type: 'owl' }, r => r.press(10), 1],
  ['let go of the bell too early', { b: 10, lane: 0, type: 'bell', hold: 2 }, r => { r.press(10); r.release(10.6) }, o.hard ? 1 : 0],
  ['second twin missed', { b: 10, lane: 0, type: 'twins' }, r => { r.press(10); r.update(11.2) }, 1],
  ['walk into the ring wall', { b: 10, lane: 2, type: 'ring' }, r => r.update(10.6), 1]
]) {
  const r = new Run({ notes: [1, 2, 3, 4, 5].map(M).concat(last), tempo: T, rule: rules(0, o) }); for (let b = 1; b < 6; b++) { r.update(b); r.press(b) }
  const hp = r.hp, before = r.combo; act(r); const want = name === 'clean hit' ? 6 : 0, ok = before === 5 && r.combo === want && r.best >= 5 && hp - r.hp === heart; if (!ok) bad++
  console.log(ok ? 'ok ' : 'BAD', o.hard ? 'hard  ' : 'normal', name.padEnd(30), 'streak', before, '->', r.combo, ' hearts lost', hp - r.hp)
}
process.exit(bad ? 1 : 0)
