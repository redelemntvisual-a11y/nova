"""Fauna de la isla.  python3 animales.py [nombre ...]   Mirando a −z, metros, el suelo en y = 0."""
import sys, time, os; from escultor import *; from multiprocessing import Pool
col = lambda h: (np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255.) ** 2.2
E = lambda c, r, rx=0, rz=0: (lambda X, Y, Z: elip(*gira(X, Y, Z, c, rx, rz), (0, 0, 0), r))
def gira(X, Y, Z, c, rx, rz):
    x, y, z = X - c[0], Y - c[1], Z - c[2]; a, b = np.cos(rx), np.sin(rx); y, z = y * a + z * b, -y * b + z * a; a, b = np.cos(rz), np.sin(rz); return x * a + y * b, -x * b + y * a, z
Ca = lambda a, b, r0, r1: (lambda X, Y, Z: capsula(X, Y, Z, a, b, r0, r1))
Cx = lambda a, b, r0, r1, ax: (lambda X, Y, Z: capsula((X - a[0]) / ax, Y, Z, (0, a[1], a[2]), ((b[0] - a[0]) / ax, b[1], b[2]), r0, r1) * (.5 + .5 * ax)) # miembro aplastado de lado
Lo = lambda E, p=2.2: (lambda L: lambda X, Y, Z: L(X, Y, Z))(Loft(E, p)) # tronco por estaciones: z, medio ancho, lomo, vientre, eje
zonas = lambda *Q, k=.4: [(h, (lambda a, b: lambda p: np.maximum(np.maximum(a - p[:, 2], p[:, 2] - b), 0) * k)(a, b)) for h, a, b in Q] # una pieza repartida entre huesos a lo largo de z
def frac(p, s, k=1.): # ruido barato y suave en 3D
    rng = np.random.default_rng(s); o = 0
    for i in range(7): d = rng.normal(size=3) * k * (1 + i * .5); o = o + np.sin(p @ d + rng.uniform(0, 6.28)) / (1 + i * .35)
    return o / 2.6
class Bicho:
    def __init__(s, nom, lo, hi, paso, tri, k=.03, rug=.9): s.nom, s.M, s.tri, s.k, s.P, s.H, s.X, s.neg, s.rug, s.resp = nom, Molde(lo, hi, paso), tri, k, [], [], [], [], rug, None
    def hueso(s, n, padre, p, par=False): s.H.append([n + ('I' if par else ''), padre, list(map(float, p))]); par and s.H.append([n + 'D', padre[:-1] + 'D' if padre and padre[-1:] == 'I' else padre, [-p[0], p[1], p[2]]])
    def pon(s, h, c, f, k=None): s.P.append((h, col(c), f, s.k if k is None else k))
    def cad(s, h, c, pts, rs, k=None): [s.pon(h if isinstance(h, str) else h[i], c, Ca(pts[i], pts[i + 1], rs[i], rs[i + 1]), k) for i in range(len(pts) - 1)]
    def quita(s, f, k=.01): s.neg.append((f, k))
    def pega(s, m, c, h, par=False, r=None): # pieza aparte: ojos, colmillos, púas, plumas; r: rugosidad
        v, n, t = m; c = np.broadcast_to(col(c) if isinstance(c, int) else c, v.shape); r = s.rug if r is None else r; s.X.append((v, n, t, c, h, r))
        if par: w = np.array([-1, 1, 1]); s.X.append((v * w, n * w, t[:, ::-1], c, h[:-1] + 'D' if h[-1:] == 'I' else h, r))
    def ojo(s, p, r, iris=0x2a1608, h='cab', brillo=True, blanco=None, mira=None, parp=None): # mira: hacia dónde asoma la pupila
        p = np.array(p, float); m = np.array(mira if mira else (1, 0, -.24) if s.nom != 'mono' else (.12, 0, -.9)); m = m / np.linalg.norm(m); q = .56 if s.nom != 'mono' else .47
        if blanco is not None: s.pega(bola(p - [r * .3, 0, 0], r * 1.25), blanco, h, True, .3)
        s.pega(bola(p, r), iris, h, True, .12); s.pega(bola(p + m * r * q, r * .64), 0x060403, h, True, .08); b = m + np.array([m[2] * -.3, .50, -.25]); b = p + b / np.linalg.norm(b) * r * .97
        if parp is not None: s.pega(bola(p + np.array([-.10, .80, .16]) * r, r * 1.08), parp, h, True, .6)
        if brillo: s.pega(bola(b, r * .22, 6, 5), 0xffffff, h, True, .1)
    def color(s, p, n, pinta): # color y rugosidad de cada vértice
        ao = s.M.ao(p, n, (s.M.h * 2, s.M.h * 5, s.M.h * 10)); D = np.stack([fn(p[:, 0:1], p[:, 1:2], p[:, 2:3])[:, 0] for _, _, fn, _ in s.P], 1); D = D - D.min(1, keepdims=True); w = np.exp(-D / (s.M.h * .42)); c = (w @ np.stack([q[1] for q in s.P])) / w.sum(1, keepdims=True); r = np.full(len(p), s.rug)
        if pinta: c = pinta(p, n, c, ao); c, r = c if isinstance(c, tuple) else (c, r)
        return c * (.30 + .78 * ao)[:, None], np.broadcast_to(r, len(p)), D
    def refina(s, p, n, t, c, tope): # parte las aristas donde cambia el color: rayas y manchas nítidas sin gastar en lo liso
        e = np.sort(np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.ravel(); g = np.sqrt(np.clip(c, 0, 1)); l = np.linalg.norm(p[u[:, 0]] - p[u[:, 1]], axis=1); d = np.abs(g[u[:, 0]] - g[u[:, 1]]).max(1); k = d * np.minimum(l / s.M.h, 3); k[(d < .10) | (l < s.M.h * .55)] = 0; k = np.where(l > s.M.h * 4.5, np.maximum(k, .05 * l / s.M.h), k)
        if (k > 0).sum() * 2 + len(t) > tope: q = max(0, (tope - len(t)) // 2); k[np.argsort(-k)[q:]] = 0
        m = np.full(len(u), -1); on = k > 0; m[on] = len(p) + np.arange(on.sum()); x = (p[u[on, 0]] + p[u[on, 1]]) / 2; bor = x[:, 0] < 1e-5; nn = s.M.normal(x); x = x - nn * np.clip(s.M.en(x), -s.M.h, s.M.h)[:, None] * .8
        if s.M.esp: x[:, 0] = np.where(bor, 0, np.maximum(x[:, 0], 2e-4))
        nn = s.M.normal(x)
        if s.M.esp: nn[bor, 0] = 0; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
        E3 = m[inv.reshape(3, -1)].T; T = []
        for (a, b, c_), (x0, x1, x2) in zip(t.tolist(), E3.tolist()):
            q = (x0 >= 0) + (x1 >= 0) + (x2 >= 0)
            if q == 0: T.append((a, b, c_)); continue
            if q == 3: T += [(a, x0, x2), (x0, b, x1), (x2, x1, c_), (x0, x1, x2)]; continue
            while not (x0 >= 0 and (q == 1 or x1 >= 0)): a, b, c_, x0, x1, x2 = b, c_, a, x1, x2, x0
            T += [(a, x0, c_), (x0, b, c_)] if q == 1 else [(x0, b, x1), (a, x0, x1), (a, x1, c_)]
        return np.r_[p, x].astype(F), np.r_[n, nn].astype(F), np.array(T)
    def hornea(s, pinta=None, piel=.0, fino=.68):
        t0 = time.time(); M = s.M; f = None
        for h, c, fn, k in s.P: d = fn(M.X, M.Y, M.Z).astype(F); f = d if f is None else smin(f, d, k)
        for fn, k in s.neg: f = smax(f, -fn(M.X, M.Y, M.Z).astype(F), k)
        if piel: f = f + piel * ruido(f.shape, 2.2, 3)
        p, n, t = M.malla(f, int(s.tri * fino))
        for _ in range(3 if fino < 1 else 0): c, _r, _d = s.color(p, n, pinta); p, n, t = s.refina(p, n, t, c, s.tri)
        c, ru, D = s.color(p, n, pinta); N = [h[0] for h in s.H]; B = np.full((len(p), len(N)), 9.)
        for i, q in enumerate(s.P):
            for h, pen in ([(q[0], None)] if isinstance(q[0], str) else q[0]): j = N.index(h); B[:, j] = np.minimum(B[:, j], D[:, i] + (pen(p) if pen else 0))
        B = np.exp(-B / (s.k * .8 + M.h))
        if s.resp: a, r = s.resp; m = sm(1.0, .35, np.linalg.norm((p - a) / r, axis=1)); i, j = N.index('pec'), N.index('res'); B[:, j] = B[:, i] * m; B[:, i] *= 1 - m
        sw = [N.index(a[:-1] + 'D') if a[-1] == 'I' and a[:-1] + 'D' in N else i for i, a in enumerate(N)]; Bd = B[:, [N.index(a[:-1] + ('I' if a[-1] == 'D' else 'D')) if a[-1] in 'ID' and a[:-1] + ('I' if a[-1] == 'D' else 'D') in N else i for i, a in enumerate(N)]]
        b = p[:, 0] > 1e-4; p2, n2, t2, c2, r2 = espeja(p, n, t, c, ru); B2 = np.r_[B, Bd[b]]
        L = [[p2], [n2], [t2], [c2], [B2], [r2]]; o = len(p2)
        for v, nn, tt, cc, h, rr in s.X: W = np.zeros((len(v), len(N))); W[:, N.index(h)] = 1; [a.append(q) for a, q in zip(L, (v, nn, np.array(tt) + o, cc, W, np.broadcast_to(rr, len(v))))]; o += len(v)
        p, n, t, c, B, ru = [np.concatenate(a) for a in L]; j = np.argsort(-B, 1)[:, :4]; w = np.take_along_axis(B, j, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)
        d = empaca(p.astype(F), n, c, t, r=ru); d['j'] = b64(j.astype('u1')); d['wi'] = b64(q.astype('u1')); id_ = {a: i for i, a in enumerate(N)}; d['h'] = [[a, id_[b_] if b_ else -1, *[round(v, 4) for v in q_]] for a, b_, q_ in s.H]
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
def pata(B, n, padre, J, M, c, k=.03): # J: hombro/cadera, codo/rodilla, muñeca/corvejón, nudillo, punta. M: músculos (hueso, función, color)
    for i in range(4): B.hueso(f'{n}{i + 1}', padre if i == 0 else f'{n}{i}I', J[i], True)
    for m in M: B.pon(f'{n}{m[0]}I', m[2] if len(m) > 2 and m[2] is not None else c, m[1], m[3] if len(m) > 3 else k)
def zarpa(B, n, J, c, g=1., garra=0x2a2420): # palma y cuatro dedos con uña
    x, y, z = J[3]; B.pon(f'{n}4I', c, E((x, .046 * g, z - .018 * g), (.054 * g, .044 * g, .062 * g)), .02)
    for i, (dx, l) in enumerate([(-.039, .086), (-.014, .108), (.014, .108), (.039, .086)]):
        q = (x + dx * g, .030 * g, z - l * g); B.pon(f'{n}4I', c, Ca((x + dx * .85 * g, .044 * g, z - .035 * g), q, .021 * g, .0225 * g), .006); B.pega(cuerno((q[0], .026 * g, q[2] - .017 * g), (0, -.35, -1), .024 * g, .0052 * g, (0, -.25, 0), 3, 5), garra, f'{n}4I', True, .35)
def pezuna(B, n, J, c, g=1., h=.05, sep=.0165): # dos uñas hendidas y dos espolones detrás
    x, y, z = J[3]; tx, ty, tz = J[4]
    for s in (-1, 1): B.pon(f'{n}4I', c, Cx((x + s * sep * g, h * 1.05, z - .004 * g), (tx + s * (sep + .001) * g, .010 * g, tz), .0175 * g, .020 * g, .82), .004); B.pega(cuerno((x + s * .014 * g, y + .004, z + .020 * g), (0, -.9, .5), .026 * g, .0085 * g, (0, 0, -.3), 3, 5), c, f'{n}3I', True, .45)
def felino(nom, tigre):
    c, cl = (0xe07a22, 0xf8ecd8) if tigre else (0xc08a55, 0xeedcc0); B = Bicho(nom, [0, -.02, -1.36], [.36, 1.22, 1.74], .0092, 13400 if tigre else 11000, .045, .9); Hs = B.hueso; p = B.pon; w = 1. if tigre else .88; cz = 1.16 if tigre else .99 # la cabeza del puma es más chica
    Hs('pel', '', (0, .76, .40)); Hs('pec', 'pel', (0, .78, -.05)); Hs('res', 'pec', (0, .68, -.08)); Hs('cue', 'pec', (0, .82, -.58)); Hs('cab', 'cue', (0, .985, -.88)); Hs('man', 'cab', (0, .93, -.99)); Hs('or', 'cab', (.085, 1.085, -.945), True); [Hs(f'co{i + 1}', f'co{i}' if i else 'pel', q) for i, q in enumerate([(0, .84, .70), (0, .64, .97), (0, .43, 1.14), (0, .33, 1.36)])]; B.resp = (np.array([.12, .66, -.10]), np.array([.16, .24, .40]))
    # tronco: cruz marcada, pecho hondo, vientre recogido y grupa redonda
    p(zonas(('pec', -9, .10), ('pel', .20, 9)), c, Lo([(-.74, .07, .88, .62, .76), (-.64, .125 * w, .945, .50, .72), (-.50, .165 * w, .995, .425, .70), (-.32, .180 * w, .975, .405, .68), (-.10, .178 * w, .935, .425, .68), (.12, .162 * w, .925, .475, .70), (.30, .142 * w, .945, .555, .74), (.46, .146 * w, .955, .60, .77), (.60, .125 * w, .925, .62, .78), (.72, .075, .87, .68, .78), (.78, .02, .82, .74, .78)]))
    p('pec', c, E((.120 * w, .79, -.46), (.070, .200, .125), -.25), .035); p('pec', c, E((.075 * w, .665, -.60), (.085, .135, .095)), .07) # paletilla y punta del pecho
    p('cue', c, Cx((0, .815, -.56), (0, .955, -.86), .165 * w, .118 * w, .86)); p('cue', c, Cx((0, .715, -.62), (0, .87, -.88), .125 * w, .088 * w, .86))
    Z = lambda x, y, z: (x * cz, .985 + (y - .985) * cz, -.88 + (z + .88) * cz); R = lambda *q: tuple(v * cz for v in q)
    p('cab', c, E(Z(0, 1.0, -.972), R(.116, .106, .125))); p('cab', c, E(Z(.074, .952, -1.015), R(.060, .066, .078)), .03); p('cab', c, Cx(Z(0, 1.0, -1.055), Z(0, .963, -1.152), .064 * cz, .044 * cz, .95), .035); p('cab', c, E(Z(.047, 1.021, -1.066), R(.040, .016, .036), .1, .30), .022)
    p('cab', cl, E(Z(.035, .917, -1.140), R(.046, .041, .048)), .022); p('man', cl, E(Z(0, .874, -1.095), R(.050, .029, .070), .12), .010); p('cab', cl if tigre else c, E(Z(.088, .905, -.955), R(.048, .090, .070) if tigre else R(.040, .062, .070), .15, .15), .035)
    p('orI', c, E(Z(.097, 1.105, -.945), R(.046, .054, .020), .2, -.35), .015); B.quita(E(Z(.101, 1.112, -.970), R(.029, .037, .019), .2, -.35), .008); B.quita(E(Z(0, .8965, -1.155), R(.066, .0042, .070)), .003); B.quita(E(Z(0, .915, -1.196), R(.0035, .028, .02)), .004)
    F1 = [(.120 * w, .74, -.52), (.135 * w, .475, -.365), (.130 * w, .185, -.425), (.130 * w, .055, -.468), (.13 * w, .03, -.57)]; g = .97 if tigre else .84; a = F1[0][0]; b = F1[1][0]; d = F1[2][0]
    pata(B, 'p', 'pec', F1, [(1, Cx(F1[0], F1[1], .112, .080, .74)), (1, E((b + .004, .60, -.36), (.056, .135, .085), .25)), (2, Cx(F1[1], (b, .36, -.385), .066 * g, .064 * g, .86), None, .022), (2, Ca((b, .36, -.385), F1[2], .062 * g, .043 * g), None, .02), (2, E((b, .485, -.318), (.030, .042, .030)), None, .018), (3, Ca(F1[2], F1[3], .047 * g, .044 * g), None, .02)], c); zarpa(B, 'p', F1, c, 1.06 if tigre else .90)
    T1 = [(.095 * w, .77, .48), (.140 * w, .475, .325), (.125 * w, .275, .640), (.125 * w, .055, .560), (.125 * w, .03, .46)]; b = T1[1][0]; d = T1[2][0]
    pata(B, 't', 'pel', T1, [(1, E((.112 * w, .665, .475), (.082, .215, .170), .28)), (1, E((.112 * w, .565, .375), (.060, .135, .075), -.35)), (2, Cx(T1[1], (b, .385, .475), .080 * g, .060 * g, .8), None, .025), (2, Cx((b, .385, .475), T1[2], .058 * g, .034 * g, .85), None, .02), (2, E((d, .292, .668), (.021, .036, .024), .4), None, .014), (3, Ca(T1[2], (d, .13, .592), .036 * g, .036 * g), None, .016), (3, Ca((d, .13, .592), T1[3], .036 * g, .042 * g), None, .016)], c); zarpa(B, 't', T1, c, .98 if tigre else .84)
    q = [(0, .845, .68), (0, .775, .82), (0, .64, .97), (0, .53, 1.07), (0, .43, 1.14), (0, .355, 1.24), (0, .325, 1.37), (0, .345, 1.50), (0, .41, 1.60), (0, .46, 1.63)]; r = [.058, .047, .042, .040, .040, .040, .041, .043, .042, .030]; B.cad(['co1', 'co1', 'co2', 'co2', 'co3', 'co3', 'co4', 'co4', 'co4'], c, q, r, .02)
    B.ojo(Z(.0560, .9865, -1.094), .0175 * cz, 0xe8a820 if tigre else 0xc89a40, mira=(.42, -.05, -1), parp=0x1a100c); B.pega(elipse(Z(0, .947, -1.186), R(.027, .015, .014)), 0xc0685e if tigre else 0x4a2a26, 'cab', r=.35); B.pega(cuerno(Z(.031, .897, -1.165), (0, -1, 0), .016 * cz, .0070 * cz, (0, 0, .2), 4, 6), 0xfff6e0, 'cab', True, .3)
    for i, y in enumerate((.908, .920, .932)): B.pega(tubo(catmull([Z(.068, y, -1.155), Z(.14, y + (i - 1) * .014 + .006, -1.135), Z(.20, y + (i - 1) * .034 - .012, -1.09)], 2), np.linspace(.0017, .0004, 5), 3), 0xf6f0e4, 'cab', True)
    def pinta(p, n, c, ao):
        x, y, z = p.T; q = frac(p, 5, 5); cab = sm(-.80, -.88, z); X, Y, W = x / cz, .985 + (y - .985) / cz, -.88 + (z + .88) / cz; tr = (z > -.8) * (z < .78); lom = np.interp(z, [-.74, -.5, -.1, .3, .46, .72], [.88, .995, .935, .945, .955, .87]); vie = np.interp(z, [-.74, -.5, -.3, .1, .3, .5, .72], [.62, .43, .405, .47, .555, .60, .68]); u = (y - vie) / (lom - vie)
        if tigre: c = mezcla(c, 0xb9541a, sm(.72, 1., u) * tr * .75); c = mezcla(c, 0xf2a553, sm(.55, .25, u) * tr * .55)
        else: c = mezcla(c, 0x8a5a36, sm(.70, 1., u) * tr * .8 * sm(-.92, -.45, z)); c = mezcla(c, 0xd9ab78, sm(.55, .25, u) * tr * .6)
        inte = sm(-.15, -.7, n[:, 0]) * (y < .62) * (np.abs(z) < .8) * (z > -.75); bl = np.maximum(sm(.20, .02, u + .05 * q) * sm(.1, -.35, n[:, 1]) * tr * sm(.17, .10, x), inte * .75); bl = np.maximum(bl, sm(.86, .74, y - .30 * (-.62 - z)) * (z < -.56) * (z > -.92) * sm(.10, .05, x) * .95); peto = bl > .3; bl = np.maximum(bl, sm(.10, .055, y) * .45 * (z < .75)); c = mezcla(c, cl, bl)
        if tigre:
            s = np.sin(z * 34 + 4.5 * (y - .7) * np.sign(.22 - z) + q * 1.9 + 1.2 * np.sin(y * 9 + z * 3)); L = sm(.42, .56, s - .75 * sm(.50, .10, u) - .35 * np.clip(frac(p, 12, 7), -.6, 1)) * sm(.02, .25, u) * (1 - cab) * tr
            pat = sm(.60, .52, y + .05 * q) * (np.abs(z) < .78) * (z > -.70); L = np.maximum(L * (1 - pat) * ~(peto & (x < .10)), pat * sm(.66, .78, np.sin(y * 44 + q * 1.5 + x * 8)) * sm(.13, .20, y) * sm(.45, .30, y * .8) * sm(-.3, .5, n[:, 0]))
            co = z > .74; L = np.where(co, sm(.10, .30, np.sin(np.hypot(z - .7, y - .82) * 33)) * (z < 1.50) + (z >= 1.50), L)
            fr = cab * (Y > .985) * (W > -1.09); r = np.hypot(X, (Y - .975) * 1.1); L = np.maximum(L, fr * sm(.50, .66, np.sin(r * 178 + .9 * np.sin(X * 60) + 1.2)) * sm(.034, .045, r) * sm(.004, .010, X)); L = np.maximum(L, cab * sm(.55, .72, np.sin(np.hypot(X - .02, (W + 1.08) * 1.1) * 88 + 1.2)) * sm(.075, .095, X) * (Y < .985) * (W > -1.03))
            c = mezcla(c, 0xfaf1e0, cab * np.maximum(np.exp(-(((X - .062) / .036) ** 2 + ((Y - 1.024) / .017) ** 2 + ((W + 1.075) / .05) ** 2)), np.exp(-(((X - .085) / .034) ** 2 + ((Y - .940) / .034) ** 2 + ((W + 1.06) / .05) ** 2)) * .9)); c = mezcla(c, 0x16100c, L)
        else: c = mezcla(c, 0x2e1e16, sm(1.42, 1.50, z)); c = mezcla(c, 0x33201a, cab * np.exp(-(((X - .066) / .020) ** 2 + ((Y - .930) / .026) ** 2 + ((W + 1.120) / .04) ** 2)) * .95); c = mezcla(c, 0xf2e4cc, cab * np.exp(-(((X - .058) / .03) ** 2 + ((Y - 1.018) / .012) ** 2 + ((W + 1.075) / .04) ** 2)) * .8); c = mezcla(c, 0x3b271c, sm(1.085, 1.12, Y) * cab * (n[:, 2] > -.2) * .85)
        if tigre: c = mezcla(c, 0x16100c, sm(1.095, 1.12, Y) * cab * (n[:, 2] > -.1)); 
        c = mezcla(c, 0xf3dfc4 if tigre else 0xe6cba6, cab * np.exp(-(((X - .100) / .024) ** 2 + ((Y - 1.108) / .030) ** 2) ** 2) * (n[:, 2] < -.2) * .9)
        c = mezcla(c, 0x120c0a, cab * np.exp(-(((X - .056) / .025) ** 2 + ((Y - .985) / .0205) ** 2 + ((W + 1.09) / .032) ** 2) ** 2) * .95); c = mezcla(c, 0x5a2a26, cab * sm(.010, .004, np.abs(Y - .8965)) * (W < -1.09) * .9); c = mezcla(c, 0x3a2622, cab * (np.abs(np.sin(Y * 420)) > .8) * (X > .035) * (Y < .932) * (Y > .905) * (W < -1.12) * .6)
        return c * (1 + .09 * frac(p, 9, 26)[:, None])
    return B.hornea(pinta, .0010)
def suido(nom, tipo): # jabalí, jabato y cerdo
    ja, cr, ce = tipo == 0, tipo == 1, tipo == 2; c, cl = [(0x5a4230, 0x86694e), (0xa06a38, 0xd2a468), (0xe8a594, 0xf4c4b2)][tipo]; B = Bicho(nom, [0, -.02, -1.10], [.40, 1.10, .94], .0105, [9300, 9000, 7600][tipo], .04, .92 if not ce else .72); Hs = B.hueso; p = B.pon; osc = 0x2a1d17 if ja else 0x3a261a if cr else 0x8a5a4e
    # estaciones z, medio ancho, lomo, vientre, eje: el jabalí es todo cruz y cabeza; el cerdo, barril y jamón; la cría, cabezona y corta
    TR = [[(-.58, .10, .80, .46, .63), (-.46, .165, .875, .37, .62), (-.30, .198, .925, .315, .60), (-.12, .200, .895, .30, .59), (.06, .192, .835, .315, .57), (.24, .176, .80, .36, .57), (.42, .160, .785, .415, .59), (.55, .125, .735, .46, .60), (.625, .06, .665, .52, .60)],
          [(-.50, .12, .75, .47, .62), (-.38, .170, .795, .39, .60), (-.22, .185, .815, .355, .59), (-.02, .180, .805, .35, .58), (.18, .176, .795, .375, .58), (.36, .165, .785, .43, .60), (.50, .125, .745, .48, .61), (.57, .06, .68, .55, .61)],
          [(-.56, .13, .76, .45, .61), (-.42, .185, .815, .36, .59), (-.24, .208, .835, .305, .57), (-.02, .222, .835, .27, .555), (.18, .218, .835, .285, .56), (.36, .200, .825, .36, .59), (.52, .155, .795, .43, .61), (.62, .075, .71, .53, .62)]][tipo]
    CA = [[(-.40, .14, .84, .42, .63), (-.52, .152, .815, .405, .61), (-.64, .128, .715, .395, .555), (-.75, .088, .605, .395, .50), (-.86, .060, .535, .400, .468), (-.96, .052, .505, .402, .452), (-1.015, .052, .500, .398, .448)],
          [(-.36, .13, .77, .46, .62), (-.48, .160, .785, .435, .61), (-.60, .140, .715, .425, .57), (-.70, .094, .610, .425, .525), (-.80, .064, .555, .435, .495), (-.86, .058, .545, .435, .490)],
          [(-.38, .14, .78, .44, .61), (-.52, .162, .785, .405, .60), (-.64, .138, .710, .395, .555), (-.74, .098, .610, .405, .51), (-.84, .074, .565, .415, .49), (-.90, .070, .560, .415, .488)]][tipo]
    zm, ys = CA[-1][0], CA[-1][4]; re = np.array([x[0] for x in CA])[::-1]; enc = lambda z, j: float(np.interp(z, re, [x[j] for x in CA][::-1])); zo = [-.665, -.615, -.655][tipo]; xo = enc(zo, 1) * [.86, .87, .84][tipo]; yo = enc(zo, 4) + (enc(zo, 2) - enc(zo, 4)) * [.60, .42, .56][tipo]; oj = [.0175, .027, .0175][tipo]
    Hs('pel', '', (0, .58, .30)); Hs('pec', 'pel', (0, .60, -.02)); Hs('res', 'pec', (0, .56, -.05)); Hs('cue', 'pec', (0, .64, -.40)); Hs('cab', 'cue', (0, .62, -.52)); Hs('man', 'cab', (0, .46, zo - .01)); Hs('or', 'cab', (.10, enc(-.54, 2) - .03, -.54), True); Hs('co1', 'pel', (0, TR[-2][2] - .03, .59)); Hs('co2', 'co1', (0, TR[-2][2] - .14, .68)); B.resp = (np.array([.13, .56, -.02]), np.array([.17, .25, .38]))
    p(zonas(('pec', -9, .06), ('pel', .16, 9)), c, Lo(TR)); p(zonas(('cue', -.52, -.36), ('cab', -9, -.56), k=.6), c, Lo(sorted(CA)), .05)
    p('pec', c, E((.125, .60, -.34), (.078, .20, .13), -.15), .03) # paletilla
    if ja: p('pec', c, E((0, .84, -.30), (.055, .10, .26)), .05)
    p('cab', cl, E((xo * .80, enc(zo, 4) - .045, zo + .03), (.045, .075, .085)), .035); ja and p('cab', c, E((xo * .74, yo + oj * 1.2, zo - .01), (.028, .010, .034), .15, .2), .022) # carrillo y ceja
    for q in (zm + .10, zm + .17): B.quita(E((0, ys + .085, q), (.045, .006, .010)), .008) # arrugas del morro
    p('cab', 0x9a6e5c if ja else 0x7a5240 if cr else 0xe88c80, E((0, ys + .004, zm - .008), ([.062, .064, .080][tipo], [.058, .058, .074][tipo], .020), .16), .008); B.quita(E((.024, ys + .008, zm - .030), (.0115, .017, .022), .16), .004)
    B.quita(E((0, CA[-2][3] + .030, zm + .125), (.09, .0042, .105), .05), .004); p('man', cl, Ca((0, CA[-3][3] + .035, zo), (0, CA[-1][3] + .012, zm + .055), .046, .026), .012)
    yr = enc(-.54, 2); 
    if ce: p('orI', c, E((.108, yr + .004, -.555), (.045, .017, .05), .1, -.55), .02); p('orI', c, E((.142, yr - .022, -.622), (.056, .0135, .088), -.42, -.62), .02)
    else: p('orI', c, E((.118, yr + .045, -.535), (.046, .090 if ja else .078, .019), .25, -.50), .015); B.quita(E((.122, yr + .055, -.557), (.027, .062 if ja else .052, .016), .25, -.50), .007)
    g = [1., 1.0, 1.12][tipo]; F1 = [(.118, .58, -.33), (.128, .365, -.215), (.125, .200, -.262), (.125, .078, -.258), (.125, .012, -.300)]; T1 = [(.100, .58, .36), (.135, .385, .270), (.122, .235, .455), (.122, .078, .405), (.122, .012, .362)]
    pata(B, 'p', 'pec', F1, [(1, Cx(F1[0], F1[1], .110, .062 * g, .75)), (1, E((.128, .455, -.225), (.042, .095, .065))), (2, Cx(F1[1], F1[2], .056 * g, .035 * g, .85), None, .02), (2, E((.125, .200, -.262), (.034 * g, .034, .034 * g)), None, .012), (3, Ca(F1[2], (.125, .115, -.258), .030 * g, .0265 * g), osc if not ce else None, .012), (3, Ca((.125, .115, -.258), F1[3], .0265 * g, .031 * g), osc if not ce else None, .012)], c); pezuna(B, 'p', F1, osc if not ce else 0x7a5046, 1.12 * g)
    pata(B, 't', 'pel', T1, [(1, E((.128, .55, .40), (.095 if ce else .086, .190, .165), .2)), (1, E((.128, .455, .315), (.064, .11, .080), -.3)), (2, Cx(T1[1], T1[2], .066 * g, .034 * g, .8), None, .022), (2, E((.122, .252, .482), (.018, .030, .020), .4), None, .012), (3, Ca(T1[2], (.122, .12, .418), .031 * g, .0265 * g), osc if not ce else None, .012), (3, Ca((.122, .12, .418), T1[3], .0265 * g, .031 * g), osc if not ce else None, .012)], c); pezuna(B, 't', T1, osc if not ce else 0x7a5046, 1.10 * g)
    yc = TR[-2][2] - .025
    if ce: t = np.linspace(0, 1, 16); B.pega(tubo([(0.036 * np.sin(a * 11) * (a > .08), yc + .036 * np.cos(a * 11) - .036, .625 + a * .10) for a in t], .0155 - .008 * t, 6), c, 'co1')
    else:
        B.cad(['co1', 'co1', 'co2'], c, [(0, yc, .59), (0, yc - .035, .655), (0, yc - .12, .69), (0, yc - .24, .69)], [.024, .017, .013, .011], .012)
        for i in range(9): B.pega(cuerno((.0, yc - .205 - .005 * i, .69), (np.sin(i * 2.4) * .28, -1, np.cos(i * 2.4) * .28), .10, .0075, (0, 0, 0), 2, 4), 0x201610, 'co2')
    B.ojo((xo, yo, zo), oj, 0x5a3414 if not cr else 0x2e180c, mira=(1, .08, -.5))
    if ja:
        B.pega(cuerno((.046, .418, -.905), (.80, .42, -.42), .125, .0165, (-.62, .62, .18), 8, 7), 0xf2e6c8, 'cab', True, .28); B.pega(cuerno((.044, .425, -.955), (.75, .50, -.2), .060, .0115, (-.5, .5, .2), 5, 6), 0xe8d8b4, 'cab', True, .28)
        R = np.random.default_rng(3); Zc = np.linspace(-.66, .30, 44); Y = lambda z: np.interp(z, [-.66, -.52, -.46, -.30, -.12, .06, .24, .4], [.72, .85, .905, .965, .935, .850, .800, .77])
        for i, z in enumerate(Zc): # crin: mechones echados hacia atrás, más largos sobre la cruz
            l = np.interp(z, [-.66, -.45, -.2, .30], [.055, .115, .125, .05])
            for q in (-1, -.35, .35, 1): B.pega(cuerno((q * .026, Y(z) - .022 - .010 * abs(q), z + R.uniform(-.012, .012)), (q * .30 + R.uniform(-.12, .12), 1, .85 + R.uniform(-.2, .2)), l * R.uniform(.75, 1.2), .0115, (0, -.15, .5), 3, 3), [0x1c130e, 0x2c1e16, 0x4a3424][R.integers(3)], 'cab' if z < -.56 else 'cue' if z < -.42 else 'pec' if z < .10 else 'pel')
    LZ, LY, VY = [np.array([q[j] for q in TR]) for j in (0, 2, 3)]
    def pinta(p, n, c, ao):
        x, y, z = p.T; u = (y - np.interp(z, LZ, VY)) / (np.interp(z, LZ, LY) - np.interp(z, LZ, VY)); tr = sm(-.62, -.44, z); cab = 1 - tr; pt = sm(.42, .34, y) * (z > -.5); r = np.full(len(p), B.rug)
        if ja: c = mezcla(c, 0x2a1c15, sm(.55, 1., u) * tr * .85); c = mezcla(c, 0x7d6148, sm(.45, .12, u) * tr * .6); c = mezcla(c, 0xa08466, cab * np.exp(-((y - .455 - .25 * np.maximum(z + .8, 0)) / .035) ** 2) * (z < -.64) * (z > zm + .05) * .75); c = mezcla(c, 0x2a1c15, sm(.66, .80, y) * cab * .75); c = mezcla(c, osc, sm(.30, .16, y) * (z > -.5)); c = c * (1 + .22 * frac(p * [1, 1.4, .30], 9, 60) * sm(.2, .34, y))[:, None]
        if cr: s = np.interp(z, [-.5, 0, .55], [0, .02, .03]); v = u + s; e = .5 + .5 * np.cos((v - .92) * 6.2832 * 3.6 + .35 * frac(p * [1, 1, .4], 3, 9)); m = sm(-.50, -.42, z + .1 * (1 - u)) * sm(.58, .50, z) * sm(.24, .34, u); c = mezcla(c, 0x5a351c, sm(.45, .20, e) * m * .85); c = mezcla(c, 0xf2dcae, sm(.60, .76, e) * m); c = mezcla(c, 0x4a2c1a, sm(.93, 1., u) * tr * sm(.05, .02, x) * .9); c = mezcla(c, 0xdcb684, sm(.24, .05, u) * tr * .7); c = mezcla(c, osc, sm(.27, .13, y) * (z > -.5)); c = c * (1 + .10 * frac(p * [1, 1, .4], 9, 40))[:, None]
        if ce: c = mezcla(c, 0xfad6c6, sm(.40, .10, u) * tr * .6); c = mezcla(c, 0xd98676, sm(.80, 1., u) * tr * .35); c = mezcla(c, 0xd97c70, np.maximum(sm(zm + .16, zm + .03, z) * .5, sm(.20, .08, y) * .6)); man_ = np.max([sm(1.08, .92, np.linalg.norm((p - a) / b, axis=1) + .16 * frac(p, 4, 16)) for a, b in (((.16, .72, .30), (.16, .13, .15)), ((.2, .55, -.12), (.12, .09, .12)), ((.05, .84, -.20), (.10, .10, .10)), ((.14, .70, -.52), (.10, .10, .05)))], 0); c = mezcla(c, 0x6e4238, man_ * .85); c = c * (1 + .05 * frac(p, 9, 26))[:, None]
        c = mezcla(c, 0x3a1c18, (np.abs(y - (CA[-2][3] + .030) - .05 * (z - zm - .06)) < .0055) * (z < zo - .02) * (.85 if not ce else .6)); c = mezcla(c, 0xd9a088 if not ce else 0xf2b0a0, (y > yr) * (z < -.50) * (n[:, 2] < -.3) * (x > .09) * (.45 if ja else .7) * (not ce))
        c = mezcla(c, 0x140d0a, np.exp(-(((x - xo) / (oj * 1.6)) ** 2 + ((y - yo) / (oj * 1.25)) ** 2 + ((z - zo) / (oj * 1.75)) ** 2) ** 2) * (.9 if not ce else .55)); hoc = sm(zm + .014, zm + .002, z); r = np.where(hoc > .5, .38, r); r = np.where(y < .058, .42, r); return c, r
    return B.hornea(pinta, .0014 if not ce else .0005)
def ciervo():
    c, cl = 0xb8713a, 0xf4e6cc; B = Bicho('ciervo', [0, -.02, -1.04], [.24, 1.50, .74], .0092, 11500, .035); Hs = B.hueso; p = B.pon
    Hs('pel', '', (0, .90, .30)); Hs('pec', 'pel', (0, .90, -.02)); Hs('res', 'pec', (0, .85, -.10)); Hs('cue', 'pec', (0, .96, -.40)); Hs('cue2', 'cue', (0, 1.17, -.56)); Hs('cab', 'cue2', (0, 1.32, -.66)); Hs('man', 'cab', (0, 1.27, -.72)); Hs('or', 'cab', (.055, 1.375, -.645), True); Hs('ast', 'cab', (0, 1.39, -.67)); Hs('co1', 'pel', (0, 1.0, .55)); B.resp = (np.array([.10, .86, -.10]), np.array([.12, .20, .32]))
    p(zonas(('pec', -9, .06), ('pel', .16, 9)), c, Lo([(-.52, .055, 1.02, .80, .91), (-.42, .098, 1.065, .715, .90), (-.28, .122, 1.090, .655, .87), (-.10, .130, 1.055, .655, .86), (.08, .124, 1.035, .695, .87), (.24, .112, 1.045, .755, .90), (.38, .118, 1.055, .775, .92), (.50, .098, 1.030, .80, .925), (.58, .055, .985, .84, .92), (.62, .02, .95, .88, .92)]))
    p('pec', c, E((.078, .92, -.33), (.045, .155, .085), -.3), .025); p('pec', c, E((.055, .80, -.43), (.055, .085, .06)), .035)
    p('cue', c, Cx((0, .935, -.38), (0, 1.15, -.55), .120, .076, .72)); p('cue2', c, Cx((0, 1.15, -.55), (0, 1.31, -.645), .074, .056, .8))
    p('cab', c, E((0, 1.348, -.695), (.056, .058, .080))); p('cab', c, E((.026, 1.302, -.715), (.030, .046, .055), .25), .02); p('cab', c, Cx((0, 1.325, -.755), (0, 1.264, -.900), .042, .030, .85), .025); p('cab', cl, E((.013, 1.252, -.898), (.019, .018, .026)), .010); p('man', cl, Cx((0, 1.272, -.745), (0, 1.238, -.882), .026, .014, .8), .008); p('cab', c, E((.046, 1.362, -.735), (.016, .010, .028), .3), .012)
    p('orI', c, E((.118, 1.425, -.630), (.076, .034, .015), 0, .48), .012); B.quita(E((.122, 1.427, -.646), (.056, .021, .011), 0, .48), .005); p('co1', c, Ca((0, 1.0, .555), (0, .90, .635), .032, .028)); p('co1', cl, E((0, .895, .645), (.028, .06, .018), .3), .012)
    F1 = [(.078, .86, -.36), (.090, .655, -.245), (.088, .375, -.275), (.088, .100, -.272), (.088, .012, -.315)]; T1 = [(.078, .93, .36), (.105, .690, .245), (.092, .440, .470), (.092, .100, .400), (.092, .012, .355)]
    pata(B, 'p', 'pec', F1, [(1, Cx(F1[0], F1[1], .085, .046, .62)), (1, E((.088, .74, -.25), (.032, .085, .052))), (2, Cx(F1[1], (.09, .52, -.255), .044, .031, .85), None, .018), (2, Ca((.09, .52, -.255), F1[2], .031, .022), None, .015), (2, E(F1[2], (.024, .032, .026)), None, .010), (3, Ca(F1[2], (.088, .13, -.268), .0185, .0165), None, .010), (3, E((.088, .10, -.270), (.0205, .025, .024)), None, .008), (4, Ca(F1[3], (.088, .055, -.292), .0175, .0185), None, .008)], c); pezuna(B, 'p', F1, 0x1d1411, .84, .046)
    pata(B, 't', 'pel', T1, [(1, E((.084, .845, .375), (.062, .185, .145), .25)), (1, E((.088, .765, .285), (.040, .10, .062), -.3)), (2, Cx(T1[1], (.10, .56, .355), .056, .037, .75), None, .018), (2, Cx((.10, .56, .355), T1[2], .036, .023, .85), None, .014), (2, E((.092, .458, .492), (.0145, .030, .018), .4), None, .010), (3, Ca(T1[2], (.092, .13, .407), .0215, .0175), None, .010), (3, E((.092, .10, .402), (.021, .025, .025)), None, .008), (4, Ca(T1[3], (.092, .055, .378), .0175, .0185), None, .008)], c); pezuna(B, 't', T1, 0x1d1411, .84, .046)
    B.ojo((.0530, 1.338, -.742), .0165, 0x24130a, mira=(1, .05, -.45)); B.pega(elipse((0, 1.266, -.929), (.0185, .014, .011)), 0x16100e, 'cab', r=.3)
    A = catmull([(.030, 1.385, -.672), (.055, 1.45, -.635), (.115, 1.55, -.585), (.175, 1.66, -.585), (.198, 1.77, -.635), (.182, 1.86, -.70)], 4); ra = np.linspace(.0145, .0045, len(A)) * (1 + .10 * np.sin(np.arange(len(A)) * 2.1)); hu = [col(0x6e4c30) * (1 - k) + col(0xe6d2ae) * k for k in np.linspace(0, 1, len(A)) ** 1.6]
    def asta(P, r, k0): m = tubo(P, r, 7); n = len(P); k = np.r_[np.repeat(np.linspace(k0, 1, n), 7), k0, 1] ** 1.6; B.pega(m, col(0x6e4c30) + (col(0xe6d2ae) - col(0x6e4c30)) * k[:, None], 'ast', True, .55)
    asta(A, ra, 0)
    for i, q, r in ((2, (.03, .085, -.115), .010), (9, (.055, .06, -.11), .0095), (14, (.055, .085, .055), .0085)): a = A[i]; asta([a, a + np.array(q) * [.5, .32, .6], a + q], [r, r * .75, .002], .25)
    B.pega(tubo([(.029, 1.375, -.675), (.032, 1.392, -.669)], [.0205, .019], 8), 0x5a3c26, 'ast', True)
    R = np.random.default_rng(8); Q = []
    while len(Q) < 60:
        a = np.array([R.uniform(.12, 1.25), R.uniform(-.38, .54)]); 
        if all(np.hypot((a[0] - b[0]) * .17, a[1] - b[1]) > .058 for b in Q) or len(Q) == 0: Q.append(a)
        elif R.random() < .004: break
    def pinta(p, n, c, ao):
        x, y, z = p.T; tr = sm(-.60, -.36, z) * (z < .64) * (y > .6); lo_ = np.interp(z, [-.5, -.28, .08, .38, .6], [1.03, 1.09, 1.035, 1.055, .97]); vi = np.interp(z, [-.5, -.28, -.1, .24, .5], [.80, .655, .655, .755, .80]); u = (y - vi) / (lo_ - vi); c = mezcla(c, 0x7c4420, sm(.60, 1., u) * tr * .75); c = mezcla(c, 0xd0925a, sm(.5, .22, u) * tr * .5); c = mezcla(c, cl, sm(.20, .02, u) * sm(.1, -.4, n[:, 1]) * tr * sm(.115, .07, x)); f = np.zeros(len(p))
        for a, zz in Q: d = np.hypot((np.arccos(np.clip((u - .1) / .9, -1, 1)) - a) * .19, z - zz); f = np.maximum(f, sm(.0175, .0115, d))
        c = mezcla(c, 0xfbf2de, f * tr * (u > .42) * (n[:, 0] > .1)); c = mezcla(c, 0x5a3018, tr * sm(-.40, -.30, z) * sm(.018, .008, x) * (n[:, 1] > .5) * .8); c = mezcla(c, cl, sm(-.2, -.75, n[:, 0]) * sm(.85, .75, y) * sm(.30, .42, y) * (np.abs(z) < .7) * .6); gar = np.interp(y, [.85, 1.15, 1.3], [-.44, -.60, -.70]); c = mezcla(c, cl, sm(.012, -.02, z - gar) * (y > .84) * (y < 1.262) * sm(.05, .025, x)); c = mezcla(c, 0x8a5230, sm(.45, .12, y) * .55)
        c = mezcla(c, cl, .85 * (n[:, 1] < -.2) * (y > 1.2) * (z < -.62)); c = mezcla(c, cl, np.exp(-(((x - .052) / .022) ** 2 + ((y - 1.335) / .029) ** 2 + ((z + .742) / .032) ** 2) ** 2) * .22); c = mezcla(c, 0x140c08, np.exp(-(((x - .055) / .02) ** 2 + ((y - 1.338) / .0195) ** 2 + ((z + .742) / .0245) ** 2) ** 3)); c = mezcla(c, 0x5c3820, (y > 1.30) * np.exp(-((x / .018) ** 2)) * (z < -.76) * (n[:, 1] > .3) * .5); c = mezcla(c, 0xf0dcc4, (y > 1.39) * (x > .06) * (n[:, 2] < -.35) * .8); c = mezcla(c, 0x2a1c16, (y > 1.24) * (z < -.905) * .55)
        return c * (1 + .08 * frac(p, 9, 28)[:, None]), np.where(y < .05, .42, .9)
    return B.hornea(pinta, .0006)
def mono():
    c, cl, pi = 0x4a3020, 0xf3e6cc, 0xe0a68c; B = Bicho('mono', [0, -.01, -.42], [.20, .56, .62], .0064, 6600, .018); Hs = B.hueso; p = B.pon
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
    p('cab', cl, E((.0555, .400, -.196), (.014, .040, .028), 0, -.10), .014); p('cab', cl, E((.050, .372, -.184), (.018, .022, .028), .5), .014); p('cab', cl, E((.066, .410, -.172), (.007, .017, .012), 0, -.2), .005) # patillas y orejas
    def pinta(p, n, c, ao):
        x, y, z = p.T; cu = (z > -.15) * (z < .2); c = mezcla(c, 0x7a5638, sm(.30, .24, y) * cu * (np.abs(x) < .06) * .8); c = mezcla(c, 0x2e1c12, sm(.33, .37, y) * cu * .6); c = mezcla(c, 0x6b4a30, sm(.16, .06, y) * sm(-.2, .6, n[:, 0]) * .5); c = c * (1 + .16 * frac(p * [1, 1, .5], 9, 75)[:, None]); c = mezcla(c, 0x1e120c, sm(.452, .464, y - .30 * np.maximum(0, .018 - x)) * (z < -.1) * (z > -.27)); return c, np.where((y < .03) | ((z < -.235) * (y > .33)), .55, .92)
    return B.hornea(pinta, .0010)
def plumon(a, b, w, n, c, punta=.18, caras=(1,), cae=0., R=None): # pluma redondeada con raquis hundido: (malla, color por vértice)
    a, b, n = [np.array(q, float) for q in (a, b, n)]; d = b - a; l = np.linalg.norm(d); d /= l; n = n - d * (n @ d); n /= np.linalg.norm(n); s = np.cross(d, n); v, nn, t, k = [], [], [], []; U = [0, .4, .75, .93, 1]; W = [.62, .96, 1, .74, punta]; g = 1 if R is None else 1 + R.uniform(-.09, .09)
    for lado in caras:
        o = len(v)
        for u, q_ in zip(U, W):
            for q in (-1, 0, 1): v.append(a + d * l * u + s * q * q_ * w / 2 + n * (-cae * l * u * u + (0 if q else .09 * w) + lado * .0012)); m = n * lado + s * q * .55 - d * .25 * (u > .9); nn.append(m / np.linalg.norm(m)); k.append(g * (np.interp(u, [0, .3, .8, 1], [.50, .82, 1.0, 1.22]) * (.86 if q == 0 else 1)) * (1 if lado > 0 else .95))
        for i in range(4):
            for q in (0, 1): x = o + i * 3 + q; T = [[x, x + 1, x + 3], [x + 1, x + 4, x + 3]]; t += T if lado > 0 else [y[::-1] for y in T]
    return (np.array(v), np.array(nn), np.array(t)), np.clip(col(c) * np.array(k)[:, None], 0, 1)
def ave(nom, tipo, vuela): # 0 guacamayo rojo, 1 azul y amarillo, 2 tucán
    c, al = [(0xd8241c, (0xd42018, 0xf2b41c, 0x1f56c0, 0x2f8f5a)), (0x1c8fd0, (0x1c9ad8, 0x1b84cc, 0x1a4fb0, 0x1c9ad8)), (0x171a28, (0x232a42, 0x1c2238, 0x141828, 0x232a42))][tipo]; tu = tipo == 2; B = Bicho(nom, [0, -.34, -.54], [.16, .36, .34], .0062, 3600 if not tu else 3900, .016, .88); Hs = B.hueso; p = B.pon; R_ = np.random.default_rng(5)
    th = 1.42 if vuela else .40; ca, sa = np.cos(th), np.sin(th); P = lambda s, f=0., x=0.: (x, s * ca - f * sa, -s * sa - f * ca) # eje del cuerpo: s hacia la cabeza, f hacia el pecho
    hc = np.array(P(.232, .016) if not vuela else P(.250, -.002)); H3 = lambda x, y, z: (hc + [x, y, z]).tolist()
    Hs('tor', '', (0, 0, 0)); Hs('cab', 'tor', P(.165)); Hs('col', 'tor', P(-.145, -.02)); q = P(.095, -.01, .055); Hs('al1', 'tor', q, True); Hs('al2', 'al1I', (.33, q[1], q[2] - .02) if vuela else P(-.02, -.02, .080), True)
    g = 1.06 if tu else 1.; L = Loft([(-.215, .010, .004, -.030, -.014), (-.16, .036, .026, -.042, -.008), (-.09, .061 * g, .058 * g, -.054, 0), (-.01, .074 * g, .077 * g, -.061, .006), (.055, .073 * g, .076 * g, -.059, .006), (.115, .058 * g, .060 * g, -.052, .003), (.165, .046 * g, .047 * g, -.046, 0), (.21, .043 * g, .044 * g, -.045, 0), (.235, .030, .030, -.032, 0)], 2.0)
    p('tor', c, lambda X, Y, Z: L(X, -Y * sa - Z * ca, Y * ca - Z * sa)); p('cab', c, E(hc, (.052, .054, .061))); p('cab', c, Ca(P(.18, .0), hc, .046, .046))
    if tu:
        q = [H3(0, .004, -.040), H3(0, .014, -.105), H3(0, .004, -.170), H3(0, -.030, -.222)]
        for i in range(3): p('cab', [0xf6a81e, 0xf28a1a, 0xe2571a][i], Cx(q[i], q[i + 1], [.036, .035, .027][i], [.035, .027, .009][i], .70), .008)
        Hs('man', 'cab', H3(0, -.02, -.05)); q = [H3(0, -.026, -.040), H3(0, -.024, -.115), H3(0, -.034, -.195)]; [p('man', 0xe8701c, Cx(q[i], q[i + 1], [.021, .018][i], [.018, .006][i], .8), .003) for i in range(2)]
    else:
        p('cab', 0xfaf3e6, E(H3(.019, -.008, -.036), (.036, .031, .032)), .008); q = [H3(0, .006, -.050), H3(0, .010, -.086), H3(0, -.012, -.114), H3(0, -.054, -.112)]
        for i in range(3): p('cab', 0xeadcc0 if tipo == 0 else 0x1d1a1c, Cx(q[i], q[i + 1], [.032, .029, .018][i], [.029, .018, .0045][i], .78), .007)
        Hs('man', 'cab', H3(0, -.02, -.05)); p('man', 0x16130f, E(H3(0, -.037, -.070), (.017, .017, .024), .5), .003)
    e = H3(.0490, .006, -.030) if not tu else H3(.0485, .008, -.026)
    if tu: B.pega(elipse((e[0] - .009, e[1], e[2]), (.0125, .025, .026)), 0xf08a1a, 'cab', True, .5); B.pega(elipse((e[0] - .005, e[1], e[2]), (.0115, .0155, .0165)), 0x2f7fd0, 'cab', True, .5)
    else: B.pega(elipse((e[0] - .0035, e[1], e[2]), (.0085, .0125, .0125)), 0x5a504a, 'cab', True, .6)
    B.ojo(e, .0092, 0xf4dc6a if not tu else 0x30201a, mira=(1, .05, -.30))
    ptas = 0x4a464a if not tu else 0x4f78b0
    def pon(a, b, w, n, h, hu, **k): m, k_ = plumon(a, b, w, n, h, R=R_, **k); B.pega(m, k_, hu, True)
    if vuela:
        y, z0 = .040, -.10; F_ = lambda x: z0 - .052 * np.sin(np.clip((x - .04) / .52, 0, 1) * 3.0) # borde de ataque
        for i in range(18): # remeras: anchas junto al cuerpo, abiertas como dedos en la punta
            u = i / 17; x = .055 + u * .52; an = np.interp(u, [0, .5, .8, 1], [-.05, .12, .55, 1.12]); l = np.interp(u, [0, .45, .8, 1], [.215, .235, .30, .265]); a = (x if u < .8 else x - (u - .8) * .32, y - u * .003, F_(x) + .030); pon(a, (a[0] + np.sin(an) * l, y - .004, a[2] + np.cos(an) * l), np.interp(u, [0, .7, 1], [.060, .050, .038]), (0, 1, 0), al[2], 'al2I' if x > .33 else 'al1I', caras=(1, -1), cae=.05, punta=.3)
        for f, (h, l, n) in enumerate([(al[3] if tipo == 0 else al[1], .150, 14), (al[1], .110, 14), (al[0], .078, 13), (al[0], .050, 12)]):
            for i in range(n): u = i / (n - 1); x = .050 + u * (.485 - f * .02); an = np.interp(u, [0, .6, 1], [-.05, .2, .85]); a = (x, y + .005 + f * .0045, F_(x) + .026 - f * .010); pon(a, (a[0] + np.sin(an) * l, a[1] - .003, a[2] + np.cos(an) * l), .050 - f * .004, (0, 1, 0), h, 'al2I' if x > .33 else 'al1I', caras=(1, -1) if f == 0 else (1,), cae=.04)
        T = [(x, y - .001, F_(x) + .010) for x in (.03, .12, .22, .33, .44, .55)]; r = [.024, .024, .020, .016, .012, .006]; B.pega(tubo(T[:4], r[:4], 7), al[0], 'al1I', True); B.pega(tubo(T[3:], r[3:], 7), al[0], 'al2I', True)
        for s in (-1, 1): B.pega(tubo([P(-.10, .050, .030), P(-.15, .058, .028), P(-.18, .050, .028 + s * .010)], [.010, .008, .003], 5), ptas, 'tor', True, .5)
    else: # ala plegada: concha maciza y encima plumas en tejas, por filas
        A = [(.098, .010, .058), (.02, -.014, .070), (-.09, -.040, .058), (-.225, -.062, .022)]; ra = [.044, .056, .042, .012]; xa = lambda s: float(np.interp(-s, [-.10, -.02, .09, .225], [.058, .070, .058, .022])); fa = lambda s: float(np.interp(-s, [-.10, -.02, .09, .225], [.010, -.014, -.040, -.062])); rr = lambda s: float(np.interp(-s, [-.13, -.10, -.02, .09, .225], [.030, .046, .058, .044, .012]))
        for i in range(3): p('al1I' if i < 1 else 'al2I', al[0] if i < 2 else al[2], Cx(P(*A[i]), P(*A[i + 1]), ra[i], ra[i + 1], .40), .010)
        def fila(s, n, l, w, h, hu, lev, ab=.9):
            for i in range(n):
                v = (i / (n - 1) - .5) * 2; al_ = v * ab; r = rr(s); s2 = s - l * (1 - .10 * abs(v)); f = fa(s) + np.sin(al_) * r; f2 = fa(s2) + np.sin(al_) * rr(s2) * 1.02; k = .42; x = xa(s) + np.cos(al_) * r * k + .002 + lev; x2 = xa(s2) + np.cos(al_) * rr(s2) * k + .0045 + lev; q = np.array(P(0, np.sin(al_) * .9, np.cos(al_))); pon(P(s, f, x), P(s2, f2, x2), w, q, h, hu)
        fila(-.045, 6, .200, .034, al[2], 'al2I', .000, 1.0); fila(-.035, 6, .150, .034, al[2], 'al2I', .003, 1.1); fila(-.020, 7, .105, .034, al[2], 'al2I', .006, 1.25)
        fila(.005, 7, .070, .033, al[3] if tipo == 0 else al[1], 'al1I', .006, 1.3); fila(.028, 7, .062, .032, al[1], 'al1I', .007, 1.35); fila(.052, 7, .055, .031, al[1] if tipo == 0 else al[0], 'al1I', .008, 1.35); fila(.076, 7, .050, .029, al[0], 'al1I', .008, 1.35); fila(.098, 6, .046, .028, al[0], 'al1I', .008, 1.3); fila(.118, 5, .042, .026, al[0], 'al1I', .006, 1.1)
        p('tor', c if tipo != 1 else 0xf5b21a, E(P(-.110, .036, .032), (.027, .036, .027), .3), .014); B.pega(tubo([P(-.125, .046, .034), (.034, -.150, -.012)], [.0125, .0095], 7), ptas, 'tor', True, .55)
        for d, zz in ((-1, -1), (.9, -1), (-.7, 1), (.9, 1)): B.pega(tubo([(.034, -.148, -.012), (.034 + d * .011, -.150, -.012 + zz * .026), (.034 + d * .015, -.166, -.012 + zz * .043), (.034 + d * .015, -.180, -.012 + zz * .042)], [.0090, .0085, .0068, .0022], 6), ptas, 'tor', True, .5)
    # cola: escalonada y larga en los guacamayos, corta y cuadrada en el tucán
    D0 = np.array(P(-1, -.05 if not vuela else 0)); D0 /= np.linalg.norm(D0); up = np.array(P(0, -1)); ct = [(0xd8241c, 0xd8241c, 0xc82a20, 0x2a62c4, 0x1f56c0), (0x1c8fd0, 0x1c86c8, 0x1b7cc4, 0x1a6ab8, 0x1a5ab0), (0x141828,) * 5][tipo]
    for i in range(5):
        for s in (-1, 1): u = i / 4; l = (.44 - .24 * u) if not tu else (.205 - .02 * u); d = D0 + np.array([s * (.035 + u * (.17 if not vuela else .30)), 0, 0]); d /= np.linalg.norm(d); a = np.array(P(-.155, -.030, s * (.006 + u * .020))) + up * (.004 - .0025 * i); m, k_ = plumon(a, a + d * l, (.034 if not tu else .040), up, ct[i], R=R_, caras=(1, -1), punta=.22 if not tu else .7, cae=-.03); B.pega(m, k_, 'col')
    for i in range(5): u = (i - 2) / 2; a = np.array(P(-.105, -.050, u * .026)); m, k_ = plumon(a, a + (D0 + np.array([u * .10, 0, 0])) * (.13 if not tu else .10), .034, up, [0x3a86d8, 0x1c8fd0, 0xf4eede][tipo], R=R_); B.pega(m, k_, 'col') # obispillo
    for i in range(3): u = i - 1; m, k_ = plumon(P(-.105, .034, u * .018), P(-.250 if not tu else -.235, -.020, u * .026), .036, -up, [0xc42018, 0xf0a81c, 0xd02a20][tipo], R=R_); B.pega(m, k_, 'col') # subcaudales
    def pinta(p, n, c, ao):
        r = p - hc; s = p[:, 1] * ca - p[:, 2] * sa; f = -p[:, 1] * sa - p[:, 2] * ca; x = p[:, 0]; ru = np.full(len(p), .88); pico = r[:, 2] < (-.052 if not tu else -.050); cue = ~pico * (x < .062); esc = np.maximum(0, np.sin(s * 300 + 2.2 * np.sin(np.arctan2(x, f) * 11))) # tejas de pluma pintadas
        if tu:
            c = mezcla(c, 0xfaf3df, sm(.05, .075, s - .35 * np.abs(x) + .0) * sm(-.012, .008, f - .22 * np.abs(x)) * ~pico * (r[:, 1] < .012 - .4 * r[:, 2] * 0) * (r[:, 2] > -.05) * (np.abs(x) < .075)); c = mezcla(c, 0xd23a22, np.exp(-((s - .052 - .35 * np.abs(x)) / .010) ** 2) * sm(-.005, .015, f)); c = mezcla(c, 0xf0ead8, sm(-.085, -.115, s) * sm(-.02, -.045, f) * (x < .03) * .9); c = mezcla(c, 0xc42a1e, sm(-.105, -.130, s) * sm(-.005, .012, f))
            c = mezcla(c, 0xffcf30, pico * sm(.008, .022, r[:, 1] + .10 * (r[:, 2] + .11)) * (r[:, 2] > -.20) * .85); c = mezcla(c, 0x100c0c, sm(-.186, -.200, r[:, 2])); c = mezcla(c, 0x100c0c, np.exp(-((r[:, 2] + .054) / .005) ** 4) * (np.abs(r[:, 1]) < .05))
        else:
            if tipo == 1: am = np.maximum(sm(.000, .012, f - .10 * np.abs(x) + .008 * np.sin(s * 200)) * (s < .19), 0); c = mezcla(c, 0xf5b21a, am * ~pico * (r[:, 1] < -.030)); c = mezcla(c, 0x3fae6a, sm(.028, .044, r[:, 1] - r[:, 2] * .35 - .012) * (r[:, 2] < .012) * ~pico); c = mezcla(c, 0x161616, np.exp(-((np.linalg.norm(r - [0, -.028, -.012], axis=1) - .046) / .007) ** 2) * (r[:, 1] < -.034) * (r[:, 2] < .01) * .9)
            else: c = mezcla(c, 0xa01512, sm(-.02, -.05, f) * .5); c = mezcla(c, 0xf04a34, sm(.02, .07, f) * .35 * ~pico)
            cara = np.exp(-(((r[:, 1] + .008) / .026) ** 2 + ((r[:, 2] + .040) / .020) ** 2) ** 2) * (x > .02); c = mezcla(c, 0xfaf3e6, cara * ~pico); c = mezcla(c, 0x9a3a34 if tipo == 0 else 0x2a2a28, cara * (np.sin(r[:, 1] * 620 + r[:, 2] * 150) > .72) * ~pico * .7)
            if tipo == 0: c = mezcla(c, 0x4a3c30, pico * sm(-.040, -.058, r[:, 1]) * .8)
        c = c * (1 - .20 * esc * cue * ((s < .2) | tu) + .05 * frac(p, 9, 80))[:, None]; return c, np.where(pico, .34, ru)
    return B.hornea(pinta, fino=.62)
def iguana():
    c, cl = 0x5fa53a, 0x9cc24a; B = Bicho('iguana', [0, -.01, -.52], [.34, .34, 1.22], .0078, 7200, .020, .42); Hs = B.hueso; p = B.pon
    Hs('pel', '', (0, .10, .22)); Hs('pec', 'pel', (0, .12, 0)); Hs('cue', 'pec', (0, .15, -.20)); Hs('cab', 'cue', (0, .20, -.30)); Hs('man', 'cab', (0, .185, -.32)); [Hs(f'co{i + 1}', f'co{i}' if i else 'pel', q) for i, q in enumerate([(0, .095, .32), (0, .06, .52), (0, .035, .74), (0, .025, .96)])]
    p('pec', c, E((0, .128, -.07), (.082, .074, .18))); p('pec', c, E((.045, .150, -.13), (.042, .045, .065)), .02); p('pel', c, E((.040, .125, .235), (.040, .042, .075)), .02); p('pec', cl, E((0, .095, .06), (.082, .058, .20))); p('pel', c, E((0, .105, .24), (.062, .055, .14))); p('cue', c, Ca((0, .145, -.17), (0, .20, -.30), .058, .048)); p('cab', 0x6fb58a, E((0, .222, -.355), (.044, .042, .070))); p('cab', 0x7fc09a, E((0, .205, -.415), (.030, .028, .042))); p('man', 0x9ccfa8, E((0, .182, -.375), (.032, .016, .062)), .006); p('cue', cl, E((0, .125, -.315), (.012, .060, .055), .2), .015); p('cab', 0xa9d6b4, E((.040, .185, -.318), (.012, .019, .019)), .005); B.quita(E((0, .1945, -.43), (.05, .0034, .040)), .002); p('cab', 0x7fc09a, E((.026, .206, -.385), (.016, .012, .045)), .008); p('cab', c, E((.028, .245, -.37), (.017, .010, .028)), .01)
    T = catmull([(0, .10, .32), (0, .06, .52), (0, .035, .74), (0, .024, .96), (0, .016, 1.2)], 3); rs = np.linspace(.047, .008, len(T)); [p(f'co{min(4, i // 3 + 1)}', c, Ca(T[i], T[i + 1], rs[i], rs[i + 1])) for i in range(len(T) - 1)]
    for n, P, R, s in (('p', [(.055, .12, -.12), (.15, .13, -.08), (.165, .045, -.17), (.175, .012, -.19)], [.030, .024, .017, .013], -1), ('t', [(.05, .10, .24), (.16, .135, .17), (.17, .05, .27), (.19, .012, .24)], [.040, .031, .019, .014], -1)):
        for i in range(3): Hs(f'{n}{i + 1}', ('pec' if n == 'p' else 'pel') if i == 0 else f'{n}{i}I', P[i], True); 
        for i in range(3): p(f'{n}{i + 1}I', c, Ca(P[i], P[i + 1], R[i], R[i + 1]))
        q = P[3]; [B.pega(tubo([q, (q[0] + d * .024 + .012, .016, q[2] - .035), (q[0] + d * .042 + .016, .004, q[2] - .072)], [.010, .0075, .002], 5), 0x4c7a30, f'{n}3I', True) for d in (-1, -.3, .35, 1)]
    for i in range(46): u = i / 45; z = -.34 + u * 1.02; y = np.interp(z, [-.34, -.2, -.05, .2, .34, .52, .74], [.262, .210, .190, .160, .138, .098, .060]); l = np.interp(u, [0, .1, .45, 1], [.03, .062, .05, .012]); B.pega(cuerno((0, y - .008, z), (0, 1, .55), l, .0085, (0, 0, .4), 3, 4), 0xc88a4a if i % 2 else 0xdaa566, 'cab' if z < -.31 else 'cue' if z < -.18 else 'pec' if z < .13 else 'pel' if z < .33 else 'co1' if z < .5 else 'co2')
    for i in range(6): B.pega(cuerno((0, .085 + i * .004, -.29 - i * .012), (0, -1, -.1), .022, .005, (0, 0, .3), 2, 4), 0xd8b46a, 'cue')
    B.ojo((.0385, .232, -.388), .0088, 0xd8842a)
    def pinta(p, n, c, ao):
        x, y, z = p.T; cu = (z > -.30) * (x < .11); lat = np.abs(z - .0) < .30; e = np.sin(x * 190 + np.sin(z * 90)) * np.sin(z * 190) * np.sin(y * 190 + 1); c = mezcla(c, 0x3b7a2c, sm(.10, .9, n[:, 1]) * cu * .6); c = mezcla(c, 0xc9d982, sm(.0, -.6, n[:, 1]) * cu * (z < .5) * .85)
        b = np.sin(z * 31 + 3.0 * (y - .12) * lat * 6 + frac(p, 6, 9) * .9); c = mezcla(c, 0x24481f, sm(.45, .70, b) * (z > -.20) * (n[:, 1] > -.35) * np.where(z > .34, .92, .60) * (x < .12)); c = mezcla(c, 0xe08a3a, sm(.42, .75, frac(p, 31, 14)) * (x > .06) * (z < .36) * .55); c = mezcla(c, 0xe6e2b0, (z < -.33) * (y < .205) * (y > .175) * .5); c = mezcla(c, 0x2a3a26, np.exp(-((y - .1945) / .003) ** 2) * (z < -.375) * .85); c = mezcla(c, 0x1d2a1a, np.exp(-(((x - .036) / .014) ** 2 + ((y - .232) / .0125) ** 2 + ((z + .388) / .015) ** 2) ** 2) * .85)
        c = mezcla(c, 0x4c7a30, (x > .15) * (y < .05) * .7); return c * (1 + .20 * e + .10 * frac(p, 4, 22))[:, None], np.where((z < -.33) & (y > .17), .34, .44)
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
    M = B.M; old = B.hornea; return old(pinta, fino=1)
def tortuga():
    c = 0x8fa05a; B = Bicho('tortuga', [0, -.16, -.72], [.86, .24, .64], .0090, 11600, .02, .36); Hs = B.hueso; p = B.pon
    Hs('tor', '', (0, 0, 0)); Hs('cab', 'tor', (0, .02, -.42)); Hs('a1', 'tor', (.24, .0, -.27), True); Hs('a2', 'a1I', (.46, .0, -.27), True); Hs('b1', 'tor', (.20, -.01, .33), True)
    p('tor', 0x8a5a2c, lambda X, Y, Z: smax(elip(X, Y, Z, (0, -.01, .02), (.335, .165, .435 )), -.035 - Y, .02)); p('tor', 0xd9c98a, E((0, -.035, .0), (.29, .055, .39)), .01); p('cab', c, Ca((0, .012, -.36), (0, .04, -.50), .062, .058)); p('cab', c, E((0, .052, -.555), (.060, .056, .078))); p('cab', 0xb9b878, E((0, .035, -.61), (.036, .034, .040))); B.quita(E((0, .024, -.63), (.05, .0026, .05)), .003)
    fl = lambda P, g: (lambda X, Y, Z: smax(np.abs(Y + .05 * np.clip(X - .3, 0, 1)) - g, poli2d(np.array(P), np.array(P).min(0) - .2, np.array(P).max(0) + .2)(X, Z), .014)); A = np.r_[catmull([(.16, -.34), (.34, -.40), (.56, -.36), (.74, -.18), (.83, .04)], 5), catmull([(.80, .05), (.66, -.06), (.50, -.17), (.34, -.20), (.16, -.18)], 5)]; f = fl(A, .016); p('a1I', c, lambda X, Y, Z: np.maximum(f(X, Y, Z), X - .46)); p('a2I', c, lambda X, Y, Z: np.maximum(f(X, Y, Z), .46 - X), .006); C2 = catmull([(.12, .28), (.26, .32), (.36, .48), (.34, .60), (.22, .56), (.12, .42)], 5, True); p('b1I', c, fl(C2, .014)); p('tor', c, Ca((0, -.01, .42), (0, -.02, .53), .03, .006))
    B.ojo((.050, .072, -.585), .0125, 0x2a1a10)
    def pinta(p, n, c, ao):
        x, y, z = p.T; ca = (np.abs(((x / .335) ** 2 + (z - .02) ** 2 / .435 ** 2)) < 1.12) & (y > -.034 + .0) & (np.abs(z - .02) < .44); S_ = np.array([(0, -.28), (0, -.09), (0, .10), (0, .27), (.17, -.21), (.19, -.02), (.18, .17), (.12, .33)] + [(.32 * np.sin(a), .02 - .42 * np.cos(a)) for a in np.linspace(.25, 2.95, 11)]); d = np.sqrt((x[:, None] - S_[:, 0]) ** 2 + (z[:, None] - S_[:, 1]) ** 2); o = np.sort(d, 1); k = o[:, 1] - o[:, 0]; id_ = d.argmin(1); q = np.broadcast_to(col(0x9c5a26), c.shape) * (1 + .15 * np.sin(id_ * 2.4))[:, None]; q = mezcla(q, 0xd68a3e, sm(.02, .10, k) * .75); q = mezcla(q, 0x6a3a18, sm(.6, 1, np.sin(o[:, 0] * 190)) * .35); q = mezcla(q, 0xe8d49a, sm(.013, .004, k)); c = np.where(ca[:, None], q, c)
        d = 1; G = np.floor(p[:, [0, 2]] / .058 + .35 * np.floor(p[:, [2, 0]] / .058)); fr = np.abs(p[:, [0, 2]] / .058 + .35 * np.floor(p[:, [2, 0]] / .058) - G - .5).max(1); c = np.where((~ca)[:, None] & (n[:, 1] > .0)[:, None], mezcla(c, 0x5a5a2c, sm(.30, .40, .5 - fr + .0) * .0 + sm(.43, .36, fr) * .75), c); return c
    return B.hornea(pinta, fino=.42)
def serpiente():
    c = 0x3f9a4a; B = Bicho('serpiente', [0, -.01, -.98], [.09, .10, 1.06], .0055, 6400, .012, .38); Hs = B.hueso; N = 11; zz = np.linspace(-.80, 1.0, N + 1); rr = np.interp(zz, [-.8, -.6, 0, .5, .8, 1.0], [.020, .029, .036, .030, .017, .004])
    for i in range(N): Hs(f's{i}', f's{i - 1}' if i else '', (0, .034, zz[i]))
    Hs('cab', 's0', (0, .034, -.80)); Hs('man', 'cab', (0, .028, -.82)); 
    for i in range(N): B.pon(f's{i}', c, Ca((0, rr[i] + .002, zz[i]), (0, rr[i + 1] + .002, zz[i + 1]), rr[i], rr[i + 1]))
    B.pon('cab', c, E((0, .034, -.855), (.032, .020, .052))); B.pon('cab', c, E((.022, .032, -.838), (.019, .017, .030))); B.pon('cab', c, E((.018, .046, -.886), (.012, .005, .018)), .005); B.pon('cab', c, E((0, .031, -.905), (.021, .014, .026))); B.pon('man', 0xe6e08a, E((0, .019, -.875), (.026, .008, .046)), .004); B.ojo((.0275, .043, -.888), .0062, 0xf0d020); B.pega(tubo([(0, .026, -.925), (0, .028, -.965), (.012, .033, -.99)], [.0022, .0016, .0006], 4), 0xc02030, 'cab', True)
    def pinta(p, n, c, ao): x, y, z = p.T; a = np.arctan2(x, y - .032); ro = np.abs(((z * 5.2 + 9) % 1) - .5) * 2 + np.abs(a) * .62; c = mezcla(c, 0x1c4a26, sm(1.0, .88, ro)); c = mezcla(c, 0xf2d24a, sm(.10, .04, np.abs(ro - 1.02))); c = mezcla(c, 0xd9b030, sm(.45, .30, ro) * .9); c = mezcla(c, 0xeae6a4, sm(-.45, -.8, n[:, 1])); c = mezcla(c, 0x16301c, (z < -.80) * np.exp(-((y - .040 - .0) / .004) ** 2) * (np.abs(x) > .012) * .8); return c * (1 + .18 * np.sin(z * 420 + np.cos(a * 16) * 1.5))[:, None]
    return B.hornea(pinta)
SER = dict(tigre=lambda: felino('tigre', 1), puma=lambda: felino('puma', 0), jabali=lambda: suido('jabali', 0), jabato=lambda: suido('jabato', 1), cerdo=lambda: suido('cerdo', 2), ciervo=ciervo, mono=mono, guacaR=lambda: ave('guacaR', 0, 0), guacaRv=lambda: ave('guacaRv', 0, 1), guacaA=lambda: ave('guacaA', 1, 0), guacaAv=lambda: ave('guacaAv', 1, 1), tucan=lambda: ave('tucan', 2, 0), tucanv=lambda: ave('tucanv', 2, 1), iguana=iguana, cangrejo=cangrejo, tortuga=tortuga, serpiente=serpiente)
def uno(n):
    try: return n, SER[n]()
    except Exception as e: import traceback; print(n, traceback.format_exc()[-700:]); return n, None
if __name__ == '__main__':
    f = os.environ.get('FAUNA', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../datos/fauna.js')); d = json.loads(open(f).read().split('=', 1)[1].rstrip(';\n')) if os.path.exists(f) else {}
    with Pool(4) as P:
        for n, q in P.imap_unordered(uno, sys.argv[1:] or list(SER)):
            if q: d[n] = q
    open(f, 'w').write('// mallas propias, hechas con herramientas/animales.py\nDERIVA.DATOS.fauna=' + json.dumps({k: d[k] for k in SER if k in d}, separators=(',', ':')) + ';\n'); print(os.path.getsize(f) // 1024, 'KB')
