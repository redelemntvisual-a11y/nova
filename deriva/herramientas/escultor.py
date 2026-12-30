"""Escultor: criaturas de una sola pieza modeladas por volúmenes que se funden, como arcilla.
Cada criatura da una función de distancia; de ella salen la malla, las normales suaves y la sombra de los pliegues."""
import numpy as np, base64, json, io
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
from scipy.spatial import cKDTree
import fast_simplification as fs
F = np.float32
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def elip(X, Y, Z, c, r): # elipsoide, distancia aproximada
    a = np.sqrt(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2); b = np.sqrt(((X - c[0]) / r[0] ** 2) ** 2 + ((Y - c[1]) / r[1] ** 2) ** 2 + ((Z - c[2]) / r[2] ** 2) ** 2) + 1e-6; return a * (a - 1) / b
def capsula(X, Y, Z, a, b, r0, r1):
    a, b = np.array(a, F), np.array(b, F); d = b - a; t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / max(1e-9, d @ d), 0, 1); return np.sqrt((X - a[0] - d[0] * t) ** 2 + (Y - a[1] - d[1] * t) ** 2 + (Z - a[2] - d[2] * t) ** 2) - (r0 + (r1 - r0) * t)
def cadena(X, Y, Z, P, R, k=.02):
    f = None
    for i in range(len(P) - 1): g = capsula(X, Y, Z, P[i], P[i + 1], R[i], R[i + 1]); f = g if f is None else smin(f, g, k)
    return f
def catmull(P, n=8, cerrado=False):
    P = np.array(P, float); N = len(P); o = []
    for i in range(N if cerrado else N - 1):
        g = (lambda j: P[j % N]) if cerrado else (lambda j: P[min(max(j, 0), N - 1)]); a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.arange(n) / n: o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not cerrado: o.append(P[-1])
    return np.array(o)
def dist_poli(U, V, P): # distancia con signo a un polígono (negativa dentro)
    from matplotlib.path import Path
    raise NotImplementedError
def poli2d(P, lo, hi, paso=.004): # mapa de distancias de un polígono, para muestrear
    from PIL import Image, ImageDraw
    n = ((np.array(hi) - lo) / paso).astype(int) + 1; im = Image.new('L', (int(n[0]), int(n[1])), 0); ImageDraw.Draw(im).polygon([((p[0] - lo[0]) / paso, (p[1] - lo[1]) / paso) for p in P], fill=1); m = np.array(im) > 0
    d = (distance_transform_edt(~m) - distance_transform_edt(m)) * paso; return lambda u, v: map_coordinates(d, [(v - lo[1]) / paso, (u - lo[0]) / paso], order=1, mode='nearest').astype(F)
class Loft: # cuerpo por estaciones: s, ancho, alto, bajo, centro
    def __init__(L, E, p=2.2): L.E = np.array(E, float); L.p = p
    def en(L, s, j): from_ = L.E; from scipy.interpolate import PchipInterpolator as PI; return PI(from_[:, 0], from_[:, j])(np.clip(s, from_[0, 0], from_[-1, 0]))
    def __call__(L, X, Y, S):
        s = np.unique(S) if S.size < 1e5 else None; T = np.linspace(L.E[0, 0], L.E[-1, 0], 600); g = lambda j: np.interp(S, T, L.en(T, j)).astype(F); w, a, b, c = g(1), g(2), g(3), g(4)
        h = np.where(Y > c, a - c, c - b); r = ((np.abs(X) / w) ** L.p + (np.abs(Y - c) / h) ** L.p) ** (1 / L.p); f = (r - 1) * np.minimum(w, h) * .9
        q = np.maximum(L.E[0, 0] - S, S - L.E[-1, 0]); return np.where(q > 0, np.maximum(f, 0) + q, f).astype(F)
def ruido(forma, sig, sem=1):
    r = np.random.default_rng(sem).normal(size=forma).astype(F); r = gaussian_filter(r, sig, mode='wrap'); return r / (r.std() + 1e-9)
class Molde:
    def __init__(M, lo, hi, paso, espejo=True):
        M.lo, M.hi, M.h, M.esp = np.array(lo, F), np.array(hi, F), paso, espejo
        if espejo: M.lo[0] = -2 * paso
        n = np.ceil((M.hi - M.lo) / paso).astype(int) + 1; M.X, M.Y, M.Z = np.meshgrid(*[M.lo[i] + np.arange(n[i], dtype=F) * paso for i in range(3)], indexing='ij')
    def malla(M, f, tri): # tri: triángulos de la mitad
        f = f.astype(F); v, t, _, _ = marching_cubes(f, 0); 
        if M.esp: # corta por el plano x = 0
            x = v[:, 0] * M.h + M.lo[0]; ok = (x[t] > -1e-4).any(1); t = t[ok]
        us = np.unique(t); mp = np.zeros(len(v), int); mp[us] = np.arange(len(us)); v, t = v[us], mp[t]; p = v * M.h + M.lo
        if M.esp: p[:, 0] = np.maximum(p[:, 0], 0)
        r = max(0., 1 - tri / len(t)); 
        if r > .02: p, t = fs.simplify(p.astype(F), t.astype(np.int32), target_reduction=r, agg=3)
        M.f = f; p = p.astype(F); k = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1) > 1e-10; t = t[k]; n = M.normal(p, suave=1.2)
        g = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); 
        if (np.einsum('ij,ij->i', g, n[t].mean(1)) > 0).mean() < .5: t = t[:, ::-1]
        if M.esp: n[p[:, 0] < 1e-4, 0] = 0; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        return p, n, t
    def en(M, p, f=None): return map_coordinates(M.f if f is None else f, ((p - M.lo) / M.h).T, order=1, mode='nearest')
    def normal(M, p, suave=1.2):
        e = M.h * suave; g = np.stack([M.en(p + d) - M.en(p - d) for d in np.eye(3, dtype=F) * e], 1); return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
    def ao(M, p, n, L=(.03, .07, .14, .26)): 
        o = np.zeros(len(p)); w = 0
        for i, d in enumerate(L): k = 1 / (1 + i * .35); q = p + n * d; 
        o = sum(np.clip(M.en(np.abs(p + n * d) * [1, 0, 0] + (p + n * d) * [0, 1, 1]) / d, 0, 1) * (1 / (1 + i * .3)) for i, d in enumerate(L)) / sum(1 / (1 + i * .3) for i in range(len(L))); return o
    def rayo(M, o, d, l=2., n=500): # desde fuera hacia dentro: primer punto de piel
        o, d = np.array(o, F), np.array(d, F); d = d / np.linalg.norm(d); P = o + d * np.linspace(0, l, n)[:, None]; f = M.en(np.c_[np.abs(P[:, 0]), P[:, 1:]]); i = np.argmax(f < 0); return P[i] if (f < 0).any() else None
def espeja(p, n, t, *at):
    b = p[:, 0] > 1e-4; idx = np.arange(len(p)); mp = idx.copy(); mp[b] = len(p) + np.arange(b.sum()); s = np.array([-1, 1, 1], F)
    return (np.r_[p, p[b] * s], np.r_[n, n[b] * s], np.r_[t, mp[t][:, ::-1]]) + tuple(np.r_[a, a[b]] for a in at)
def tubo(P, R, lados=6): # malla de un tubo por puntos, con normales
    P = np.array(P, float); R = np.broadcast_to(np.array(R, float), (len(P),)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; u = np.cross(T[0], [0.3, 1, .2]); u /= np.linalg.norm(u); v = []; n = []
    for i in range(len(P)):
        u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u); w = np.cross(T[i], u)
        for j in range(lados): a = j / lados * 2 * np.pi; q = np.cos(a) * u + np.sin(a) * w; v.append(P[i] + q * R[i]); n.append(q)
    t = []; m = len(P)
    for i in range(m - 1):
        for j in range(lados): a, b = i * lados + j, i * lados + (j + 1) % lados; t += [[a, b, a + lados], [b, b + lados, a + lados]]
    c0, c1 = len(v), len(v) + 1; v += [P[0], P[-1]]; n += [-T[0], T[-1]]
    for j in range(lados): t += [[c0, (j + 1) % lados, j], [c1, (m - 1) * lados + j, (m - 1) * lados + (j + 1) % lados]]
    return np.array(v, F), np.array(n, F), np.array(t)
def cuerno(base, dir, l, r, curva=(0, 0, 0), seg=6, lados=8): # cono curvado (dientes, púas)
    d = np.array(dir, float); d /= np.linalg.norm(d); t = np.linspace(0, 1, seg + 1); P = np.array(base) + d * (t[:, None] * l) + np.array(curva) * (t[:, None] ** 2) * l; return tubo(P, r * np.sqrt(np.clip(1 - t ** 1.25, 0.0004, 1)), lados)
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def empaca(p, n, c, t, **ex): # posiciones en 16 bits; color en gamma 2
    e = float(np.abs(p).max()) / 32000; d = dict(e=e, p=b64(np.round(p / e).astype('<i2')), n=b64(np.round(n * 127).clip(-127, 127).astype('i1')), c=b64((np.sqrt(np.clip(c, 0, 1)) * 255).round().astype('u1')), i=b64(t.astype('<u2' if len(p) < 65536 else '<u4').ravel()), g=int(len(p) >= 65536))
    for k, a in ex.items(): d[k] = b64((np.clip(a, 0, 1) * (65535 if k == 'uv' else 255)).round().astype('<u2' if k == 'uv' else 'u1'))
    return d
