"""Mallas de triangulos con pesos y color para personajes.py: cortar, inflar, forrar, enrollar cintas, mechones..."""
import numpy as np
from scipy.spatial import cKDTree, ConvexHull
from scipy.ndimage import gaussian_filter, map_coordinates, binary_fill_holes

NH = 53
def uni(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def suave(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rgb(h): return np.array([h >> 16 & 255, h >> 8 & 255, h & 255], float) / 255
def mez(a, b, k): return a + (b - a) * np.asarray(k)[..., None]

_R = np.random.default_rng(3).random((32, 32, 32))
def ruido(p):
    """ruido de valor suave, 0..1"""
    p = np.asarray(p, float) + 100; i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                k = (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
                r = r + k * _R[(i[..., 0] + a) % 32, (i[..., 1] + b) % 32, (i[..., 2] + c) % 32]
    return r
def fbm(p): p = np.asarray(p, float); return .55 * ruido(p) + .3 * ruido(p * 2.1 + 7) + .15 * ruido(p * 4.3 + 13)
def pliegue(p): return 1 - np.abs(2 * (.7 * ruido(p) + .3 * ruido(p * 2.2 + 5)) - 1)

class M:
    """v vertices, t triangulos, w pesos por hueso, c color (rgb 0..1 + brillo), h dato libre para pintar"""
    def __init__(s, v, t, w=None, c=None, h=None):
        s.v = np.asarray(v, float); s.t = np.asarray(t, int).reshape(-1, 3); n = len(s.v)
        s.w = np.zeros((n, NH)) if w is None else np.asarray(w, float); s.c = np.ones((n, 4)) * [1, 1, 1, 0] if c is None else np.asarray(c, float); s.h = np.zeros(n) if h is None else np.asarray(h, float)
    def copia(s): return M(s.v.copy(), s.t.copy(), s.w.copy(), s.c.copy(), s.h.copy())
    def n(s):
        a, b, c = (s.v[s.t[:, k]] for k in range(3)); m = np.cross(b - a, c - a); r = np.zeros_like(s.v)
        for k in range(3): np.add.at(r, s.t[:, k], m)
        return uni(r)
    def limpia(s):
        u = np.unique(s.t); k = np.zeros(len(s.v), int); k[u] = np.arange(len(u)); return M(s.v[u], k[s.t], s.w[u], s.c[u], s.h[u])
    def queda(s, f): return M(s.v, s.t[np.asarray(f)[s.t].all(1)], s.w, s.c, s.h).limpia()
    def corta(s, f):
        """se queda con f > 0 y corta los triangulos por la linea exacta"""
        f = np.asarray(f, float); f = np.where(np.abs(f) < 1e-7, 1e-7, f); d = f > 0; T = []; ex = []; mapa = {}; n = len(s.v)
        def arista(a, b):
            k = (min(a, b), max(a, b))
            if k not in mapa: mapa[k] = n + len(ex); x = f[k[0]] / (f[k[0]] - f[k[1]]); ex.append((k[0], k[1], x))
            return mapa[k]
        for a, b, c in s.t:
            q = d[a] * 1 + d[b] + d[c]
            if q == 3: T.append((a, b, c)); continue
            if q == 0: continue
            while (q == 1 and not d[a]) or (q == 2 and d[a]): a, b, c = b, c, a
            if q == 1: T.append((a, arista(a, b), arista(c, a)))
            else: x, y = arista(a, b), arista(c, a); T += [(x, b, c), (x, c, y)]
        if not ex: return M(s.v, T, s.w, s.c, s.h).limpia()
        i = np.array([e[0] for e in ex]); j = np.array([e[1] for e in ex]); x = np.array([e[2] for e in ex])[:, None]; g = lambda q: np.vstack([q, q[i] * (1 - x) + q[j] * x])
        return M(g(s.v), T, g(s.w), g(s.c), g(s.h[:, None])[:, 0]).limpia()
    def aristas(s):
        e = np.vstack([s.t[:, [0, 1]], s.t[:, [1, 2]], s.t[:, [2, 0]]]); return e
    def borde(s):
        e = s.aristas(); k = {tuple(x) for x in e.tolist()}; return [x for x in e.tolist() if (x[1], x[0]) not in k]
    def bucles(s):
        sig = {a: b for a, b in s.borde()}; r = []
        while sig:
            a = next(iter(sig)); L = [a]; b = sig.pop(a)
            while b != a and b in sig: L.append(b); b = sig.pop(b)
            r.append(L)
        return sorted(r, key=len, reverse=True)
    def suaviza(s, k=3, f=.5, fijo=None, libre=False):
        e = s.aristas(); e = np.vstack([e, e[:, ::-1]]); e = np.unique(e, axis=0); g = np.bincount(e[:, 0], minlength=len(s.v))[:, None]; b = np.zeros(len(s.v), bool)
        if not libre and s.borde(): b[np.unique(s.borde())] = True
        if fijo is not None: b |= fijo
        for _ in range(k):
            m = np.zeros_like(s.v); np.add.at(m, e[:, 0], s.v[e[:, 1]]); m /= np.maximum(g, 1); s.v = np.where(b[:, None], s.v, s.v + (m - s.v) * f)
        return s
    def infla(s, d): s.v = s.v + s.n() * np.broadcast_to(np.asarray(d, float), len(s.v))[:, None]; return s
    def forra(s, g):
        """da grueso a una tela: cara de dentro y canto"""
        n = len(s.v); b = s.borde(); q = s.v - s.n() * g; T = [s.t, s.t[:, ::-1] + n]; r = []
        ib = np.unique(b); o = {a: 2 * n + i for i, a in enumerate(ib)}; o2 = {a: 2 * n + len(ib) + i for i, a in enumerate(ib)}
        for a, c in b: r += [(c, a, o[a]), (c, o[a], o[c])] if False else [(o[c], o[a], o2[a]), (o[c], o2[a], o2[c])]
        g2 = lambda x: np.concatenate([x, x, x[ib], x[ib]]); c = g2(s.c); c[2 * n:, :3] *= 1.12; c[n:2 * n, :3] *= .55
        return M(np.vstack([s.v, q, s.v[ib], q[ib]]), np.vstack(T + [np.array(r, int).reshape(-1, 3)]), g2(s.w), c, g2(s.h))
    def divide(s, k=1):
        for _ in range(k):
            mapa = {}; n = len(s.v); I = []
            def m(a, b):
                q = (min(a, b), max(a, b))
                if q not in mapa: mapa[q] = n + len(I); I.append(q)
                return mapa[q]
            T = []
            for a, b, c in s.t.tolist(): x, y, z = m(a, b), m(b, c), m(c, a); T += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
            I = np.array(I); g = lambda q: np.concatenate([q, (q[I[:, 0]] + q[I[:, 1]]) / 2]); s.v, s.w, s.c, s.h, s.t = g(s.v), g(s.w), g(s.c), g(s.h), np.array(T)
        return s
    def tinta(s, c, brillo=0): s.c = np.zeros((len(s.v), 4)); s.c[:, :3] = c; s.c[:, 3] = brillo; return s
    def pesa(s, i): s.w = np.zeros((len(s.v), NH)); s.w[:, i] = 1; return s
    def mueve(s, R, t=(0, 0, 0)): s.v = s.v @ np.asarray(R).T + t; return s

def une(L):
    n = 0; T = []
    for m in L: T.append(m.t + n); n += len(m.v)
    return M(np.vstack([m.v for m in L]), np.vstack(T), np.vstack([m.w for m in L]), np.vstack([m.c for m in L]), np.concatenate([m.h for m in L]))

def cc(v, q, attrs):
    """una vuelta de Catmull-Clark sobre cuadrados; devuelve malla de cuadrados"""
    q = np.asarray(q); X = np.hstack([v] + attrs); n = len(X); fp = X[q].mean(1); e = {}; EF = []
    E = np.vstack([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]); F = np.tile(np.arange(len(q)), 4); K, inv = np.unique(np.sort(E, 1), axis=0, return_inverse=True); inv = inv.ravel(); ne = len(K)
    cu = np.bincount(inv, minlength=ne); sf = np.zeros((ne, X.shape[1])); np.add.at(sf, inv, fp[F]); med = (X[K[:, 0]] + X[K[:, 1]]) / 2; ep = np.where(cu[:, None] == 2, (med + sf / np.maximum(cu, 1)[:, None]) / 2, med)
    val = np.zeros(n); np.add.at(val, q.ravel(), 1); Q = np.zeros_like(X); np.add.at(Q, q.ravel(), np.repeat(fp, 4, 0)); R = np.zeros_like(X); ce = np.zeros(n); np.add.at(R, K[:, 0], med); np.add.at(R, K[:, 1], med); np.add.at(ce, K.ravel(), 1)
    va = np.maximum(val, 1)[:, None]; dentro = (Q / va + 2 * R / np.maximum(ce, 1)[:, None] + (va - 3) * X) / va
    b = K[cu == 1]; bb = np.zeros(n, bool); bb[b.ravel()] = True; S = np.zeros_like(X); cb = np.zeros(n); np.add.at(S, b[:, 0], X[b[:, 1]]); np.add.at(S, b[:, 1], X[b[:, 0]]); np.add.at(cb, b.ravel(), 1); bor = X * .75 + S / np.maximum(cb, 1)[:, None] * .25
    vp = np.where(bb[:, None], bor, dentro); vp[val == 0] = X[val == 0]; m = len(q); e0, e1, e2, e3 = (inv[k * m:(k + 1) * m] + n for k in range(4)); f = np.arange(m) + n + ne
    Y = np.vstack([vp, ep, fp]); nq = np.vstack([np.stack([q[:, 0], e0, f, e3], 1), np.stack([e0, q[:, 1], e1, f], 1), np.stack([f, e1, q[:, 2], e2], 1), np.stack([e3, f, e2, q[:, 3]], 1)]); r = [Y[:, :3]]; k = 3
    for a in attrs: r.append(Y[:, k:k + a.shape[1]]); k += a.shape[1]
    return r[0], nq, r[1:]
def tri(q): q = np.asarray(q); return np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])

# ---------- curvas y barridos ----------
def curva(P, n):
    """Catmull-Rom por los puntos, n muestras a paso igual"""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); r = []
    for i in range(len(P) - 1):
        a, b, c, d = Q[i:i + 4]
        for t in np.linspace(0, 1, 24, endpoint=False): r.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    r.append(P[-1]); r = np.array(r); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(r[:, :3], axis=0), axis=1))]; s = np.linspace(0, l[-1], n)
    return np.stack([np.interp(s, l, r[:, k]) for k in range(r.shape[1])], 1)
def tangentes(P, cerrado=False):
    return uni(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if cerrado else uni(np.gradient(P, axis=0))
def barre(P, A, B, sec, cerrado=False, tapas=True):
    """seccion sec (m,2) o (n,m,2) a lo largo de P con ejes A y B; h = posicion a lo largo de la seccion"""
    P = np.asarray(P, float); n = len(P); sec = np.asarray(sec, float); sec = np.broadcast_to(sec, (n,) + sec.shape[-2:]); m = sec.shape[1]
    v = (P[:, None] + A[:, None] * sec[:, :, :1] + B[:, None] * sec[:, :, 1:]).reshape(-1, 3); T = []; N = n if cerrado else n - 1
    for i in range(N):
        j = (i + 1) % n
        for k in range(m): l = (k + 1) % m; T += [(i * m + k, i * m + l, j * m + l), (i * m + k, j * m + l, j * m + k)]
    r = M(v, T); r.h = np.tile(np.arange(m) / m, n); r.lar = np.repeat(np.arange(n) / max(1, n - 1), m)
    if tapas and not cerrado:
        r.v = np.vstack([r.v, P[0] + (A[0][None] * sec[0, :, :1] + B[0][None] * sec[0, :, 1:]).mean(0), P[-1] + (A[-1][None] * sec[-1, :, :1] + B[-1][None] * sec[-1, :, 1:]).mean(0)]); c = len(r.v) - 2; e = []
        for k in range(m): l = (k + 1) % m; e += [(c, l, k), (c + 1, (n - 1) * m + k, (n - 1) * m + l)]
        r.t = np.vstack([r.t, e]); r.w = np.zeros((len(r.v), NH)); r.c = np.tile([1., 1, 1, 0], (len(r.v), 1)); r.h = np.r_[r.h, 0, 0]; r.lar = np.r_[r.lar, 0, 1]
    return haciaFuera(r)
def haciaFuera(r):
    a, b, c = (r.v[r.t[:, k]] - r.v.mean(0) for k in range(3))
    if np.einsum('ij,ij->', a, np.cross(b, c)) < 0: r.t = r.t[:, ::-1]
    return r
def marco(P, ref, cerrado=False):
    """A lateral, B hacia fuera (parecido a ref)"""
    t = tangentes(P, cerrado); ref = np.broadcast_to(ref, P.shape); B = uni(ref - t * (ref * t).sum(1, keepdims=True)); return np.cross(B, t), B
def cinta(P, N, ancho, grueso, cerrado=False, ondas=0):
    A, B = marco(P, N, cerrado); a = np.broadcast_to(ancho, len(P)) / 2; g = np.broadcast_to(grueso, len(P)); u = np.array([-1, -1, -.86, -.5, 0, .5, .86, 1, 1]); w = np.array([-.2, .55, 1, 1.06, 1.1, 1.06, 1, .55, -.2])
    sec = np.stack([a[:, None] * u, g[:, None] * w], 2); r = barre(P, A, B, sec, cerrado); k = len(P) * 9; r.u = np.zeros(len(r.v)); r.u[:k] = np.tile(u, len(P)); return r
def tubo(P, r, m=7, ref=(0, 0, 1), aplasta=1, cerrado=False):
    P = np.asarray(P, float); ref = np.asarray(ref, float); A, B = marco(P, ref + [.01, .013, .007], cerrado); a = np.arange(m) / m * 2 * np.pi; r = np.broadcast_to(r, len(P)); sec = np.stack([r[:, None] * np.cos(a), r[:, None] * np.sin(a) * aplasta], 2); return barre(P, A, B, sec, cerrado)
def cuerda(P, r, vueltas, m=8, ref=(0, 0, 1), cerrado=False):
    """tubo con cabos retorcidos a la vista"""
    P = np.asarray(P, float); A, B = marco(P, np.asarray(ref, float) + [.01, .013, .007], cerrado); a = np.arange(m) / m * 2 * np.pi; g = np.arange(len(P)) / len(P) * vueltas * 2 * np.pi; s = np.cos(3 * (a[None] + g[:, None] / 3)); R = r * (1 + .16 * s); q = barre(P, A, B, np.stack([R * np.cos(a), R * np.sin(a)], 2), cerrado); q.h[:len(P) * m] = s.ravel(); return q
def torno(perfil, m=16, eje=(0, 1, 0)):
    """perfil (r, altura) girado"""
    p = np.array(perfil, float); n = len(p); a = np.arange(m) / m * 2 * np.pi; v = np.stack([p[:, :1] * np.sin(a), np.repeat(p[:, 1:], m, 1), p[:, :1] * np.cos(a)], 2).reshape(-1, 3); T = []
    for i in range(n - 1):
        for k in range(m): l = (k + 1) % m; T += [(i * m + k, i * m + l, (i + 1) * m + l), (i * m + k, (i + 1) * m + l, (i + 1) * m + k)]
    r = M(v, T); r.h = np.repeat(np.arange(n) / (n - 1), m); return haciaFuera(r).mueve(gira_a((0, 1, 0), eje))
def gira_a(a, b):
    a, b = uni(np.array(a, float)), uni(np.array(b, float)); e = np.cross(a, b); s = np.linalg.norm(e); c = a @ b
    if s < 1e-7: return np.eye(3) if c > 0 else np.diag([1, -1, -1.])
    e /= s; K = np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
def rot(x=0, y=0, z=0):
    c, s = np.cos, np.sin; X = np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]); Y = np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]); Z = np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]]); return Z @ Y @ X
def ejes(z, y=(0, 1, 0)):
    """matriz cuya z mira a 'z' y cuya y se acerca a 'y'"""
    z = uni(np.array(z, float)); x = uni(np.cross(y, z)); return np.stack([x, np.cross(z, x), z], 1)
def caja(a, b, c, bisel=.12):
    """caja con cantos matados: pocas caras y aspecto tallado"""
    k = min(a, b, c) * bisel; s = np.array([[x, y] for x, y in [(-1, -1), (1, -1), (1, 1), (-1, 1)]], float); L = []
    def anillo(z, d): 
        x, y = a / 2 - d, b / 2 - d; q = min(k, x * .9, y * .9); return [(-x + q, -y, z), (x - q, -y, z), (x, -y + q, z), (x, y - q, z), (x - q, y, z), (-x + q, y, z), (-x, y - q, z), (-x, -y + q, z)]
    for z, d in [(-c / 2, k), (-c / 2 + k, 0), (c / 2 - k, 0), (c / 2, k)]: L += anillo(z, d)
    T = []
    for i in range(3):
        for j in range(8): l = (j + 1) % 8; T += [(i * 8 + j, i * 8 + l, i * 8 + 8 + l), (i * 8 + j, i * 8 + 8 + l, i * 8 + 8 + j)]
    for j in range(1, 7): T += [(0, j + 1, j), (24, 24 + j, 24 + j + 1)]
    return facetas(haciaFuera(M(L, T)))
def esfera(r, m=12, n=8, aplasta=(1, 1, 1)): p = [(np.sin(a) * r, -np.cos(a) * r) for a in np.linspace(0, np.pi, n + 1)]; q = torno(p, m); q.v *= aplasta; return q
def facetas(s, ang=38):
    """separa los vertices en las aristas vivas para que se vean talladas"""
    a, b, c = (s.v[s.t[:, k]] for k in range(3)); fn = uni(np.cross(b - a, c - a)); de = {}
    for i, t in enumerate(s.t):
        for k in range(3): de.setdefault(t[k], []).append((i, k))
    T = s.t.copy(); ext = []; n = len(s.v); lim = np.cos(np.radians(ang))
    for v, L in de.items():
        g = []
        for i, k in L:
            for q in g:
                if fn[q[0][0]] @ fn[i] > lim: q.append((i, k)); break
            else: g.append([(i, k)])
        for q in g[1:]:
            for i, k in q: T[i, k] = n + len(ext)
            ext.append(v)
    e = np.array(ext, int); g = lambda x: np.concatenate([x, x[e]]) if len(e) else x; return M(g(s.v), T, g(s.w), g(s.c), g(s.h))
def marcoRect(a, b, r, m=5):
    """hebilla: aro rectangular de seccion redonda en el plano xy"""
    k = min(a, b) * .18; P = []
    for sx, sy, a0 in [(1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)]:
        for g in (0, 45, 90): t = np.radians(a0 + g); P.append((sx * (a / 2 - k) + np.cos(t) * k, sy * (b / 2 - k) + np.sin(t) * k, 0))
    return tubo(P, r, m, (0, 0, 1), 1, True)
def anillo(nube, c, eje, m=56, holgura=.004, slab=.014, casco=True):
    """contorno de la figura cortada por un plano: puntos y direccion de salida"""
    eje = uni(np.array(eje, float)); x = uni(np.cross(eje, [0, 0, 1]) if abs(eje[2]) < .9 else np.cross(eje, [0, 1, 0])); y = np.cross(eje, x); d = (nube - c) @ eje
    while (np.abs(d) < slab).sum() < 9 and slab < .08: slab *= 1.4 # malla poco densa: ensancha la rodaja
    q = nube[np.abs(d) < slab]; p = np.stack([(q - c) @ x, (q - c) @ y], 1); h = p[ConvexHull(p).vertices]; cen = (h.min(0) + h.max(0)) / 2
    P = np.vstack([h, h[:1]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = np.linspace(0, l[-1], 160, endpoint=False); P = np.stack([np.interp(s, l, P[:, k]) for k in (0, 1)], 1)
    for _ in range(12): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
    a = np.arctan2(*(P - cen).T[::-1]); o = np.argsort(a); r = np.linalg.norm(P - cen, axis=1); an = np.arange(m) / m * 2 * np.pi - np.pi; ra = np.interp(an, np.r_[a[o] - 2 * np.pi, a[o], a[o] + 2 * np.pi], np.tile(r[o], 3)) + holgura; D = np.cos(an)[:, None] * x + np.sin(an)[:, None] * y
    pun = c + cen[0] * x + cen[1] * y + D * ra[:, None]; t = tangentes(pun, True); N = np.cross(t, eje); N *= np.sign((N * D).sum(1, keepdims=True)); return pun, uni(N)

def oclusion(m, celda=.012):
    """sombra de contacto: cuanta materia hay delante de cada vertice"""
    a, b, c = (m.v[m.t[:, k]] for k in range(3)); lo = m.v.min(0) - .15; dim = np.ceil((m.v.max(0) + .15 - lo) / celda).astype(int); g = np.zeros(dim, np.float32); lar = max(np.linalg.norm(b - a, axis=1).max(), 1e-3); r = np.random.default_rng(1)
    ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; k = np.maximum(1, np.ceil(ar / (celda * celda * .25))).astype(int); i = np.repeat(np.arange(len(a)), k); u, v = r.random(len(i)), r.random(len(i)); s = u + v > 1; u[s], v[s] = 1 - u[s], 1 - v[s]; p = a[i] + (b[i] - a[i]) * u[:, None] + (c[i] - a[i]) * v[:, None]
    q = ((p - lo) / celda).astype(int); g[tuple(q.T)] = 1
    for z in range(dim[1]): g[:, z] = binary_fill_holes(g[:, z])
    n = m.n(); o = 0
    for sg, d, w in ((1.1, .014, .45), (2.6, .035, .55)):
        f = gaussian_filter(g, sg); o = o + w * map_coordinates(f, ((m.v + n * d - lo) / celda - .5).T, order=1)
    return np.clip(o, 0, 1)
