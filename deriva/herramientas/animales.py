"""Fauna de la isla.  python3 animales.py [nombre ...]   Mirando a −z, metros, el suelo en y = 0."""
import sys, time, os; from escultor import *; from multiprocessing import Pool
col = lambda h: (np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255.) ** 2.2
E = lambda c, r, rx=0, rz=0: (lambda X, Y, Z: elip(*gira(X, Y, Z, c, rx, rz), (0, 0, 0), r))
def gira(X, Y, Z, c, rx, rz):
    x, y, z = X - c[0], Y - c[1], Z - c[2]; a, b = np.cos(rx), np.sin(rx); y, z = y * a + z * b, -y * b + z * a; a, b = np.cos(rz), np.sin(rz); return x * a + y * b, -x * b + y * a, z
Ca = lambda a, b, r0, r1: (lambda X, Y, Z: capsula(X, Y, Z, a, b, r0, r1))
def frac(p, s, k=1.): # ruido barato y suave en 3D
    rng = np.random.default_rng(s); o = 0
    for i in range(7): d = rng.normal(size=3) * k * (1 + i * .5); o = o + np.sin(p @ d + rng.uniform(0, 6.28)) / (1 + i * .35)
    return o / 2.6
class Bicho:
    def __init__(s, nom, lo, hi, paso, tri, k=.03): s.nom, s.M, s.tri, s.k, s.P, s.H, s.X, s.neg = nom, Molde(lo, hi, paso), tri, k, [], [], [], []
    def hueso(s, n, padre, p, par=False): s.H.append([n + ('I' if par else ''), padre, list(map(float, p))]); par and s.H.append([n + 'D', padre[:-1] + 'D' if padre and padre[-1:] == 'I' else padre, [-p[0], p[1], p[2]]])
    def pon(s, h, c, f, k=None): s.P.append((h, col(c), f, s.k if k is None else k))
    def cad(s, h, c, pts, rs, k=None): [s.pon(h if isinstance(h, str) else h[i], c, Ca(pts[i], pts[i + 1], rs[i], rs[i + 1]), k) for i in range(len(pts) - 1)]
    def quita(s, f, k=.01): s.neg.append((f, k))
    def pega(s, m, c, h, par=False): # pieza aparte: ojos, colmillos, púas, plumas
        v, n, t = m; c = np.broadcast_to(col(c) if isinstance(c, int) else c, v.shape); s.X.append((v, n, t, c, h))
        if par: w = np.array([-1, 1, 1]); s.X.append((v * w, n * w, t[:, ::-1], c, h[:-1] + 'D' if h[-1:] == 'I' else h))
    def ojo(s, p, r, iris=0x2a1608, h='cab', brillo=True, blanco=None):
        if blanco is not None: s.pega(bola(np.array(p) - [r * .3, 0, 0], r * 1.25), blanco, h, True)
        s.pega(bola(p, r), iris, h, True); s.pega(bola(np.array(p) + ([r * .5, 0, -r * .12] if s.nom != 'mono' else [r * .06, 0, -r * .46]), r * .66), 0x060403, h, True)
        if brillo: s.pega(bola(np.array(p) + ([r * .86, r * .5, -r * .42] if s.nom != 'mono' else [r * .35, r * .42, -r * .92]), r * .24, 6, 5), 0xffffff, h, True)
    def hornea(s, pinta=None, piel=.0):
        t0 = time.time(); M = s.M; f = None
        for h, c, fn, k in s.P: d = fn(M.X, M.Y, M.Z).astype(F); f = d if f is None else smin(f, d, k)
        for fn, k in s.neg: f = smax(f, -fn(M.X, M.Y, M.Z).astype(F), k)
        if piel: f = f + piel * ruido(f.shape, 2.2, 3)
        p, n, t = M.malla(f, s.tri); ao = M.ao(p, n, (M.h * 2, M.h * 5, M.h * 10)); D = np.stack([fn(p[:, 0:1], p[:, 1:2], p[:, 2:3])[:, 0] for _, _, fn, _ in s.P], 1); D = D - D.min(1, keepdims=True); w = np.exp(-D / (M.h * .42)); c = (w @ np.stack([q[1] for q in s.P])) / w.sum(1, keepdims=True)
        N = [h[0] for h in s.H]; B = np.full((len(p), len(N)), 9.); 
        for i, q in enumerate(s.P): B[:, N.index(q[0])] = np.minimum(B[:, N.index(q[0])], D[:, i])
        B = np.exp(-B / (s.k * .8 + M.h))
        if pinta: c = pinta(p, n, c, ao)
        c = c * (.30 + .78 * ao)[:, None]; sw = [N.index(a[:-1] + 'D') if a[-1] == 'I' and a[:-1] + 'D' in N else i for i, a in enumerate(N)]; inv = np.zeros(len(N), int); inv[sw] = np.arange(len(N)); Bd = B[:, [N.index(a[:-1] + ('I' if a[-1] == 'D' else 'D')) if a[-1] in 'ID' and a[:-1] + ('I' if a[-1] == 'D' else 'D') in N else i for i, a in enumerate(N)]]
        b = p[:, 0] > 1e-4; m = b.sum(); base = len(p); p2, n2, t2, c2 = espeja(p, n, t, c); B2 = np.r_[B, Bd[b]]; L = [[p2], [n2], [t2], [c2], [B2]]; o = len(p2)
        for v, nn, tt, cc, h in s.X: W = np.zeros((len(v), len(N))); W[:, N.index(h)] = 1; [a.append(q) for a, q in zip(L, (v, nn, np.array(tt) + o, cc, W))]; o += len(v)
        p, n, t, c, B = [np.concatenate(a) for a in L]; j = np.argsort(-B, 1)[:, :4]; w = np.take_along_axis(B, j, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)
        d = empaca(p.astype(F), n, c, t); d['j'] = b64(j.astype('u1')); d['wi'] = b64(q.astype('u1')); id_ = {a: i for i, a in enumerate(N)}; d['h'] = [[a, id_[b_] if b_ else -1, *[round(v, 4) for v in q_]] for a, b_, q_ in s.H]
        print(f'{s.nom}: {len(t)} triángulos, {round(time.time() - t0)} s', flush=True); return d
def bola(c, r, nu=9, nv=7): return elipse(c, (r, r, r), nu, nv)
def elipse(c, r, nu=9, nv=7):
    v = np.array([[np.sin(i / nv * np.pi) * np.cos(j / nu * 6.2832), np.cos(i / nv * np.pi), np.sin(i / nv * np.pi) * np.sin(j / nu * 6.2832)] for i in range(nv + 1) for j in range(nu)]); t = []
    for i in range(nv):
        for j in range(nu): a, b = i * nu + j, i * nu + (j + 1) % nu; t += [[a, b, a + nu], [b, b + nu, a + nu]]
    n = v / np.array(r); return (np.array(c) + v * np.array(r)).astype(F), (n / np.linalg.norm(n, axis=1, keepdims=True)).astype(F), np.array(t)
def pluma(a, b, w, n, cae=.0, seg=4): # lámina con dos caras: de a hasta b, ancho w, normal n
    a, b, n = [np.array(q, float) for q in (a, b, n)]; d = b - a; l = np.linalg.norm(d); s = np.cross(d / l, n); v, nn, t = [], [], []
    for lado in (1, -1):
        o = len(v)
        for i in range(seg + 1):
            u = i / seg; k = w * [.45, .9, 1, .8, .12][round(u * 4)] if seg == 4 else w * np.sin(np.pi * (.15 + .8 * u))
            for q in (-1, 0, 1): v.append(a + d * u + s * q * k / 2 + n * (-cae * l * u * u + (0 if q else .12 * w) + lado * .0015)); nn.append(n * lado)
        for i in range(seg):
            for q in (0, 1): x = o + i * 3 + q; T = [[x, x + 1, x + 3], [x + 1, x + 4, x + 3]]; t += T if lado < 0 else [y[::-1] for y in T]
    return np.array(v), np.array(nn), np.array(t)
mezcla = lambda c, h, k: c + (col(h) - c) * np.clip(k, 0, 1)[:, None]

# ---------- cuadrúpedos ----------
def patas(B, c, del_, tra, rd, rt, pie, rpie, c2=None):
    c2 = c2 or c
    for n, P, R in (('p', del_, rd), ('t', tra, rt)):
        pa = 'pec' if n == 'p' else 'pel'
        for i in range(3): B.hueso(f'{n}{i + 1}', pa if i == 0 else f'{n}{i}I', P[i], True)
        for i in range(3): B.pon(f'{n}{i + 1}I', c if i < 2 else c2, Ca(P[i], P[i + 1], R[i], R[i + 1]))
        q = P[3]; B.pon(f'{n}3I', c2, E((q[0], rpie[1], q[2] - pie), rpie), .02)
def felino(nom, tigre):
    c, cl = (0xd9762a, 0xf6ead6) if tigre else (0xb98556, 0xe9d6ba); B = Bicho(nom, [0, -.02, -1.35], [.42, 1.22, 1.62], .0125, 9500, .05); Hs = B.hueso
    Hs('pel', '', (0, .72, .40)); Hs('pec', 'pel', (0, .74, -.05)); Hs('cue', 'pec', (0, .80, -.60)); Hs('cab', 'cue', (0, .93, -.90)); Hs('man', 'cab', (0, .885, -.97)); Hs('or', 'cab', (.085, 1.04, -.96), True); [Hs(f'co{i + 1}', f'co{i}' if i else 'pel', q) for i, q in enumerate([(0, .80, .74), (0, .56, 1.02), (0, .33, 1.16), (0, .27, 1.36)])]
    p = B.pon; p('pec', c, E((0, .72, -.42), (.185, .245, .34))); p('pec', c, E((0, .69, 0), (.165, .205, .38))); p('pel', c, E((0, .73, .46), (.165, .215, .30))); p('pec', c, E((.11, .80, -.44), (.075, .19, .15), .2)); p('pec', cl, E((0, .58, -.10), (.115, .11, .44))); p('cue', c, Ca((0, .78, -.60), (0, .92, -.90), .165, .135)); p('cue', cl, Ca((0, .68, -.66), (0, .82, -.94), .11, .09))
    p('cab', c, E((0, .965, -1.0), (.128, .118, .145))); p('cab', cl, E((.045, .905, -1.145), (.052, .046, .062)), .02); p('cab', c, E((0, .945, -1.13), (.047, .042, .10), -.2), .03); p('cab', cl, E((.092, .90, -1.0), (.055, .085, .07)), .03); p('cab', c, E((.055, 1.0, -1.10), (.034, .018, .04)), .02); p('man', cl, E((0, .862, -1.10), (.052, .032, .085)), .012); p('orI', c, E((.092, 1.075, -.965), (.044, .052, .02), .2, -.35), .015); B.quita(E((.096, 1.082, -.99), (.026, .034, .018), .2, -.35), .008); B.quita(E((0, .884, -1.15), (.07, .007, .075)), .006)
    patas(B, c, [(.115, .68, -.46), (.135, .42, -.40), (.135, .20, -.45), (.135, .07, -.46)], [(.10, .68, .52), (.14, .44, .36), (.13, .25, .60), (.13, .07, .54)], [.10, .074, .054, .052], [.135, .088, .05, .046], .035, (.066, .044, .086)); B.cad(['co1', 'co2', 'co3', 'co4', 'co4'], c, [(0, .80, .72), (0, .56, 1.02), (0, .33, 1.16), (0, .27, 1.36), (0, .34, 1.5), (0, .42, 1.56)], [.05, .036, .034, .034, .036, .03])
    B.ojo((.066, .972, -1.108), .019, 0xe8b02a); B.pega(elipse((0, .934, -1.215), (.024, .017, .014)), 0xb8605a if tigre else 0x4a2a26, 'cab'); B.pega(cuerno((.030, .885, -1.17), (0, -1, 0), .045, .010, (0, 0, .2), 4, 6), 0xfff6e0, 'cab', True)
    for y in (.90, .912, .888):
        B.pega(tubo([(.085, y, -1.16), (.15, y + (y - .90) * 3 + .005, -1.14), (.21, y + (y - .90) * 6 - .01, -1.10)], [.0022, .0018, .0008], 3), 0xf6f0e4, 'cab', True)
    def pinta(p, n, c, ao):
        x, y, z = p.T; q = frac(p, 5, 5); c = c * (1 + .10 * frac(p, 9, 26)[:, None])
        cab = sm(-.84, -.90, z)
        if tigre:
            s = np.sin(z * 30 + 5.5 * (y - .7) * np.sign(.25 - z) + q * 1.9 + x * 5); L = sm(.50, .74, s) * sm(.42, .60, y + .12 * frac(p, 6, 9)) * (1 - cab); pata = sm(.60, .45, y) * (np.abs(z) < .75); L = np.maximum(L, pata * sm(.60, .80, np.sin(y * 48 + q * 1.5)) * sm(.05, .16, y) * .9); co = (z > .74); L = np.where(co, sm(.15, .45, np.sin(np.hypot(z - .7, y - .8) * 36)) , L); fr = cab * (y > .94); r = np.hypot(x, (y - .955) * 1.2); L = np.maximum(L, fr * sm(.55, .75, np.sin(r * 105 + np.arctan2(y - .95, x) * 1.5)) * sm(.04, .06, r)); L = np.maximum(L, cab * sm(.6, .8, np.sin(y * 105 + x * 40)) * sm(.07, .095, x) * (z > -1.08) * (y < .96)); c = mezcla(c, 0x17100c, L); c = mezcla(c, 0xf8efde, np.exp(-(((x - .064) / .032) ** 2 + ((y - 1.008) / .016) ** 2 + ((z + 1.09) / .05) ** 2)))
        else: c = mezcla(c, 0x7c5232, sm(.86, 1.0, y) * (1 - cab) * .55); c = mezcla(c, 0x33211a, sm(1.40, 1.5, z)); c = mezcla(c, 0x2c1a14, np.exp(-(((x - .062) / .02) ** 2 + ((y - .925) / .03) ** 2 + ((z + 1.15) / .04) ** 2)) * .9); c = mezcla(c, 0x3b271c, (y > 1.07) * cab * .8)
        c = mezcla(c, 0x120c0a, np.exp(-(((x - .06) / .026) ** 2 + ((y - .972) / .020) ** 2 + ((z + 1.108) / .034) ** 2)) * .9); return c
    return B.hornea(pinta, .0016)
def suido(nom, tipo): # jabalí, jabato y cerdo
    ja, cr, ce = tipo == 0, tipo == 1, tipo == 2; c, cl = [(0x5d4532, 0x7b624b), (0x9c6a3a, 0xc99a63), (0xe3a08f, 0xf0bba8)][tipo]; B = Bicho(nom, [0, -.02, -1.06], [.42, 1.12, .92], .0115, 8000 if cr else 5600, .045); Hs = B.hueso; g = 1.0 if ja else .93; hd = .05 if cr else 0
    Hs('pel', '', (0, .58, .30)); Hs('pec', 'pel', (0, .60, -.02)); Hs('cue', 'pec', (0, .62, -.38)); Hs('cab', 'cue', (0, .60, -.50)); Hs('man', 'cab', (0, .47, -.66)); Hs('or', 'cab', (.12, .73, -.55), True); Hs('co1', 'pel', (0, .66, .60)); Hs('co2', 'co1', (0, .56, .68))
    p = B.pon; p('pec', c, E((0, .60, -.24), (.215 * g, .275, .32))); 
    if ja: p('pec', c, E((0, .76, -.22), (.10, .13, .30)))
    p('pec', c, E((0, .555, .08), (.215, .235 if not ce else .27, .36))); p('pel', c, E((0, .59, .34), (.19, .235, .26))); p('cue', c, Ca((0, .62, -.38), (0, .59, -.56), .215, .18)); zs = [-.92, -.84, -.80][tipo]; ys = [.44, .47, .50][tipo]; rs = [.070, .066, .078][tipo]; p('cab', c, Ca((0, .60, -.54), (0, .53, -.70), .180 + hd, .135 + hd * .5)); p('cab', cl if not ja else c, Ca((0, .52, -.70), (0, ys + .01, zs + .02), .118, rs * .96), .05); p('cab', cl, E((.105, .52, -.63), (.065, .10, .09)), .04); p('man', cl, Ca((0, .44, -.66), (0, ys - .072, zs + .09), .075, .036), .012); p('cab', 0x8a6656 if ja else cl if cr else 0xe8897c, E((0, ys, zs), (rs * 1.08, rs * .94, .024), .22), .010); B.quita(E((rs * .40, ys + .004, zs - .024), (rs * .17, rs * .26, .024), .22), .005); p('cab', c, E((.085, .655, -.68), (.04, .020, .05)), .025)
    ot = (.115, .74, -.55); 
    if ce: p('orI', c, E((.125, .765, -.60), (.055, .080, .018), .75, -.55), .015); B.quita(E((.125, .765, -.618), (.036, .052, .014), .75, -.55), .008)
    else: p('orI', c, E((.125, .795, -.545), (.045, .088, .018), .25, -.45), .015); B.quita(E((.128, .80, -.566), (.026, .058, .016), .25, -.45), .008)
    patas(B, c, [(.12, .50, -.26), (.13, .32, -.22), (.13, .17, -.25), (.13, .055, -.25)], [(.12, .52, .36), (.14, .34, .28), (.13, .20, .42), (.13, .055, .38)], [.11, .074, .046, .042], [.145, .092, .048, .042], .012, (.048, .045, .058), 0x2c1f18 if not ce else 0xd98f7e)
    if ce: t = np.linspace(0, 1, 14); P = [(0.045 * np.sin(a * 11) * (a > .1), .67 + .045 * np.cos(a * 11) - .02, .585 + a * .12) for a in t]; B.pega(tubo(P, .016 - .008 * t, 6), c, 'co1')
    else: B.cad(['co1', 'co2'], c, [(0, .66, .57), (0, .56, .68), (0, .43, .69)], [.024, .015, .018])
    B.ojo((.118 + hd * .55, .600, -.710 - hd * .5), .0175 + hd * .10, 0x4a2a14)
    if ja:
        B.pega(cuerno((.060, .408, -.845), (.62, .70, -.30), .115, .017, (-.35, .35, .25), 6, 7), 0xf0e4c4, 'cab', True)
        R = np.random.default_rng(3)
        for i in range(34): u = i / 33; z = -.60 + u * .82; y = np.interp(z, [-.6, -.45, -.2, .1, .25], [.755, .835, .88, .80, .80]); [B.pega(cuerno((q * .02, y - .03, z), (q * .28 + R.uniform(-.1, .1), 1, .75), R.uniform(.09, .14) * (1 - .4 * u), .013, (0, 0, .4), 3, 4), 0x2c1e16, 'cue' if z < -.42 else 'pec') for q in (-1, 0, 1)]
        for i in range(5): B.pega(cuerno((.0, .44, .69), (R.uniform(-.3, .3), -1, .2), .10, .010, (0, 0, .2), 3, 4), 0x241811, 'co2')
    def pinta(p, n, c, ao):
        x, y, z = p.T; c = c * (1 + (.16 if not ce else .06) * frac(p * [1, 1, .4], 9, 30)[:, None])
        if cr: a = np.arctan2(x, y - .56); s = np.sin(a * 10.5 + .25 * frac(p, 3, 7) - .9); c = mezcla(c, 0xecd2a0, sm(.30, .62, s) * sm(-.46, -.34, z) * sm(.60, .50, z) * sm(.40, .47, y)); c = mezcla(c, 0x4c2e1a, sm(-.30, -.62, s) * sm(-.46, -.34, z) * sm(.60, .50, z) * sm(.40, .47, y) * .75)
        if ja: c = mezcla(c, 0x8d745a, sm(.55, .40, y) * sm(-.3, -.5, z) * .5); c = mezcla(c, 0x2e2018, sm(.76, .86, y) * .8)
        if ce: c = mezcla(c, 0x7a4a40, sm(.75, .95, frac(p, 21, 5)) * (z > -.4) * .8)
        return c
    return B.hornea(pinta, .0018 if not ce else .0006)
def ciervo():
    c, cl = 0xb8713a, 0xf0dfc2; B = Bicho('ciervo', [0, -.02, -1.08], [.34, 1.5, .82], .0105, 11000, .04); Hs = B.hueso; p = B.pon
    Hs('pel', '', (0, .88, .30)); Hs('pec', 'pel', (0, .88, -.02)); Hs('cue', 'pec', (0, .96, -.40)); Hs('cue2', 'cue', (0, 1.16, -.56)); Hs('cab', 'cue2', (0, 1.31, -.66)); Hs('man', 'cab', (0, 1.24, -.71)); Hs('or', 'cab', (.065, 1.36, -.64), True); Hs('co1', 'pel', (0, .96, .56))
    p('pec', c, E((0, .87, -.26), (.135, .195, .27))); p('pec', c, E((0, .855, .04), (.13, .165, .32))); p('pel', c, E((0, .88, .32), (.135, .18, .24))); p('pec', cl, E((0, .745, -.02), (.08, .08, .36))); p('cue', c, Ca((0, .93, -.38), (0, 1.14, -.55), .115, .078)); p('cue2', c, Ca((0, 1.14, -.55), (0, 1.30, -.655), .078, .06)); p('cue', cl, Ca((0, .86, -.44), (0, 1.10, -.62), .06, .045)); p('cab', c, E((0, 1.325, -.695), (.066, .068, .095))); p('cab', c, Ca((0, 1.305, -.75), (0, 1.245, -.90), .048, .028)); p('cab', cl, E((.018, 1.24, -.89), (.022, .02, .035)), .015); p('man', cl, Ca((0, 1.255, -.73), (0, 1.218, -.88), .026, .015), .01); p('orI', c, E((.125, 1.40, -.635), (.075, .034, .016), 0, .45), .012); B.quita(E((.13, 1.402, -.652), (.055, .021, .012), 0, .45), .006); p('co1', c, Ca((0, .97, .54), (0, .87, .64), .032, .03)); p('co1', cl, E((0, .87, .645), (.026, .05, .02)), .015)
    patas(B, c, [(.08, .80, -.28), (.085, .56, -.25), (.085, .31, -.27), (.085, .05, -.28)], [(.08, .80, .32), (.095, .60, .22), (.09, .38, .42), (.09, .05, .38)], [.075, .042, .024, .021], [.11, .062, .027, .022], .008, (.024, .035, .034), 0x8a5530)
    B.ojo((.056, 1.338, -.738), .0185, 0x1c0f08); B.pega(elipse((0, 1.255, -.925), (.019, .015, .010)), 0x1a1210, 'cab')
    def pinta(p, n, c, ao):
        x, y, z = p.T; c = c * (1 + .08 * frac(p, 9, 28)[:, None]); R = np.random.default_rng(8); m = sm(.86, 1.02, y) * (z > -.40) * (z < .6); c = mezcla(c, 0x7e4722, m * .55); f = np.zeros(len(p))
        for i in range(64): a = R.uniform(.1, 1.45); zz = R.uniform(-.40, .52); q = np.array([np.sin(a) * .135, .87 + np.cos(a) * .175, zz]); f = np.maximum(f, sm(.022, .012, np.linalg.norm((p - q) * [.8, 1, 1], axis=1)))
        c = mezcla(c, 0xfaf0dc, f * (y > .82)); c = mezcla(c, 0x1d1411, sm(.055, .035, y)); c = mezcla(c, 0xf4e8d2, np.exp(-(((x - .058) / .02) ** 2 + ((y - 1.32) / .035) ** 2 + ((z + .738) / .036) ** 2)) * .75); return c
    return B.hornea(pinta, .0008)
def mono():
    c, cl, pi = 0x4a3020, 0xf3e6cc, 0xe0a68c; B = Bicho('mono', [0, -.01, -.42], [.20, .56, .62], .0068, 6000, .02); Hs = B.hueso; p = B.pon
    Hs('pel', '', (0, .29, .12)); Hs('pec', 'pel', (0, .30, -.02)); Hs('cue', 'pec', (0, .345, -.13)); Hs('cab', 'cue', (0, .385, -.17)); Hs('man', 'cab', (0, .365, -.215)); [Hs(f'co{i + 1}', f'co{i}' if i else 'pel', q) for i, q in enumerate([(0, .315, .19), (0, .36, .28), (0, .45, .33), (0, .53, .37)])]
    p('pec', c, E((0, .30, -.07), (.070, .080, .10))); p('pec', c, E((0, .285, .03), (.062, .068, .11))); p('pel', c, E((0, .29, .13), (.064, .068, .08))); p('pec', 0xa8825c, E((0, .245, -.02), (.04, .035, .12))); p('cue', c, Ca((0, .325, -.11), (0, .375, -.16), .058, .055)); p('cue', cl, E((0, .322, -.158), (.056, .05, .04)))
    p('cab', c, E((0, .422, -.190), (.066, .056, .064))); p('cab', cl, E((0, .396, -.208), (.064, .048, .050)), .015); p('cab', pi, E((0, .394, -.232), (.043, .037, .029)), .01); p('cab', cl, E((0, .428, -.232), (.040, .012, .022)), .008); p('cab', pi, E((0, .374, -.260), (.027, .021, .024)), .012); p('man', pi, E((0, .353, -.252), (.022, .010, .022)), .006); B.quita(E((0, .3625, -.27), (.022, .0028, .02)), .003); p('cab', cl, E((.066, .398, -.182), (.013, .022, .014)), .008); p('cab', pi, E((.022, .4205, -.252), (.018, .0055, .008)), .006); B.quita(E((.0215, .407, -.268), (.0125, .0105, .012)), .005)
    for n, P, R, m in (('p', [(.058, .305, -.09), (.082, .195, -.055), (.072, .095, -.10), (.07, .022, -.115)], [.034, .024, .018, .014], -.03), ('t', [(.05, .27, .13), (.085, .185, .05), (.075, .085, .14), (.075, .022, .125)], [.044, .030, .019, .014], -.035)):
        for i in range(3): Hs(f'{n}{i + 1}', ('pec' if n == 'p' else 'pel') if i == 0 else f'{n}{i}I', P[i], True)
        for i in range(3): p(f'{n}{i + 1}I', c, Ca(P[i], P[i + 1], R[i], R[i + 1]))
        q = P[3]; p(f'{n}3I', 0x3a251a, E((q[0], .014, q[2] + m * .5), (.018, .012, .026)), .008); [p(f'{n}3I', 0x3a251a, Ca((q[0] + d * .011, .013, q[2] + m), (q[0] + d * .017, .009, q[2] + m * 2.1), .0062, .005), .004) for d in (-1, 0, 1)]; p(f'{n}3I', 0x3a251a, Ca((q[0] - .012, .013, q[2] + m * .3), (q[0] - .034, .010, q[2] + m), .006, .005), .004)
    T = catmull([(0, .305, .17), (0, .345, .28), (0, .44, .335), (0, .515, .385), (0, .535, .455), (0, .49, .495), (0, .452, .465), (0, .468, .43)], 4); hs = ['co1'] * 4 + ['co2'] * 4 + ['co3'] * 4 + ['co4'] * 20
    for i in range(len(T) - 1): p(hs[i], c, Ca(T[i], T[i + 1], .021 - i * .00038, .021 - (i + 1) * .00038), .008)
    B.ojo((.0208, .407, -.2520), .0098, 0x8a4a1c); B.pega(elipse((.006, .386, -.2835), (.0032, .0036, .003), 6, 4), 0x3a1c16, 'cab', True)
    R = np.random.default_rng(2)
    for i in range(26): a = R.uniform(-.7, 2.3); q = (.060 * np.cos(a) + .002, .398 + .052 * np.sin(a), -.196 + R.uniform(-.012, .012)); B.pega(cuerno(q, (np.cos(a), np.sin(a) * .7, .5), R.uniform(.016, .028), .0062, (0, -.2, .3), 2, 4), 0xf3e6cc if a < 1.0 else 0x4a3020, 'cab', True)
    def pinta(p, n, c, ao): x, y, z = p.T; c = c * (1 + .20 * frac(p * [1, 1, .5], 9, 75)[:, None]); return mezcla(c, 0x2a1a12, sm(.46, .478, y) * (z < -.1))
    return B.hornea(pinta, .0010)
def ave(nom, tipo, vuela): # 0 guacamayo rojo, 1 azul y amarillo, 2 tucán
    c, pe, al = [(0xd8241c, 0xe02c20, (0xd8241c, 0xf2b41c, 0x1f56c0)), (0x1c8fd0, 0xf5b21a, (0x1c9ad8, 0x1b7fd0, 0x1a4fb0)), (0x171a28, 0xf8f2de, (0x1b2036, 0x181c2e, 0x12141f))][tipo]; tu = tipo == 2; B = Bicho(nom, [0, -.62, -.42], [.22, .42, .62], .0072, 3600, .02); Hs = B.hueso; p = B.pon
    rot = 1.22 if vuela else 0 # el cuerpo: vertical posado, tumbado en vuelo
    def g(x, y, z): a, b = np.cos(rot), np.sin(rot); return (x, y * a + z * b * 1., -y * b + z * a) if vuela else (x, y, z)
    Hs('tor', '', (0, 0, 0)); Hs('cab', 'tor', g(0, .19, -.03)); Hs('col', 'tor', g(0, -.12, .07)); q = g(.07, .12, .0); Hs('al1', 'tor', q, True); Hs('al2', 'al1I', (.33, q[1], q[2] - .02) if vuela else (q[0] + .02, q[1] - .1, q[2] + .05), True)
    p('tor', c, E(g(0, .03, .01), (.078, .145, .080), rot + (.18 if not vuela else 0))); p('tor', pe if tipo else c, E(g(0, .04, -.036), (.068, .125, .058), rot + .12)); p('tor', c, Ca(g(0, -.05, .04), g(0, -.15, .085), .055, .026)); p('cab', c if not tu else 0x14161f, E(g(0, .215, -.035) if not vuela else (0, .02 + .06, -.235), (.058, .062, .066))); p('cab', pe if tu else c, Ca(g(0, .11, -.03), (g(0, .19, -.035) if not vuela else (0, .06, -.20)), .058, .052)); hc = np.array(g(0, .215, -.035) if not vuela else (0, .08, -.235))
    H3 = lambda x, y, z: (hc + [x, y, z]).tolist()
    if tu:
        B.k = .012; P = [H3(0, .004, -.045), H3(0, .012, -.12), H3(0, .0, -.19), H3(0, -.035, -.245)]; [p('cab', [0xf6a81e, 0xf28a1a, 0xe2571a][i], (lambda i: lambda X, Y, Z: capsula(X * 1.35, Y, Z, [P[i][0], *P[i][1:]], [P[i + 1][0], *P[i + 1][1:]], [.036, .034, .026][i], [.034, .026, .010][i]))(i), .010) for i in range(3)]; Q = [H3(0, -.024, -.045), H3(0, -.022, -.13), H3(0, -.034, -.215)]; [p('cab', 0xe8701c, Ca(Q[i], Q[i + 1], [.018, .016][i], [.016, .006][i]), .004) for i in range(2)]; B.quita(lambda X, Y, Z: np.maximum(np.abs(Y - np.interp(Z, [hc[2] - .24, hc[2] - .19, hc[2] - .12, hc[2] - .04], [hc[1] - .040, hc[1] - .020, hc[1] - .010, hc[1] - .012])) - .0024, Z - (hc[2] - .055)), .002)
    else:
        p('cab', 0xfaf3e6, E(H3(.020, -.004, -.038), (.040, .030, .032)), .006); P = [H3(0, .012, -.052), H3(0, .008, -.088), H3(0, -.018, -.112), H3(0, -.052, -.106)]; [p('cab', 0xe9d8b4 if tipo == 0 else 0x1d1a1c, Ca(P[i], P[i + 1], [.031, .026, .017][i], [.026, .017, .005][i]), .008) for i in range(3)]; p('cab', 0x16130f, E(H3(0, -.034, -.070), (.017, .015, .022)), .004)
    e = H3(.0545, .004, -.036) if not tu else H3(.0525, .008, -.026); 
    if tu: B.pega(elipse((e[0] - .010, e[1], e[2]), (.014, .023, .024)), 0xf08a1a, 'cab', True)
    B.ojo(e, .0092 if not tu else .0098, 0xf4d84a if not tu else 0x3a62b8)
    N0 = (0, 1, 0) if vuela else (0, .25, 1); C_ = lambda h: col(h)
    if vuela:
        y, z0 = .05, -.12
        for i in range(17): # remeras
            u = i / 16; x = .10 + u * .52; an = np.interp(u, [0, .55, 1], [0, .25, 1.15]); l = np.interp(u, [0, .5, 1], [.21, .27, .30]); a = (x if u < .8 else x - (u - .8) * .3, y - u * .004, z0 + .06 - .05 * np.sin(u * 3)); b = (a[0] + np.sin(an) * l, y - .004, a[2] + np.cos(an) * l); B.pega(pluma(a, b, .052, (0, 1, 0), .06), al[2], 'al2I' if x > .33 else 'al1I', True)
        for f, (h, l, n) in enumerate([(al[1], .15, 13), (al[0], .105, 12), (al[0], .07, 10)]):
            for i in range(n): u = i / (n - 1); x = .08 + u * (.48 - f * .03); an = np.interp(u, [0, .6, 1], [0, .25, .95]); a = (x, y + .006 + f * .005, z0 + .035 - f * .022 - .05 * np.sin(u * 3)); b = (a[0] + np.sin(an) * l, a[1] - .004, a[2] + np.cos(an) * l); B.pega(pluma(a, b, .050, (0, 1, 0), .05), h, 'al2I' if x > .33 else 'al1I', True)
        p('al1I', al[0], Ca((.05, y - .004, z0 + .02), (.33, y, z0 - .045), .024, .017)); p('al2I', al[0], Ca((.33, y, z0 - .045), (.55, y, z0 + .02), .017, .008)); B.k = .02
    else: # ala plegada: plumas en tejas sobre el costado
        for f, (h, n, l, y0) in enumerate([(al[2], 6, .30, -.02), (al[1], 6, .15, .045), (al[0], 6, .11, .095)]):
            for i in range(n): u = i / (n - 1); a = (.092 - u * .034 + f * .006, y0 + .025 - u * .03, -.030 + u * .085 + .01 * f); b = (a[0] * .45 + .012 * f, a[1] - l * (1 - .15 * u), a[2] + l * .42 - u * .02); nn = np.array([1 - u * .55, .22, .1 + u * .9]); nn /= np.linalg.norm(nn); B.pega(pluma(a, b, .050, nn, .05), h, 'al1I', True)
        p('al1I', al[0], E((.066, .085, .012), (.028, .058, .046), .3)); 
        for s in (0,): # patas agarradas a la rama
            B.pega(tubo([(.03, -.10, .0), (.034, -.145, -.012)], [.013, .010], 6), 0x3a3a40, 'tor', True); [B.pega(tubo([(.034, -.143, -.012), (.034 + d * .012, -.150, -.045), (.034 + d * .016, -.172, -.058)], [.009, .008, .003], 5), 0x34343a if not tu else 0x3f5f9a, 'tor', True) for d in (-1, 0, 1)]
    ct = [[0xd8241c, 0xd8241c, 0x1f56c0, 0x1f56c0], [0x1c8fd0, 0xf0a81c, 0x1c8fd0, 0xf0a81c], [0x14161f, 0x14161f, 0xf8f2de, 0x14161f]][tipo]
    for i in range(7): u = (i - 3) / 3; l = (.42 if not tu else .22) * (1 - .22 * abs(u)); a = np.array(g(u * .022, -.11, .075)); d = np.array((u * .22, -.90, .42)) if not vuela else np.array((u * .30, -.05, 1.)); d /= np.linalg.norm(d); B.pega(pluma(a + [0, 0, .003 * abs(u)], a + d * l, .036 if not tu else .044, (0, .42, .9) if not vuela else (0, 1, 0), .04), ct[i % 4], 'col')
    def pinta(p, n, c, ao):
        c = c * (1 + .07 * frac(p, 9, 80)[:, None]); r = p - hc
        if tu: c = mezcla(c, 0x14100f, sm(-.205, -.225, r[:, 2])); c = mezcla(c, 0x18120e, sm(.006, .002, np.abs(r[:, 2] + .058)) * (np.abs(r[:, 1]) < .05) * .9); c = mezcla(c, 0xf7c92c, sm(.004, .016, r[:, 1]) * (r[:, 2] < -.066) * (r[:, 2] > -.2) * .8); c = mezcla(c, 0xd23a22, np.exp(-((p[:, 1] - (-.10 if not vuela else 99)) / .02) ** 2) * (p[:, 2] > .02))
        elif tipo == 1: c = mezcla(c, 0x3fae6a, sm(.040, .054, r[:, 1]) * (r[:, 2] < .02) * (np.linalg.norm(r, axis=1) < .1)); c = mezcla(c, 0x141414, np.exp(-((np.linalg.norm(r - [0, -.038, -.02], axis=1) - .046) / .008) ** 2) * (r[:, 1] < -.03) * .8)
        if not tu: c = mezcla(c, 0x7a3030 if tipo == 0 else 0x30302e, (np.abs(np.sin(r[:, 1] * 260)) < .22) * (r[:, 0] > .03) * (np.abs(r[:, 1] + .012) < .022) * (r[:, 2] < -.02) * (r[:, 2] > -.06) * .55)
        return c
    return B.hornea(pinta)
def iguana():
    c, cl = 0x5fa53a, 0x9cc24a; B = Bicho('iguana', [0, -.01, -.52], [.34, .34, 1.22], .0085, 5600, .022); Hs = B.hueso; p = B.pon
    Hs('pel', '', (0, .10, .22)); Hs('pec', 'pel', (0, .12, 0)); Hs('cue', 'pec', (0, .15, -.20)); Hs('cab', 'cue', (0, .20, -.30)); Hs('man', 'cab', (0, .185, -.32)); [Hs(f'co{i + 1}', f'co{i}' if i else 'pel', q) for i, q in enumerate([(0, .095, .32), (0, .06, .52), (0, .035, .74), (0, .025, .96)])]
    p('pec', c, E((0, .125, -.08), (.075, .068, .17))); p('pec', cl, E((0, .095, .06), (.082, .058, .20))); p('pel', c, E((0, .105, .24), (.062, .055, .14))); p('cue', c, Ca((0, .145, -.17), (0, .20, -.30), .058, .048)); p('cab', 0x6fb58a, E((0, .222, -.355), (.044, .042, .070))); p('cab', 0x7fc09a, E((0, .205, -.415), (.030, .028, .042))); p('man', 0x9ccfa8, E((0, .182, -.375), (.032, .016, .062)), .006); p('cue', cl, E((0, .125, -.315), (.012, .060, .055), .2), .015); p('cab', 0xa9d6b4, E((.040, .185, -.318), (.012, .019, .019)), .005); B.quita(E((0, .194, -.41), (.05, .0022, .06)), .003); p('cab', c, E((.028, .245, -.37), (.017, .010, .028)), .01)
    T = catmull([(0, .10, .32), (0, .06, .52), (0, .035, .74), (0, .024, .96), (0, .016, 1.2)], 3); rs = np.linspace(.045, .007, len(T)); [p(f'co{min(4, i // 3 + 1)}', c, Ca(T[i], T[i + 1], rs[i], rs[i + 1])) for i in range(len(T) - 1)]
    for n, P, R, s in (('p', [(.055, .12, -.12), (.15, .13, -.08), (.165, .045, -.17), (.175, .012, -.19)], [.030, .024, .017, .013], -1), ('t', [(.05, .10, .24), (.16, .135, .17), (.17, .05, .27), (.19, .012, .24)], [.040, .031, .019, .014], -1)):
        for i in range(3): Hs(f'{n}{i + 1}', ('pec' if n == 'p' else 'pel') if i == 0 else f'{n}{i}I', P[i], True); 
        for i in range(3): p(f'{n}{i + 1}I', c, Ca(P[i], P[i + 1], R[i], R[i + 1]))
        q = P[3]; [B.pega(tubo([q, (q[0] + d * .024 + .012, .016, q[2] - .035), (q[0] + d * .042 + .016, .004, q[2] - .072)], [.010, .0075, .002], 5), 0x4c7a30, f'{n}3I', True) for d in (-1, -.3, .35, 1)]
    for i in range(46): u = i / 45; z = -.34 + u * 1.02; y = np.interp(z, [-.34, -.2, -.05, .2, .34, .52, .74], [.262, .210, .190, .160, .138, .098, .060]); l = np.interp(u, [0, .1, .45, 1], [.03, .062, .05, .012]); B.pega(cuerno((0, y - .008, z), (0, 1, .55), l, .0085, (0, 0, .4), 3, 4), 0xc88a4a if i % 2 else 0xdaa566, 'cab' if z < -.31 else 'cue' if z < -.18 else 'pec' if z < .13 else 'pel' if z < .33 else 'co1' if z < .5 else 'co2')
    for i in range(6): B.pega(cuerno((0, .085 + i * .004, -.29 - i * .012), (0, -1, -.1), .022, .005, (0, 0, .3), 2, 4), 0xd8b46a, 'cue')
    B.ojo((.0385, .232, -.388), .0088, 0xd8842a)
    def pinta(p, n, c, ao): x, y, z = p.T; e = np.sin(p[:, 0] * 150 + np.sin(z * 90)) * np.sin(z * 150) * np.sin(y * 150 + 1); c = c * (1 + .22 * e + .14 * frac(p, 4, 22))[:, None]; c = mezcla(c, 0x2f5a24, sm(.35, .75, np.sin(z * 31 + frac(p, 6, 9) * .8)) * (z > -.2) * (n[:, 1] > -.35) * np.where(z > .36, .95, .55)); return mezcla(c, 0xe0b254, sm(.5, .9, frac(p, 31, 14)) * (z < .4) * .4)
    return B.hornea(pinta, .0006)
def cangrejo():
    B = Bicho('cangrejo', [0, 0, -.22], [.20, .25, .20], .0042, 5200, .008); B.M = Molde([-.20, 0, -.22], [.20, .27, .22], .0044, False); Hs = B.hueso; p = B.pon; r = 0xd8301e
    Hs('tor', '', (0, .06, 0)); Hs('con', 'tor', (0, .09, .03)); Hs('oj', 'tor', (0, .09, -.06))
    # concha: tubo que crece en espiral hacia un lado
    n = 60; t = np.linspace(0, 1, n); a = t * 6.283 * 2.9; R = .066 * t ** 1.3 * 1.05 + .002; rr = .058 * t ** 1.15 + .004; cx = -.095 + .095 * t ** .8; P = [(.03 + .10 - .13 * t[i] ** .9, .128 + np.sin(a[i] - 1.2) * R[i] * .62, .045 + np.cos(a[i] - 1.2) * R[i] * .62) for i in range(n)]
    for i in range(n - 1): B.pon('con', 0xe0a566, Ca(P[i], P[i + 1], rr[i], rr[i + 1]), .006)
    p('tor', r, E((0, .062, -.045), (.036, .026, .050))); p('tor', r, E((0, .058, .0), (.040, .030, .045)))
    for s, q in ((1, 'I'), (-1, 'D')):
        for i, (z, an) in enumerate([(-.052, .45), (-.030, .05), (-.008, -.35)]):
            Hs(f'g{i}{q}', 'tor', (s * .03, .058, z)); Hs(f'h{i}{q}', f'g{i}{q}', (s * (.075 + .015 * i), .082, z - an * .055)); A = [(s * .03, .056, z), (s * (.075 + .015 * i), .084, z - an * .055), (s * (.112 + .012 * i), .045, z - an * .10), (s * (.128 + .010 * i), .004, z - an * .125)]; p(f'g{i}{q}', r, Ca(A[0], A[1], .010, .0115)); p(f'h{i}{q}', 0xc4261a, Ca(A[1], A[2], .0095, .008), .003); p(f'h{i}{q}', 0xb8402a, Ca(A[2], A[3], .0075, .0025), .003)
        k = 1.0 if s > 0 else .78; Hs(f'pz{q}', 'tor', (s * .035, .06, -.075)); Hs(f'pd{q}', f'pz{q}', (s * .075, .052, -.145)); p(f'pz{q}', r, Ca((s * .03, .060, -.07), (s * .078, .068, -.10), .013, .016 * k)); p(f'pz{q}', r, E((s * .078, .052, -.140), (.024 * k, .025 * k, .038 * k)), .006); p(f'pz{q}', 0xe04a30, Ca((s * .088, .048, -.165), (s * .072, .042, -.205), .012 * k, .003), .004); p(f'pd{q}', 0xe04a30, Ca((s * .064, .056, -.165), (s * .060, .046, -.200), .009 * k, .003), .003)
        p('oj', 0xe06a3a, Ca((s * .014, .080, -.075), (s * .020, .112, -.095), .0058, .0062), .004); B.pega(bola((s * .021, .119, -.098), .0108), 0x0a0606, 'oj'); B.pega(bola((s * .026, .124, -.106), .0030, 6, 4), 0xffffff, 'oj'); B.pega(tubo([(s * .008, .068, -.092), (s * .035, .11, -.15), (s * .06, .10, -.20)], [.0026, .0018, .0008], 4), 0xc43a24, 'tor')
    def pinta(p, n, c, ao):
        d = np.stack([np.linalg.norm(p - q, axis=1) - rr[i] for i, q in enumerate(P)], 1); i = d.argmin(1); m = d.min(1) < .004; an = a[i]; u = p - np.array(P)[i]; w = np.arctan2(np.linalg.norm(u[:, 1:] , axis=1) * np.sign(u[:, 1] * np.sin(an - 1.2) + u[:, 2] * np.cos(an - 1.2)), u[:, 0]); s = np.sin(an * 5.5 + w * 1.8 + .5 * frac(p, 3, 40)); k = sm(.0, .45, s); q = mezcla(np.broadcast_to(col(0xf2dcae), c.shape), 0xb8482c, k); q = mezcla(q, 0xe2a056, sm(.3, .9, np.sin(w * 7)) * .35); c = np.where(m[:, None], q, c * (1 + .28 * frac(p, 8, 90))[:, None]); return mezcla(c, 0xffb48a, (~m) * sm(.65, .9, frac(p, 12, 170)) * .5)
    # sin simetría
    M = B.M; old = B.hornea; return old(pinta)
def tortuga():
    c = 0x8fa05a; B = Bicho('tortuga', [0, -.16, -.72], [.86, .24, .64], .0095, 11000, .02); Hs = B.hueso; p = B.pon
    Hs('tor', '', (0, 0, 0)); Hs('cab', 'tor', (0, .02, -.42)); Hs('a1', 'tor', (.24, .0, -.27), True); Hs('a2', 'a1I', (.46, .0, -.27), True); Hs('b1', 'tor', (.20, -.01, .33), True)
    p('tor', 0x8a5a2c, lambda X, Y, Z: smax(elip(X, Y, Z, (0, -.01, .02), (.335, .165, .435 )), -.035 - Y, .02)); p('tor', 0xd9c98a, E((0, -.035, .0), (.29, .055, .39)), .01); p('cab', c, Ca((0, .012, -.36), (0, .04, -.50), .062, .058)); p('cab', c, E((0, .052, -.555), (.060, .056, .078))); p('cab', 0xb9b878, E((0, .035, -.61), (.036, .034, .040))); B.quita(E((0, .024, -.63), (.05, .0026, .05)), .003)
    fl = lambda P, g: (lambda X, Y, Z: smax(np.abs(Y + .05 * np.clip(X - .3, 0, 1)) - g, poli2d(np.array(P), np.array(P).min(0) - .2, np.array(P).max(0) + .2)(X, Z), .014)); A = np.r_[catmull([(.16, -.34), (.34, -.40), (.56, -.36), (.74, -.18), (.83, .04)], 5), catmull([(.80, .05), (.66, -.06), (.50, -.17), (.34, -.20), (.16, -.18)], 5)]; f = fl(A, .016); p('a1I', c, lambda X, Y, Z: np.maximum(f(X, Y, Z), X - .46)); p('a2I', c, lambda X, Y, Z: np.maximum(f(X, Y, Z), .46 - X), .006); C2 = catmull([(.12, .28), (.26, .32), (.36, .48), (.34, .60), (.22, .56), (.12, .42)], 5, True); p('b1I', c, fl(C2, .014)); p('tor', c, Ca((0, -.01, .42), (0, -.02, .53), .03, .006))
    B.ojo((.050, .072, -.585), .0125, 0x2a1a10)
    def pinta(p, n, c, ao):
        x, y, z = p.T; ca = (np.abs(((x / .335) ** 2 + (z - .02) ** 2 / .435 ** 2)) < 1.12) & (y > -.034 + .0) & (np.abs(z - .02) < .44); S_ = np.array([(0, -.28), (0, -.09), (0, .10), (0, .27), (.17, -.21), (.19, -.02), (.18, .17), (.12, .33), (.09, -.38)] + [(.32 * np.sin(a), .02 - .42 * np.cos(a)) for a in np.linspace(.25, 2.95, 11)]); d = np.sqrt((x[:, None] - S_[:, 0]) ** 2 + (z[:, None] - S_[:, 1]) ** 2); o = np.sort(d, 1); k = o[:, 1] - o[:, 0]; id_ = d.argmin(1); q = np.broadcast_to(col(0x9c5a26), c.shape) * (1 + .15 * np.sin(id_ * 2.4))[:, None]; q = mezcla(q, 0xd68a3e, sm(.02, .10, k) * .75); q = mezcla(q, 0x6a3a18, sm(.6, 1, np.sin(o[:, 0] * 190)) * .35); q = mezcla(q, 0xe8d49a, sm(.013, .004, k)); c = np.where(ca[:, None], q, c)
        d = 1; G = np.floor(p[:, [0, 2]] / .042 + .35 * np.floor(p[:, [2, 0]] / .042)); fr = np.abs(p[:, [0, 2]] / .042 + .35 * np.floor(p[:, [2, 0]] / .042) - G - .5).max(1); c = np.where((~ca)[:, None] & (n[:, 1] > .0)[:, None], mezcla(c, 0x5a5a2c, sm(.30, .40, .5 - fr + .0) * .0 + sm(.43, .36, fr) * .75), c); return c
    return B.hornea(pinta)
def serpiente():
    c = 0x3f9a4a; B = Bicho('serpiente', [0, -.01, -.98], [.09, .10, 1.06], .0055, 5200, .012); Hs = B.hueso; N = 11; zz = np.linspace(-.80, 1.0, N + 1); rr = np.interp(zz, [-.8, -.6, 0, .5, .8, 1.0], [.020, .029, .036, .030, .017, .004])
    for i in range(N): Hs(f's{i}', f's{i - 1}' if i else '', (0, .034, zz[i]))
    Hs('cab', 's0', (0, .034, -.80)); Hs('man', 'cab', (0, .028, -.82)); 
    for i in range(N): B.pon(f's{i}', c, Ca((0, rr[i] + .002, zz[i]), (0, rr[i + 1] + .002, zz[i + 1]), rr[i], rr[i + 1]))
    B.pon('cab', c, E((0, .034, -.855), (.034, .020, .052))); B.pon('cab', c, E((0, .031, -.905), (.021, .014, .026))); B.pon('man', 0xe6e08a, E((0, .019, -.875), (.026, .008, .046)), .004); B.ojo((.0275, .043, -.888), .0062, 0xf0d020); B.pega(tubo([(0, .026, -.925), (0, .028, -.965), (.012, .033, -.99)], [.0022, .0016, .0006], 4), 0xc02030, 'cab', True)
    def pinta(p, n, c, ao): x, y, z = p.T; a = np.arctan2(x, y - .032); ro = np.abs(((z * 5.2 + 9) % 1) - .5) * 2 + np.abs(a) * .62; c = mezcla(c, 0x1c4a26, sm(1.0, .88, ro)); c = mezcla(c, 0xf2d24a, sm(.10, .04, np.abs(ro - 1.02))); c = mezcla(c, 0xd9b030, sm(.45, .30, ro) * .9); c = mezcla(c, 0xeae6a4, sm(-.45, -.8, n[:, 1])); return c * (1 + .22 * np.sin(z * 420 + np.cos(a * 16) * 1.5))[:, None]
    return B.hornea(pinta)
SER = dict(tigre=lambda: felino('tigre', 1), puma=lambda: felino('puma', 0), jabali=lambda: suido('jabali', 0), jabato=lambda: suido('jabato', 1), cerdo=lambda: suido('cerdo', 2), ciervo=ciervo, mono=mono, guacaR=lambda: ave('guacaR', 0, 0), guacaRv=lambda: ave('guacaRv', 0, 1), guacaA=lambda: ave('guacaA', 1, 0), guacaAv=lambda: ave('guacaAv', 1, 1), tucan=lambda: ave('tucan', 2, 0), tucanv=lambda: ave('tucanv', 2, 1), iguana=iguana, cangrejo=cangrejo, tortuga=tortuga, serpiente=serpiente)
def uno(n):
    try: return n, SER[n]()
    except Exception as e: import traceback; print(n, traceback.format_exc()[-700:]); return n, None
if __name__ == '__main__':
    f = '../datos/fauna.js'; d = json.loads(open(f).read().split('=', 1)[1].rstrip(';\n')) if os.path.exists(f) else {}
    with Pool(4) as P:
        for n, q in P.imap_unordered(uno, sys.argv[1:] or list(SER)):
            if q: d[n] = q
    open(f, 'w').write('// mallas propias, hechas con herramientas/animales.py\nDERIVA.DATOS.fauna=' + json.dumps({k: d[k] for k in SER if k in d}, separators=(',', ':')) + ';\n'); print(os.path.getsize(f) // 1024, 'KB')
