// Is every instrument in tune? Measures pitch by autocorrelation.
import { PITCHED } from '../src/audio.js'
let bad = 0; for (const k in PITCHED) { const r = []; for (const m of [36, 50, 62, 74, 86]) { if (['bass', 'tuba', 'acid'].includes(k) ? m > 50 : m < 50 || (m > 80 && ['pad', 'choir', 'reed'].includes(k))) continue; if (['glock', 'tower', 'acid'].includes(k)) continue
  const o = PITCHED[k](m), f = 440 * 2 ** ((m - 69) / 12), L = 44100 / f, a = 5000, n = 9000, c = l => { let s = 0; const i0 = l | 0, fr = l - i0; for (let i = a; i < a + n; i++) s += o[i] * (o[i + i0] * (1 - fr) + o[i + i0 + 1] * fr); return s }
  let b = -1e9, at = 0; const q = Math.max(1, Math.round(400 / L)); for (let d = -.03; d <= .03; d += .0005) { const v = c(L * q * (1 + d)); if (v > b) b = v, at = d } const ct = -1200 * Math.log2(1 + at); r.push(m + ':' + ct.toFixed(0)); if (Math.abs(ct) > 12) bad++ } if (r.length) console.log(k.padEnd(7), 'cents off ', r.join('  ')) }
process.exit(bad ? 1 : 0)
