"""Tótems de madera y cabezas de piedra de la selva; también la cara de deidad del templo."""
import sys, time, os; from animales import *
caja = lambda c, r, red=.02, rx=0, rz=0: (lambda X, Y, Z: (lambda q: np.sqrt(sum(np.maximum(np.abs(a) - b + red, 0) ** 2 for a, b in zip(q, r))) + np.minimum(np.maximum(np.maximum(np.abs(q[0]) - r[0], np.abs(q[1]) - r[1]), np.abs(q[2]) - r[2]) + red, 0) - red)(gira(X, Y, Z, c, rx, rz)))
cil = lambda y0, y1, r, cz=0: (lambda X, Y, Z: smax(np.sqrt(X ** 2 + (Z - cz) ** 2) - r, np.abs(Y - (y0 + y1) / 2) - (y1 - y0) / 2, .02))
class Talla(Bicho):
    lejos = False
    def pega(s, q, *a):  # de lejos no se ven dientes ni collares
        if not s.lejos or np.ptp(q[0], axis=0).max() > .3: super().pega(q, *a)
    def saca(s, pinta, piel=.0, det=None):
        M = s.M; f = None
        for h, c, fn, k in s.P: d = fn(M.X, M.Y, M.Z).astype(F); f = d if f is None else smin(f, d, k)
        for fn, k in s.neg: f = smax(f, -fn(M.X, M.Y, M.Z).astype(F), k)
        if det: f = f + det(M.X, M.Y, M.Z).astype(F)
        if piel: f = f + piel * ruido(f.shape, 3, 3)
        p, n, t = M.malla(f, s.tri); ao = M.ao(p, n, (M.h * 2, M.h * 4, M.h * 8, M.h * 16)); cv = np.clip((M.en(p - n * M.h * 2.2) + M.h * 2.2) / (M.h * 2.2), -1, 1); D = np.stack([fn(p[:, 0:1], p[:, 1:2], p[:, 2:3])[:, 0] for _, _, fn, _ in s.P], 1); D -= D.min(1, keepdims=True); w = np.exp(-D / (M.h * .5)); c = (w @ np.stack([q[1] for q in s.P])) / w.sum(1, keepdims=True); c = pinta(p, n, c, ao, cv); p, n, t, c = espeja(p, n, t, c); L = [[p], [n], [t], [c]]; o = len(p)
        for v, nn, tt, cc, _ in s.X: [a.append(q) for a, q in zip(L, (v, nn, np.array(tt) + o, cc))]; o += len(v)
        p, n, t, c = [np.concatenate(a) for a in L]; print(s.nom, len(t), flush=True); return empaca(p.astype(F), n, c, t)
def cabeza(l=0):
    B = Talla('cabeza', [0, -1.05, -1.1], [.95, 1.3, .95], .021, 1300 if l else 7000, .06); p = B.pon; g = 0x7d7a6c
    p('', g, E((0, .15, .05), (.74, 1.02, .78))); p('', g, E((0, -.35, -.12), (.58, .62, .62)), .12); p('', g, E((0, -.72, -.42), (.27, .20, .20)), .10)      # cráneo, mandíbula, barbilla
    p('', g, lambda X, Y, Z: smax(elip(X, Y, Z, (0, .22, .05), (.80, 1.02, .84)), np.abs(Y - .60 + .10 * np.abs(X)) - .115, .03), .02); p('', g, E((0, .62, -.80), (.13, .15, .07)), .02)                                       # cinta del casco
    p('', g, Ca((.07, .36, -.74), (.42, .40, -.60), .062, .05), .05); p('', g, E((.27, .20, -.645), (.165, .085, .09)), .02); B.quita(E((.27, .195, -.76), (.12, .035, .06)), .015); p('', g, E((.27, .20, -.70), (.125, .044, .045)), .008); p('', g, Ca((.11, .275, -.70), (.43, .255, -.58), .026, .024), .02); p('', g, Ca((.13, .125, -.68), (.41, .13, -.57), .024, .02), .025)
    p('', g, Ca((0, .34, -.76), (0, -.02, -.94), .065, .10), .05); p('', g, E((.095, -.055, -.86), (.085, .062, .085)), .03); B.quita(E((.07, -.115, -.90), (.035, .03, .045)), .012); p('', g, E((.36, -.12, -.52), (.17, .15, .16)), .08)                          # nariz y pómulos
    p('', g, E((0, -.285, -.77), (.25, .062, .11)), .02); p('', g, E((0, -.405, -.76), (.21, .070, .11)), .02); B.quita(E((0, -.342, -.88), (.25, .011, .16)), .012); B.quita(Ca((.17, -.12, -.80), (.31, -.32, -.70), .018, .012), .03)
    p('', g, E((.76, .10, .06), (.09, .26, .15)), .03); B.quita(E((.84, .10, .02), (.04, .17, .08)), .02); p('', g, E((.77, -.26, .04), (.085, .11, .11)), .02)
    gr = lambda X, Y, Z: .016 * np.maximum(0, 1 - np.abs(np.sin(X * 3.1 + 2.2 * np.sin(Y * 2.3) + Z * 2.) + .25 * np.sin(Y * 11 + X * 7)) * 14) + .012 * np.maximum(0, 1 - np.abs(np.sin(Y * 2.7 + 1.6 * np.sin(X * 3.3 + 1) - Z * 1.1) + .2 * np.sin(X * 13)) * 16)
    def pinta(p, n, c, ao, cv):
        q = frac(p, 3, 5); c = c * (1 + .16 * q + .10 * frac(p, 8, 24))[:, None]; c = mezcla(c, 0xa39c84, sm(.25, .8, frac(p, 12, 3)) * .5); m = sm(.25, .75, n[:, 1] + .35 * q + .25 * frac(p, 19, 9)) * .92; m = np.maximum(m, sm(.45, .9, frac(p, 23, 2.6)) * .55); c = mezcla(c, 0x4e6f28, m); c = mezcla(c, 0x7a9a3a, m * sm(.2, .9, frac(p, 29, 20)) * .6); return c * (.16 + .95 * ao ** 1.3)[:, None]
    return B.saca(pinta, .006, gr)
def totem(tipo, l=0):
    B = Talla(f'totem{tipo}', [0, -.3, -.75], [.98, 3.55, .62], .0165, 1700 if l else 9000, .03); B.lejos = l; p = B.pon; g, os_ = 0xa0673a, 0x6b4024; al = [0, .28][tipo]
    p('', g, cil(-.4, 1.15 + al, .36)); 
    for y, r, h in ([(.42, .42, .05), (.56, .45, .07), (1.02, .43, .06)] if tipo == 0 else [(.50, .42, .06), (1.10, .43, .05), (1.24, .47, .07), (1.39, .43, .05)]): p('', os_ if h < .06 else g, cil(y - h, y + h, r), .012)
    for a in np.linspace(.0, 1.57, 5): p('', g, caja((np.sin(a) * .43, .79 + al * .4, -np.cos(a) * .43), (.085, .115, .06), .02, 0, 0), .02) if tipo == 0 else p('', g, E((np.sin(a) * .42, .82, -np.cos(a) * .42), (.10, .17, .06)), .015)
    y = 1.95 + al; p('', g, lambda X, Y, Z: smax(np.sqrt((X / 1.08) ** 2 + (Z * 1.05) ** 2) - (.40 + .05 * np.cos((Y - y) * 2.6)), np.abs(Y - y) - .74, .05)); fr = -.40 # rostro
    p('', g, Ca((.045, y + .30, fr - .07), (.36, y + .46, fr + .05), .078, .060), .03); p('', g, Ca((.05, y + .47, fr - .03), (.33, y + .60, fr + .08), .040, .030), .02); B.quita(E((.185, y + .20, fr - .04), (.125, .090, .11), 0, .32), .02); B.quita(E((.185, y + .20, fr + .02), (.095, .066, .13), 0, .32), .01)
    p('', g, Ca((0, y + .36, fr - .06), (0, y - .06, fr - .15), .055, .085), .025); p('', g, E((.085, y - .07, fr - .09), (.062, .052, .07)), .02); p('', g, Ca((.17, y + .045, fr - .05), (.36, y - .02, fr + .06), .058, .05), .03)
    [B.quita(Ca((.20 + i * .055, y - .045 - i * .02, fr - .09 + i * .03), (.22 + i * .05, y - .30 - i * .02, fr - .05 + i * .03), .013, .009), .012) for i in range(3)]
    mh = [.075, .12][tipo]; my = y - .335; p('', g, lambda X, Y, Z: elip(X, Y, Z, (0, my, fr - .01), (.285, mh + .085, .12)), .025); B.quita(caja((0, my, fr - .10), (.20, mh, .15), .03), .012); p('', g, E((0, y - .60, fr - .02), (.17, .12, .10)), .05)
    n = 5 if tipo == 0 else 4
    for f, s in ((1, -1), (-1, 1)):
        for i in range(n): x = (i + .5) / n * .19; B.pega(cuerno((x, my + f * (mh + .004), fr - .055 + x * x * .9), (0, -f, 0), mh * (1.1 if i % 3 == 1 else .82), .022, (0, 0, -.1), 4, 6), 0xe9dcc0, '', True)
    if tipo == 0: p('', g, Ca((.34, y + .20, .02), (.80, y + .24, .02), .075, .085), .02); [p('', os_, Ca((x, y + .22, .02), (x + .035, y + .222, .02), .098, .098), .01) for x in (.52, .70)]; B.quita(E((.90, y + .245, .02), (.06, .05, .05)), .01)
    else: p('', g, caja((.45, y + .10, .02), (.05, .30, .10), .03), .02); B.quita(E((.50, y + .10, .02), (.03, .17, .05)), .012); B.pega(cuerno((.40, y + .52, .0), (1, .35, 0), .42, .062, (-.25, .65, 0), 8, 8), 0xd8c8a2, '', True)
    p('', os_, cil(y + .66, y + .80, .455), .012); p('', g, E((0, y + .73, -.45), (.10, .09, .05)), .012); p('', g, lambda X, Y, Z: elip(X, Y, Z, (0, y + .78, 0), (.40, .16, .40)), .02)
    hu = 0xeadfc6
    for yy, r, m, w in [(1.24 + al, .455, 9, 0), (1.10 + al, .47, 7, 1)] if tipo == 0 else [(1.16, .475, 7, 1), (1.50, .47, 9, 0)]:
        B.pega(tubo([(np.sin(a) * r, yy - .03 * np.cos(a), -np.cos(a) * r) for a in np.linspace(0, 3.14, 15)], .016, 5), 0x5a3a20, '', True)
        for i in range(m): a = (i + .5) / m * 2.9; q = (np.sin(a) * (r + .015), yy - .03 * np.cos(a), -np.cos(a) * (r + .015)); B.pega(cuerno(q, (np.sin(a) * .15, -1, -np.cos(a) * .15), .17, .026, (0, 0, 0), 4, 6), hu, '', True) if not w else B.pega(elipse((q[0], q[1] - .085, q[2]), (.052, .078, .040), 7, 6), 0xf2e8d2, '', True)
    n = 8 # penacho
    for f, (k, z0, w) in enumerate([(1., .05, .15), (.68, -.06, .12)]):
        for i in range(n): u = (i + (.0 if f == 0 else .5)) / (n - .5); a = u * 1.45; b = np.array([np.sin(a) * .36, y + .74 + np.cos(a) * .06, z0]); d = np.array([np.sin(a), np.cos(a), .16]); l = k * (.74 - .22 * u); (B.pega)(pluma(b, b + d * l * .72, w, (0, -.16, -1), .03), 0xf0e6d4 if (i + f) % 2 else 0xb5482a, '', True); B.pega(pluma(b + d * l * .56, b + d * l, w * .92, (0, -.16, -1.02), .02), 0x8e2f1c if (i + f) % 2 else 0x3a2018, '', True)
    det = lambda X, Y, Z: .007 * np.maximum(0, 1 - np.abs(np.sin(np.arctan2(X, -Z) * 13 + 1.1 * np.sin(Y * 3.1))) * 5) + .012 * np.maximum(0, 1 - np.abs(np.arctan2(X, -Z) - 1.9 - .10 * np.sin(Y * 5)) * 30)
    def pinta(p, n, c, ao, cv): a = np.arctan2(p[:, 0], -p[:, 2]); v = np.sin(a * 34 + 2.5 * np.sin(p[:, 1] * 2.2) + 3 * frac(p * [1, .15, 1], 4, 7)); c = c * (1 + .13 * v + .16 * frac(p * [1, .25, 1], 5, 9))[:, None]; c = mezcla(c, 0xdba566, sm(.80, 1.0, ao) * .35); c = mezcla(c, 0x46662a, sm(.35, .0, p[:, 1] + .2 * frac(p, 7, 5)) * .75); c = mezcla(c, 0x5d7a30, sm(.55, .95, n[:, 1] + .3 * frac(p, 8, 12)) * .45); return c * (.05 + 1.05 * ao ** 1.8)[:, None]
    return B.saca(pinta, .0015, det)
T = dict(cabeza=cabeza, totem0=lambda: totem(0), totem1=lambda: totem(1), cabeza_=lambda: cabeza(1), totem0_=lambda: totem(0, 1), totem1_=lambda: totem(1, 1))
def uno(n):
    try: return n, T[n]()
    except Exception as e: import traceback; print(traceback.format_exc()[-800:]); return n, None
if __name__ == '__main__':
    with Pool(3) as P: d = dict(P.map(uno, T))
    open('../datos/tallas.js', 'w').write('// mallas propias, hechas con herramientas/tallas.py\nDERIVA.DATOS.tallas=' + json.dumps(d, separators=(',', ':')) + ';\n'); print(os.path.getsize('../datos/tallas.js') // 1024, 'KB')
