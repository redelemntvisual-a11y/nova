"""Relieves de deidades, ojo de piedra, corona y corales del templo."""
from tallas import *
def gris(musgo=.5):
    def pinta(p, n, c, ao, cv):
        q = frac(p, 3, 5); c = c * (1 + .16 * q + .10 * frac(p, 8, 24))[:, None]; c = mezcla(c, 0xa7a48e, sm(.25, .8, frac(p, 12, 3)) * .5); m = sm(.35, .85, n[:, 1] + .35 * q + .25 * frac(p, 19, 9)) * musgo; c = mezcla(c, 0x4e7a3c, m); c = mezcla(c, 0x2f8f86, sm(.5, 1., frac(p, 31, 3)) * .35); return c * (.12 + 1. * ao ** 1.4)[:, None]
    return pinta
def cara(B, y, z, s, g):
    p = B.pon; e = lambda c, r, *a: E((c[0] * s, y + c[1] * s, z + c[2] * s), tuple(np.array(r) * s), *a); k = lambda a, b, r0, r1: Ca((a[0] * s, y + a[1] * s, z + a[2] * s), (b[0] * s, y + b[1] * s, z + b[2] * s), r0 * s, r1 * s)
    p('', g, e((0, .15, .05), (.74, 1.02, .78)), .03); p('', g, e((0, -.35, -.12), (.58, .62, .62)), .12 * s); p('', g, e((0, -.72, -.42), (.27, .20, .20)), .10 * s)
    p('', g, k((.07, .36, -.74), (.42, .40, -.60), .075, .06), .05 * s); p('', g, e((.27, .20, -.645), (.165, .085, .09)), .02 * s); B.quita(e((.27, .195, -.76), (.12, .045, .06)), .015 * s); p('', g, k((.11, .275, -.70), (.43, .255, -.58), .03, .028), .02 * s)
    p('', g, k((0, .34, -.76), (0, -.02, -.96), .075, .115), .05 * s); p('', g, e((.095, -.055, -.86), (.085, .062, .085)), .03 * s); p('', g, e((.36, -.12, -.52), (.17, .15, .16)), .08 * s)
    p('', g, e((0, -.285, -.77), (.25, .07, .11)), .02 * s); p('', g, e((0, -.405, -.76), (.21, .075, .11)), .02 * s); B.quita(e((0, -.342, -.88), (.25, .014, .16)), .012 * s); p('', g, e((.76, .10, .06), (.09, .26, .15)), .03 * s)
def deidad(tipo):
    B = Talla(f'deidad{tipo}', [0, -1.75, -.72], [1.06, 1.75, .16], .0155, 3300, .03); p = B.pon; g = 0x8a8878
    p('', g, caja((0, 0, .06), (1.0, 1.7, .08), .03)); y = .62; s = .40
    if tipo == 0:
        for i in range(6): a = i * .33; l = [.62, .5, .58, .46, .52, .4][i]; d = (np.sin(a), np.cos(a)); p('', g, Ca((d[0] * .30, y + .18 + d[1] * .30, -.02), (d[0] * (.34 + l), y + .18 + d[1] * (.34 + l), -.02), .085, .012), .02)
        p('', g, lambda X, Y, Z: smax(elip(X, Y, Z, (0, y + .10, -.02), (.345, .42, .36)), np.abs(Y - y - .30) - .06, .02), .02); p('', g, E((0, y + .30, -.37), (.07, .08, .05)), .01)
        cara(B, y, -.02, s, g)
        p('', g, E((0, -.12, -.02), (.62, .34, .28)), .06); p('', g, E((0, -.62, .0), (.44, .60, .24)), .08); p('', g, E((.58, .06, -.04), (.20, .19, .20)), .04)                    # hombros, tronco
        for i in range(3): p('', g, caja((.60 + i * .03, .14 - i * .085, -.08), (.18, .032, .17), .015, 0, -.25), .012)                                                         # hombreras
        p('', g, Ca((.66, .0, -.08), (.70, -.42, -.16), .13, .10), .04); p('', g, Ca((.70, -.42, -.16), (.10, -.30, -.40), .10, .075), .03); p('', g, E((.07, -.29, -.42), (.10, .09, .07)), .02) # brazos cruzados
        [p('', g, Ca((.10 + i * .0, -.22 - i * .045, -.48), (-.02, -.215 - i * .045, -.49), .022, .022), .008) for i in range(4)]
        CO = [(np.sin(t) * .34, .17 - .19 * np.cos(t * 1.0) , -.12 - .20 * np.cos(t)) for t in np.linspace(0, 1.75, 9)]; p('', g, lambda X, Y, Z: cadena(X, Y, Z, CO, [.045] * 9, .01), .012); p('', g, E((0, -.09, -.33), (.095, .11, .06)), .012)                    # collar
        p('', g, caja((0, -.82, -.22), (.42, .065, .06), .02), .015); p('', g, caja((0, -1.18, -.17), (.17, .34, .06), .02), .015); B.quita(lambda X, Y, Z: smax(np.abs(np.abs(X) - .095) - .012, np.maximum(np.abs(Y + 1.18) - .28, Z + .17), .005), .008)
        for i in range(3): p('', g, Ca((.24 + i * .09, -.9, -.13), (.30 + i * .14, -1.52, -.06), .055, .07), .02)
    else:
        for i in range(7): # cabellera de tentáculos
            a = .10 + i * .36; P = [(np.sin(a) * r + .07 * np.cos(r * 9 + i * 2.1) * np.cos(a), y + .12 + np.cos(a) * r - .07 * np.cos(r * 9 + i * 2.1) * np.sin(a), -.06 - .05 * np.sin(r * 7 + i)) for r in np.linspace(.24, .86 - .05 * (i % 3), 11)]; P = np.array(P); P[:, 0] = np.clip(np.abs(P[:, 0]), .0, .93); R = np.linspace(.085, .022, 11); p('', g, (lambda P, R: lambda X, Y, Z: cadena(X, Y, Z, P, R, .02))(P, R), .015)
        cara(B, y, -.06, s, g)
        for i in range(5): # barbas
            x0 = .02 + i * .075; P = np.array([(x0 + .30 * (i - .3) * .25 * t + .045 * np.sin(t * 7 + i * 1.7), y - .22 - (1.55 - i * .13) * t, -.30 + .20 * t - .04 * np.sin(t * 5 + i)) for t in np.linspace(0, 1, 13)]); P[:, 0] = np.clip(P[:, 0], 0, .8); R = np.linspace(.075, .03, 13); p('', g, (lambda P, R: lambda X, Y, Z: cadena(X, Y, Z, P, R, .02))(P, R), .012)
            for j in range(2, 11, 2): p('', g, E((P[j][0], P[j][1], P[j][2] - R[j]), (R[j] * .55, R[j] * .55, .022)), .006)
        p('', g, E((.52, -.2, .02), (.30, .30, .18)), .05); p('', g, Ca((.68, -.18, -.04), (.80, -.62, -.10), .12, .09), .04); p('', g, Ca((.80, -.62, -.10), (.78, .06, -.20), .08, .07), .03); p('', g, E((.78, .10, -.21), (.10, .10, .09)), .02)
        p('', g, Ca((.80, -1.5, -.16), (.80, .62, -.16), .036, .036), .01); [p('', g, Ca((.80 + dx, .56, -.16), (.80 + dx * 1.25, 1.0, -.16), .035, .008), .015) for dx in (-.13, 0, .12)]; p('', g, Ca((.66, .57, -.16), (.93, .57, -.16), .036, .036), .012)
    det = lambda X, Y, Z: .009 * np.maximum(0, 1 - np.abs(np.sin(X * 3.1 + 2.2 * np.sin(Y * 2.3)) + .25 * np.sin(Y * 11 + X * 7)) * 16)
    return B.saca(gris(.5), .0035, det)
def ojo():
    B = Talla('ojo', [0, -1.35, -.42], [1.62, 1.35, .2], .018, 3400, .03); p = B.pon; g = 0x8d8b7b; al = lambda X, Y, k=1.: np.sqrt((np.abs(Y) + .52 * k) ** 2 + X ** 2) - 1.13 * k
    p('', g, lambda X, Y, Z: smax(np.sqrt((X / 1.18) ** 2 + Y ** 2) - 1.22, np.abs(Z - .06) - .12, .04)); p('', g, lambda X, Y, Z: np.sqrt(((np.sqrt((X / 1.18) ** 2 + Y ** 2) - 1.2) * 1.05) ** 2 + (Z + .08) ** 2) - .11, .03)
    p('', g, lambda X, Y, Z: smax(np.abs(al(X, Y)) - .055, np.abs(Z + .09) - .10, .03), .02); p('', g, E((0, 0, -.06), (.40, .40, .30)), .02); B.quita(E((0, 0, -.40), (.26, .26, .16)), .015); p('', g, E((0, 0, -.20), (.15, .15, .11)), .01)
    for i in range(6): a = -.95 + i * .55 if i < 5 else 1.57; a = np.linspace(-1.25, 1.25, 6)[i]; d = (np.cos(a), np.sin(a)); r0 = .66 if abs(a) > .4 else 1.02; p('', g, Ca((d[0] * r0, d[1] * r0, -.08), (d[0] * 1.06, d[1] * 1.06, -.08), .07, .03), .015)
    p('', g, Ca((0, .66, -.08), (0, 1.06, -.08), .07, .03), .015); p('', g, Ca((0, -.66, -.08), (0, -1.06, -.08), .07, .03), .015)
    return B.saca(gris(.45), .004)
def rama(P0, d, l, r, n, az, k=0): # coral: horquillas gordas de punta roma
    o = []; d = np.array(d, float); d /= np.linalg.norm(d); P1 = np.array(P0) + d * l; o.append((tuple(P0), tuple(P1), r, r * .86)); 
    if n: 
        u = np.cross(d, az); u /= np.linalg.norm(u) + 1e-6
        for s in (-1, 1): o += rama(P1, d + u * s * (.62 + .12 * k) + np.array([0, .25, 0]), l * (.80 - .08 * (s > 0)), r * .84, n - 1, d * .3 + np.array(az) * (1 if n % 2 else -.4) + u * .9 * s, k + 1)
    return o
def corona():
    B = Talla('corona', [0, -.32, -1.42], [1.45, 1.62, 1.42], .0205, 4800, .02); p = B.pon; o = 0xd99a2a
    aro = lambda y, r, w, h: (lambda X, Y, Z: smax(np.abs(np.sqrt(X ** 2 + Z ** 2) - r) - w, np.abs(Y - y) - h, .02)); to = lambda y, r, w: (lambda X, Y, Z: np.sqrt((np.sqrt(X ** 2 + Z ** 2) - r) ** 2 + (Y - y) ** 2) - w)
    p('', o, aro(0, .84, .045, .20)); p('', 0xf0bc4a, to(-.20, .86, .075), .02); p('', 0xf0bc4a, to(.20, .87, .055), .02)
    n = 9
    for i in range(n):
        a = i / n * 2 * np.pi
        if a > np.pi + .01: continue
        d = np.array([np.sin(a), 0, -np.cos(a)]); g = i % 3 == 0; c = o if g else [0xe2503e, 0x3aa0d8][i % 3 - 1]; l = .52 if i == 0 else .40 if g else .33
        for k, (q0, q1, r0, r1) in enumerate(rama(d * .87 + [0, .18, 0], d * .16 + [0, 1, 0], l, .085 if g else .072, 2, d)): p('', c, Ca(q0, q1, r0, r1), .03)
        b = (i + .5) / n * 2 * np.pi
        if b < 3.2: e = (np.sin(b) * .90, 0, -np.cos(b) * .90); p('', 0xf0bc4a, E(e, (.13, .14, .13)), .015); p('', 0x7fd8f0, E((e[0] * 1.075, 0, e[2] * 1.075), (.092, .10, .092)), .004)
    p('', 0xf0bc4a, E((0, .03, -.93), (.19, .24, .08)), .02); p('', 0xa060e8, E((0, .03, -1.0), (.135, .18, .07)), .004)
    def pinta(p, n, c, ao, cv): c = mezcla(c, 0xffe9a8, sm(.15, .7, cv) * .45); c = mezcla(c, 0xffffff, sm(.9, 1.45, p[:, 1]) * .35); return c * (.18 + .95 * ao ** 1.3)[:, None]
    return B.saca(pinta)
def coral(tipo):
    B = Talla(f'coral{tipo}', [0, -.1, -.75], [.95, 1.4, .75], [.020, .015][tipo], [1100, 1500][tipo], .03); p = B.pon; g = 0xffffff
    if tipo == 0:
        for a, l in ((0., .40), (1.0, .30), (2.2, .32), (3.0, .26)): 
            d = np.array([np.sin(a), 0, -np.cos(a)]); [p('', g, Ca(*q), .035) for q in rama(d * .08, d * (.45 if a else .05) + [0, 1, 0], l, .085, 2, [d[2] + .3, 0, -d[0] + .2])]
        p('', g, E((0, -.02, 0), (.26, .12, .24)), .06)
    else: # tubos abiertos
        R = np.random.default_rng(4)
        for i in range(8): a = R.uniform(0, 3.14); r = R.uniform(.02, .34); h = R.uniform(.35, .95) * (1.1 - r); w = R.uniform(.075, .115); q = np.array([np.sin(a) * r, 0, -np.cos(a) * r]); t = q * 1.7 + [0, h, 0]; p('', g, Ca(tuple(q), tuple(t), w * .75, w), .04); B.quita(E((t[0], t[1] + w * .9, t[2]), (w * .62, w * 1.5, w * .62)), .01)
        p('', g, E((0, 0, 0), (.45, .12, .42)), .07)
    def pinta(p, n, c, ao, cv): c = c * (.62 + .1 * frac(p, 4, 30) + .55 * sm(.0, 1., p[:, 1]))[:, None]; return c * (.2 + .9 * ao ** 1.3)[:, None]
    return B.saca(pinta, .004)
T = dict(deidad0=lambda: deidad(0), deidad1=lambda: deidad(1), ojo=ojo, corona=corona, coral0=lambda: coral(0), coral1=lambda: coral(1))
def uno(n):
    try: return n, T[n]()
    except Exception: import traceback; print(n, traceback.format_exc()[-800:]); return n, None
if __name__ == '__main__':
    with Pool(3) as P: d = dict(P.map(uno, T))
    open('../datos/reliquias.js', 'w').write('// mallas propias, hechas con herramientas/reliquias.py\nDERIVA.DATOS.reliquias=' + json.dumps(d, separators=(',', ':')) + ';\n'); print(os.path.getsize('../datos/reliquias.js') // 1024, 'KB')
