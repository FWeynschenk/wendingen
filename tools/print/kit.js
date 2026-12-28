// Shared geometry, texture and rendering tools for the five style samples.
import * as T from './three.module.min.js'
import { mergeGeometries } from './BufferGeometryUtils.js'
export { T }
export const N = 8, R = 3.4, RW = 4.55, W = 2 * RW * Math.tan(Math.PI / N), P = 6

export function rng(s) { return () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6d2b79f5 | 0) >>> 0) / 4294967296 }

export function tex(w, h, draw, sx, sy = sx * h / w, data) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / sx, 1 / sy); t.anisotropy = 8
  if (!data) t.colorSpace = T.SRGBColorSpace
  return t
}

// Collects geometry per material and merges it. UVs are box projected in world units.
export class Bag {
  constructor() { this.m = new Map() }
  add(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    g = g.index ? g.toNonIndexed() : g.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    if (!g.attributes.normal) g.computeVertexNormals()
    const sc = Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), sc))
    const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
      const n = b.clone().sub(a).cross(c.clone().sub(a)), X = Math.abs(n.x), Y = Math.abs(n.y), Z = Math.abs(n.z)
      ;[a, b, c].forEach((v, k) => {
        uv[(i + k) * 2] = X > Z * 1.3 && X > Y ? v.z : v.x
        uv[(i + k) * 2 + 1] = Y > X && Y > Z ? v.z : v.y
      })
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    if (!this.m.has(mat)) this.m.set(mat, [])
    this.m.get(mat).push(g)
    return this
  }
  build() {
    const o = new T.Group()
    for (const [m, gs] of this.m) {
      const e = new T.Mesh(mergeGeometries(gs), m)
      e.castShadow = !m.userData.noCast; e.receiveShadow = true; o.add(e)
    }
    return o
  }
}

export const box = (x, y, z) => new T.BoxGeometry(x, y, z)
export const ball = (r, d = 20) => new T.SphereGeometry(r, d, d * .7 | 0)
export const cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n)
export const flat = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('normal'); g.computeVertexNormals(); return g }
export const poly = pts => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return s }
export const slab = (pts, d, bevel = 0) => new T.ExtrudeGeometry(poly(pts), { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 })
export function hoop(outer, inner, d, bevel = 0) {
  const s = poly(outer); s.holes.push(new T.Path(inner.map(p => new T.Vector2(...p))))
  return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 })
}
export const inside = (pts, x, y) => {
  let c = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = pts[i], [d, e] = pts[j]
    if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c
  }
  return c
}
// Triangles from raw points, flat shaded
export function tris(list) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(list.flat(2), 3)); g.computeVertexNormals(); return g
}
// Relief surface z = f(x, y) with openings
export function surf(w, h, nx, ny, f, holes = []) {
  const g = new T.PlaneGeometry(w, h, nx, ny); g.translate(0, h / 2, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, f(p.getX(i), p.getY(i)))
  const ix = [], q = g.index.array
  for (let i = 0; i < q.length; i += 3) {
    const x = (p.getX(q[i]) + p.getX(q[i + 1]) + p.getX(q[i + 2])) / 3, y = (p.getY(q[i]) + p.getY(q[i + 1]) + p.getY(q[i + 2])) / 3
    if (!holes.some(o => inside(o, x, y))) ix.push(q[i], q[i + 1], q[i + 2])
  }
  g.setIndex(ix); g.computeVertexNormals(); return g
}
// Stacked cross sections [y, rx, rz, turn, dz]; e is the squareness of each section
export function loft(sec, { n = 40, e = 2, hard = false, rib = 0, ribs = 9, flute = 0, fl = .08 } = {}) {
  const v = [], ix = [], rows = []
  if (rib) {
    const top = sec[sec.length - 1][0], M = 72, at = y => { let k = 1; while (k < sec.length - 1 && sec[k][0] < y) k++; const a = sec[k - 1], b = sec[k], t = b[0] === a[0] ? 1 : (y - a[0]) / (b[0] - a[0]); return a.map((q, i) => q + (b[i] - q) * t) }
    for (let i = 0; i <= M; i++) { const y = top * i / M, s = at(y).slice(), k = 1 - rib * Math.pow(Math.abs(Math.cos(y * ribs * Math.PI)), 6); s[0] = y; s[1] *= k; s[2] *= k; rows.push(s) }
  } else rows.push(...sec)
  for (const [y, rx, rz, tw = 0, dz = 0] of rows) for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e) * (flute ? 1 - fl * Math.abs(Math.sin(a * flute / 2)) : 1)
    const x = c * k * rx, z = s * k * rz
    v.push(x * Math.cos(tw) - z * Math.sin(tw), y, x * Math.sin(tw) + z * Math.cos(tw) + dz)
  }
  const m = rows.length
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n) }
  const top = v.length / 3; v.push(0, rows[m - 1][0], rows[m - 1][4] || 0)
  for (let i = 0; i < n; i++) ix.push((m - 1) * n + i, top, (m - 1) * n + (i + 1) % n)
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix)
  if (hard) return flat(g)
  g.computeVertexNormals(); return g
}
export function rope(bag, mat, pts, r, turns, closed = false) {
  const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2] || 0)), closed), M = Math.max(40, turns * 14 | 0)
  const f = c.computeFrenetFrames(M, closed)
  for (let k = 0; k < 3; k++) {
    const q = []
    for (let i = 0; i <= M - (closed ? 1 : 0); i++) {
      const a = i / M * Math.round(turns) * 2 * Math.PI + k * 2 * Math.PI / 3, p = c.getPointAt(i / M)
      p.addScaledVector(f.normals[i], Math.cos(a) * r * .55).addScaledVector(f.binormals[i], Math.sin(a) * r * .55); q.push(p)
    }
    bag.add(mat, new T.TubeGeometry(new T.CatmullRomCurve3(q, closed), M * 2, r * .56, 7, closed))
  }
}
// Black drawn edges, as real geometry so they keep their weight at any size
export function edges(bag, mat, g, r, ...at) {
  const p = new T.EdgesGeometry(g, 12).attributes.position, a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0), out = new T.Group()
  const gs = []
  for (let i = 0; i < p.count; i += 2) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1)
    const l = a.distanceTo(b); if (l < .01) continue
    const c = cyl(r, r, l + r, 5); c.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())); const m = a.clone().add(b).multiplyScalar(.5); c.translate(m.x, m.y, m.z); gs.push(c)
  }
  if (gs.length) bag.add(mat, mergeGeometries(gs), ...at)
}

