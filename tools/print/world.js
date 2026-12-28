import { T, N, R, RW, W, P, rng, tex, Bag, box, ball, cyl, flat, poly, slab, hoop, inside, tris, surf, loft, rope, edges } from './kit.js'
import { ink, figure, G } from './ink.js'
import { cast } from './figs.js'

const I = (c, o = {}) => ink({ c, ...o })
const oct = r => [...Array(N)].map((_, i) => { const a = (i + .5) / N * 2 * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r] })

// Door outlines, from left foot over the top to right foot, width w, height h
const arch = {
  parabola: (w, h) => [...Array(41)].map((_, i) => { const x = i / 20 - 1; return [x * w / 2, h * (1 - Math.abs(x) ** 2.5)] }),
  cubist: (w, h) => [[-.5, 0], [-.6, .42], [-.36, .84], [0, 1], [.36, .84], [.6, .42], [.5, 0]].map(p => [p[0] * w, p[1] * h]),
  trefoil: (w, h) => {
    const o = [[-w / 2, 0]], L = (cx, cy, r, a, b) => { for (let i = 0; i <= 12; i++) { const t = a + (b - a) * i / 12; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]) } }
    const s = h - w * .82; L(-w * .27, s, w * .27, Math.PI * 1.1, Math.PI * .42); L(0, s + w * .42, w * .4, Math.PI * .97, Math.PI * .03); L(w * .27, s, w * .27, Math.PI * .58, -Math.PI * .1); o.push([w / 2, 0]); return o
  },
  lancet: (w, h) => [[-.5, 0], [-.5, .52], [0, 1], [.5, .52], [.5, 0]].map(p => [p[0] * w, p[1] * h]),
  cusped: (w, h) => {
    const o = [[-w * .42, 0]], s = h - w * .62
    o.push([-w * .42, s * .7])
    for (let i = 0; i <= 80; i++) { const a = Math.PI * (1.12 - 1.24 * i / 80), r = w * (.52 - .075 * Math.abs(Math.sin(i / 80 * Math.PI * 7))) ; o.push([Math.cos(a) * r, s + Math.sin(a) * r * 1.12]) }
    o.push([w * .42, s * .7], [w * .42, 0]); return o
  }
}
const shift = (p, x, y) => p.map(q => [q[0] + x, q[1] + y])

/* ---------- 1. Amsterdam School ---------- */
function amsterdam() {
  const brick = I('#d8461f', { c2: '#b93413', pat: 1 }), plum = I('#7d2413', { c2: '#631a0e', pat: 1 }), stone = I('#ecd8a8'), iron = I('#17110f'), green = I('#24705c'), white = I('#ecd8a8'), brass = I('#efae34')
  const lamp = I('#f6c04a', { glow: 1 }), deep = I('#f0a02c', { glow: 1 }), pane = I('#f0a02c', { glow: 1 })
  const D = arch.parabola
  const f = (x, y) => {
    const billow = .3 * Math.cos(x / W * Math.PI * 2) * Math.sin(Math.max(0, Math.min(1, (y - .2) / 5.8)) * Math.PI)
    const bay = .62 * Math.max(0, 1 - (x / 1.12) ** 2) ** .5 * T.MathUtils.smoothstep(y, 2.9, 3.7) * (1 - T.MathUtils.smoothstep(y, 5.35, 5.8))
    return .18 + billow * .6 + bay + .035 * Math.sin(y * 9) * (y > 5.35 ? 1 : 0)
  }
  const ladder = (b, x, y, w, h, z, n, dz = 0) => {
    b.add(pane, box(w, h, .04), x, y + h / 2, z)
    b.add(white, box(.07, h + .1, .14), x - w / 2, y + h / 2, z + .03).add(white, box(.07, h + .1, .14), x + w / 2, y + h / 2, z + .03)
    for (let i = 0; i <= n; i++) b.add(white, box(w + .06, i % n ? .035 : .09, .12), x, y + h * i / n, z + .04)
    b.add(white, box(.035, h, .1), x, y + h / 2, z + .03)
  }
  function storey() {
    const b = new Bag(), dw = 1.62, dh = 2.65
    b.add(brick, surf(W, P, 90, 150, f, [D(dw + .3, dh + .15)]))
    b.add(deep, new T.PlaneGeometry(2.4, 3.2), 0, 1.4, -.75)
    for (let i = 0; i < 4; i++) b.add(i % 2 ? plum : brick, hoop(D(dw + .24 + i * .2, dh + .12 + i * .13), D(dw + i * .2, dh + i * .13), .55, .02), 0, 0, .28 - i * .13)
    b.add(stone, slab([[-.17, 0], [-.24, .5], [0, .72], [.24, .5], [.17, 0]], .4, .04), 0, 2.5, .3)
    // half open green doors with ladder glazing
    for (const s of [-1, 1]) { b.add(green, box(.5, 1.75, .08), s * .72, .87, -.12, 0, s * 1.05); for (let i = 0; i < 6; i++) b.add(pane, box(.3, .06, .1), s * .72, .6 + i * .17, -.12, 0, s * 1.05) }
    // ribbon of ladder windows round the bay
    for (const [x, a] of [[-.74, -.75], [-.29, -.24], [.29, .24], [.74, .75]]) { const w = Math.abs(x) > .5 ? .3 : .46, z = f(x, 4.5) + .03, g = new Bag(); ladder(g, 0, 0, w, 1.25, 0, 5); for (const [m, l] of g.m) l.forEach(q => b.add(m, q, x, 3.9, z, 0, a)) }
    for (const y of [3.72, 5.3]) { const pts = []; for (let i = 0; i <= 30; i++) { const x = -1.12 + 2.24 * i / 30; pts.push(new T.Vector3(x, y, f(x, y) + .04)) } b.add(stone, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .075, 8)) }
    // slit windows and dogtooth brick course
    for (const s of [-1, 1]) { ladder(b, s * 1.42, 3.7, .24, 1.7, f(1.42, 4.4) + .04, 7); for (let i = 0; i < 3; i++) b.add(plum, box(.07, 2.3 - i * .35, .16), s * (1.2 + i * .0) + s * (i - 0) * .0, 0, -9) }
    for (let i = 0; i < 26; i++) { const x = (i + .5) / 26 * W - W / 2; b.add(plum, box(.1, .14, .1), x, 3.14, f(x, 3.14) + .02, 0, Math.PI / 4) }
    for (let i = 0; i < 26; i++) { const x = (i + .5) / 26 * W - W / 2; b.add(plum, box(.1, .34, .1), x, 5.75, f(x, 5.75) + .03, 0, Math.PI / 4) }
    // corner pier: ribbed and rounded, with a carved figure
    const c = W / 2
    b.add(plum, loft([[0, .46, .4], [2.3, .42, .4], [2.6, .3, .3], [6, .26, .26]], { e: 2.6, n: 28 }), c, 0, .1)
    for (let i = -2; i <= 2; i++) b.add(brick, loft([[0, .07, .09], [3.1 - Math.abs(i) * .3, .07, .09], [3.4 - Math.abs(i) * .3, .02, .03]], { n: 10 }), c + i * .15, 0, .48 - Math.abs(i) * .07)
    b.add(stone, loft([[0, .26, .22], [.5, .3, .26], [.9, .2, .22], [.95, .15, .17], [1.2, .17, .19], [1.35, .1, .12]], { e: 3.4, rib: .1, ribs: 5 }), c, 3.35, .32)
    b.add(stone, box(.06, .22, .1), c, 4.4, .5)
    // wrought iron lamp
    for (const s of [-1, 1]) { b.add(iron, box(.04, .04, .5), s * 1.16, 2.45, .6).add(lamp, loft([[0, .06, .06], [.1, .13, .13], [.34, .1, .1]], { n: 6, e: 2, hard: true }), s * 1.16, 2.02, .8).add(iron, cyl(.03, .16, .14, 6), s * 1.16, 2.42, .8); for (let i = 0; i < 4; i++) b.add(iron, box(.02, .34, .02), s * 1.16 + Math.cos(i * 1.57) * .11, 2.2, .8 + Math.sin(i * 1.57) * .11) }
    return b.build()
  }
  function floor(g, S) {
    const r = rng(3), k = S / 2 / R
    g.fillStyle = '#140e0c'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2)
    const pal = ['#1a1210', '#221612', '#1a1210', '#7d2413', '#1a1210']
    for (let ring = 0; ring < 21; ring++) {
      const r0 = .5 + ring * .15, n = Math.round(r0 * 2 * Math.PI / .3)
      for (let i = 0; i < n; i++) {
        const a = (i + ring % 2 * .5) / n * 2 * Math.PI, wave = .1 * Math.cos(a * 8)
        g.fillStyle = ring % 5 === 4 ? '#ecd8a8' : ring % 5 === 2 ? ['#d8461f', '#c43c18'][r() * 2 | 0] : pal[r() * 5 | 0]
        g.beginPath(); for (let q = 0; q <= 5; q++) { const t = a + (q / 5 * .93) / n * 2 * Math.PI, w = .1 * Math.cos(t * 8) * r0 / 3; g.lineTo(Math.cos(t) * (r0 + w) * k, Math.sin(t) * (r0 + w) * k) }
        for (let q = 5; q >= 0; q--) { const t = a + (q / 5 * .93) / n * 2 * Math.PI, w = .1 * Math.cos(t * 8) * r0 / 3; g.lineTo(Math.cos(t) * (r0 + w + .128) * k, Math.sin(t) * (r0 + w + .128) * k) } g.fill()
      }
    }
    g.fillStyle = '#ecd8a8'; for (let i = 0; i < 8; i++) { g.save(); g.rotate((i + .5) * Math.PI / 4); g.fillRect(.55 * k, -.035 * k, 3.2 * k, .07 * k); for (let j = 0; j < 9; j++) { g.beginPath(); g.arc((1 + j * .3) * k, 0, .075 * k, 0, 7); g.fill() } g.restore() }
  }
  const eyes = (b, y, z, d = .1) => { for (const s of [-1, 1]) b.add(iron, box(.13, .045, .05), s * d, y, z, 0, 0, s * -.12); b.add(stone, box(.07, .2, .1), 0, y - .06, z) }
  const head = (b, x, y, z, r, who) => who === 'hero' ? b.add(K.hero, loft([[0, r * 1.25, r * 1.2, 0, .02], [.12, r * 1.1, r * 1.1, 0, .04], [.5, .02, .02, 0, .22]], { n: 26 }), x, y - .22, z) : b.add(who === 'mason' ? plum : K[who] || K.twins, loft([[0, r * 1.15, r * 1.1], [.09, r * 1.15, r * 1.1], [.1, r * .85, r * .8], [.2, r * .8, r * .75], [.21, r * .5, r * .5], [.32, r * .45, r * .45]], { e: 7 }), x, y - .06, z)
  const K = { mason: stone, twins: brass, bell: green, owl: iron, skip: I('#2c66a0'), hero: I('#e2481f'), face: stone, slit: iron, metal: brass, trim: stone, eye: iron, lit: lamp, arch: D, o: { n: 48, e: 3, flute: 14, fl: .16 }, hero2: { e: 2, flute: 18, fl: .2, n: 72 }, hat: head, pole: iron, tool: (b, x, y, z) => { b.add(brass, box(.24, .3, .62), x, y, z, -.17); b.add(iron, box(.27, .1, .3), x, y, z, -.17) } }
  return { storey, floor, fig: cast(K), rim: plum, look: { print: 'woodcut', paper: '#f0dfb4', black: '#140e0c', lane: '#efae34', light: [-.62, .72, .62], gap: 6.2 } }
}
/* ---------- 2. Czech Cubism ---------- */
function cubism() {
  const plaster = I('#d79a35'), cream = I('#efe3c8'), ink = I('#15110f'), teal = I('#4e6d78'), gold = I('#c8391f'), pane = I('#f6ecd2', { glow: 1 }), deep = I('#c8391f', { glow: 1 })
  const D = arch.cubist
  const quad = (a, b, c, d) => [a, b, c, a, c, d]
  // pyramid on a rectangle, tip off centre: the cut crystal facet
  const gem = (x0, y0, x1, y1, h, tx = .5, ty = .5) => { const t = [x0 + (x1 - x0) * tx, y0 + (y1 - y0) * ty, h], a = [x0, y0, 0], b = [x1, y0, 0], c = [x1, y1, 0], d = [x0, y1, 0]; return tris([a, b, t, b, c, t, c, d, t, d, a, t]) }
  // folded reveal between an outer and an inner outline with the same number of points
  const fold = (o, i, zo, zi) => { const l = []; for (let k = 0; k < o.length - 1; k++) l.push(...quad([...o[k], zo], [...i[k], zi], [...i[k + 1], zi], [...o[k + 1], zo])); return tris(l) }
  function hex(b, x, y, w, h) {
    const O = [[-.5, 0], [.5, 0], [.5, .5], [.5, 1], [-.5, 1], [-.5, .5], [-.5, 0]].map(p => [x + p[0] * w, y + p[1] * h]).reverse()
    const M = [[-.22, .1], [.22, .1], [.42, .5], [.22, .9], [-.22, .9], [-.42, .5], [-.22, .1]].map(p => [x + p[0] * w, y + p[1] * h]).reverse(), I = [[-.16, .17], [.16, .17], [.31, .5], [.16, .83], [-.16, .83], [-.31, .5], [-.16, .17]].map(p => [x + p[0] * w, y + p[1] * h]).reverse()
    b.add(plaster, fold(O, M, 0, .4)).add(cream, fold(M, I, .4, -.12)); b.add(pane, box(w * .66, h * .7, .02), x, y + h / 2, -.14)
    b.add(ink, box(.045, h * .7, .05), x, y + h / 2, -.1); for (const s of [-1, 1]) { b.add(ink, box(.04, w * .62, .05), x, y + h * .5, -.1, 0, 0, s * 1.05) }
  }
  function storey() {
    const b = new Bag(), w = W / 2, dw = 1.5, dh = 2.55
    const O = [[-1.2, 0], [-1.2, 1.3], [-1.2, 3.1], [0, 3.1], [1.2, 3.1], [1.2, 1.3], [1.2, 0]], M = shift(D(dw + .55, dh + .28), 0, 0), I = D(dw, dh)
    b.add(plaster, fold(O, M, 0, .62)); b.add(cream, fold(M, I, .62, -.5)); b.add(deep, new T.PlaneGeometry(2.4, 3), 0, 1.4, -.8)
    b.add(gold, slab([[0, 0], [.2, .24], [0, .56], [-.2, .24]], .1, .04), 0, 2.56, .62)
    const r = rng(11)
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x0 = s < 0 ? -w : 1.2, h = 3.1 / 4; b.add(plaster, gem(x0, i * h, x0 + w - 1.2, (i + 1) * h, .42, .5 + s * .2 * (i % 2 ? 1 : -1), i % 2 ? .25 : .75)) }
    const cw = W / 3; for (let i = 0; i < 3; i++) hex(b, (i - 1) * cw, 3.55, cw, 1.85)
    // folded cornices
    for (const [y, h, n, m, d] of [[3.1, .45, 3, cream, .5], [5.4, .6, 3, cream, .62]]) for (let i = 0; i < n; i++) { const x0 = -w + W * i / n, x1 = x0 + W / n, xm = (x0 + x1) / 2; b.add(m, tris([[x0, y, 0], [xm, y, 0], [xm, y + h * .55, d], [x0, y, 0], [xm, y + h * .55, d], [x0, y + h * .55, .12], [xm, y, 0], [x1, y, 0], [x1, y + h * .55, .12], [xm, y, 0], [x1, y + h * .55, .12], [xm, y + h * .55, d], [x0, y + h * .55, .12], [xm, y + h * .55, d], [xm, y + h, 0], [x0, y + h * .55, .12], [xm, y + h, 0], [x0, y + h, 0], [xm, y + h * .55, d], [x1, y + h * .55, .12], [x1, y + h, 0], [xm, y + h * .55, d], [x1, y + h, 0], [xm, y + h, 0]])) }
    // corner pier: stacked cut stones like the Vysehrad lamp post
    for (let i = 0; i < 6; i++) b.add(i % 2 ? cream : plaster, loft([[0, .2, .2], [.35, .4, .4], [.65, .4, .4], [1, .2, .2]], { n: 6, hard: true }), w, i, .06, 0, i % 2 * .52)
    return b.build()
  }
  function floor(g, S) {
    const k = S / 2 / R, pt = (r, a) => [Math.cos(a * Math.PI / 8) * r * k, Math.sin(a * Math.PI / 8) * r * k]
    const F = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...pt(...q))); g.closePath(); g.fill(); g.strokeStyle = c; g.lineWidth = 1; g.stroke() }
    g.fillStyle = '#f2e6cb'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2)
    for (let i = 0; i < 8; i++) {
      const a = i * 2 // lane centre
      F('#c8391f', [0, 0], [1.4, a - 1], [1.1, a]); F('#8e2412', [0, 0], [1.4, a + 1], [1.1, a])
      F('#17151a', [1.4, a - 1], [1.1, a], [1.75, a], [2.1, a - 1]); F('#3b3540', [1.4, a + 1], [1.1, a], [1.75, a], [2.1, a + 1])
      F('#f7edd6', [2.1, a - 1], [1.75, a], [2.45, a], [2.85, a - 1]); F('#d8c7a4', [2.1, a + 1], [1.75, a], [2.45, a], [2.85, a + 1])
      F('#4e6d78', [2.85, a - 1], [2.45, a], [3.2, a], [3.75, a - 1]); F('#33505a', [2.85, a + 1], [2.45, a], [3.2, a], [3.75, a + 1])
    }
    g.strokeStyle = '#111014'; g.lineWidth = .05 * k
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(...pt(3.8, i * 2 + 1)); g.stroke(); for (const [r, q] of [[1.4, 1.1], [2.1, 1.75], [2.85, 2.45]]) { g.beginPath(); g.moveTo(...pt(r, i * 2 - 1)); g.lineTo(...pt(q, i * 2)); g.lineTo(...pt(r, i * 2 + 1)); g.stroke() } }
  }
  const hat = (b, x, y, z, r, who) => b.add(who === 'hero' ? cream : K[who] || K.twins, loft([[0, r * .8, r * .8], [r * .7, r * 1.35, r * 1.2], [r * 1.5, r * .5, r * .5], [r * 2.6, .005, .005]], { n: 6, hard: true }), x, y - r * .5, z, 0, .3)
  const K = { hard: true, mason: cream, twins: I('#e6a52a'), bell: I('#5f8792'), owl: ink, skip: I('#2f5f96'), hero: gold, face: cream, slit: ink, metal: plaster, trim: cream, eye: cream, lit: pane, arch: D, o: { n: 6, hard: true }, hero2: { n: 5 }, hat, tool: (b, x, y, z) => b.add(cream, loft([[0, .01, .01], [.26, .2, .3], [.52, .01, .01]], { n: 4, hard: true }), x, y - .2, z) }
  return { storey, floor, fig: cast(K), rim: ink, look: { print: 'pen', paper: '#f1e6cd', black: '#15110f', lane: '#c8391f', light: [-.8, .5, .45], gap: 5 } }
}

/* ---------- 3. Manueline ---------- */
function manueline() {
  const wall = I('#d9c591', { pat: 2 }), stone = I('#efe2bb'), moss = I('#5f9079'), coral = I('#c23f24'), gold = I('#d9a02c'), dark = I('#2b3a3c'), pane = I('#e9b43c', { glow: 1 }), deep = I('#2f6f66', { glow: 1 })
  const D = arch.trefoil, circ = (r, n = 40, x = 0, y = 0, z = 0) => [...Array(n)].map((_, i) => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r, z])
  const sphere = (b, m, x, y, z, r) => { for (const [a, c] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2], [1.15, .4], [.4, .9]]) b.add(m, new T.TorusGeometry(r, r * .07, 6, 40), x, y, z, a, c); b.add(m, ball(r * .24), x, y, z).add(m, cyl(r * .04, r * .04, r * 2.6, 8), x, y, z, 0, 0, .4) }
  const bush = (b, m, x, y, z, s, seed) => { const r = rng(seed); for (let i = 0; i < 9; i++) { const a = r() * 6.28, l = (.25 + r() * .4) * s; b.add(m, cyl(.035 * s, .07 * s, l, 6), x + Math.cos(a) * l * .4, y + l * .45, z + Math.abs(Math.sin(a)) * l * .4, Math.sin(a) * .8, 0, -Math.cos(a) * .8).add(m, ball(.085 * s, 8), x + Math.cos(a) * l * .75, y + l * .85, z + Math.abs(Math.sin(a)) * l * .75) } }
  function storey() {
    const b = new Bag(), dw = 1.75, dh = 2.75, c = W / 2, rose = circ(.66, 40, 0, 4.55)
    b.add(wall, surf(W, P, 70, 110, () => 0, [D(dw + .1, dh + .05), circ(.7, 40, 0, 4.55)]))
    b.add(deep, new T.PlaneGeometry(2.4, 3), 0, 1.5, -.7)
    b.add(stone, hoop(D(dw + .5, dh + .26), D(dw, dh), .5, .05), 0, 0, -.2)
    const lift = (p, z) => p.map(q => [q[0], q[1], z])
    rope(b, stone, lift(D(dw + .46, dh + .24), .42), .13, 26); rope(b, gold, lift(D(dw + .1, dh + .05), .36), .05, 50)
    // rose window in a hawser, with the cross of the Order of Christ
    b.add(pane, new T.CircleGeometry(.68, 40), 0, 4.55, -.2); b.add(stone, hoop(circ(.86), circ(.64), .3, .04), 0, 4.55, -.05); rope(b, stone, circ(.88, 40, 0, 4.55, .3), .15, 24, true)
    for (let i = 0; i < 8; i++) { b.add(stone, cyl(.035, .035, .64, 8), Math.cos(i * .785) * .32, 4.55 + Math.sin(i * .785) * .32, 0, 0, 0, i * .785 + 1.57); b.add(stone, new T.TorusGeometry(.13, .032, 6, 18), Math.cos(i * .785 + .39) * .46, 4.55 + Math.sin(i * .785 + .39) * .46, 0) }
    b.add(stone, ball(.13), 0, 4.55, .05)
    for (let i = 0; i < 4; i++) b.add(coral, slab([[-.045, 0], [-.045, .16], [-.15, .3], [.15, .3], [.045, .16], [.045, 0]], .1, .015), 0, 3.38, .34, 0, 0, i * Math.PI / 2)
    // coral growth, knots, shells
    for (const s of [-1, 1]) { bush(b, coral, s * 1.36, 2.6, .1, 1.15, 5 + s); bush(b, moss, s * 1.3, 0, .15, 1.2, 9 + s); bush(b, stone, s * 1.2, 3.6, .1, 1, 3 + s); sphere(b, gold, s * 1.36, 4.75, .36, .27); b.add(stone, loft([[0, .02, .02], [.3, .2, .16], [.42, .24, .2], [.46, .1, .1]], { n: 16 }), s * 1.36, 3.98, .2) }
    const W2 = i => Math.sin(i * 1.7) * .1
    rope(b, stone, [...Array(18)].map((_, i) => [-c + W * i / 17, 5.6 + W2(i), .22]), .14, 18); rope(b, stone, [...Array(18)].map((_, i) => [-c + W * i / 17, 5.6 - W2(i), .3]), .14, 18)
    // twisted column on the corner with a sphere finial band
    b.add(stone, cyl(.2, .2, P, 14), c, P / 2, .12)
    for (let k = 0; k < 3; k++) rope(b, stone, [...Array(26)].map((_, i) => { const a = i / 25 * Math.PI * 2 * 1.0 + k * 2.094; return [c + Math.cos(a) * .24, P * i / 25, .14 + Math.sin(a) * .24] }), .15, 30)
    for (const y of [.1, 3.2]) b.add(stone, loft([[0, .4, .4], [.12, .48, .48], [.24, .4, .4]], { n: 20 }), c, y, .14)
    for (let i = 0; i < 7; i++) b.add(gold, ball(.07, 10), c + Math.cos(i / 7 * 3.4 - .1) * .47, 3.32, .14 + Math.sin(i / 7 * 3.4 - .1) * .47)
    return b.build()
  }
  function floor(g, S) {
    const k = S / 2 / R, r = rng(4); g.fillStyle = '#e2cf9c'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2)
    const C = (q, c, w) => { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.arc(0, 0, q * k, 0, 7); g.stroke() }
    const braid = q => { C(q, '#4a3826', .3); const n = Math.round(q * 26); for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * 6.2832); g.translate(q * k, 0); g.rotate(.75); g.fillStyle = '#f0dfb6'; g.beginPath(); g.ellipse(0, 0, .15 * k, .075 * k, 0, 0, 7); g.fill(); g.restore() } }
    g.fillStyle = '#3f7f72'; g.beginPath(); g.arc(0, 0, 2.05 * k, 0, 7); g.fill()
    for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); const l = i % 2 ? 1.3 : 1.95; for (const s of [-1, 1]) { g.fillStyle = i % 2 ? (s > 0 ? '#c9553d' : '#8f3527') : (s > 0 ? '#f5e6bf' : '#c39a4c'); g.beginPath(); g.moveTo(0, 0); g.lineTo(.5 * k, s * .2 * k); g.lineTo(l * k, 0); g.fill() } g.restore() }
    braid(2.15); braid(3.02)
    for (let i = 0; i < 8; i++) { g.save(); g.rotate((i + .5) * Math.PI / 4); g.fillStyle = '#3f7f72'; g.beginPath(); g.arc(2.6 * k, 0, .19 * k, 0, 7); g.fill(); g.fillStyle = '#e8b648'; g.beginPath(); g.arc(2.6 * k, 0, .1 * k, 0, 7); g.fill(); g.restore() }
  }
  const ring = (b, m, y, r, t = .075, z = r, ox = 0, oz = 0) => rope(b, m, [...Array(24)].map((_, i) => [ox + Math.cos(i / 24 * 6.2832) * r, y, oz + Math.sin(i / 24 * 6.2832) * z]), t, Math.round(r * 40), true)
  const hat = (b, x, y, z, r, who) => {
    if (who === 'hero') { b.add(gold, loft([[0, r * 1.15, r * 1.15], [.14, r * 1.1, r * 1.1], [.26, r * .5, r * .5], [.3, .01, .01]], { n: 20 }), x, y - .16, z); b.add(gold, new T.TorusGeometry(r * 1.5, .03, 6, 24), x, y - .12, z, 1.4); return b.add(coral, slab([[-.04, 0], [-.3, .25], [-.46, .16], [-.36, .42], [-.08, .36], [.05, .1]], .05), x, y + .02, z + .02, 0, -1.57) }
    ring(b, stone, y - .06, r * .95, .055, r * .9, x, z); bush(b, who === 'bell' ? moss : coral, x, y - .05, z, r * 3, 3)
  }
  const K = { mason: coral, twins: gold, bell: moss, owl: dark, skip: I('#4a86a0'), hero: I('#f4ebcf'), face: stone, slit: I('#1d1812'), metal: gold, trim: stone, eye: stone, lit: pane, arch: D, o: { n: 60, flute: 12, fl: .12 }, hat, band: (b, y, x, z) => { ring(b, stone, y, x + .04, .07, z + .06); ring(b, stone, y + .13, x + .03, .05, z + .05) }, pole: dark, tool: (b, x, y, z) => sphere(b, gold, x, y + .1, z, .26) }
  return { storey, floor, fig: cast(K), rim: wall, look: { print: 'engrave', paper: '#eadbb0', black: '#1c1712', pa: '#a9c4ad', lane: '#e0a830', light: [-.62, .75, .55], gap: 4.4 } }
}

/* ---------- 4. Glass Chain ---------- */
function glass() {
  const cols = ['#2b3fd0', '#2f8fe0', '#1fb48c', '#b6d63a', '#ffd83a', '#ff8a2a', '#f23c3c'].map(c => I(c)), white = I('#8f94c8'), clear = I('#dfe8ff'), core = I('#fff6c8', { glow: 1 }), ink = I('#262a5e'), deep = I('#fff0a0', { glow: 1 }), gold = I('#ffd83a')
  const D = arch.lancet, L = (s, n = 6) => loft(s, { n, hard: true })
  const spike = (h, r, n = 6) => L([[0, r * .8, r * .8], [h * .12, r, r], [h * .72, r * .82, r * .82], [h, .005, .005]], n)
  function storey() {
    const b = new Bag(), dw = 1.6, dh = 2.9, c = W / 2, nx = 6, ny = 8, w = W / nx, h = P / ny, door = D(dw + .5, dh + .35), r = rng(8)
    // rhombic net of concrete ribs, coloured panes folded inside it
    const bar = (x0, y0, x1, y1) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; if (inside(door, mx, my)) return; const l = Math.hypot(x1 - x0, y1 - y0); b.add(white, box(l + .05, .075, .16), mx, my, .02, 0, 0, Math.atan2(y1 - y0, x1 - x0)) }
    for (let j = 0; j < ny * 2; j++) for (let i = 0; i <= nx; i++) {
      const x = -c + (i + (j % 2 ? .5 : 0)) * w, y = (j + 1) * h / 2; if (x > c + .01) continue
      const l = [Math.max(-c, x - w / 2), y], q = [Math.min(c, x + w / 2), y], lo = [x, y - h / 2], hi = [x, y + h / 2]
      if (!inside(door, x, y)) {
        const k = y / P * 4 + r() * 2.4 - .4, m = cols[Math.max(0, Math.min(6, 4 - Math.round(k) + (j % 5 === 0 ? 2 : 0)))], z = .1 + r() * .16, t = [x, y, z]
        b.add(m, tris([[...l, 0], [...lo, 0], t, [...lo, 0], [...q, 0], t, [...q, 0], [...hi, 0], t, [...hi, 0], [...l, 0], t]))
      }
      if (x - w / 2 >= -c - .01) { bar(l[0], y, x, y - h / 2); bar(l[0], y, x, y + h / 2) } if (x + w / 2 <= c + .01) { bar(q[0], y, x, y - h / 2); bar(q[0], y, x, y + h / 2) }
    }
    b.add(deep, new T.PlaneGeometry(1.9, 3.2), 0, 1.5, -.5)
    b.add(white, hoop(D(dw + .55, dh + .4), D(dw + .2, dh + .16), .35, .02), 0, 0, 0); b.add(cols[6], hoop(D(dw + .2, dh + .16), D(dw, dh), .3), 0, 0, -.1)
    // crystals sprouting beside and above the door
    for (const s of [-1, 1]) for (const [x, H, q, a, m] of [[1.12, 1.5, .2, .1, 4], [1.42, 1.05, .17, .32, 5], [.98, .7, .13, -.1, 0], [1.55, .6, .14, .6, 2]]) b.add(cols[m], spike(H, q), s * x, 0, .3, .12, 0, -s * a)
    for (const [a, H, m] of [[0, 1.15, 4], [.5, .85, 5], [-.5, .85, 5], [1, .6, 6], [-1, .6, 6]]) b.add(cols[m], spike(H, .13), 0, 3.05, .25, .15, 0, a)
    // corner prism
    b.add(cols[1], L([[0, .3, .3], [3, .24, .24], [6, .3, .3]], 6), c, 0, .05); for (let i = 0; i < 4; i++) b.add(white, L([[0, .32, .32], [.09, .36, .36], [.18, .32, .32]], 6), c, i * 1.5, .05)
    for (const [y, m] of [[.2, 4], [3.1, 6]]) b.add(cols[m], spike(1.3, .2), c, y, .4, .35)
    return b.build()
  }
  function floor(g, S) {
    const k = S / 2 / R, cs = ['#fff6cf', '#fbd838', '#f58a1f', '#d92c3c', '#7a2a8c', '#1b3fb8', '#1677c9', '#12a08c']
    g.fillStyle = '#151a40'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2)
    const pt = (q, a) => [Math.cos(a) * q * k, Math.sin(a) * q * k], n = 32
    for (let j = 7; j >= 0; j--) for (let i = 0; i < n; i++) { const a = (i + j % 2 / 2) / n * 6.2832, d = 6.2832 / n / 2, r0 = .2 + j * .42, rm = r0 + .42, r1 = r0 + .84; for (const s of [-1, 1]) { const c = new T.Color(cs[j]).multiplyScalar(s > 0 ? 1 : .72); g.fillStyle = '#' + c.getHexString(); g.beginPath(); g.moveTo(...pt(r0, a)); g.lineTo(...pt(rm, a + s * d)); g.lineTo(...pt(r1, a)); g.fill() } g.strokeStyle = '#10143a'; g.lineWidth = .035 * k; g.beginPath(); g.moveTo(...pt(r0, a)); g.lineTo(...pt(rm, a + d)); g.lineTo(...pt(r1, a)); g.lineTo(...pt(rm, a - d)); g.closePath(); g.stroke() }
    g.strokeStyle = '#10143a'; g.lineWidth = .09 * k; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(...pt(.6, (i + .5) * Math.PI / 4)); g.lineTo(...pt(3.8, (i + .5) * Math.PI / 4)); g.stroke() }
  }
  const hat = (b, x, y, z, r, who) => { const m = who === 'hero' ? clear : K[who] || K.twins; b.add(m, spike(r * 3.4, r * .5), x, y - r * .5, z); for (const s of [-1, 1]) b.add(m, spike(r * 2.2, r * .36), x + s * r * .5, y - r * .5, z, 0, 0, -s * .5) }
  const K = { hard: true, mason: cols[6], twins: cols[4], bell: cols[2], owl: I('#3a3f86'), skip: cols[1], hero: I('#ffc4d6'), face: clear, slit: I('#10143a'), metal: gold, trim: clear, eye: core, lit: core, arch: D, o: { n: 5, hard: true }, hero2: { n: 7 }, hat, pole: clear, tool: (b, x, y, z) => { b.add(core, spike(.7, .16), x, y - .15, z); for (const s of [-1, 1]) b.add(cols[5], spike(.4, .09), x, y - .1, z, 0, 0, s * .8) } }
  return { storey, floor, fig: cast(K), rim: white, look: { print: 'pastel', paper: '#f6f2ff', black: '#141842', pa: '#ffe25a', pb: '#ff7a5a', lane: '#fff3b0', light: [-.5, .8, .55], gap: 5 } }
}

/* ---------- 5. Hungarian Secession ---------- */
function secession() {
  const flower = (g, x, y, s, a, c1, c2) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s)
    g.fillStyle = c1; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-34, -6, -36, -44, -20, -58); g.quadraticCurveTo(-14, -42, -7, -40); g.quadraticCurveTo(-4, -56, 0, -66); g.quadraticCurveTo(4, -56, 7, -40); g.quadraticCurveTo(14, -42, 20, -58); g.bezierCurveTo(36, -44, 34, -6, 0, 0); g.fill()
    g.fillStyle = c2; g.beginPath(); g.ellipse(0, -20, 8, 13, 0, 0, 7); g.fill(); g.fillStyle = '#fff6dc'; for (const q of [-17, 17]) { g.beginPath(); g.arc(q, -26, 4, 0, 7); g.fill() } g.restore()
  }
  const leaf = (g, x, y, l, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -l * .32, l, 0); g.quadraticCurveTo(l * .5, l * .32, 0, 0); g.fill(); g.restore() }
  const RD = '#d8232a', PK = '#f0689a', BL = '#2f66c4', GR = '#1f9152', YE = '#f0b01e'
  // embroidered wall, exactly one panel wide and one storey high
  const U = 200, wallTex = tex(Math.round(W * U), P * U, (g, w, h) => {
    g.fillStyle = '#15100e'; g.fillRect(0, 0, w, h); const m = w / 2, Y = v => h - v * U
    // big Matyo roses and tulips, sized so that every petal takes several stitches
    const rose = (x, y, r) => { [[1, RD], [.72, PK], [.46, RD], [.22, YE]].forEach(([k, c]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.2832, q = r * k * (1 + .13 * Math.cos(a * 8)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.fill() }) }
    for (const s of [-1, 1]) {
      const X = v => m + s * v * U; g.strokeStyle = GR; g.lineWidth = 20; g.lineCap = 'round'
      g.beginPath(); g.moveTo(X(1.5), Y(0)); g.bezierCurveTo(X(1.75), Y(1), X(1.1), Y(1.9), X(1.42), Y(3.2)); g.stroke()
      for (const [x, y, a] of [[1.52, .5, -.7], [1.5, 1.3, -.8], [1.38, 2.0, .7]]) leaf(g, X(x), Y(y), 120, s > 0 ? a : Math.PI - a, GR)
      flower(g, X(1.5), Y(.35), 1.5, s * .3, BL, YE); rose(X(1.4), Y(1.55), 78); flower(g, X(1.5), Y(2.05), 1.6, s * .15, YE, RD); rose(X(1.3), Y(3.42), 92); flower(g, X(1.42), Y(4.35), 1.7, s * .12, RD, YE)
      leaf(g, X(.62), Y(3.4), 120, s > 0 ? Math.PI - .25 : .25, GR); flower(g, X(.5), Y(3.24), 1.0, s * .5, BL, PK); rose(X(1.55), Y(5.05), 60)
    }
    flower(g, m, Y(3.22), 1.55, 0, YE, RD)
  }, W, P); wallTex.offset.set(.5, 0)
  const wall = I('#fff', { map: wallTex }), brick = I('#f0b01e'), tile = I('#1f9152', { c2: '#f0b01e', pat: 3 }), green = I('#1f9152'), blue = I('#2f66c4'), red = I('#d8232a'), yel = I('#f0b01e'), cream = I('#f4e6c6'), felt = I('#15100e'), ink = felt, orange = I('#f0701c'), gold = I('#f0b01e'), pink = I('#f0689a')
  const pane = I('#2f66c4'), deep = I('#d8232a', { glow: 1 })
  const D = arch.cusped
  const pearls = (b, m, pts, z, r, n) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0))); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); b.add(m, ball(r, 10), p.x, p.y, z) } }
  function storey() {
    const b = new Bag(), dw = 1.75, dh = 2.7, c = W / 2
    b.add(wall, surf(W, P, 60, 90, () => 0, [D(dw + .1, dh + .06), shift(arch.parabola(1.1, 1.35), 0, 4.0)]))
    b.add(deep, new T.PlaneGeometry(2.2, 2.9), 0, 1.4, -.6)
    b.add(blue, hoop(D(dw + .2, dh + .12), D(dw, dh), .5, .04), 0, 0, -.2); b.add(brick, hoop(D(dw + .5, dh + .3), D(dw + .2, dh + .12), .32, .03), 0, 0, -.05); pearls(b, green, D(dw + .5, dh + .3).slice(1, -1), .3, .07, 40)
    // window under a wavy brick gable
    const Q = arch.parabola, wy = 4.0
    b.add(pane, new T.PlaneGeometry(1.1, 1.35), 0, wy + .67, -.18); b.add(green, hoop(Q(1.24, 1.44), Q(1.04, 1.32), .3, .03), 0, wy, -.12); b.add(brick, hoop(Q(1.62, 1.7), Q(1.24, 1.44), .2, .03), 0, wy, 0)
    for (const x of [-.2, .2]) b.add(cream, box(.05, 1.15, .06), x, wy + .58, -.12); b.add(cream, box(1.0, .05, .06), 0, wy + .5, -.12); b.add(cream, box(1.7, .12, .4), 0, wy - .06, .1); b.add(brick, box(1.6, .1, .3), 0, wy - .17, .08)
    // tiled eave with a wavy lip
    const n = 60, v = []; for (let i = 0; i < n; i++) { const x0 = -c + W * i / n, x1 = x0 + W / n, y = x => 5.62 + .13 * Math.cos(x / W * Math.PI * 6), z = .62; v.push([x0, y(x0) - .3, z], [x1, y(x1) - .3, z], [x1, 6, .0], [x0, y(x0) - .3, z], [x1, 6, 0], [x0, 6, 0]) } b.add(tile, tris(v))
    pearls(b, yel, [...Array(31)].map((_, i) => { const x = -c + W * i / 30; return [x, 5.3 + .13 * Math.cos(x / W * Math.PI * 6)] }), .62, .065, 44)
    // brick waves climbing the wall edge, and the green bulb on the corner
    b.add(brick, loft([[0, .3, .3], [2.6, .24, .24], [3.0, .3, .3]], { e: 5, n: 24 }), c, 0, .08)
    b.add(green, loft([[0, .22, .22], [.12, .36, .36], [.36, .44, .44], [.6, .36, .36], [.85, .12, .12], [1.1, .06, .06]], { n: 28 }), c, 3.02, .12); b.add(gold, ball(.12), c, 4.16, .12); b.add(brick, loft([[0, .16, .16], [1.7, .16, .16]], { e: 5, n: 20 }), c, 4.3, .06)
    // bees climbing towards the hive, as on the Postal Savings Bank
    for (const [s, y, a] of [[-1, 1.0, .3], [1, 1.9, -.3], [-1, 2.4, .2], [1, .5, -.2]]) { const x = c + s * .1, z = .4; b.add(yel, ball(.1, 14), x, y, z, 0, 0, a, [1, 1.5, 1]); for (const q of [-.05, .06]) b.add(ink, new T.TorusGeometry(.092, .018, 6, 18), x - a * q, y + q, z, Math.PI / 2, 0, 0); for (const k of [-1, 1]) b.add(cream, ball(.09, 10), x + k * .13, y + .05, z + .05, 0, 0, k * -.7, [.7, 1.4, .3]) }
    return b.build()
  }
  function floor(g, S) {
    const k = S / 2 / R; g.fillStyle = '#15100e'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2)
    const F = (q, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 240; i++) { const a = i / 240 * 6.2832, d = q * (1 + .045 * Math.cos(a * 8)); g.lineTo(Math.cos(a) * d * k, Math.sin(a) * d * k) } g.fill() }
    F(3.22, RD); F(3.08, '#15100e'); F(1.5, YE); F(1.4, RD); F(1.12, '#15100e')
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4 + Math.PI / 2); flower(g, 0, -1.72 * k, k / 72, 0, i % 2 ? RD : BL, YE); leaf(g, 0, -1.8 * k, .62 * k, -.5, GR); leaf(g, 0, -1.8 * k, .62 * k, Math.PI + .5, GR); flower(g, 0, -.35 * k, k / 125, 0, RD, YE); g.restore()
      g.save(); g.rotate((i + .5) * Math.PI / 4 + Math.PI / 2); flower(g, 0, -2.1 * k, k / 125, 0, PK, YE); g.strokeStyle = GR; g.lineWidth = .06 * k; g.beginPath(); g.moveTo(0, -1.6 * k); g.lineTo(0, -2.1 * k); g.stroke(); g.fillStyle = YE; g.beginPath(); g.arc(0, -3.3 * k, .16 * k, 0, 7); g.fill(); g.fillStyle = RD; g.beginPath(); g.arc(0, -3.3 * k, .08 * k, 0, 7); g.fill(); g.restore() }
  }
  
  // small raised tulip
  const tul = (b, m, m2, x, y, z, s, ry = 0) => { b.add(m, slab([[0, 0], [-.16, .1], [-.18, .3], [-.07, .2], [0, .36], [.07, .2], [.18, .3], [.16, .1]], .03, .02), x, y, z, 0, ry, 0, s); b.add(m2, ball(.05, 10), x, y + .12 * s, z + .04, 0, 0, 0, s) }
  // hats after the carved grave posts of Transylvania: star, tulip, bulb
  const hat = (b, x, y, z, r, who) => { const m = who === 'hero' ? red : K[who] || K.twins; b.add(m, loft([[0, r * .7, r * .7], [.05, r * 1.25, r * 1.2], [.12, r * 1.25, r * 1.2], [.2, r * .5, r * .5], [.26, r * .8, r * .8], [.36, r * .3, r * .3]], { n: 4, e: 2, hard: true }), x, y - .06, z, 0, .785); tul(b, who === 'bell' ? red : yel, blue, x, y + .24, z - .02, r * 4.4) }
  const K = { mason: red, twins: orange, bell: green, owl: I('#6a3f8c'), skip: blue, hero: cream, face: cream, slit: felt, metal: gold, trim: yel, eye: felt, lit: yel, arch: arch.parabola, o: { n: 28, e: 5 }, hero2: { e: 2.2, n: 40 }, hat, band: (b, y, x, z, w) => { b.add(w === 'mason' ? cream : pink, loft([[0, x + .05, z + .05], [.12, x + .05, z + .05]], { n: 28, e: 5 }), 0, y); if (w === 'mason') tul(b, cream, blue, 0, 1.05, .42, 1.3) }, pole: green, tool: (b, x, y, z) => tul(b, red, yel, x, y - .1, z, 2.2) }
  const base = cast(K), hero = base.hero; base.hero = (b, p) => { hero(b, p); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; tul(b, i % 2 ? red : blue, yel, Math.sin(a) * .5, .08, .1 + Math.cos(a) * .42, .8, a) } b.add(red, loft([[0, .34, .3], [.12, .32, .28]], { n: 30 }), 0, .56, .04) }
  return { storey, floor, fig: base, rim: brick, look: { print: 'stitch', paper: '#f4e6c6', black: '#15100e', lane: '#f0b01e', light: [-.5, .8, .6], gap: 5 } }
}

export const STYLES = { amsterdam, cubism, manueline, glass, secession }

/* ---------- One moment of play, built from any style ---------- */
export class Tower {
  constructor(press, key) {
    this.press = press; const S = this.S = STYLES[key](), sc = this.scene = new T.Scene(), rot = this.rot = new T.Group(); sc.add(rot)
    const step = new Bag(); step.add(S.rim, box(2.2, .5, .95), 0, -.24, -.42)
    const unit = S.storey(); unit.add(...step.build().children); this.sides = []
    for (let i = 0; i < N; i++) {
      const piv = new T.Group(), g = new T.Group(); piv.rotation.y = -i * Math.PI * 2 / N; g.position.z = -RW; piv.add(g); rot.add(piv)
      for (let j = -2; j < 3; j++) { const u = unit.clone(); u.position.y = j * P; g.add(u) }
      this.sides.push(g)
    }
    const F = document.createElement('canvas'); F.width = F.height = 1536; S.floor(F.getContext('2d'), 1536)
    this.floorCanvas = F; const ft = new T.CanvasTexture(F); ft.anisotropy = 16; ft.repeat.set(.5 / R, .5 / R); ft.offset.set(.5, .5)
    const m = new T.Mesh(new T.ShapeGeometry(poly(oct(R / Math.cos(Math.PI / N)))), I('#fff', { map: ft, floor: 1 })); m.rotation.x = -Math.PI / 2; rot.add(m)
    const rim = new Bag(), rr = R / Math.cos(Math.PI / N); rim.add(S.rim, cyl(rr + .12, rr + .12, .16, N), 0, -.1, 0, 0, Math.PI / N).add(S.rim, cyl(rr, rr * .72, .7, N), 0, -.5, 0, 0, Math.PI / N).add(S.rim, cyl(rr * .5, .3, 1.6, N), 0, -1.6, 0, 0, Math.PI / N); rot.add(rim.build())
    this.models = {}; for (const k in S.fig) { const b = new Bag(); S.fig[k](b); this.models[k] = figure(b.build()) }
    this.hero = this.models.hero; sc.add(this.hero); this.foes = []; this.k = .84; this.hero.scale.setScalar(.92)
    press.cam.position.set(0, 10.2, 10.9); press.cam.lookAt(0, .75, -.75)
  }
  foe(type, lane, r) { const g = this.models[type].clone(), p = new T.Group(); g.scale.setScalar(this.k); p.add(g); this.rot.add(p); const f = { type, g, p, lane, r, from: r, lf: lane }; this.foes.push(f); this.place(f, lane, r, 0); return f }
  place(f, lane, r, hop) { f.p.rotation.y = -lane * Math.PI * 2 / N; f.g.position.set(0, hop, -r) }
  turn(t) { // t = side number in front, fractions allowed
    this.at = t; this.rot.rotation.y = t * Math.PI * 2 / N
    this.sides.forEach((g, i) => { let d = Math.abs(((i - t) % N + N + N / 2) % N - N / 2); const k = T.MathUtils.smoothstep(d, 2.1, 2.9); g.position.y = (this.rise || 0) - k * 9; g.visible = k < .98 })
  }
  // Self-playing loop: b is time in beats. Enemies step on the beat, the tower turns to meet them.
  demo(b) {
    if (!this.plan) {
      this.foes.forEach(f => this.rot.remove(f.p)); this.foes = []
      const L = [0, 1, 3, 2, 0, 7, 6, 7, 1, 2, 4, 3], K = ['mason', 'skip', 'twins', 'bell', 'mason', 'twins', 'skip', 'bell', 'mason', 'twins', 'bell', 'skip']
      this.plan = L.map((l, i) => ({ ...this.foe(K[i], l, 3.9), hit: i * 2 }))
      ;[[5, 4], [2, 14]].forEach(([l, h]) => this.plan.push({ ...this.foe('owl', l, 3.9), hit: h, owl: true })); this.order = L
    }
    const C = 24, n = Math.floor(b), t = b - n, ease = x => 1 - (1 - Math.min(1, x)) ** 3
    // the tower climbs one storey per cycle, in the quiet last beats
    const c = ((b % C) + C) % C, q = Math.floor(c / 2), nx = (q + 1) % 12, d = ((this.order[nx] - this.order[q] + 12) % 8) - 4
    this.rise = -P * T.MathUtils.smoothstep(c, 23, 24) * 1
    this.turn(this.order[q] + d * T.MathUtils.smoothstep(c / 2 - q, .52, .72))
    for (const f of this.plan) {
      let a = ((c - f.hit + C + 6) % C) - 6 // beats since the hit, from -6
      const g = f.g; g.visible = a < 1.1 && a >= -6; if (!g.visible) continue
      if (a < 0) { const k = Math.floor(a), u = Math.min(1, (a - k) / .3), r = 4.7 - (k + 6 + ease(u)) * .52; this.place(f, f.lane, r, Math.sin(u * Math.PI) * .22); g.rotation.set(0, 0, 0); const s = 1 + .1 * Math.sin(u * Math.PI); g.scale.set(this.k / s, this.k * s, this.k / s) }
      else if (f.owl) { this.place(f, f.lane, 1.58, a * -2.4); g.scale.setScalar(this.k * Math.max(.01, 1 - a)) }
      else { this.place(f, f.lane, 1.58 + a * 9, a * 5 - a * a * 6); g.rotation.set(-a * 7, a * 3, a * 4) }
    }
    const h = c % 2; this.hero.rotation.set(h < .4 ? -.45 * Math.sin(h / .4 * Math.PI) : 0, h < .4 ? .5 * Math.sin(h / .4 * Math.PI) : 0, 0); this.hero.position.y = .08 * Math.sin(Math.min(1, t / .3) * Math.PI)
    G.beat.value = (1 - t) ** 2
  }
  // walls only shadow themselves: the left ones would black out the rest
  draw() { this.press.noCast = this.sides.filter((g, i) => { const d = ((i - (this.at || 0)) % N + N + N / 2) % N - N / 2; return d < -.6 }); this.press.draw(this.scene, this.S.look) }
}
