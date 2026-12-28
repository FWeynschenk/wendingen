// The cast. Same five silhouettes in every style, built from that style's own way of making a body.
import { T, box, ball, cyl, flat, poly, slab, hoop, loft, tris } from './kit.js'
const V = (...a) => new T.Vector3(...a)
// K: { mason, twins, bell, owl, skip, hero: paint, face, slit, metal, trim, eye: paint, o: loft options, arch, hat(b,x,y,z,r,who), band(b,y,rx,rz,who), hard }
export function cast(K) {
  const L = (s, o) => loft(s, { ...K.o, ...o })
  const limb = (b, m, p, q, r0, r1) => { const a = V(...p), c = V(...q), d = c.clone().sub(a), l = d.length(); let g = cyl(r1, r0, l, K.hard ? 5 : 12); if (K.hard) g = flat(g); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); a.add(c).multiplyScalar(.5); b.add(m, g, a.x, a.y, a.z) }
  // long carved mask: heavy brow, slit eyes, wedge nose
  const head = (b, x, y, z, r, h, who) => {
    if (who !== 'hero') { r *= 1.35; h *= 1.22 }
    // tipped back, so the mask reads from the high camera
    const tip = who === 'hero' ? 0 : -.42, put = (m, g, px = 0, py = 0, pz = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g.clone(); g.rotateZ(rz); g.translate(px, py, pz); g.rotateX(tip); b.add(m, g, x, y, z) }
    put(K.face, L([[0, r * .5, r * .6], [h * .28, r * .85, r * .85], [h * .62, r, r * .95], [h * .9, r * .92, r * .9], [h, r * .5, r * .5]], { flute: 0, rib: 0 }))
    for (const s of [-1, 1]) put(K.slit, box(r * .62, h * .13, r * .3), s * r * .54, h * .6, r * .84, s * .24)
    put(K.slit, tris([[-r * .1, h * .52, r * 1.0], [r * .1, h * .52, r * 1.0], [r * .22, h * .26, r * 1.12], [-r * .1, h * .52, r * 1.0], [r * .22, h * .26, r * 1.12], [-r * .04, h * .24, r * 1.12]]))
    K.hat?.(b, x, y + h * Math.cos(tip), z + h * Math.sin(tip), r, who)
  }
  const band = (b, y, x, z, w) => K.band?.(b, y, x, z, w)
  return {
    // broad, all shoulders and fists
    mason(b) {
      b.add(K.mason, L([[0, .4, .34], [.12, .44, .36], [.8, .46, .34], [1.2, .72, .42], [1.5, .8, .42], [1.66, .62, .34], [1.74, .28, .24]]))
      for (const s of [-1, 1]) { limb(b, K.mason, [s * .78, 1.42, .04], [s * .92, .82, .2], .2, .16); limb(b, K.mason, [s * .92, .86, .18], [s * .78, .34, .42], .16, .19); b.add(K.trim, L([[0, .2, .2], [.08, .25, .25], [.34, .25, .25], [.42, .18, .18]], { flute: 0, e: 6 }), s * .78, 0, .46) }
      band(b, .82, .47, .36, 'mason'); head(b, 0, 1.62, .1, .25, .56, 'mason')
    },
    // one stands on the other's raised hands
    twins(b, low) {
      b.add(K.twins, L([[0, .36, .32], [.5, .3, .26], [.85, .46, .3], [.98, .2, .2]])); head(b, 0, .86, .08, .2, .42, 'under')
      for (const s of [-1, 1]) { limb(b, K.twins, [s * .42, .84, 0], [s * .62, 1.16, .04], .11, .09); limb(b, K.twins, [s * .62, 1.12, .04], [s * .34, 1.44, 0], .09, .1) }
      if (low) return
      b.add(K.trim, L([[0, .4, .26], [.08, .4, .26]], { flute: 0 }), 0, 1.4)
      b.add(K.twins, L([[0, .3, .26], [.45, .24, .22], [.74, .38, .26], [.86, .17, .17]]), 0, 1.48); head(b, 0, 2.24, .06, .18, .4, 'twins')
      for (const s of [-1, 1]) limb(b, K.twins, [s * .34, 2.18, 0], [s * .5, 1.66, .12], .1, .07); band(b, .5, .32, .28, 'twins'); band(b, 1.94, .26, .24, 'twins')
    },
    // a gate that walks, its bell between the legs
    bell(b) {
      b.add(K.bell, hoop(K.arch(1.34, 2.5), K.arch(.78, 1.78), .46, K.hard ? 0 : .04), 0, 0, -.23); b.add(K.trim, hoop(K.arch(1.0, 2.08), K.arch(.84, 1.86), .1), 0, 0, .22)
      b.add(K.metal, loft([[0, .33, .33], [.07, .3, .3], [.36, .2, .2], [.6, .16, .16], [.68, .05, .05]], K.hard ? { n: 7, hard: true } : { n: 24 }), 0, .58); b.add(K.slit, ball(.09, 10), 0, .54); b.add(K.slit, box(.05, .5, .05), 0, 1.45)
      for (const s of [-1, 1]) b.add(K.trim, box(.36, .14, .62), s * .55, .07, .02); head(b, 0, 2.3, .1, .2, .44, 'bell')
    },
    // spread iron, hooked beak, no softness at all
    owl(b) {
      const f = K.hard ? { n: 6 } : {}; b.add(K.owl, L([[0, .16, .14], [.25, .34, .28], [.8, .46, .36], [1.3, .44, .36], [1.62, .5, .3], [1.75, .3, .2]], { flute: 0, ...f }))
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) { const l = 1.3 - i * .13, w = .13; b.add(K.owl, slab([[-w * .6, 0], [-w, l * .5], [0, l], [w, l * .55], [w * .6, 0]], .06), s * .36, 1.36 - i * .16, -.12 - i * .015, .1, 0, -s * (.62 + i * .33)) }
        b.add(K.owl, L([[0, .15, .14], [.2, .1, .1], [.62, .005, .005]], { flute: 0, n: 5, hard: true }), s * .3, 1.62, .02, 0, 0, -s * .42)
        const q = K.hard ? 8 : 28, at = [s * .235, 1.56, .37, 1.02]; b.add(K.trim, cyl(.27, .27, .06, q), ...at); b.add(K.lit, cyl(.20, .20, .1, q), ...at); b.add(K.slit, cyl(.085, .085, .14, q), ...at)
        for (const q of [-.09, 0, .09]) b.add(K.metal, flat(cyl(.035, .005, .24, 4)), s * .18 + q, .06, .2, .7)
      }
      b.add(K.metal, L([[0, .005, .005], [.3, .1, .13]], { flute: 0, n: 5, hard: true }), 0, 1.02, .52, .1)
    },
    // a breaking wave with a figurehead under the crest
    skip(b, d = 1) {
      const M = p => p.map(q => [q[0] * d, q[1]])
      const O = [[-.95, 0], [.8, 0], [.86, .35]], C = (cx, cy, r0, r1, a, e, n) => { for (let i = 0; i <= n; i++) { const t = a + (e - a) * i / n, r = r0 + (r1 - r0) * i / n; O.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]) } }, n = K.hard ? 6 : 22
      C(.08, 1.22, .86, .9, -.7, 2.75, n); O.push([-1.0, 1.28], [-.72, 1.42]); C(-.12, 1.2, .55, .42, 2.6, -1.0, K.hard ? 5 : 16); O.push([-.2, .58], [-.95, .22])
      const c = [.12, .9], sc = (k, y = 0) => O.map(p => [c[0] + (p[0] - c[0]) * k, Math.max(0, c[1] + (p[1] - c[1]) * k)])
      b.add(K.skip, slab(M(O), .3), 0, 0, -.15)
      // crest and ribs of water standing proud of the body
      for (const [r, m] of [[.80, K.trim], [.64, K.skip]]) { const q = []; for (let i = 0; i <= n; i++) { const t = -.55 + 3.1 * i / n; q.push([.08 + Math.cos(t) * r, 1.22 + Math.sin(t) * r]) } for (let i = n; i >= 0; i--) { const t = -.55 + 3.1 * i / n; q.push([.08 + Math.cos(t) * (r - .08), 1.22 + Math.sin(t) * (r - .08)]) } b.add(m, slab(M(q), .44), 0, 0, -.22) }
      for (const [x, y, l, a] of [[-.84, 1.42, .4, .9], [-.72, 1.68, .42, .55], [-.5, 1.92, .4, .3], [-.2, 2.07, .34, .1]]) b.add(K.trim, slab([[-.08, 0], [.08, 0], [0, l]], .3), x * d, y, -.15, 0, 0, a * d)
      head(b, -.08 * d, .3, .2, .19, .5, 'skip')
    },
    // you: lean, cloaked, weight on one foot, a pole taller than the body
    hero(b, pose = 'idle') {
      // hands r and l, pole from p to q
      const A = { idle: [[.52, 1.44, -.44], [-.4, .82, -.34], [.6, .02, -.2], [.46, 2.5, -.62]], hit: [[.3, 1.15, -.55], [-.05, 1.0, -.62], [.55, 1.45, .25], [-.32, .42, -2.05]], hit2: [[.05, 1.2, -.6], [-.32, 1.1, -.5], [-.75, 1.35, .1], [.55, .55, -2.0]], hold: [[.22, 1.42, -.7], [.1, 1.2, -.35], [.05, .95, .5], [.16, 1.9, -1.9]], hurt: [[.62, 1.0, .1], [-.62, 1.1, .1], [1.1, .5, .9], [.5, 1.7, -1.0]], win: [[.3, 2.05, -.2], [-.3, 1.95, -.2], [-1.1, 1.9, -.2], [1.15, 2.2, -.2]] }[pose]
      const lean = { hit: -.14, hit2: -.14, hurt: .28 }[pose] || 0, c = [0, 1.62, lean * 1.6]
      b.add(K.hero, L([[0, .56, .46, 0, .12 - lean], [.1, .5, .42, 0, .1 - lean], [.7, .28, .25, 0, .03], [1.2, .22, .18, 0, lean], [1.45, .36, .2, 0, lean * 1.3], [1.56, .3, .18, 0, lean * 1.5], [1.62, .12, .12, 0, lean * 1.6]], K.hero2)); head(b, 0, 1.58, c[2] - .02, .15, .36, 'hero')
      for (const [s, h] of [[1, A[0]], [-1, A[1]]]) { const e = [s * .55, (1.46 + h[1]) / 2 - .06, h[2] * .5]; limb(b, K.hero, [s * .32, 1.46, lean], e, .1, .08); limb(b, K.face, e, h, .06, .06) }
      limb(b, K.pole || K.slit, A[2], A[3], .04, .04); K.tool(b, ...A[3])
    },
    // the master of the tower: a mask as high as a door
    boss(b, open) {
      const r = .95, h = 2.3
      b.add(K.mason, L([[0, 1.5, .7], [.3, 1.75, .8], [.75, 1.2, .6], [.9, .6, .5]]), 0, -.7); b.add(K.trim, L([[0, .75, .62], [.2, .85, .7], [.36, .7, .6]], { flute: 0 }), 0, .1)
      const y = .35, g = L([[0, r * .5, r * .6], [h * .25, r * .85, r * .85], [h * .62, r, r * .95], [h * .9, r * .92, r * .9], [h, r * .5, r * .5]], { flute: 0, rib: 0 }); g.rotateX(-.2); b.add(K.face, g, 0, y)
      const put = (m, g, x, yy, z, rz = 0) => { g = g.index ? g.toNonIndexed() : g.clone(); g.rotateZ(rz); g.translate(x, yy, z); g.rotateX(-.2); b.add(m, g, 0, y) }
      for (const s of [-1, 1]) { put(K.slit, slab([[-.36, -.1], [-.3, .16], [.34, .1], [.3, -.14]], .3), s * .47, h * .6, r * .72, s * .22); put(open ? K.lit : K.eye, box(.2, .1, .3), s * .46, h * .6, r * .86, s * .22); put(K.face, slab([[-.46, 0], [-.4, .16], [.44, .16], [.4, -.02]], .34), s * .46, h * .68, r * .76, s * (open ? .42 : .2)); for (let i = 0; i < 3; i++) put(K.slit, box(.36, .05, .2), s * .62, h * (.30 + i * .065), r * .66, s * .3) }
      put(K.face, tris([[-.16, h * .62, r * .9], [.16, h * .62, r * .9], [0, h * .34, r * 1.5], [-.16, h * .62, r * .9], [0, h * .34, r * 1.5], [-.26, h * .32, r * .8], [.16, h * .62, r * .9], [.26, h * .32, r * .8], [0, h * .34, r * 1.5], [-.26, h * .32, r * .8], [0, h * .34, r * 1.5], [.26, h * .32, r * .8]]), 0, 0, 0)
      put(K.slit, open ? slab([[-.34, .1], [.34, .1], [.24, -.32], [-.24, -.32]], .3) : box(.62, .09, .3), 0, h * .21, r * .62)
      for (let i = -2; i <= 2; i++) if (open) put(K.face, box(.09, .12, .1), i * .13, h * .21 + .06, r * .62 + .3)
      K.hat?.(b, 0, y + h * .96, -.35, r * .92, 'mason')
    },
    fist(b) { b.add(K.mason, L([[0, .3, .3], [1.5, .22, .22]], { flute: 0 }), 0, .75); b.add(K.trim, L([[0, .5, .46], [.12, .6, .55], [.7, .6, .55], [.85, .45, .42]], { flute: 0, e: 6 })); for (let i = -1; i < 2; i++) b.add(K.slit, box(.04, .5, .1), i * .27, .38, .54) }
  }
}
