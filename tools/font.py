"""Cuts the block lettering: every letter is a solid block with slits, after the covers of Wendingen magazine."""
from pathlib import Path
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
from shapely.geometry.polygon import orient
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
S = .72  # slit width; letters are 10 high
def V(x, a, b): return [x - S / 2, a, x + S / 2, b]
def H(y, a, b): return [a, y - S / 2, b, y + S / 2]
G = {  # width, cuts (y down), corners cut off as (tl, tr, br, bl)
 'A': (9.4, [V(4.7, 6.3, 10), H(3.4, 3.2, 6.2)], (2.4, 2.4, 0, 0)), 'B': (9.2, [H(3.2, 3.2, 6.4), H(6.7, 3.2, 6.4), [8.5, 4.6, 9.2, 5.3]], (0, 1, 1, 0)),
 'C': (9, [H(5, 3.4, 9)], (2, 0, 0, 2)), 'D': (9.4, [V(4.6, 2.7, 7.3)], (0, 2.8, 2.8, 0)), 'E': (8.8, [H(3.3, 3.3, 9), H(6.7, 3.3, 9)], (0,) * 4), 'F': (8.6, [H(3.3, 3.3, 9), [3.8, 6.5, 9, 10]], (0,) * 4),
 'G': (9.4, [H(3.4, 3.6, 9.4), V(3.96, 3.2, 6.8), H(6.6, 3.7, 6.4)], (2, 0, 0, 2)), 'H': (9.4, [V(4.7, 0, 3.9), V(4.7, 6.1, 10)], (0,) * 4), 'I': (3.5, [], (0,) * 4), 'J': (7.6, [[0, 0, 3.9, 6]], (0, 0, 2, 2)),
 'K': (9.4, [V(4.4, 0, 3.8), V(4.4, 6.2, 10), [8, 4.4, 9.4, 5.6]], (0,) * 4), 'L': (8, [[3.9, 0, 8, 6.3]], (0,) * 4), 'M': (11.6, [V(3.9, 3, 10), V(7.7, 3, 10)], (0,) * 4), 'N': (9.6, [V(3.3, 3, 10), V(6.3, 0, 7)], (0,) * 4),
 'O': (9.4, [V(4.7, 2.8, 7.2)], (2.4,) * 4), 'P': (9, [H(3.3, 3.2, 6.3), [3.9, 6.6, 9, 10]], (0, 1.4, 0, 0)), 'Q': (9.4, [V(4.7, 2.8, 6), V(6.6, 7.4, 10)], (2.4, 2.4, 0, 2.4)), 'R': (9.4, [H(3.2, 3.2, 6.4), V(4.7, 6.3, 10), [8.7, 4.7, 9.4, 5.4]], (0, 1.2, 0, 0)),
 'S': (9, [H(3.3, 3.4, 9), H(6.7, 0, 5.6)], (1.6, 0, 1.6, 0)), 'T': (9, [[0, 3.6, 2.7, 10], [6.3, 3.6, 9, 10]], (0,) * 4), 'U': (9.4, [V(4.7, 0, 6.8)], (0, 0, 2, 2)), 'V': (9.4, [V(4.7, 0, 6)], (0, 0, 4, 4)), 'W': (11.6, [V(3.9, 0, 7), V(7.7, 0, 7)], (0, 0, 1.6, 1.6)),
 'X': (9.4, [V(4.7, 0, 3.4), V(4.7, 6.6, 10), H(5, 0, 2.4), H(5, 7, 9.4)], (0,) * 4), 'Y': (9.4, [V(4.7, 0, 4), [0, 6.2, 2.9, 10], [6.5, 6.2, 9.4, 10]], (0,) * 4), 'Z': (9, [H(3.3, 0, 5.6), H(6.7, 3.4, 9)], (0,) * 4),
 '0': (9, [V(4.5, 2.8, 7.2)], (2.4,) * 4), '1': (5.4, [[0, 3, 1.8, 10]], (1.8, 0, 0, 0)), '2': (8.8, [H(3.3, 0, 5.4), H(6.7, 3.4, 9)], (0, 1.8, 0, 0)), '3': (8.8, [H(3.3, 0, 5.4), H(6.7, 0, 5.4), [8.1, 4.6, 8.8, 5.4]], (0, 1, 1, 0)), '4': (9, [V(4.5, 0, 3.9), [0, 6.6, 5, 10]], (0,) * 4),
 '5': (8.8, [H(3.3, 3.4, 9), H(6.7, 0, 5.4)], (0, 0, 1.8, 0)), '6': (9, [H(3.3, 3.4, 9), H(6.7, 3.2, 6)], (1.8, 0, 1.4, 1.4)), '7': (8.6, [[0, 3.5, 4.2, 10]], (0,) * 4), '8': (9, [H(3.2, 3, 6), H(6.7, 3, 6), [0, 4.6, .7, 5.4], [8.3, 4.6, 9, 5.4]], (1, 1, 1, 1)), '9': (9, [H(3.3, 3, 5.8), H(6.7, 0, 5.6)], (1.4, 1.4, 1.8, 0)),
}
EX = {'.': (3, [box(0, 7, 3, 10)]), ',': (3, [box(0, 7, 3, 10), Polygon([(0, 10), (3, 10), (0, 12.4)])]), "'": (2.6, [box(0, 0, 2.6, 3.4)]), '’': (2.6, [box(0, 0, 2.6, 3.4)]), '-': (5, [box(0, 3.8, 5, 6.2)]), '!': (3.2, [box(0, 0, 3.2, 6.3), box(0, 7.1, 3.2, 10)]), ':': (3, [box(0, 1.4, 3, 4.2), box(0, 6.6, 3, 9.4)]),
      '/': (6, [Polygon([(3.4, 0), (6, 0), (2.6, 10), (0, 10)])]), '%': (10, [box(0, 0, 4, 4), box(6, 6, 10, 10), Polygon([(6.4, 0), (9, 0), (3.6, 10), (1, 10)])]), '×': (7, [Polygon([(0, 3), (1.6, 1.6), (3.5, 3.6), (5.4, 1.6), (7, 3), (5, 5), (7, 7), (5.4, 8.4), (3.5, 6.4), (1.6, 8.4), (0, 7), (2, 5)])]), '+': (7, [box(2.3, 1.5, 4.7, 8.5), box(0, 3.8, 7, 6.2)]), '?': (8.8, [box(0, 0, 8.8, 6.3).difference(box(0, 2.9, 4.6, 6.4)), box(3.2, 7.1, 6.4, 10)])}
K = 70; glyphs = {}; adv = {}
def shape(w, cuts, cor):
    a, b, c, d = cor; p = Polygon([q for q in [(a, 0), (w - b, 0), (w, b), (w, 10 - c), (w - c, 10), (d, 10), (0, 10 - d), (0, a)]]).buffer(0)
    return p.difference(unary_union([box(*q) for q in cuts])) if cuts else p
def draw(g):
    pen = TTGlyphPen(None)
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        p = orient(p, 1)  # y is flipped below, so this comes out clockwise as TrueType wants
        for ring in [p.exterior, *p.interiors]:
            pts = [(round(x * K), round((10 - y) * K)) for x, y in list(ring.coords)[:-1]]; pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
    return pen.glyph()
cmap = {32: 'space'}; order = ['.notdef', 'space']; e = TTGlyphPen(None).glyph(); glyphs = {'.notdef': e, 'space': e}; adv = {'.notdef': (500, 0), 'space': (330, 0)}
for ch, d in [*G.items(), *EX.items()]:
    n = f'u{ord(ch):04x}'; w = d[0]; glyphs[n] = draw(shape(*d) if len(d) == 3 else unary_union(d[1])); order.append(n); adv[n] = (round((w + .85) * K), 0); cmap[ord(ch)] = n
    if ch.isalpha(): cmap[ord(ch.lower())] = n
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(adv); fb.setupHorizontalHeader(ascent=760, descent=-140); fb.setupNameTable({'familyName': 'Wendingen Block', 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=760, sTypoDescender=-140, usWinAscent=880, usWinDescent=180, sCapHeight=700); fb.setupPost()
fb.font.flavor = 'woff2'; out = Path(__file__).parent.parent / 'tools' / 'block.woff2'; fb.save(out); print('paste into style.css as a data url:', out)
