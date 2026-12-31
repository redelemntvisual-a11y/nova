#!/usr/bin/env python3
"""Rótulo y emblema del menú: letras de Cinzel Decorative (licencia OFL) recompuestas, con remates largos y bordes comidos por la sal, y una calavera
coronada de coral con dos sables y dos brazos del kraken. Escribe los dibujos dentro de index.html, entre las marcas <!--rotulo--> y <!--/rotulo-->.
  python3 rotulo.py CinzelDecorative-900.woff2 ../index.html      (pide fonttools, brotli y shapely)"""
import sys, math, random, re
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon, Point, LineString, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity as af

def curva(ps, n=10):
    r = []
    for i in range(1, n + 1):
        t = i / n; q = list(ps)
        while len(q) > 1: q = [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b in zip(q, q[1:])]
        r.append(q[0])
    return r
def glifo(F, c):
    gs = F.getGlyphSet(); p = DecomposingRecordingPen(gs); g = gs[F.getBestCmap()[ord(c)]]; g.draw(p); L, a = [], []
    for op, v in p.value:
        if op == 'moveTo': a = [v[0]]
        elif op == 'lineTo': a.append(v[0])
        elif op == 'curveTo': a += curva([a[-1], *v])
        elif op == 'qCurveTo':
            v = list(v)
            while len(v) > 2: m = ((v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2); a += curva([a[-1], v[0], m], 6); v = v[1:]
            a += curva([a[-1], *v], 6)
        elif op in ('closePath', 'endPath') and len(a) > 2: L.append(Polygon(a).buffer(0))
    L.sort(key=lambda q: -q.area); s = L[0]
    for q in L[1:]: s = s.difference(q) if s.contains(q.representative_point()) else s.union(q)
    return s, g.width
def ruido(sem):
    R = random.Random(sem); W = [(R.uniform(.02, .16) * k, R.uniform(0, 6.3), R.uniform(0, 6.3), 1 / k) for k in (1, 1, 2, 2, 4)]
    return lambda x, y: sum(a * math.sin(x * f * math.cos(d) + y * f * math.sin(d) + e) for f, d, e, a in W)
def gasta(g, sem, amp=1., mordidas=.02, r=(3, 9), paso=5):
    """bordes a golpes de gubia: el contorno tiembla y faltan esquirlas"""
    R = random.Random(sem); f, h = ruido(sem), ruido(sem + 1); out, chips = [], []
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        def an(l):
            n = max(8, int(l.length / paso)); q = []
            for i in range(n):
                a = l.interpolate(i / n, normalized=True); q.append((a.x + f(a.x, a.y) * amp, a.y + h(a.x, a.y) * amp))
                if R.random() < mordidas:
                    k = R.uniform(*r); c = R.uniform(0, 6.3); chips.append(Polygon([(a.x + math.cos(c + j * 1.05) * k * R.uniform(.45, 1.2), a.y + math.sin(c + j * 1.05) * k * R.uniform(.45, 1.2)) for j in range(6)]).buffer(0))
            return q
        out.append(Polygon(an(p.exterior), [an(i) for i in p.interiors if Polygon(i).area > 30]).buffer(0))
    return unary_union(out).difference(unary_union(chips)) if chips else unary_union(out)
def traza(g, k=1, dx=0, dy=0, sim=.35):
    g = g.simplify(sim); s = ''
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        if p.area < 12: continue
        for l in [p.exterior, *p.interiors]: s += 'M' + 'L'.join(f'{round(x * k + dx, 1):g} {round(y * k + dy, 1):g}' for x, y in list(l.coords)[:-1]) + 'Z'
    return s
def pluma(ps, an, n=40):
    """trazo de grosor variable sobre una curva suave que pasa por los puntos"""
    P = [ps[0], *ps, ps[-1]]; q = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for j in range(n):
            t = j / n; q.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    q.append(ps[-1]); m = len(q) - 1; o = []
    for i, p in enumerate(q):
        u = i / m * (len(an) - 1); j = min(int(u), len(an) - 2); o.append(Point(p).buffer(max(.3, (an[j] + (an[j + 1] - an[j]) * (u - j)) / 2), 8))
    return unary_union([a.union(b).convex_hull for a, b in zip(o, o[1:])])

def rotulo(f):
    F = TTFont(f); D, wD = glifo(F, 'D'); alto = glifo(F, 'i')[0].bounds[3]
    P = []; x = 0
    def pon(c, e, x, y=0):
        g, w = glifo(F, c); g = af.scale(g, e, e, origin=(0, 0)); return af.translate(g, x - g.bounds[0], y), g
    # la D manda; las demás, más bajas y colgadas a media altura, como en un cartel de taberna
    E = 1.62; e = 1.; y0 = 120; d, _ = pon('D', E, 0); P.append(d); 
    x = d.bounds[2] + 14
    for c, k, sep in (('e', 1, 12), ('R', 1, -212), ('i', 1, 14), ('v', 1, -34), ('A', 1, 0)):
        g, _ = pon(c, e * k, x, y0); P.append(g); x = g.bounds[2] + sep
    return P
def emblema():
    esp = lambda g: af.scale(g, -1, 1, origin=(0, 0)); par = lambda g: unary_union([g, esp(g)]); blando = lambda P, r: Polygon(P).buffer(-r).buffer(2 * r, 16).buffer(-r, 16)
    # --- calavera (centrada en 0,0; y hacia abajo) ---
    med = [(0, -112), (26, -110), (50, -98), (67, -76), (73, -48), (70, -24), (63, -8), (66, 6), (69, 20), (60, 33), (47, 37), (41, 45), (39, 60), (0, 63)]
    craneo = blando(med + [(-x, y) for x, y in med[::-1]], 6)
    ojo = Polygon([(17, -3), (24, -17), (40, -20), (51, -9), (48, 7), (35, 14), (22, 10)]).buffer(-5).buffer(8, 16); nariz = Polygon([(1.5, 12), (10, 32), (6, 36), (1.5, 32)]).buffer(1.6)
    s = craneo.difference(par(unary_union([ojo, nariz])))
    s = s.difference(par(pluma([(66, 25), (52, 28), (40, 40)], [1, 4, 2], 12))).difference(par(pluma([(63, -34), (57, -24), (60, -12)], [.6, 3.4, .6], 12)))
    s = s.difference(unary_union([pluma([(x, 47), (x * 1.03, 66)], [1.6, 4], 6) for x in (-29, -20, -10, 0, 10, 20, 29)])).difference(pluma([(12, -60), (19, -46), (13, -38), (22, -26), (19, -17)], [4, 3, 3.4, 2, .6], 10))
    mand = blando([(-49, 46), (-42, 54), (-37, 72), (37, 72), (42, 54), (49, 46), (52, 62), (45, 88), (28, 104), (10, 109), (-10, 109), (-28, 104), (-45, 88), (-52, 62)], 3)
    mand = mand.difference(s.buffer(3.4)).difference(unary_union([pluma([(x, 70), (x * .97, 83)], [4, 1.4], 6) for x in (-25, -15, -5, 5, 15, 25)])).difference(par(pluma([(12, 97), (22, 92), (30, 84)], [.6, 2.6, .6], 10)))
    # --- corona de coral, la de la marea ---
    aro = Polygon(curva([(-80, -66), (-40, -92), (40, -92), (80, -66)], 24) + curva([(76, -44), (38, -68), (-38, -68), (-76, -44)], 24)[::1]).buffer(1.5); aro = Polygon([(-80, -66)] + curva([(-80, -66), (-40, -92), (40, -92), (80, -66)], 24) + [(76, -44)] + curva([(76, -44), (38, -68), (-38, -68), (-76, -44)], 24)).buffer(1.5); cor = [aro]
    for x, y, a, l in ((0, -84, 0, 72), (27, -82, 12, 54), (52, -76, 27, 50), (72, -66, 44, 36)):
        c, n = math.cos(math.radians(a)), math.sin(math.radians(a))
        for m in ((1,) if x == 0 else (1, -1)):
            q = lambda u, v: (m * (x + u * c + v * n), y + u * n - v * c); cor.append(pluma([q(0, -4), q(2.5, l * .5), q(-1, l)], [13, 10, 7.5], 12))
            for h, d in ((.32, 1), (.45, -1), (.68, 1)): cor.append(pluma([q(0, l * h), q(d * l * .19, l * (h + .07)), q(d * l * .25, l * (h + .26))], [8, 7, 6.6], 8))
    cor = unary_union(cor); g0 = lambda x, y, r: Polygon([(x, y - r * 1.25), (x + r, y), (x, y + r * 1.25), (x - r, y)]).buffer(.8); gem = [g0(0, -75.5, 7), *[g0(m * x, y, r) for m in (1, -1) for x, y, r in ((24, -73.5, 4.6), (45, -68, 4.6), (63, -60, 3.8))]]; cor = cor.difference(unary_union(gem)).union(unary_union([af.scale(g, .45, .45) for g in gem]))
    s = s.difference(aro.buffer(4)).difference(Polygon([(-90, -150), (90, -150), (90, -70), (40, -84), (-40, -84), (-90, -70)]))
    # --- sables cruzados detrás: hoja ancha y curva, de abordaje ---
    lomo = curva([(-116, 122), (-30, 62), (70, -40), (146, -166)], 40); corte = curva([(146, -166), (112, -58), (0, 72), (-100, 136)], 40); hoja = Polygon([(-116, 122)] + lomo + corte).buffer(.6)
    canal = pluma([(-88, 112), (-10, 52), (66, -28), (112, -104)], [2.2, 3.2, 3, .6], 24); cazo = pluma([(-130, 96), (-112, 108), (-98, 126), (-90, 148)], [7, 11, 11, 7], 14); arco = pluma([(-94, 144), (-112, 172), (-146, 178), (-164, 166)], [7, 9, 8, 6], 14); puno = pluma([(-112, 126), (-134, 142), (-158, 160)], [11, 16, 12], 12); pomo = Point(-164, 166).buffer(10)
    sab = unary_union([hoja.difference(canal), cazo, arco, pomo]).union(puno.difference(cazo.buffer(2.5)).difference(unary_union([LineString([(-124 - i * 8, 126 + i * 6), (-120 - i * 8, 146 + i * 6)]).buffer(1.5) for i in range(1, 4)])))
    # --- brazos del kraken: asoman por detrás de la calavera, entre los sables ---
    cen = [(50, 26), (92, 48), (136, 40), (166, 4), (168, -40), (142, -62), (118, -46), (124, -24), (140, -30)]; br = pluma(cen, [40, 38, 32, 26, 20, 15, 11, 7, 2], 26)
    vent = [Point(x, y).buffer(r).difference(Point(x, y).buffer(r * .45)) for x, y, r in ((84, 34, 5.6), (105, 36, 5.4), (125, 31, 5), (141, 19, 4.6), (152, 3, 4.1), (157, -14, 3.6), (157, -30, 3), (150, -43, 2.4))]; br = br.difference(unary_union(vent)).difference(pluma([(78, 58), (112, 60), (146, 44), (172, 12)], [.6, 2.4, 2.4, .6], 20))
    cab = unary_union([s, mand, cor]); hueco = unary_union([craneo.difference(Polygon([(-90, -150), (90, -150), (90, -84), (-90, -84)])), mand, Polygon([(-45, 50), (45, 50), (45, 88), (-45, 88)]), cor]).buffer(6)
    s2 = esp(sab); s1 = sab.difference(esp(unary_union([hoja, cazo])).buffer(5)); sables = unary_union([s1, s2]).difference(hueco)
    brs = par(br).difference(hueco).difference(par(unary_union([hoja, cazo, arco, puno])).buffer(5))
    brs = unary_union([g for g in brs.geoms if g.area > 150])
    return cab, sables, brs

if __name__ == '__main__':
    P = rotulo(sys.argv[1]); P = [gasta(g, 11 + i * 7, 2.6, .05, (5, 17), 9) for i, g in enumerate(P)]; T = unary_union(P)
    b = T.bounds; m = 10; k = 1000 / (b[2] - b[0]); w, h = 1000 + 2 * m, (b[3] - b[1]) * k + 2 * m
    T = af.scale(T, k, -k, origin=(0, 0)); b = T.bounds; T = af.translate(T, m - b[0], m - b[1])
    cab, sab, br = emblema(); cab = gasta(cab, 5, .5, .012, (1.5, 4), 3); sab = gasta(sab, 9, .5, .02, (1.5, 4.5), 3); br = gasta(br, 13, .5, .012, (1.5, 4), 3)
    b = unary_union([cab, sab, br]).bounds; ew, eh = b[2] - b[0] + 8, b[3] - b[1] + 8; ex, ey = 4 - b[0], 4 - b[1]
    svg = f'''<!--rotulo--><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="oroR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc"/><stop offset=".5" stop-color="#f6d99a"/><stop offset="1" stop-color="#d9974a"/></linearGradient></defs>
<symbol id="rotulo" viewBox="0 0 {w:.0f} {h:.0f}"><path d="{traza(T)}"/></symbol>
<symbol id="emblema" viewBox="0 0 {ew:.0f} {eh:.0f}"><path d="{traza(br, 1, ex, ey, .18)}"/><path d="{traza(sab, 1, ex, ey, .18)}"/><path d="{traza(cab, 1, ex, ey, .18)}"/></symbol></svg><!--/rotulo-->'''
    t = open(sys.argv[2], encoding='utf8').read(); t2, n = re.subn(r'<!--rotulo-->.*?<!--/rotulo-->', lambda _: svg, t, flags=re.S); assert n == 1, 'faltan las marcas'
    open(sys.argv[2], 'w', encoding='utf8').write(t2); print(f'rótulo {w:.0f}x{h:.0f}, emblema {ew:.0f}x{eh:.0f}, {len(svg)} letras')
