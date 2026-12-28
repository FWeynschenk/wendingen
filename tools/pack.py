"""Packs printed plates into game assets: python3 tools/pack.py plates [tower ...]"""
import sys, json, math, base64
from pathlib import Path
import numpy as np
from PIL import Image
src, root = Path(sys.argv[1]), Path(__file__).parent.parent / 'assets'
PX, PITCH, WS = 76, math.radians(30), 1.5
R, N = 3.4, 8
RW = 4.55 * WS; W = 2 * RW * math.tan(math.pi / N); H = 6 * WS

def fit(im, k):  # scale down with the alpha taken into account
    im = im.convert('RGBa'); return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')

def pack(names, folder, out, scale=PX, plate=188, ay=1.0, pitch=math.radians(38)):
    cells = []
    for n in names:
        im = fit(Image.open(folder / f'{n}.png'), scale / plate); a = np.asarray(im)[..., 3]; ys, xs = np.where(a > 8)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        # the point on the ground under the figure, measured from the crop
        cells.append((n, im.crop((x0, y0, x1, y1)), im.width / 2 - x0, im.height / 2 + ay * math.cos(pitch) * scale - y0))
    cells.sort(key=lambda c: -c[1].height); WW = 2048; x = y = row = 0; at = {}
    for n, im, ox, oy in cells:
        if x + im.width + 2 > WW: x, y, row = 0, y + row + 2, 0
        at[n] = (x, y, im, ox, oy); x += im.width + 2; row = max(row, im.height)
    HH = (y + row + 3) // 4 * 4; sheet = Image.new('RGBA', (WW, HH)); meta = {}
    for n, (x, y, im, ox, oy) in at.items(): sheet.paste(im, (x, y)); meta[n] = [x, y, im.width, im.height, round(ox, 1), round(oy, 1)]
    sheet.save(out, quality=82, method=6, alpha_quality=80); return meta, HH

for k in sys.argv[2:] or [d.name for d in src.iterdir() if d.is_dir()]:
    s, d = src / k, root / k; d.mkdir(parents=True, exist_ok=True); m = json.loads((s / 'meta.json').read_text())
    im = Image.open(s / 'wall.png').convert('RGB'); im = im.resize((768, 1024), Image.LANCZOS); im.save(d / 'wall.webp', quality=84, method=6)
    fl = Image.open(s / 'floor.png').convert('RGBA'); fl.resize((1536, 1536), Image.LANCZOS).save(d / 'floor.webp', quality=84, method=6, alpha_quality=80)
    # relief: grid of points read back from the depth plate
    z = np.asarray(Image.open(s / 'depth.png')).astype(np.float32); dep = (z[..., 0] + z[..., 1] / 255) / 255 * 40
    gx, gy = 40, 56; h, w = dep.shape; c, sn = math.cos(PITCH), math.sin(PITCH); P = []
    med = np.median(dep)
    for j in range(gy + 1):
        for i in range(gx + 1):
            px, py = min(w - 1, i * w // gx), min(h - 1, (gy - j) * h // gy); q = dep[max(0, py - 1):py + 2, max(0, px - 1):px + 2]; t = float(np.median(q))
            if t < 6: t = float(med)
            t -= 15  # distance beyond the plate through the wall's middle
            X, V = (i / gx - .5) * W, (j / gy - .5) * H * c
            P.append([X, H / 2 + V * c - t * sn, -V * sn - t * c])
    P = np.array(P).reshape(gy + 1, gx + 1, 3); P[gy, :, 1] = P[0, :, 1] + H; P[gy, :, 2] = P[0, :, 2]; P[..., 2] = P[..., 2].clip(-1.6, 1.5)
    m['wall'] = base64.b64encode(np.round(P * 1000).astype('<i2').tobytes()).decode()
    en = [n for f in ('mason', 'twins', 'twin', 'bell', 'owl', 'skip', 'piks') for n in [f'{f}_{i}' for i in range(16)]]
    he = [f'hero-{f}_{i}' for f in ('idle', 'hit', 'hit2', 'hold', 'hurt', 'win') for i in range(16)]
    m['foes'], h1 = pack(en, s, d / 'foes.webp'); m['hero'], h2 = pack(he, s, d / 'hero.webp'); m['boss'], h3 = pack(['boss_0', 'bossopen_0', 'fist_0'], s, d / 'boss.webp', 120, 240, 1.4)
    m['sizes'] = {'foes': h1, 'hero': h2, 'boss': h3}; (d / 'data.js').write_text('export default ' + json.dumps(m, separators=(',', ':')))
    print(k, h1, h2, h3, {f.name: f.stat().st_size // 1024 for f in sorted(d.iterdir())})
