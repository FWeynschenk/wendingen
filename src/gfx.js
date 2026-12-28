// Moves finished prints around: one instanced draw for the walls, one batch for everything else, no lights,
// no shadows and no post-processing. The prints themselves are made ahead of time by tools/plates.cjs.
export const RW = 6.825, WALLW = 2 * RW * Math.tan(Math.PI / 8), STOREY = 9, PPU = 76, BPPU = 120, FLOOR = RW + .4
const WV = `#version 300 es
in vec3 p;in vec2 t;in vec4 i;uniform mat4 vp;uniform vec3 eye;out vec2 uv;out float sh;
void main(){float c=cos(i.x),s=sin(i.x);vec3 q=vec3(p.x*c-(p.z-${RW.toFixed(3)})*s,p.y+i.y,p.x*s+(p.z-${RW.toFixed(3)})*c);uv=t;sh=i.z*(1.-smoothstep(2.2,-7.,q.y))*(1.-.55*smoothstep(6.,13.,q.y));gl_Position=vp*vec4(q,1.);}`
const WF = `#version 300 es
precision mediump float;in vec2 uv;in float sh;uniform sampler2D s;uniform vec3 ink,tint;uniform vec2 fx;out vec4 o;
void main(){vec3 c=texture(s,uv).rgb;float lit=smoothstep(.35,.75,min(c.r,c.g));c=mix(ink,c,clamp(sh+lit*fx.x,0.,1.));float g=step(.42,dot(c,vec3(.3,.6,.1)));o=vec4(mix(c,mix(ink,tint,g),fx.y),1.);}`
const BV = `#version 300 es
in vec3 p;in vec2 t;in vec4 c;in float f;out vec2 uv;out vec4 col;out float fl;void main(){uv=t;col=c;fl=f;gl_Position=vec4(p.xy,0.,p.z);}`
const BF = `#version 300 es
precision mediump float;in vec2 uv;in vec4 col;in float fl;uniform sampler2D s;out vec4 o;void main(){vec4 c=texture(s,uv)*vec4(col.rgb*col.a,col.a);o=vec4(mix(c.rgb,vec3(1.,.96,.86)*c.a,fl),c.a);}`
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255] }
export const rgba = (h, a = 1) => { const [r, g, b] = hex(h); return (Math.round(a * 255) << 24 | b << 16 | g << 8 | r) >>> 0 }
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error('could not load ' + u)); i.src = u })
const cache = new Map()
export const loadPlates = k => { if (!cache.has(k)) { const base = new URL(`../assets/${k}/`, import.meta.url), p = Promise.all([import(`../assets/${k}/data.js`), ...['wall', 'floor', 'foes', 'hero', 'boss'].map(n => img(new URL(n + '.webp', base).href))]).then(([d, wall, floor, foes, hero, boss]) => ({ ...d.default, img: { wall, floor, foes, hero, boss } })); p.catch(() => cache.delete(k)); cache.set(k, p) } return cache.get(k) }

export class Gfx {
  constructor(canvas) {
    this.c = canvas; const g = this.g = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, powerPreference: 'high-performance', desynchronized: false }); if (!g) throw new Error('This game needs WebGL 2')
    this.tex = {}; this.shift = 0; this.scale = 1; this.cap = 2; this.ms = 16; this.slow = 0; this.fast = 0
    this.F = new Float32Array(7 * 6 * 1400); this.U = new Uint32Array(this.F.buffer); this.vp = new Float32Array(16); this.inst = new Float32Array(4 * 40); this.init()
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.tex = {}; this.init(); if (this.pl) this.use(this.pl); if (this.uiCanvas) this.ui(this.uiCanvas) })
  }
  init() {
    const g = this.g, sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(x)); return x }
    const pr = (v, f, at) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); at.forEach((a, i) => g.bindAttribLocation(p, i, a)); g.linkProgram(p); const u = {}; for (const n of ['vp', 's', 'ink', 'tint', 'fx']) u[n] = g.getUniformLocation(p, n); return { p, u } }
    this.wp = pr(WV, WF, ['p', 't', 'i']); this.bp = pr(BV, BF, ['p', 't', 'c', 'f'])
    this.wb = g.createBuffer(); this.wi = g.createBuffer(); this.ib = g.createBuffer(); this.wa = g.createVertexArray()
    this.bb = g.createBuffer(); this.ba = g.createVertexArray(); g.bindVertexArray(this.ba); g.bindBuffer(g.ARRAY_BUFFER, this.bb); g.bufferData(g.ARRAY_BUFFER, this.F.byteLength, g.DYNAMIC_DRAW)
    for (const [i, n, t, o, z] of [[0, 3, g.FLOAT, 0], [1, 2, g.FLOAT, 12], [2, 4, g.UNSIGNED_BYTE, 20, true], [3, 1, g.FLOAT, 24]]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, t, !!z, 28, o) } g.bindVertexArray(null)
  }
  texture(k, src, mip = true) { const g = this.g; if (this.tex[k]) g.deleteTexture(this.tex[k]); const t = this.tex[k] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); if (mip) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE); t.w = src.width; t.h = src.height }
  use(pl) {
    this.pl = pl; const g = this.g; for (const k in pl.img) this.texture(k, pl.img[k]); this.ink = hex(pl.black).map(v => v / 255); this.tint = hex(pl.lane).map(v => v / 255)
    const q = new Int16Array(Uint8Array.from(atob(pl.wall), c => c.charCodeAt(0)).buffer), GX = 40, GY = 56, st = 2, V = [], I = [], nx = GX / st + 1
    for (let j = 0; j <= GY; j += st) for (let i = 0; i <= GX; i += st) { const o = (j * (GX + 1) + i) * 3; V.push(q[o] / 1000, q[o + 1] / 1000, q[o + 2] / 1000, i / GX, 1 - j / GY) }
    for (let j = 0; j < GY / st; j++) for (let i = 0; i < GX / st; i++) { const a = j * nx + i; I.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx) }
    this.count = I.length; g.bindVertexArray(this.wa); g.bindBuffer(g.ARRAY_BUFFER, this.wb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(V), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 20, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 2, g.FLOAT, false, 20, 12)
    g.bindBuffer(g.ARRAY_BUFFER, this.wi); g.bufferData(g.ARRAY_BUFFER, this.inst.byteLength, g.DYNAMIC_DRAW); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.FLOAT, false, 16, 0); g.vertexAttribDivisor(2, 1); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), g.STATIC_DRAW); g.bindVertexArray(null)
  }
  ui(c) { this.uiCanvas = c; this.texture('ui', c) }
  size(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; const s = Math.min(dpr, this.cap) * this.scale, W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H } this.asp = w / h }
  // Fewer pixels when the phone falls behind, more when it has room. If fewer pixels do not help, the frame rate is
  // capped by the phone (battery saver), and the picture goes back to full sharpness
  adapt(ms) { if (ms > 100) return; this.ms += (ms - this.ms) * .06; if (this.ms > 19.5) { this.fast = 0; if (++this.slow > 45 && !this.capped) { if (this.lows > 1 && this.ms > this.first * .9) { this.capped = true; this.scale = 1 } else if (this.scale > .5) { this.first ??= this.ms; this.lows = (this.lows || 0) + 1; this.scale = Math.max(.5, this.scale - .12); this.tried = this.scale } this.slow = 0; this.ms = 16.7; this.size(this.w, this.h, this.dpr) } } else { this.slow = Math.max(0, this.slow - 1); if (this.ms < 17.2 && !this.tried && this.scale < 1 && ++this.fast > 600) { this.scale = Math.min(1, this.scale + .12); this.fast = 0; this.size(this.w, this.h, this.dpr) } } }
  camera(ex, ey, ez, tx, ty, tz, fov, roll = 0) {
    let fx = tx - ex, fy = ty - ey, fz = tz - ez, l = 1 / Math.hypot(fx, fy, fz); fx *= l; fy *= l; fz *= l; let rx = -fz, rz = fx; l = 1 / Math.hypot(rx, rz); rx *= l; rz *= l; let ry = 0, ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx
    if (roll) { const c = Math.cos(roll), s = Math.sin(roll), a = [rx, ry, rz]; rx = rx * c + ux * s; ry = ry * c + uy * s; rz = rz * c + uz * s; ux = ux * c - a[0] * s; uy = uy * c - a[1] * s; uz = uz * c - a[2] * s }
    const f = 1 / Math.tan(fov / 2), n = 1, F = 60, A = f / this.asp, z1 = (F + n) / (n - F), z2 = 2 * F * n / (n - F), v = this.vp
    v[0] = rx * A; v[4] = ry * A; v[8] = rz * A; v[12] = -(rx * ex + ry * ey + rz * ez) * A; v[1] = ux * f; v[5] = uy * f; v[9] = uz * f; v[13] = -(ux * ex + uy * ey + uz * ez) * f
    v[2] = -fx * z1; v[6] = -fy * z1; v[10] = -fz * z1; v[14] = (fx * ex + fy * ey + fz * ez) * z1 + z2; v[3] = fx; v[7] = fy; v[11] = fz; v[15] = -(fx * ex + fy * ey + fz * ez); if (this.shift) for (let i = 0; i < 16; i += 4) v[i] += v[i + 3] * this.shift; this.R = [rx, ry, rz]; this.Up = [ux, uy, uz]
  }
  begin() { this.n = 0; this.seg = []; this.cur = null }
  // walls: turn (radians), climb (world units), pulse 0..1, flash 0..1
  walls(turn, climb, pulse, flash) {
    const g = this.g, I = this.inst; let n = 0; const y0 = -(((climb % STOREY) + STOREY) % STOREY)
    for (let i = 0; i < 8; i++) { let a = (i * Math.PI / 4 + turn) % (Math.PI * 2); if (a < -Math.PI) a += Math.PI * 2; if (a > Math.PI) a -= Math.PI * 2; const b = Math.abs(a); if (b > 2.2) continue; const sink = b > 1.75 ? (b - 1.75) / .45 : 0, sh = 1 - b * .3; for (let j = -1; j < 3; j++) { I[n * 4] = a; I[n * 4 + 1] = y0 + j * STOREY - sink * sink * 14; I[n * 4 + 2] = sh * (1 - sink * .6); I[n * 4 + 3] = 0; n++ } }
    g.viewport(0, 0, this.c.width, this.c.height); g.clearColor(...this.ink, 1); g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
    g.useProgram(this.wp.p); g.uniformMatrix4fv(this.wp.u.vp, false, this.vp); g.uniform3f(this.wp.u.ink, ...this.ink); g.uniform3f(this.wp.u.tint, ...this.tint); g.uniform2f(this.wp.u.fx, pulse, flash); g.uniform1i(this.wp.u.s, 0); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex.wall)
    g.bindVertexArray(this.wa); g.bindBuffer(g.ARRAY_BUFFER, this.wi); g.bufferSubData(g.ARRAY_BUFFER, 0, I, 0, n * 4); g.drawElementsInstanced(g.TRIANGLES, this.count, g.UNSIGNED_SHORT, 0, n)
  }
  tx(k) { if (this.cur !== k) { this.cur = k; this.seg.push([k, this.n]) } }
  v(x, y, w, u, t, c, f) { if (this.n >= 8390) return; const o = this.n++ * 7, F = this.F; F[o] = x; F[o + 1] = y; F[o + 2] = w; F[o + 3] = u; F[o + 4] = t; this.U[o + 5] = c; F[o + 6] = f }
  p3(x, y, z, u, t, c, f) { const v = this.vp; this.v(v[0] * x + v[4] * y + v[8] * z + v[12], v[1] * x + v[5] * y + v[9] * z + v[13], v[3] * x + v[7] * y + v[11] * z + v[15], u, t, c, f) }
  // world quad from four corners [x,y,z], solid or with a texture box
  quad(k, a, b, c, d, u0, t0, u1, t1, col, f = 0) { this.tx(k); this.p3(...a, u0, t0, col, f); this.p3(...b, u1, t0, col, f); this.p3(...c, u1, t1, col, f); this.p3(...a, u0, t0, col, f); this.p3(...c, u1, t1, col, f); this.p3(...d, u0, t1, col, f) }
  solid(a, b, c, d, col) { const w = 2 / this.tex.ui.w; this.quad('ui', a, b, c, d, w, w, w, w, col) }
  tri(a, b, c, col) { this.tx('ui'); const w = 2 / this.tex.ui.w; this.p3(...a, w, w, col, 0); this.p3(...b, w, w, col, 0); this.p3(...c, w, w, col, 0) }
  // a printed figure standing at x, y, z. cut: [side, slant] keeps only the part above (1) or below (-1) a line at half height
  sprite(sheet, m, x, y, z, { s = 1, rot = 0, col = 0xffffffff, f = 0, sx = 1, cut = 0, slant = .25, ppu = PPU } = {}) {
    const t = this.tex[sheet], [X, Y, W, H, ox, oy] = m, k = s / ppu, R = this.R, U = this.Up, c = Math.cos(rot), q = Math.sin(rot); this.tx(sheet)
    const P = (px, py) => { let a = (px - ox) * k * sx, b = (oy - py) * k; if (rot) { const cy = (oy - H / 2) * k, a2 = a * c - (b - cy) * q; b = a * q + (b - cy) * c + cy; a = a2 } this.p3(x + R[0] * a + U[0] * b, y + R[1] * a + U[1] * b, z + R[2] * a + U[2] * b, (X + px) / t.w, (Y + py) / t.h, col, f) }
    let l0 = 0, r0 = 0, l1 = H, r1 = H; if (cut > 0) { l1 = H * (.5 - slant); r1 = H * (.5 + slant) } else if (cut < 0) { l0 = H * (.5 - slant); r0 = H * (.5 + slant) }
    P(0, l0); P(W, r0); P(W, r1); P(0, l0); P(W, r1); P(0, l1)
  }
  // screen space: 400 units high, origin in the middle, y down
  s2(x, y, u, t, c, f = 0) { this.v(x / (200 * this.asp), -y / 200, 1, u, t, c, f) }
  poly2(pts, col) { this.tx('ui'); const w = 2 / this.tex.ui.w; for (let i = 1; i < pts.length - 1; i++) { this.s2(...pts[0], w, w, col); this.s2(...pts[i], w, w, col); this.s2(...pts[i + 1], w, w, col) } }
  icon(m, x, y, s, col = 0xffffffff, rot = 0, f = 0) { const t = this.tex.ui, c = Math.cos(rot), q = Math.sin(rot); this.tx('ui'); const P = (a, b) => { const px = (a - .5) * m[2] * s, py = (b - .5) * m[3] * s; this.s2(x + px * c - py * q, y + px * q + py * c, (m[0] + a * m[2]) / t.w, (m[1] + b * m[3]) / t.h, col, f) }; P(0, 0); P(1, 0); P(1, 1); P(0, 0); P(1, 1); P(0, 1) }
  end() {
    const g = this.g; if (!this.n) return; g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(this.bp.p); g.uniform1i(this.bp.u.s, 0); g.bindVertexArray(this.ba); g.bindBuffer(g.ARRAY_BUFFER, this.bb); g.bufferData(g.ARRAY_BUFFER, this.F.byteLength, g.DYNAMIC_DRAW); g.bufferSubData(g.ARRAY_BUFFER, 0, this.F, 0, this.n * 7)
    this.seg.forEach(([k, from], i) => { const to = this.seg[i + 1]?.[1] ?? this.n; if (to > from) { g.bindTexture(g.TEXTURE_2D, this.tex[k]); g.drawArrays(g.TRIANGLES, from, to - from) } }); g.bindVertexArray(null); this.draws = this.seg.length + 1
  }
}
