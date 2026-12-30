#!/usr/bin/env python3
"""Mateo, Elena y el Guardian de la Marea, segun las hojas de personaje.

  python3 personajes.py <carpeta anny/data/mpfb2> <salida.js> [mateo elena guardian]

El cuerpo y el esqueleto parten de la malla CC0 de MakeHuman, estilizada; la ropa, el pelo,
las mascaras y el equipo se modelan aqui. El color va pintado en los vertices y la cara en una lamina.
"""
import sys, json, gzip, base64, io, re, os, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from malla import *

MP, SAL = sys.argv[1:3]; CUALES = sys.argv[3:] or ['mateo', 'elena', 'guardian']
V, Q, QT, grupo = [], [], [], ''
for l in open(MP + '/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'g': grupo = p[1]
    elif p[0] == 'f' and grupo in ('body', 'helper-tights'): (Q if grupo == 'body' else QT).append([int(a.split('/')[0]) - 1 for a in p[1:5]])
BASE, Q, QT = np.array(V), np.array(Q), np.array(QT); NV = len(BASE)
RIG = json.load(open(MP + '/rigs/standard/rig.game_engine.json')); RIG = RIG.get('bones', RIG)
PESOS = json.load(open(MP + '/rigs/standard/weights.game_engine.json'))['weights']; CUBOS = json.load(open(MP + '/mesh_metadata/basemesh_vertex_groups.json'))
ORDEN = []
def mete(n):
    if n in ORDEN: return
    if RIG[n]['parent']: mete(RIG[n]['parent'])
    ORDEN.append(n)
for n in RIG: mete(n)
I = {n: k for k, n in enumerate(ORDEN)}
W = np.zeros((NV, len(ORDEN)))
for n, l in PESOS.items():
    for i, w in l: W[i, I[n]] = w
W[W.sum(1) == 0, 0] = 1; W /= W.sum(1, keepdims=True)
G = lambda r: [k for k, n in enumerate(ORDEN) if re.match(r, n)]
iBRA = G('upperarm|lowerarm|hand|index|middle|ring|pinky|thumb'); iMAN = G('hand|index|middle|ring|pinky|thumb'); iPIE = G('thigh|calf|foot|ball'); iTOR = G('pelvis|spine|clavicle|neck'); iCAB = G('head|neck')

def rasgo(v, nombre, k):
    for l in gzip.open(f'{MP}/targets/{nombre}.target.gz', 'rt'):
        if l.startswith('#') or not l.strip(): continue
        i, x, y, z = l.split(); v[int(i)] += np.array([float(x), float(y), float(z)]) * k
def deltas(nombre):
    d = np.zeros((NV, 3)); rasgo(d, nombre, 1); return np.linalg.norm(d, axis=1)
def punto(v, e):
    if e['strategy'] == 'CUBE': a, b = CUBOS[e['cube_name']][0]; return v[a:b + 1].mean(0)
    return v[e['vertex_indices']].mean(0)
cubo = lambda v, n: v[CUBOS[n][0][0]:CUBOS[n][0][1] + 1].mean(0)

class Cuerpo:
    def __init__(s, rasgos, alto, cabeza=1.12, ojos=1.25, manos=1.08, abre=.2):
        v = BASE.copy()
        for t, k in rasgos:
            if t.startswith('*'): rasgo(v, t[1:].replace('?', 'l'), k); rasgo(v, t[1:].replace('?', 'r'), k)
            else: rasgo(v, t, k)
        v *= .1; J = {n: punto(v, RIG[n]['head']) for n in ORDEN}
        # estilo: cabeza, manos y ojos algo mayores
        c = J['head']; v = c + (v - c) * (1 + (cabeza - 1) * W[:, iCAB].sum(1) ** 1.5)[:, None]; v[13606:14598] = v[13606:14598]
        for q in 'lr':
            c = J['hand_' + q]; k = W[:, [i for i in iMAN if ORDEN[i].endswith('_' + q)]].sum(1); v += (v - c) * ((manos - 1) * k)[:, None]
        for q in 'lr':
            a, b = CUBOS[f'helper-{q}-eye'][0]; e = v[a:b + 1].mean(0); r = np.linalg.norm(v[a:b + 1] - e, axis=1).max(); d = np.linalg.norm((v - e) * [1, 1, .8], axis=1); d[a:b + 1] = 0
            k = 1 - suave(r * 1.05, r * 2.6, d); lado = 1 if e[0] > 0 else -1; m = (v[:, 0] * lado > .001) | (d == 0); v += (v - e) * ((ojos - 1) * k * m)[:, None]
        s.J0 = J = {n: punto(v, RIG[n]['head']) for n in ORDEN}
        def alinea(a, b): return gira_a(a, b)
        MM = {}
        for n in ORDEN:
            p = RIG[n]['parent']; R = MM[p][0] if p else np.eye(3); sg = 1 if n.endswith('_l') else -1
            if n[:-2] == 'upperarm': R = alinea(J['lowerarm' + n[-2:]] - J[n], np.array([sg * abre, -1, -.02]))
            elif n[:-2] == 'lowerarm': R = alinea(J['hand' + n[-2:]] - J[n], np.array([sg * abre * .6, -1, .14]))
            elif n[:-2] == 'clavicle': R = rot(0, 0, -sg * .1)
            if not p: MM[n] = (R, np.zeros(3)); continue
            pr, pt = MM[p]; q = pr @ J[n] + pt; MM[n] = (R, q - R @ J[n])
        s.v = sum(W[:, [k]] * (v @ MM[n][0].T + MM[n][1]) for k, n in enumerate(ORDEN)); j = {n: MM[n][0] @ J[n] + MM[n][1] for n in ORDEN}
        y0 = s.v[:13380, 1].min(); e = alto / (s.v[:13380, 1].max() - y0); s.v = (s.v - [0, y0, 0]) * e; s.J = {n: (p - [0, y0, 0]) * e for n, p in j.items()}
        s.ojo = {}
        for q in 'lr': a, b = CUBOS[f'helper-{q}-eye'][0]; x = s.v[a:b + 1]; c = (x.max(0) + x.min(0)) / 2; s.ojo[q] = (c, (x.max(0) - x.min(0)).mean() / 2)
        s.pule()
        s.tr = cKDTree(s.v[:13380]); s.brazo = W[:, iBRA].sum(1)
    def pule(s, vueltas=14):
        """quita ojeras, arrugas y huesos de la cara: se quedan parpados, labios y orejas"""
        q = Q[(Q < 13380).all(1)]; e = np.unique(np.sort(np.vstack([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1), axis=0); e = np.vstack([e, e[:, ::-1]]); g = np.maximum(np.bincount(e[:, 0], minlength=13380), 1)[:, None]; v = s.v[:13380]; k = suave(.4, .8, W[:13380, I['head']]); d = np.min([np.linalg.norm(v - c, axis=1) / r for c, r in s.ojo.values()], 0); k *= suave(1.0, 1.45, d); k *= 1 - .75 * np.clip(LABIO[0][:13380] + LABIO[1][:13380], 0, 1); o = deltas('ears/l-ear-scale-incr') + deltas('ears/r-ear-scale-incr'); k *= o[:13380] < .02 * o.max()
        for _ in range(vueltas): m = np.zeros_like(v); np.add.at(m, e[:, 0], v[e[:, 1]]); v = v + (m / g - v) * (k * .5)[:, None]
        s.v[:13380] = v
    def huesos(s): return [[n, RIG[n]['parent'], *np.round(s.J[n], 5).tolist()] for n in ORDEN]
    def piel(s, f=None):
        """malla de la piel (triangulos); f elige caras por vertice"""
        q = Q if f is None else Q[f[Q].all(1)]; m = M(s.v[:NV], tri(q), W); m.h = np.arange(NV) * 1.; return m.limpia()
    def malla(s, f, vueltas=1):
        """la malla lisa de mallas de baile: base para la ropa"""
        q = QT[f[QT].all(1)]; u = np.unique(q); k = np.zeros(NV, int); k[u] = np.arange(len(u)); v, w, q = s.v[u], W[u], k[q]
        for _ in range(vueltas): v, q, (w,) = cc(v, q, [w])
        w = np.maximum(w, 0); w /= w.sum(1, keepdims=True); return M(v, tri(q), w)
    def tramo(s, v, h1, h2, h3):
        """0..1 por el primer hueso, 1..2 por el segundo; por lado segun x"""
        r = np.zeros(len(v))
        for q in 'lr':
            a, b, c = s.J[f'{h1}_{q}'], s.J[f'{h2}_{q}'], s.J[f'{h3}_{q}']; k = (v[:, 0] > 0) == (q == 'l'); t = (v - a) @ (b - a) / ((b - a) @ (b - a)); u = (v - b) @ (c - b) / ((c - b) @ (c - b)); r = np.where(k, np.where(u > 0, 1 + u, np.minimum(t, 1)), r)
        return r
    def pega(s, m, solo=None, k=10):
        """pesos copiados de la piel cercana, solo de los huesos dados"""
        w = W[:13380]; ok = w[:, solo].sum(1) > .5 if solo else np.ones(13380, bool); t = cKDTree(s.v[:13380][ok]); d, i = t.query(m.v, k=k); x = 1 / (d + .008); r = (w[ok][i] * x[..., None]).sum(1)
        if solo: q = np.zeros(len(ORDEN), bool); q[solo] = True; r[:, ~q] = 0
        m.w = r / r.sum(1, keepdims=True); return m
    def nube(s, *mallas): # torso denso para medir contornos
        t = s.malla((W[:, iBRA].sum(1) < .35), 1); return np.vstack([t.v] + [x.v for x in mallas])

b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def empaqueta(m, nombre=''):
    m = m.limpia(); n = m.n(); s = np.argsort(-m.w, 1)[:, :4]; w = np.take_along_axis(m.w, s, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); q = np.round(w * 255); q[:, 0] += 255 - q.sum(1)
    assert len(m.v) < 65536, len(m.v); print('   ', nombre, len(m.v), 'vertices', len(m.t), 'triangulos')
    return dict(p=b64(np.round(m.v * 14000).astype(np.int16)), n=b64(np.round(n * 127).astype(np.int8)), c=b64(np.clip(np.round(m.c * 255), 0, 255).astype(np.uint8)), j=b64(s.astype(np.uint8)), w=b64(q.astype(np.uint8)), i=b64(m.t.astype(np.uint16)))
def foto(im, q=90): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def aligera(m, k):
    """quita triangulos donde la forma es lisa; color y pesos se copian del vertice mas cercano"""
    import fast_simplification as fs
    v, t = fs.simplify(m.v.astype(np.float32), m.t.astype(np.int32), target_reduction=k, agg=3); n = m.n(); r = M(v, t); _, i = cKDTree(np.hstack([m.v, n * .02])).query(np.hstack([r.v, r.n() * .02])); r.w, r.c, r.h = m.w[i], m.c[i], m.h[i]; return r
def ligeras(R, limite=3500, k=.55): return [aligera(m, k) if len(m.t) > limite else m for m in R]
def sombrea(ms, fuerza=.62, tinte=(.30, .17, .14)):
    """sombra de contacto pintada y algo mas de luz arriba, sobre todas las piezas a la vez"""
    t = une(ms); o = oclusion(t); n = t.n(); k = suave(.1, .85, o) * fuerza; t.c[:, :3] = t.c[:, :3] * (1 - k[:, None] * (1 - np.array(tinte))) * (1 + .07 * n[:, 1:2]); i = 0
    for m in ms: m.c = t.c[i:i + len(m.v)]; i += len(m.v)

# ---------- cara: ojos y lamina ----------
def globo(c, r, iris, lado, mira=(0, -.02, 1), kiris=.62):
    a = np.r_[0, .16, .265, .275, .36, .46, kiris - .03, kiris, kiris + .05, .8, 1.05, 1.35, 1.75]; p = [(np.sin(x) * r, np.cos(x) * r) for x in a]; m = torno(p, 20, mira); an = np.repeat(a, 20); y = (m.v[:, 1]) / r
    ir = rgb(iris); col = np.where((an < .27)[:, None], [.03, .02, .02], ir * (np.clip(1.5 - y * 2.0, .8, 2.1) * .4)[:, None]); col = np.where((an > kiris - .04)[:, None], ir * .3, col); col = np.where((an > kiris + .02)[:, None], [1, .985, .96], col); m.tinta(col, .6); m.v += c
    z = uni(np.array(mira, float)); X = ejes(z); b = torno([(0, .0006), (r * .1, 0)], 10, z); b.tinta([1, 1, 1], 1); q = .27; b.v += c + X @ np.array([-.11 * r / .5 * .5 * 1.6, r * .2, 0]) + z * r * np.cos(q) * 1.005; return [m, b]
class Lamina:
    """dibujo desplegado alrededor de la cabeza: ancho = giro, alto = altura"""
    def __init__(s, C, tam=1024):
        s.C = C; s.t = tam; s.e = 2; cab = C.v[:13380][W[:13380, I['head']] > .5]; s.y1 = cab[:, 1].max() + .01; s.y0 = s.y1 - .36; s.zc = C.J['head'][2] + .01; s.im = Image.new('RGBA', (tam * 2, tam * 2)); s.d = None
    def px(s, p): p = np.atleast_2d(p); u = np.arctan2(p[:, 0], p[:, 2] - s.zc) / (1.6 * np.pi) + .5; return np.stack([u, (s.y1 - p[:, 1]) / (s.y1 - s.y0)], 1) * s.t * s.e
    def mapa(s, campo, m):
        """dibuja un valor por vertice; gana lo que esta mas afuera"""
        N = 512; p = s.px(m.v) * N / (s.t * s.e); r = np.hypot(m.v[:, 0], m.v[:, 2] - s.zc); Z = np.zeros((N, N)) - 1; O = np.zeros((N, N, campo.shape[1])); 
        for t in m.t:
            a = p[t]; lo = np.floor(a.min(0)).astype(int); hi = np.ceil(a.max(0)).astype(int)
            if (hi - lo).max() > 60 or lo.min() < 0 or hi.max() >= N: continue
            x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
            if abs(d) < 1e-6: continue
            u = ((a[1, 1] - a[2, 1]) * (x - a[2, 0]) + (a[2, 0] - a[1, 0]) * (y - a[2, 1])) / d; v = ((a[2, 1] - a[0, 1]) * (x - a[2, 0]) + (a[0, 0] - a[2, 0]) * (y - a[2, 1])) / d; w = 1 - u - v; ok = (u > -.02) & (v > -.02) & (w > -.02); z = u * r[t[0]] + v * r[t[1]] + w * r[t[2]]; ok &= z > Z[y, x]
            if ok.any(): Z[y[ok], x[ok]] = z[ok]; O[y[ok], x[ok]] = (u[..., None] * campo[t[0]] + v[..., None] * campo[t[1]] + w[..., None] * campo[t[2]])[ok]
        s.Z = Z > 0; return O
    def capa(s, alfa, color):
        """mancha suave a partir de una matriz 0..1"""
        a = Image.fromarray(np.uint8(np.clip(alfa, 0, 1) * 255)).resize(s.im.size, Image.BICUBIC); c = np.uint8(np.array(color) * 255); l = Image.new('RGBA', s.im.size, tuple(int(x) for x in c) + (0,)); l.putalpha(a); s.im = Image.alpha_composite(s.im, l)
    def trazo(s, P, anchos, color, a=1, blur=0):
        """pincelada de ancho variable; puntos en 3D, anchos en metros"""
        q = s.px(curva(P, 40)); an = np.interp(np.linspace(0, 1, 40), np.linspace(0, 1, len(anchos)), anchos) * s.t * s.e / (s.y1 - s.y0); t = uni(np.gradient(q, axis=0)); n = np.stack([-t[:, 1], t[:, 0]], 1) * an[:, None] / 2; pol = [tuple(x) for x in np.vstack([q + n, (q - n)[::-1]])]
        l = Image.new('RGBA', s.im.size, tuple(int(x * 255) for x in color) + (0,)); ImageDraw.Draw(l).polygon(pol, fill=tuple(int(x * 255) for x in color) + (int(a * 255),))
        if blur: l = l.filter(ImageFilter.GaussianBlur(blur))
        s.im = Image.alpha_composite(s.im, l)
    def saca(s): return dict(foto=foto(s.im.resize((s.t, s.t), Image.LANCZOS), 92), zc=round(float(s.zc), 5), y0=round(float(s.y0), 5), y1=round(float(s.y1), 5))
LABIO = [deltas(f'mouth/mouth-{q}lip-volume-incr') for q in ('upper', 'lower')]; LABIO = [x / x.max() for x in LABIO]
m_ = 'macrodetails/'

# ---------- pintura ----------
def tres(k, o, m, c): k = np.clip(k, 0, 1); o, m, c = rgb(o), rgb(m), rgb(c); return np.where((k < .5)[:, None], mez(o, m, k * 2), mez(m, c, k * 2 - 1))
def tela(m, o, me, c, f=9, k=.55, brillo=0):
    """tres tonos segun el pliegue y manchas de pincel anchas"""
    z = ruido(m.v * [f * 1.6, f * .8, f * 1.6]) * .6 + ruido(m.v * f * 3.1 + 9) * .15; m.tinta(tres(.30 + .62 * k * m.h + z * .10, o, me, c), brillo); return m
CUERO = (0x4a3125, 0x74523f, 0x9d7b60); CUEROB = (0x4f3425, 0x7c5842, 0xa37c5e); LINO = (0xc0b192, 0xe8dec8, 0xf8f1e0); ORO = (0x6e4a18, 0xc99b3e, 0xffe39a); ROJO = (0x6e2628, 0xa8433f, 0xcc6a5e); HUESO = (0x9a8763, 0xdccfae, 0xf6eed8)
def cuero(m, cols=CUERO, borde=True):
    u = getattr(m, 'u', None); z = ruido(m.v * 26) * .5 + ruido(m.v * 70) * .25 + .12; m.tinta(tres(.44 + (z - .5) * .3, *cols), .1)
    if u is not None and borde: k = suave(.8, .97, np.abs(u)) * .55; m.c[:, :3] = mez(m.c[:, :3], rgb(cols[2]) * 1.12, k); p = (np.abs(np.abs(u) - .72) < .06) * .0; m.c[:, :3] *= 1 - p[:, None]
    return m
def metal(m, cols=ORO): n = m.n(); m.tinta(tres(.5 + .42 * n[:, 1] + .25 * n[:, 0] * np.sign(n[:, 2]) + (ruido(m.v * 90) - .5) * .3, *cols), .8); return m

# ---------- prendas compartidas ----------
def faldon(nube, ys, vuelo, m=72, f=None):
    """tela que cae alrededor de la cadera: anillos apilados sin meterse entre las piernas"""
    P = []; 
    for y, h in zip(ys, vuelo): p, _ = anillo(nube, np.array([0, y, 0.]), (0, 1, 0), m, h); P.append(p)
    n = len(ys); v = np.vstack(P); T = []
    for i in range(n - 1):
        for k in range(m): l = (k + 1) % m; T += [(i * m + k, i * m + l, (i + 1) * m + l), (i * m + k, (i + 1) * m + l, (i + 1) * m + k)]
    return haciaFuera(M(v, T))
def banda(P, N, eje, sec, cerrado=True): return barre(P, np.broadcast_to(uni(np.array(eje, float)), P.shape), N, sec, cerrado)
def pantalon(C, largo, cols, arriba, infla=.011, roto=None):
    f = (W[:, iBRA].sum(1) < .1) & (C.v[:, 1] < arriba + .05); m = C.malla(f, 1); m = m.corta(arriba - m.v[:, 1]); t = C.tramo(m.v, 'thigh', 'calf', 'foot'); m = m.corta(largo - t); m.suaviza(6, .6); t = C.tramo(m.v, 'thigh', 'calf', 'foot'); d = [0]
    rod = np.exp(-((t - 1.02) / .2) ** 2); baj = suave(1.05, largo, t); ing = np.exp(-((m.v[:, 1] - .9) / .06) ** 2) * suave(.12, .02, np.abs(m.v[:, 0])); h = pliegue(m.v * [11, 34, 11] + [0, 0, 3]); m.h = h * np.clip(.25 + rod + baj + ing * .6, 0, 1) + .3 * ruido(m.v * [22, 7, 22]); m.infla(infla + .012 * baj + (h - .5) * (.004 + .013 * rod + .014 * baj + .006 * ing)); tela(m, *cols)
    if roto: # desgarrones con la piel debajo
        for c, a, b, g in roto: d = m.v - c; x = d[:, 0] * np.cos(g) + d[:, 1] * np.sin(g); y = -d[:, 0] * np.sin(g) + d[:, 1] * np.cos(g); m = m.corta(np.where(m.v[:, 2] > C.J['calf_l'][2] - .01, (x / a) ** 2 + (y / b) ** 2 - 1 + .5 * (ruido(m.v * 90) - .5), 1))
    return m.forra(.004)
def botas(C, cols, y1=.44, y0=.29, cinta_=False):
    r = []; f = (W[:, iPIE].sum(1) > .5) & (C.v[:, 1] < y1 + .02); m = C.malla(f, 1); m.suaviza(14, .6, np.zeros(len(m.v), bool)); t = np.clip(m.v[:, 1], 0, 1); h = pliegue(m.v * [13, 38, 13]); tob = np.exp(-((m.v[:, 1] - .15) / .075) ** 2); m.h = h * (.3 + tob); pie = suave(.12, .05, m.v[:, 1]); m.infla(.009 + .004 * pie + (h - .5) * .014 * tob); m.v[:, 1] = np.maximum(m.v[:, 1], .022); cuero(m); m.c[:, :3] *= (.72 + .4 * suave(.1, .8, m.h + .3 * pie))[:, None]; r.append(m)
    for q in 'lr':
        s = 1 if q == 'l' else -1; p = m.v[(m.v[:, 0] * s > 0) & (m.v[:, 1] < .07)]; g = ConvexHull(p[:, [0, 2]]); h = p[g.vertices][:, [0, 2]]; h = np.vstack([h, h[:1]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(h, axis=0), axis=1))]; x = np.linspace(0, l[-1], 40, endpoint=False); h = np.stack([np.interp(x, l, h[:, 0]), np.interp(x, l, h[:, 1])], 1)
        for _ in range(3): h = (np.roll(h, 1, 0) + 2 * h + np.roll(h, -1, 0)) / 4
        c = h.mean(0); z0, z1 = h[:, 1].min(), h[:, 1].max(); arco = ((h[:, 1] - z0) / (z1 - z0)); base = np.where(arco < .3, 0, np.where(arco < .42, .011, 0)); v = []
        for yy, k in [(None, .98), (None, 1.05), (.024, 1.06), (.03, 1.0)]: v.append(np.stack([c[0] + (h[:, 0] - c[0]) * k, base if yy is None else np.full(40, yy), c[1] + (h[:, 1] - c[1]) * k], 1))
        v = np.vstack(v); T = []
        for i in range(3):
            for k in range(40): l_ = (k + 1) % 40; T += [(i * 40 + k, i * 40 + l_, i * 40 + 40 + l_), (i * 40 + k, i * 40 + 40 + l_, i * 40 + 40 + k)]
        v = np.vstack([v, [c[0], 0, c[1]], [c[0], .03, c[1]]]); T += [(160, (k + 1) % 40, k) for k in range(40)] + [(161, 120 + k, 120 + (k + 1) % 40) for k in range(40)]; S = haciaFuera(M(v, T)); S = facetas(S, 50).tinta(rgb(0x2a1a12)); r.append(C.pega(S, G('foot|ball')))
        # vuelta de la cana: cuero grueso que se abre hacia abajo y con un corte por fuera
        k, fo = C.J['calf_' + q], C.J['foot_' + q]; e = uni(k - fo); ce = fo + e * ((y1 + y0) / 2 - fo[1]) / e[1]; nu = m.v[m.v[:, 0] * s > 0]; P, N = anillo(nu, ce + e * .03, e, 48, .006); al = (y1 - y0) / 2; an = np.arctan2(N[:, 0] * s, N[:, 2]); cor = np.exp(-((an - 1.05) / .13) ** 2); on = ruido(np.stack([np.cos(an) * 1.6 + s, np.sin(an) * 1.6, an * 0 + 3], 1)) - .5; sec = np.zeros((48, 10, 2))
        for j, (a, b) in enumerate([(1, .004), (1.02, .016), (.7, .022), (.2, .024), (-.4, .032), (-1, .043), (-1.02, .036), (-.4, .02), (.2, .01), (.8, .003)]): baja = a < 0; sec[:, j, 0] = a * al * (1 - (.95 * cor * -a if baja else 0) * .8) + on * .03 * (.3 + baja) - .03; sec[:, j, 1] = b + on * .014 * (a < .5) + (.006 * cor if baja else 0)
        V_ = banda(P, N, e, sec); cuero(V_, CUEROB, False); V_.c[:, :3] = mez(V_.c[:, :3], rgb(0xa37650), .5 * np.isin(np.round(V_.h * 10), [0, 1, 5, 6])); V_ = C.pega(V_, G('calf_' + q)); r.append(V_)
        if cinta_: # correa del empeine con hebilla
            P, N = anillo(nu[nu[:, 1] < .15], fo + [0, .0, .045], (0, -.42, .91), 40, .005, .014); b = cinta(P, N, .022, .005, True); r.append(C.pega(cuero(b, CUEROB), G('foot_' + q))); i = np.argmin(np.abs(np.arctan2(P[:, 0] * s - fo[0] * s, P[:, 2] - fo[2]) - 1.0)); H = marcoRect(.026, .03, .0028).mueve(ejes(N[i], (0, 1, -.6)), P[i] + N[i] * .007); r.append(C.pega(metal(H), G('foot_' + q)))
    return r
def mangas(C, m, t, cols, ancho=.05, vuelo=.012):
    """remangado: dos vueltas de tela sobre el brazo"""
    r = []
    for q in 'lr':
        a, b, c = (C.J[f'{n}_{q}'] for n in ('upperarm', 'lowerarm', 'hand')); p = a + (b - a) * t if t < 1 else b + (c - b) * (t - 1); e = uni(a - p) if t < 1 else uni(b - c); s = 1 if q == 'l' else -1; nu = m.v[(m.v[:, 0] * s > 0) & (np.linalg.norm(m.v - p, axis=1) < .13) & (np.abs(m.v[:, 0]) > .12)]; P, N = anillo(nu, p + e * ancho * .3, e, 44, .001, .02); an = np.arange(44) / 44 * 2 * np.pi; on = ruido(np.stack([np.cos(an) * 1.8 + 4 * s, np.sin(an) * 1.8, an * 0 + t], 1)) - .5; fi = ruido(np.stack([np.cos(an) * 5, np.sin(an) * 5 + s * 7, an * 0], 1)) - .5; al = ancho / 2; sec = np.zeros((44, 12, 2))
        for j, (x, y) in enumerate([(-1.05, -.006), (-1.1, .3), (-.95, .85), (-.3, 1.0), (.1, .92), (.16, .7), (.25, 1.05), (.8, 1.15), (1.08, .75), (1.05, .1), (.5, -.2), (-.5, -.4)]): sec[:, j, 0] = x * al + on * .024; sec[:, j, 1] = y * vuelo + fi * .009 * (y > .5)
        B = banda(P, N, e, sec); B.h[:len(P) * 12] = np.tile([.3, .5, .8, .9, .5, 0, .6, 1, .7, .2, 0, 0], len(P)) * .7 + np.repeat(fi, 12); tela(B, *cols); r.append(C.pega(B, G(f'(upperarm|lowerarm)_{q}')))
    return r
def camisa(C, f, t, cols, infla=.012, d=.016, abajo=.96):
    m = C.malla(f & (C.v[:, 1] > abajo - .05), 1); m = m.corta(m.v[:, 1] - abajo); k = C.tramo(m.v, 'upperarm', 'lowerarm', 'hand'); br = m.w[:, iBRA].sum(1); m = m.corta(np.where(br > .3, t - k, 1)); m.suaviza(8, .6); br = m.w[:, iBRA].sum(1); k = C.tramo(m.v, 'upperarm', 'lowerarm', 'hand'); cod = suave(.45, 1, k) * br; h = pliegue(m.v * [8, 17, 8] + 2); m.h = h ** 1.5 * (.6 + .5 * br) + .1; m.infla(infla * (.4 + .6 * br) + .009 * cod + (h - .5) * d * (.35 + .65 * br)); return tela(m, *cols)
def cinturon(C, nube, y, inc, ancho=.038, giro=0, hol=.006, cols=CUERO, hebilla=0., grueso=.006, agujeros=True):
    e = uni(np.array([np.sin(inc), 1, np.sin(giro)])); P, N = anillo(nube, np.array([0, y, .02]), e, 72, hol, .02); b = cuero(cinta(P, N, ancho, grueso, True), cols); r = [b]; i = np.argmin(np.where(N[:, 2] > 0, np.abs(P[:, 0] - hebilla), 9)); R = ejes(N[i], e); c = P[i] + N[i] * (grueso + .003); H = marcoRect(ancho * 1.35, ancho * 1.5, .0045, 6).mueve(R, c); r += [metal(H), metal(tubo([[-ancho * .6, 0, .003], [ancho * .1, 0, .006], [ancho * .72, 0, .003]], [.003, .003, .002], 6).mueve(R, c))]
    if agujeros:
        for k in range(1, 5): j = (i - k * 2) % 72 if P[(i - 2) % 72][0] > P[i][0] else (i + k * 2) % 72; o = torno([(.0035, 0), (0, .0012)], 8, N[j]); o.tinta(rgb(0x1c0f09)); o.v += P[j] + N[j] * (grueso * 1.1 + .0004); r.append(o)
    for x in r: C.pega(x, [I['pelvis'], I['spine_01']])
    return r
def faja(C, nube, y, alto, cols, inc=0, semilla=0):
    P, N = anillo(nube, np.array([0, y, .02]), (np.sin(inc), 1, 0), 80, .004, .02); an = np.arange(80) / 80 * 2 * np.pi; m = 18; sec = np.zeros((80, m, 2)); H = []
    for j in range(m):
        if j < m - 3: x = j / (m - 4) * 2 - 1; pl = pliegue(np.stack([np.cos(an) * .9 + semilla, x * 2.2 + np.sin(an) * .7, np.sin(an) * .9], 1)); sec[:, j] = np.stack([x * alto / 2 * np.ones(80), .006 + .013 * pl * (1 - x ** 6)], 1); H.append(pl)
        else: x = 1 - (j - m + 4) / 4 * 2; sec[:, j] = [x * alto / 2, -.002]; H.append(an * 0)
    b = banda(P, N, (np.sin(inc), 1, 0), sec); b.h[:80 * m] = np.stack(H, 1).ravel(); tela(b, *cols, k=.9); return C.pega(b, [I['pelvis'], I['spine_01']])
def colgajo(C, p, N, largo, ancho, cols, semilla=0, roto=.03, cae=(0, -1, 0)):
    """punta de la faja: tela con canales, bajo deshilachado"""
    n, m = 16, 13; N = uni(np.array(N, float)); X = uni(np.cross([0, 1, 0], N)); cae = uni(np.array(cae, float)); s = np.linspace(0, 1, n)[:, None]; x = np.linspace(-1, 1, m)[None]; an = ancho / 2 * (.55 + .5 * s ** .7); ca = np.sin(x * 7 + semilla + s * 1.5) * (.35 + s) * .009; l = largo * (1 - .28 * suave(-1, 1, x) * 0 + 0 * x) ; corte = 1 - roto / largo * 4 * (ruido(np.stack([x[0] * 3.1 + semilla, x[0] * 0, x[0] * 0], 1)))[None] - .22 * (x + 1) / 2
    v = p + X * (x * an)[..., None] + cae * (s * l * corte)[..., None] + N * (ca + .004 + .012 * np.sin(s * 2.6))[..., None]; T = []
    for i in range(n - 1):
        for k in range(m - 1): a = i * m + k; T += [(a, a + m, a + m + 1), (a, a + m + 1, a + 1)]
    r = M(v.reshape(-1, 3), T); 
    if (r.n()[len(r.v) // 2] @ N) < 0: r.t = r.t[:, ::-1]
    r.h = (.5 + .5 * np.sin(x * 7 + semilla + s * 1.5) * np.ones_like(s)).ravel(); tela(r, *cols, k=.8); r.c[:, :3] *= (1 - .3 * suave(.75, 1, np.repeat(s[:, 0], m)) * ruido(r.v * 60))[:, None]; f = r.forra(.0035); C.pega(f, [I['pelvis']]); mu = I['thigh_l' if p[0] > 0 else 'thigh_r']; k = .55 * suave(p[1] - .05, p[1] - largo, f.v[:, 1]); f.w *= (1 - k)[:, None]; f.w[:, mu] += k; return f
def abre(P, N, f):
    """abre un anillo: se queda con el tramo seguido donde f(giro) se cumple"""
    a = np.arctan2(N[:, 0], N[:, 2]); k = f(a); i = [j for j in range(len(k)) if k[j] and not k[j - 1]][0]; o = (np.arange(len(k)) + i) % len(k); o = o[:np.argmin(np.r_[k[o], False])]; return P[o], N[o], a[o]
def boton(p, n, r=.0075, cols=ORO): b = torno([(0, .0045), (r * .5, .004), (r * .9, .002), (r, 0)], 10, n); b = haciaFuera(b); b.v += p; return metal(b, cols)

# ---------- pelo por mechones ----------
class Pelo:
    def __init__(s, C, cols):
        s.C, s.cols = C, cols; v = C.v[:13380]; k = (W[:13380, I['head']] > .6) & (v[:, 1] > C.ojo['l'][0][1] + .035); q = v[k]; z = v[(W[:13380, I['head']] > .6)]; s.c = np.array([0, C.ojo['l'][0][1] + .02, (z[:, 2].min() + C.ojo['l'][0][2]) / 2]); u = v[W[:13380, iCAB].sum(1) > .5]; d = u - s.c; s.r = np.linalg.norm(d, axis=1); s.arb = cKDTree(uni(d)); s.L = []
    def radio(s, d): _, i = s.arb.query(uni(d), k=24); return np.median(s.r[i], 1) if d.ndim > 1 else np.median(s.r[i])
    def p(s, giro, alza, fuera=0): # giro 0 = frente, + hacia su izquierda; alza en grados
        g, a = np.radians(giro), np.radians(alza); d = np.array([np.sin(g) * np.cos(a), np.sin(a), np.cos(g) * np.cos(a)]); return s.c + d * (s.radio(d[None])[0] + fuera)
    def nace(s, g):
        a, b = -30, 80
        for _ in range(14): m = (a + b) / 2; a, b = (a, m) if s.lin(s.p(g, m)[None])[0] > 0 else (m, b)
        return b
    def mechon(s, P, ancho, grueso, n=14, fuera=None, tono=0, punta=.12, pecho=0, raiz=.6, ref=None):
        P = curva(np.array(P), n); R = P - s.c if ref is None else np.broadcast_to(ref, P.shape); A, B = marco(P, R); t = np.linspace(0, 1, n); e = np.where(t < .5, raiz + (1 - raiz) * suave(0, .3, t), punta + (1 - punta) * (1 - suave(.45, 1.02, t) ** 1.3)); u = np.array([-1, -.72, -.38, 0, .36, .7, 1, .5, -.5]); w = np.array([0, .72, .78, 1.12, .74, .82, 0, -.35, -.35]); gr = np.minimum(e ** .7, .12 + .88 * suave(0, .34, t)); sec = np.stack([ancho / 2 * e[:, None] * u, grueso * gr[:, None] * w], 2); m = barre(P, A, B, sec); k = np.tile([.1, .5, .3, .9, .35, .75, .15, 0, 0], n); l = np.repeat(t, 9); br = np.exp(-((l - .38) / .16) ** 2); m.h[:n * 9] = np.clip(k * .62 + br * .34 * (k > .4) + tono - .2 * suave(.75, 1, l), 0, 1); m.tinta(tres(m.h, *s.cols), .12)
        w_ = np.zeros((len(m.v), NH)); q = np.clip((s.C.J['neck_01'][1] + .06 - m.v[:, 1]) / .12, 0, 1) * pecho; w_[:, I['head']] = 1 - q; w_[:, I['spine_03']] = q; m.w = w_; s.L.append(m); return m
    def casco(s, f, atado, vol=.030, N=15, semilla=1, tapa=None):
        """pelo de una pieza, tallado en mechones anchos que van de la frente a la goma; tapa = altura donde aprieta el sombrero"""
        m = s.C.piel(W[:, iCAB].sum(1) > .5); m = m.queda(f(m.v) > -.03).divide(2); T = uni(atado - s.c); X = np.array([1., 0, 0]); Y = np.cross(T, X); u = uni(m.v - s.c); fi = np.arctan2(u @ X, u @ Y); ps = np.arccos(np.clip(u @ T, -1, 1)); a = fi / (2 * np.pi) * N + .32 * np.sin(fi * 3 + semilla) + .22 * np.sin(ps * 2.6 + fi * 2); id_ = np.floor(a).astype(int) % N; fr = a - np.floor(a); lomo = 1 - np.abs(2 * fr - 1) ** 2.4; R = np.random.default_rng(semilla); alt = R.uniform(.55, 1, N)[id_]; to = R.uniform(-.10, .10, N)[id_]
        d = f(m.v) - .018 * (1 - lomo) - .006 * (1 - alt); b = suave(0, .05, d); h = .003 + b * (vol * .45 + vol * .55 * alt * lomo) * (.6 + .4 * suave(-.2, .8, u[:, 1])) + .006 * lomo * suave(0, .012, d)
        if tapa is not None: h = np.minimum(h, .003 + .02 * suave(tapa + .005, tapa - .03, m.v[:, 1]))
        m.v = s.c + u * (np.linalg.norm(m.v - s.c, axis=1) + h)[:, None]; m.h = np.clip(.12 + .48 * lomo + to + .22 * np.exp(-((ps - 1.35) / .28) ** 2) * lomo, 0, 1); m = m.corta(d); m.suaviza(2, .5); m.tinta(tres(m.h, *s.cols), .1); m.w[:] = 0; m.w[:, I['head']] = 1; m = aligera(m, .75); s.L.append(m); return m
    def trenza(s, P, r, n=11, pecho=1, atada=ORO):
        q = curva(np.array(P), n * 4 + 1); A, B = marco(q, q - s.c)
        for c in range(3):
            t = np.linspace(0, n * np.pi * 2 / 3, len(q)) + c * 2 * np.pi / 3; a = np.linspace(1, .75, len(q)); z = q + A * (np.sin(t) * r * .75 * a)[:, None] + B * (np.sin(2 * t) * r * .42 * a)[:, None]; m = tubo(z, r * .62 * a, 7, (0, 0, 1), .8); an = np.r_[np.repeat(np.sin(t), 7), 0, 0]; m.h = .4 + .28 * m.n()[:, 1] + .22 * ruido(m.v * 200); m.tinta(tres(m.h, *s.cols)); w_ = np.zeros((len(m.v), NH)); k = np.clip((s.C.J['neck_01'][1] + .06 - m.v[:, 1]) / .12, 0, 1) * pecho; w_[:, I['head']] = 1 - k; w_[:, I['spine_03']] = k; m.w = w_; s.L.append(m)
        d = uni(q[-1] - q[-4]); f = cuerda(np.array([q[-1] - d * .006, q[-1], q[-1] + d * .008]), r * 1.15, 1); f.tinta(tres(f.h * .3 + .5, *CUERO)); f.w = np.tile(s.L[-1].w[-1], (len(f.v), 1)); s.L.append(f); s.mechon([q[-1] + d * .004, q[-1] + d * .02, q[-1] + d * .05], r * 3.2, r * 1.1, 7, punta=.1, pecho=pecho, raiz=.5)

# ---------- lanza, dagas, plumas ----------
def lanza(largo=2.05, semilla=0, cuello=.12):
    y = np.linspace(-largo * .5, largo * .5, 26); P = np.stack([(ruido(np.stack([y * 4 + semilla, y * 0, y * 0], 1)) - .5) * .022, y, (ruido(np.stack([y * 4, y * 0 + 5 + semilla, y * 0], 1)) - .5) * .022], 1); P[:, [0, 2]] *= suave(0, .25, np.abs(np.abs(y) - largo * .5))[:, None]; s = tubo(P, .0145 + .003 * ruido(np.stack([y * 9, y * 0, y * 0], 1)), 9); s.h = ruido(s.v * [160, 9, 160]); tela(s, 0x3e2817, 0x74502f, 0x9c7245, 7, .6); L = [s]; b = largo * .5 - .02; R = np.random.default_rng(semilla + 4)
    n = 9; per = np.array([(.012, 0), (.030, .03), (.026, .06), (.034, .10), (.030, .15), (.026, .19), (.017, .25), (.006, .305), (0, .32)]); v = []; 
    for r, h in per:
        for k, (x, z) in enumerate([(1, 0), (.42, .4), (-.35, .46), (-1, 0), (-.4, -.4), (.36, -.45)]): j = 1 + (R.random() - .5) * .34 * (r > 0); v.append((x * r * j * 1.12, b + h + (R.random() - .5) * .02 * (0 < r < .03), z * r * j * .8))
    T = []
    for i in range(n - 1):
        for k in range(6): l = (k + 1) % 6; T += [(i * 6 + k, i * 6 + l, i * 6 + 6 + l), (i * 6 + k, i * 6 + 6 + l, i * 6 + 6 + k)]
    o = facetas(haciaFuera(M(v, T)), 4); a = o.n(); o.tinta(tres(.42 + .4 * a[:, 0] + .3 * a[:, 1] + .3 * (ruido(np.round(a * 3) * 3.3) - .5), 0x15171c, 0x3f444d, 0x8c939e), .85); L.append(o)
    for h, g, r in [(b - .075, 4, .0195), (b + .02, 2, .021)]: # ataduras
        t = np.linspace(0, g * 2 * np.pi, g * 14); c = np.stack([np.cos(t) * r, h + t / (2 * np.pi) * .0135, np.sin(t) * r], 1); q = tubo(c, .0052, 6, (0, 1, 0)); q.h = ruido(q.v * 120); L.append(tela(q, 0x6b5433, 0xa88a5a, 0xd2b684, 40))
    for sg in (1, -1): c = np.array([[np.cos(t) * .0235 * sg, b + .0 + k * .052, np.sin(t) * .023] for k, t in enumerate(np.linspace(0, np.pi, 2))]); c = np.array([[np.cos(t) * .026, b + .0 + (t / np.pi) * .06 if sg > 0 else b + .06 - (t / np.pi) * .06, np.sin(t) * .024 * 1] for t in np.linspace(0, np.pi, 9)]); q = tubo(c, .0045, 6, (0, 1, 0)); q2 = q.copia(); q2.v[:, 2] *= -1; q2.t = q2.t[:, ::-1]; L += [q.tinta(rgb(0xa88a5a)), q2.tinta(rgb(0x8d7148))]
    for k in range(3): a = k * 2.2 + .4; c = np.array([[np.cos(a) * .02, b - .06, np.sin(a) * .02], [np.cos(a) * .034, b - .1, np.sin(a) * .034], [np.cos(a) * .03, b - .17 - .03 * k, np.sin(a) * .03]]); L.append(tubo(curva(c, 6), [.004, .004, .004, .003, .003, .002], 5).tinta(rgb(0x94794e)))
    return une(L)
def daga(cols=HUESO, vaina=True):
    """de hueso; eje y hacia el pomo, cara en z"""
    L = []; h = tubo([[0, 0, 0], [0, .05, 0], [0, .095, 0]], [.0125, .0115, .0125], 9); g = cuerda(np.stack([np.zeros(14), np.linspace(.012, .085, 14), np.zeros(14)], 1), .0135, 5, 9); g.tinta(tres(g.h * .35 + .4, *CUERO)); L += [h.tinta(rgb(CUERO[1])), g]
    for x in (-1, 1): e = esfera(.0145, 10, 7); e.v += [x * .0095, .108, 0]; L.append(e)
    b = tubo([[-.032, .004, 0], [0, 0, 0], [.032, .004, 0]], [.0055, .008, .0055], 8); L.append(b)
    n = 9; H = []
    for i in range(n): t = i / (n - 1); w = .021 * (1 - t ** 2.6) + .001; x = .03 * t * t; H.append([(x - w, -.005 - t * .20, 0), (x - w * .1, -.005 - t * .20, .0065 * (1 - t)), (x + w, -.005 - t * .20 + .012 * t, 0), (x - w * .1, -.005 - t * .20, -.0065 * (1 - t))])
    v = np.array(H).reshape(-1, 3); T = []
    for i in range(n - 1):
        for k in range(4): l = (k + 1) % 4; T += [(i * 4 + k, i * 4 + l, i * 4 + 4 + l), (i * 4 + k, i * 4 + 4 + l, i * 4 + 4 + k)]
    hoja = facetas(haciaFuera(M(v, T)), 20); L.append(hoja)
    for m in L[2:]: m.tinta(tres(.45 + .3 * m.n()[:, 1] + (ruido(m.v * 90) - .4) * .7, *cols), .15)
    if vaina: v = hoja.copia(); v.v[:, 0] = v.v[:, 0] * 1.22; v.v[:, 2] *= 2.4; v.v[:, 1] *= .72; v.v[:, 1] -= .006; v.infla(.003); v = facetas(v, 40); cuero(v, CUEROB); L.append(v); [L.append(cuero(tubo(np.array([[-.03, y, 0], [0, y + .004, .017], [.032, y, 0], [0, y + .004, -.017]]), .004, 6, (0, 1, 0), 1, True))) for y in (-.03, -.05, -.105)]
    return une(L)
def pluma(l, a, cols, dob=.25, semilla=0):
    """x ancho, y largo, curva hacia -z; cols = tonos de raiz a punta"""
    R = np.random.default_rng(semilla); n = 24; t = np.linspace(0, 1, n); w = a / 2 * np.sin(np.clip(t * .93 + .09, 0, 1) * np.pi) ** .55 * (1 - .15 * t); w[-1] = .001; v = []; h = []
    for i in range(n):
        m = 1 - (.38 * (R.random() < .05)) * (0 < i < n - 1); m2 = 1 - (.38 * (R.random() < .05)) * (0 < i < n - 1); z = -dob * l * t[i] ** 2; v += [(-w[i] * m, t[i] * l - w[i] * .5, z + w[i] * .3), (0, t[i] * l, z), (w[i] * m2, t[i] * l - w[i] * .5, z + w[i] * .3)]; h += [t[i]] * 3
    T = []
    for i in range(n - 1):
        for k in range(2): b = i * 3 + k; T += [(b, b + 1, b + 4), (b, b + 4, b + 3)]
    m = M(v, T); m.h = np.array(h); x = m.h + (R.random(len(h)) - .5) * .1; c = np.stack([np.interp(x, np.linspace(0, 1, len(cols)), [rgb(q)[k] for q in cols]) for k in range(3)], 1); r = M(m.v, m.t); r.tinta(c); r = r.forra(.0008); e = tubo(np.stack([np.zeros(6), np.linspace(-.03, l * .93, 6), -dob * l * np.linspace(0, .93, 6) ** 2 + .001], 1), [.0025, .0025, .002, .0018, .0012, .0006], 5); return une([r, e.tinta(rgb(0xe9dfc8))])

# ================= MATEO =================
def mateo():
    C = Cuerpo([(m_ + 'caucasian-male-young', .85), (m_ + 'african-male-young', .15), (m_ + 'universal-male-young-averagemuscle-averageweight', .45), (m_ + 'universal-male-young-maxmuscle-averageweight', .55), (m_ + 'proportions/male-young-averagemuscle-averageweight-idealproportions', .6), ('head/head-rectangular', .35), ('chin/chin-width-incr', .35), ('chin/chin-prominent-incr', .3), ('eyebrows/eyebrows-trans-forward', .4), ('eyebrows/eyebrows-trans-down', .3), ('*cheek/?-cheek-bones-incr', .5), ('mouth/mouth-scale-horiz-incr', .3), ('mouth/mouth-angles-up', .5), ('neck/neck-scale-horiz-incr', .3), ('torso/torso-vshape-incr', .3)], 1.8, 1.2, 1.42, 1.14)
    J = C.J; PIEL = (0xb97a55, 0xdca27a, 0xf0c39c)
    piel = cabeza(C, PIEL, lambda v, w: (w[:, iBRA].sum(1) < .3) & (v[:, 1] > np.where(np.abs(v[:, 0]) > .075, 1.52, 1.2)) | (w[:, iBRA].sum(1) > .5) & (C.tramo(v, 'upperarm', 'lowerarm', 'hand') > .95))
    # lamina de la cara
    L = Lamina(C); oj = C.ojo['l'][0]; e = oj[1]; P_, lab, zona = caraBase(C, L, 0x9c5438, (0xb56a50, .5), .3)
    x, y, z = P_[..., 0], P_[..., 1], P_[..., 2]; bo = lab['boca']; men = bo[1] - .052; ax = np.abs(x); N_ = ruido(np.stack([x * 900, y * 260, z * 900], -1)); ruo = ruido(np.stack([x * 60, y * 60, z * 60], -1))
    mand = suave(bo[1] + .035, bo[1] - .012, y - ax * .62 + .012) * suave(J['head'][2] - .005, J['head'][2] + .03, z) * (y > men - .035); big = np.exp(-((y - bo[1] - .0125 + ax * .22) / .0065) ** 2) * suave(.036, .026, ax); per = suave(.031, .021, np.hypot(ax, (y - men + .004) * .8)) * suave(bo[1] - .010, bo[1] - .017, y); pat = suave(.012, .0, np.abs(z - J['head'][2] - .015)) * suave(bo[1] - .02, bo[1], y) * suave(e + .02, e, y)
    lb = 1 - np.clip(lab['m'] * 2.4, 0, 1); BA = rgb(0x4a3020); L.capa(np.clip(suave(.25, .75, mand) * .34 + pat * .3, 0, .4) * lb, BA); L.capa(np.clip(suave(.35, .6, big) + suave(.35, .6, per), 0, 1) * .94 * lb, BA) # barba de dibujo: sombra lisa, bigote y perilla macizos
    for s in (1, -1): # cejas rectas y pobladas
        L.trazo([[s * (oj[0] - .0195), e + .0215, 1], [s * oj[0], e + .0265, 1], [s * (oj[0] + .017), e + .0265, .5], [s * (oj[0] + .0265), e + .019, .2]] * np.array([1, 1, 0]) + [[0, 0, zf(C, a, b)] for a, b in [(oj[0] - .0195, e + .0215), (oj[0], e + .0265), (oj[0] + .017, e + .0265), (oj[0] + .0265, e + .019)]], [.010, .0145, .0125, .003], rgb(0x3f281b), .97, 1.5)
    parpados(C, L, .0042, .0)
    ojos = globo(*C.ojo['l'], 0x8a5a2e, 1) + globo(*C.ojo['r'], 0x8a5a2e, -1); [o.pesa(I['head']) for o in ojos]
    R = [*ojos]
    nadie = W[:, iBRA].sum(1) < 2; cam = camisa(C, nadie & (W[:, iCAB].sum(1) < .3), 1.1, LINO)
    v = cam.v; cam = cam.corta(np.where(v[:, 2] > .02, np.abs(v[:, 0]) - np.clip((v[:, 1] - 1.335) * .52, -.01, 1), 1)); cam = cam.corta(1.52 - cam.v[:, 1]); R += [cam.forra(.003)] + mangas(C, cam, 1.09, LINO, .062, .016)
    # cuello de la camisa abierto en dos picos
    nk = C.v[:13380][(W[:13380, iBRA].sum(1) < .02)]; P, N = anillo(nk[(nk[:, 1] > 1.4)], np.array([0, 1.492, .03]), (0, .93, .36), 80, .012, .016); P, N, a = abre(P, N, lambda a: np.abs(a) > .42); fr = suave(1.9, .45, np.abs(a)); sec = np.zeros((len(P), 10, 2))
    for j, (u, w) in enumerate([(-.012, 0), (.018, .001), (.034, .006), (.037, .014), (.028, .022), (.0, .036), (-.022, .046), (-.024, .042), (.0, .031), (.022, .014)]): cae = 5 <= j <= 8; sec[:, j, 0] = u - cae * fr * (.036 + .03 * (j in (6, 7))); sec[:, j, 1] = w - cae * fr * .008
    cu = banda(P, N, (0, .93, .36), sec, False); cu.h = .7 - .5 * np.isin(np.round(cu.h * 10), [0, 1, 8, 9]); tela(cu, *LINO); C.pega(cu, [I['spine_03'], I['neck_01'], I['clavicle_l'], I['clavicle_r']]); cu.w[:, I['neck_01']] *= .5; cu.w /= cu.w.sum(1, keepdims=True); R.append(cu)
    # chaleco azul marino
    AZ = (0x28384c, 0x445b74, 0x6b8197); f = W[:, iBRA].sum(1) < .97; ch = C.malla(f & (C.v[:, 1] > .93), 1); ch = ch.corta(ch.v[:, 1] - .975); ch.suaviza(8, .6); h = pliegue(ch.v * [15, 13, 15] + 4); ch.h = h * .7; ch.infla(.017 + (h - .5) * .007)
    v = ch.v; hom = J['upperarm_l']; r_ = np.hypot(np.abs(v[:, 0]) - hom[0] - .055, (v[:, 1] - hom[1] + .045) * .72); ch = ch.corta(np.where(np.abs(v[:, 0]) > .12, r_ - .098, 1) + 0); v = ch.v
    ab = lambda y: .058 + .62 * np.maximum(0, y - 1.335) + .03 * suave(1.12, .98, y) * 0; ch = ch.corta(np.where(v[:, 2] > .015, np.abs(v[:, 0]) - ab(v[:, 1]), 1)); v = ch.v; ch = ch.corta(np.where(v[:, 2] <= .05, 1.512 - v[:, 1], 1)); ch = ch.corta(np.where(np.abs(ch.v[:, 0]) < .2, 1, 1) * 1.); tela(ch, *AZ, 8, .5); orilla(ch, 0x6d8cae, .5); R.append(ch.forra(.007))
    nu = C.nube(ch); fa = faldon(nu, np.linspace(1.0, .815, 12), .008 + .026 * np.linspace(0, 1, 12) ** 1.2, 96); a = np.arctan2(fa.v[:, 0], fa.v[:, 2]); h = pliegue(np.stack([np.cos(a) * 3, np.sin(a) * 3, fa.v[:, 1] * 2], 1)); fa.h = h * .7; fa.v += np.stack([np.sin(a), a * 0, np.cos(a)], 1) * ((h - .5) * .02 * suave(1, .85, fa.v[:, 1]))[:, None]; v = fa.v; fa = fa.corta(np.where(v[:, 2] > .02, np.abs(v[:, 0]) - .058 - .30 * np.maximum(0, .97 - v[:, 1]), 1)); v = fa.v; fa = fa.corta(v[:, 1] - .825 - .025 * suave(.18, .07, np.abs(v[:, 0])) * (v[:, 2] > 0)); v = fa.v; fa = fa.corta(np.where(v[:, 2] < 0, np.abs(v[:, 0]) - .16 * (.93 - v[:, 1]) * 1.0, 1)); tela(fa, *AZ, 8, .5); orilla(fa, 0x6d8cae, .5); fa = fa.forra(.006); R.append(cadera(C, fa))
    # bajos de la camisa
    fc = faldon(C.nube(), np.linspace(1.0, .85, 9), .013 + .012 * np.linspace(0, 1, 9), 96); v = fc.v; fc.h = pliegue(v * [22, 6, 22]) * .7; fc = fc.corta(np.where(v[:, 2] > .02, .135 - np.abs(v[:, 0]), -1)); v = fc.v; fc = fc.corta(v[:, 1] - .86 - .5 * np.abs(np.abs(v[:, 0]) - .045) - .7 * np.maximum(0, .016 - np.abs(v[:, 0])) * 4); tela(fc, *LINO); R.append(cadera(C, fc.forra(.003)))
    PAN = (0x382c23, 0x5f4e3f, 0x85705a); R.append(pantalon(C, 1.38, PAN, 1.02)); R += botas(C, CUERO)
    fr = lambda x, y, m=None: frente(ch, x, y)
    for y in (1.215, 1.15, 1.09): p, n = frente(ch, -.077, y); R.append(C.pega(boton(p, n, .0085), iTOR))
    p, n = frente(fa, -.112, .905); R.append(C.pega(boton(p, n, .0085), iTOR))
    for y in (1.31, 1.255, 1.2, 1.145, 1.09): p, n = frente(cam, .004, y); R.append(C.pega(boton(p, n, .0055, HUESO), iTOR))
    for y in (1.215, 1.09): p, n = frente(ch, .083, y); R.append(C.pega(tubo(np.array([p + [-.014, 0, 0], p + [0, .001, .001], p + [.014, 0, 0]]), .0022, 5).tinta(rgb(0x101a2c)), iTOR))
    # faja roja, dos cinturones, bolsa y diario
    nu = C.nube(ch); fj = faja(C, nu, 1.02, .115, ROJO, .03); R.append(fj); nu = np.vstack([nu, fj.v]); R += cinturon(C, nu, 1.012, -.12, .036, .0, .004, CUERO, .0) + cinturon(C, nu, 1.03, .14, .03, 0, .003, CUEROB, -.26)
    p, n = frente(fj, .108, 1.03); R += [colgajo(C, p + n * .012, n, .34, .085, ROJO, 1), colgajo(C, p + n * .017 + [-.012, 0, 0], n, .27, .06, ROJO, 3)]; no = esfera(.026, 12, 8, (1.1, 1.0, .75)); no.h = pliegue(no.v * 50); tela(no, *ROJO, 30, .9); no.v += p + n * .014; R.append(C.pega(no, [I['pelvis']]))
    n = uni(np.array([.8, 0, .6])); q = lado(nu, n, .945); lib = une(diario()); lib.mueve(ejes(n) @ rot(0, 0, -.12), q + n * .03); R.append(C.pega(lib, [I['pelvis']])); 
    n = uni(np.array([-.86, 0, .5])); q = lado(nu, n, .955); bo_ = une(bolsa()); bo_.mueve(ejes(n) @ rot(0, 0, .06), q + n * .026); R.append(C.pega(bo_, [I['pelvis']]))
    # bandolera en un plano inclinado que pasa por el hombro derecho y la cadera izquierda
    eje = uni(np.array([.70, .74, -.04])); tor = np.vstack([C.nube(ch), cam.v[cam.w[:, iBRA].sum(1) < .3]]); tor = tor[(np.abs(tor[:, 0]) < .2) & (tor[:, 1] < 1.52)]; P, N = anillo(tor, np.array([.0, 1.292, .02]), eje, 96, .004, .014); b = cinta(P, N, .046, .008, True); cuero(b); R.append(C.pega(b, iTOR)); k = np.where((N[:, 2] > .3))[0]; k = k[np.argsort(P[k, 0])]
    def enBanda(x): i = k[np.argmin(np.abs(P[k, 0] - x))]; return P[i], N[i], ejes(N[i], eje)
    p, n, X = enBanda(-.036); R += [C.pega(metal(marcoRect(.058, .064, .005, 6).mueve(X, p + n * .011)), iTOR), C.pega(metal(tubo([[-.026, 0, .003], [0, 0, .006], [.03, 0, .002]], .003, 6).mueve(X, p + n * .012)), iTOR)]
    p, n, X = enBanda(.03); R.append(C.pega(cuero(marcoRect(.024, .056, .006, 6).mueve(X, p + n * .008), CUEROB), iTOR))
    for x in (-.098, -.078): # frasquitos de laton
        p, n, X = enBanda(x); y = X @ [0, 1, 0]; c = torno([(0, -.04), (.0075, -.039), (.0085, -.03), (.0065, -.027), (.0065, .027), (.0085, .03), (.0085, .037), (0, .04)], 9, y); c = metal(haciaFuera(c)); c.v += p + n * .014; R.append(C.pega(c, iTOR)); R.append(C.pega(cuero(marcoRect(.017, .034, .006, 6).mueve(X, p + n * .013), CUEROB), iTOR))
    # astrolabio de laton colgado del cuello
    p, n = frente(ch, .098, 1.262); n = uni(n * [.8, .3, 1]); as_ = une(astrolabio(.043)); X = ejes(n); as_.mueve(X, p + n * .012); R.append(C.pega(as_, iTOR)); a0 = p + n * .012 + X @ np.array([0, .066, 0])
    for sx, y1 in ((-.012, 1.455), (.01, 1.475)): b_ = np.array([.074 + sx * 1.6, y1, 0]); q0, n0 = frente(ch if sx > 0 else cam, b_[0], y1); q0 = q0 + n0 * .006; mid = (a0 + q0) / 2; pm, nm = frente(ch, mid[0], mid[1]); R.append(C.pega(tubo(curva([a0, pm + nm * .008, q0], 9), .0026, 6).tinta(rgb(0x3a2215)), iTOR))
    # pelo castano hacia atras, con la coleta
    H = Pelo(C, (0x2a1c13, 0x573d2a, 0x86644a)); lin = lambda v: suave_linea(v, C, e + .064, e - .02, -.035); H.lin = lin; atado = H.p(180, -14, .020); H.casco(lin, atado, .034, 15, 3); piel = piel.corta(np.where(piel.v[:, 1] > e, .022 - lin(piel.v), 1))
    for g, baja, an, k in [(-20, 46, .034, 2.3), (13, 38, .030, 2.9), (-72, 34, .036, 1.12), (74, 36, .036, 1.12), (-94, 44, .040, 1.08), (96, 44, .040, 1.08)]: # mechones grandes que caen a los lados
        al = H.nace(g); H.mechon([H.p(g, al + 9, .018), H.p(g * (1 + (k - 1) * .35), al + 1, .032), H.p(g * (1 + (k - 1) * .75), al - baja * .4, .026), H.p(g * k, al - baja * .8, .022), H.p(g * k * 1.08, al - baja, .036)], an, .014, 14, punta=.05, tono=.04, raiz=.35)
    d = uni(atado - H.c); R0 = np.random.default_rng(3)
    for i in range(5): a = (i / 4 - .5) * 2; H.mechon([atado, atado + [a * .014, -.004 + .01 * R0.random(), -.03], atado + [a * .034, -.05, -.038 + .012 * R0.random()], atado + [a * .042 + (R0.random() - .5) * .02, -.10 - .02 * R0.random(), -.016 + .02 * R0.random()], atado + [a * .05 + (R0.random() - .5) * .03, -.15 - .035 * R0.random(), -.034]], .050, .022, 14, tono=(R0.random() - .5) * .2, pecho=0, raiz=.35, ref=(0, .3, -1))
    go = cuerda(np.array([atado + [np.cos(t) * .017, np.sin(t) * .017, -.008 - .3 * np.sin(t) * .017] for t in np.linspace(0, 2 * np.pi, 16, endpoint=False)]), .0055, 6, 7, cerrado=True); go.tinta(tres(go.h * .3 + .5, *CUERO)); go.pesa(I['head']); H.L.append(go); R += H.L
    R = ligeras(R); return C, piel, R, dict(cara=estira(C, L, [piel] + R, 1.07))

# ---------- ayudas de cara y de colocacion ----------
def zf(C, x, y):
    b = C.v[:13380]; k = (b[:, 2] > C.J['head'][2]) & (W[:13380, I['head']] > .4); d = np.hypot(b[k, 0] - x, b[k, 1] - y); i = np.argsort(d)[:4]; return b[k][i, 2].max()
def cabeza(C, tonos, f):
    m = C.piel(); a = m.h.copy(); m = m.queda(f(m.v, m.w)); w = m.w; z = ruido(m.v * 9) * .4 + ruido(m.v * 30) * .2; m.tinta(tres(.52 + z * .04 + .06 * m.n()[:, 1], *tonos), .04); n = np.zeros(len(m.v))
    for q in 'lr':
        for k in ('hand', 'index_02', 'middle_02', 'ring_02', 'pinky_02', 'lowerarm'): n = np.maximum(n, np.exp(-(np.linalg.norm(m.v - C.J[f'{k}_{q}'], axis=1) / (.012 if '_0' in k else .03)) ** 2) * .28)
    m.c[:, :3] = mez(m.c[:, :3], rgb(0xb4583c), n); return m
def caraBase(C, L, rub, labio, colorete):
    """rubor, sombra bajo la nariz y labios; devuelve posiciones por pixel"""
    m = C.piel(W[:, I['head']] > .5); id_ = m.h.round().astype(int); lm = np.stack([LABIO[0][id_], LABIO[1][id_]], 1); n = m.n(); O = L.mapa(np.hstack([m.v, n, lm]), m); P = O[..., :3]; x, y, z = P[..., 0], P[..., 1], P[..., 2]; k = LABIO[0][:13380] > .5; b = C.v[:13380]; j = LABIO[1][:13380] > .5; boca = np.array([0, (b[k, 1].mean() + b[j, 1].mean()) / 2, b[k, 2].max()]); oj = C.ojo['l'][0]; e = oj[1]; ax = np.abs(x); d = L.Z & (z > C.J['head'][2] - .02)
    g = lambda cx, cy, sx, sy: np.exp(-((ax - cx) / sx) ** 2 - ((y - cy) / sy) ** 2) * d
    ny = O[..., 4]; L.capa(np.clip(g(oj[0] + .010, e - .036, .017, .013) * colorete + g(0, e - .036, .012, .01) * colorete * .9, 0, 1), rgb(rub) * 1.25)
    L.capa(np.clip(g(oj[0] - .003, e + .012, .022, .008) * .16 + g(.013, e - .002, .006, .02) * .10, 0, 1), rgb(rub)); L.capa(np.clip(suave(-.25, -.8, ny) * d * (y < e - .02) * (y > boca[1] - .09) * .2, 0, 1), rgb(rub)); L.capa(np.clip(g(oj[0] + .024, e - .058, .012, .02) * .0, 0, 1), rgb(rub))
    la = np.clip(O[..., 6] * 1.0 + O[..., 7] * 1.0, 0, 1); la = suave(.25, .55, la) * d; c = rgb(labio[0]); L.capa(la * labio[1], c); L.capa(la * labio[1] * suave(-.1, -.5, ny) * .0 + suave(.18, .42, O[..., 6]) * d * labio[1] * .3 * (O[..., 6] > O[..., 7]), c * .55)
    li = np.array([[t * .026, boca[1] + .0012 * (1 - abs(t)) - .0008, 0] for t in np.linspace(-1, 1, 9)]); 
    return P, dict(m=la, boca=boca, ny=ny), d
def parpados(C, L, gr, rabillo, color=0x1d100b, m=None):
    """linea oscura en el borde del parpado de arriba, tomada de las pestanas de la malla"""
    for q in 'lr':
        s = 1 if q == 'l' else -1; c, r = C.ojo[q]
        def raiz(g, n):
            i = np.concatenate([np.arange(x, y + 1) for x, y in CUBOS[f'helper-{q}-eyelashes-{g}']]); p = C.v[i]; o = np.argsort(p[:, 0] * s); r_ = []
            for h in np.array_split(o, n): j = h[np.argmin(np.linalg.norm(p[h] - c, axis=1))]; r_.append(p[j])
            return np.array(r_)
        Pt = raiz(2, 8); L.trazo(Pt + [0, .0006, 0], [gr * .45, gr, gr * 1.2, gr * 1.25, gr], rgb(color), .95, 1)
        if rabillo: L.trazo([Pt[-2], Pt[-1], Pt[-1] + [s * rabillo, rabillo * .55, -.002]], [gr, gr * .9, .0004], rgb(color), .95, 1)
        L.trazo(raiz(1, 7) - [0, .0004, 0], [gr * .12, gr * .28, gr * .35], rgb(color), .6, 1.5)
        cj = Pt + [0, r * .26, 0]; L.trazo(cj[1:-1], [.0006, .0016, .0016, .0006], rgb(0x5d3020), .45, 2)
def suave_linea(v, C, frente_, lado_, zatras):
    """linea del nacimiento del pelo: alta en la frente, baja por las sienes y la nuca"""
    a = np.arctan2(np.abs(v[:, 0]), v[:, 2] - C.J['head'][2] + .0); y = np.interp(a, [0, .5, .95, 1.25, 1.55, 1.9, 2.3, np.pi], [frente_, frente_ - .004, frente_ - .022, frente_ - .052, lado_ + .014, lado_ - .02, lado_ - .055, lado_ - .075]); return v[:, 1] - y
def frente(m, x, y, z=1):
    k = m.n(); d = np.hypot(m.v[:, 0] - x, m.v[:, 1] - y) + 9 * (m.v[:, 2] * z < 0); i = np.argsort(d)[:6]; w = 1 / (d[i] + .002); w /= w.sum(); n = uni((k[i] * w[:, None]).sum(0)); n = n if n[2] * z > 0 else np.array([0, 0, z * 1.]); p = (m.v[i] * w[:, None]).sum(0); p[0], p[1] = x, y; p[2] = (m.v[i, 2] * z).max() * z; return p, n
def lado(nube, n, y): q = nube[np.abs(nube[:, 1] - y) < .05]; d = q @ n; i = np.argsort(d)[-6:]; p = n * d[i].mean(); p[1] = y; return p
def orilla(m, col, k):
    """borde de la tela con la luz del canto"""
    b = np.unique(m.borde()); d, _ = cKDTree(m.v[b]).query(m.v); m.c[:, :3] = mez(m.c[:, :3], rgb(col), k * suave(.011, .002, d)); return m
def cadera(C, m, k=.5):
    C.pega(m, [I['pelvis'], I['spine_01']]); x = k * suave(.95, .8, m.v[:, 1]); l = suave(-.05, .05, m.v[:, 0]); m.w *= (1 - x)[:, None]; m.w[:, I['thigh_l']] += x * l; m.w[:, I['thigh_r']] += x * (1 - l); return m
def astrolabio(r):
    L = [metal(haciaFuera(torno([(0, -.004), (r * .9, -.005), (r, -.002), (r, .003), (r * .95, .006), (r * .86, .006), (r * .83, .0035), (0, .0035)], 36, (0, 0, 1))))]; c = torno([(r * .82, .0038), (0, .0042)], 36, (0, 0, 1)); c.tinta(rgb(0xe9d9ab), .3); L.append(c)
    for q in (.62, .3): L.append(metal(tubo([[np.cos(a) * r * q, np.sin(a) * r * q, .0045] for a in np.linspace(0, 2 * np.pi, 28, endpoint=False)], .0011, 5, cerrado=True), (0x4a3010, 0x8a6424, 0xc99b3e)))
    for i in range(24): a = i / 24 * 2 * np.pi; g = r * (.68 if i % 6 else .5); d = np.array([np.cos(a), np.sin(a), 0]); L.append(tubo([d * g + [0, 0, .0044], d * r * .8 + [0, 0, .0044]], .0009 if i % 6 else .0014, 4).tinta(rgb(0x4a3010)))
    for a, l, w in [(.5, .74, .007), (.5 + np.pi, .6, .006), (2.2, .42, .005), (2.2 + np.pi, .42, .005)]: d = np.array([np.cos(a), np.sin(a), 0]); n = np.array([-d[1], d[0], 0]); L.append(metal(facetas(haciaFuera(M([n * w * .5, -n * w * .5, d * r * l, d * r * l * .3 + [0, 0, .004]], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)])), 5).mueve(np.eye(3), (0, 0, .0055))))
    L.append(boton(np.array([0, 0, .006]), (0, 0, 1), .006)); L.append(metal(haciaFuera(torno([(0, r + .012), (.0045, r + .011), (.006, r + .004), (.005, r - .004), (0, r - .005)], 9)))); L.append(metal(tubo([[np.cos(a) * .0085, r + .0165 + np.sin(a) * .0085, 0] for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)], .0019, 6, cerrado=True))); return L
def diario():
    a, b, c = .098, .13, .034; t = caja(a, b, c, .16); cuero(t, (0x3b1f14, 0x6f4028, 0x9a623e)); pa = caja(a * .97, b * .93, c * .66, .05); pa.v += [-.004, 0, 0]; pa.h = ruido(pa.v * [5, 5, 700]); pa.tinta(tres(pa.h, 0xa8905f, 0xddcba0, 0xf3e7c6)); t.v[:, 2] = np.where(np.abs(t.v[:, 2]) < c * .4, t.v[:, 2], t.v[:, 2]); f = caja(a, b, .007, .3); f.v += [0, 0, c / 2]; g = caja(a, b, .007, .3); g.v += [0, 0, -c / 2]; l = caja(.012, b, c * 1.02, .4); l.v += [a / 2, 0, 0]; L = [pa] + [cuero(x, (0x3b1f14, 0x6f4028, 0x9a623e)) for x in (f, g, l)]
    for y in (-.022,): s = caja(a * 1.03, .02, c * 1.35, .15); s.v += [0, y, 0]; L.append(cuero(s, CUEROB))
    for x in (-.034, .034): L.append(cuero(tubo([[x, b * .5, .004], [x * .9, b * .5 + .03, .002], [x * .8, b * .5 + .055, -.012]], .0045, 6), CUEROB))
    m = astrolabio(.017); [x.mueve(np.eye(3), (.004, -.022, c * .5 + .012)) for x in m[:4]]; L += m[:4]; return L
def bolsa():
    b = caja(.075, .09, .045, .3); b.v[:, 0] *= 1 + (b.v[:, 1] < 0) * .1; cuero(b); t = caja(.084, .05, .052, .3); t.v += [0, .026, .002]; cuero(t, CUEROB); p = caja(.03, .03, .054, .2); p.v += [0, .002, .003]; cuero(p, CUEROB); return [b, t, p, boton(np.array([0, -.002, .031]), (0, 0, 1), .007)]

# ---------- espada, vaina y sombrero ----------
def hoja(largo, ancho, grueso, curva_=.075, n=16):
    """sable: empieza en y=0, crece hacia +y y se curva hacia +x"""
    H = []
    for i in range(n): t = i / (n - 1); w = ancho / 2 * (1 + .18 * np.sin(t * np.pi * .9)) * np.clip((1 - t) / .16, .02, 1) ** .7; x = -curva_ * t ** 1.8; g = grueso * (1 - .5 * t); y = t * largo; H.append([(x + w, y, 0), (x + w * .15, y, g), (x - w, y, g * .55), (x - w, y, -g * .55), (x + w * .15, y, -g)])
    v = np.array(H).reshape(-1, 3); m = 5; T = []
    for i in range(n - 1):
        for k in range(m): l = (k + 1) % m; T += [(i * m + k, i * m + l, i * m + m + l), (i * m + k, i * m + m + l, i * m + m + k)]
    T += [(0, 2, 1), (0, 3, 2), (0, 4, 3)]; e = (n - 1) * m; T += [(e, e + 1, e + 2), (e, e + 2, e + 3), (e, e + 3, e + 4)]; return haciaFuera(M(v, T))
def espada():
    """el puno queda en el origen; la hoja sube por +y"""
    b = facetas(hoja(.64, .050, .0048), 12); b.v += [0, .062, 0]; a = b.n(); b.tinta(tres(.52 + .35 * a[:, 0] + .22 * np.abs(a[:, 2]), 0x6b7681, 0xb9c4cc, 0xf4f8fa), .9); L = [b]
    g = cuerda(np.stack([np.zeros(12), np.linspace(-.055, .045, 12), np.zeros(12)], 1), .0165, 6, 10); g.tinta(tres(g.h * .3 + .4, *CUERO)); L.append(g)
    c = torno([(.012, .044), (.030, .046), (.046, .052), (.050, .060), (.044, .062), (.020, .064), (.0, .064)], 18); c.v[:, 0] *= 1.15; L.append(metal(c)); L.append(metal(tubo(curva([[.050, .056, 0], [.066, .030, 0], [.066, -.020, 0], [.046, -.060, 0], [.010, -.070, 0]], 14), [.0075, .008, .0085, .0085, .008, .0075, .007] if False else .0078, 8)))
    k = esfera(.021, 12, 8, (1, .9, 1)); k.v += [0, -.070, 0]; L.append(metal(k)); return une(L)
def vaina():
    v = hoja(.66, .064, .015); v.v += [0, .066, 0]; cuero(v, (0x3d281d, 0x5f4231, 0x8a674d)); L = [v]
    for y, x in ((.075, 0), (.24, -.012), (.70, -.071)): L.append(metal(marcoRect(.074 if y < .7 else .042, .034, .011, 6).mueve(rot(0, 0, 0) @ np.eye(3), [x, y, 0])))
    return une(L)
def sombrero(C, pelo, y0):
    """tricornio: copa redonda y ala ancha levantada por tres lados, ribete dorado, cinta roja y plumas"""
    q = pelo[pelo[:, 1] > y0 - .015]; q = q[q[:, 1] < y0 + .03]; cx, cz = 0, (q[:, 2].min() + q[:, 2].max()) / 2; rx, rz = np.abs(q[:, 0]).max() + .008, (q[:, 2].max() - q[:, 2].min()) / 2 + .008; alt = pelo[:, 1].max() - y0 + .030; m = 96; th = np.arange(m) / m * 2 * np.pi; dx, dz = np.sin(th), np.cos(th); FI = (0x4a3224, 0x75523c, 0xa07a5c); lad = (.5 - .5 * np.cos(3 * th)) ** .8 # 0 en las puntas, 1 en los lados
    A = []; 
    for t in np.linspace(0, 1, 12): c = np.cos(t * np.pi / 2) ** .55 if t < 1 else 0; A.append(np.stack([cx + dx * rx * c * (1 + .04 * t), np.full(m, y0 + alt * np.sin(t * np.pi / 2)), cz + dz * rz * c * (1 + .04 * t)], 1))
    an = .118 + .034 * np.cos(3 * th); fi = .16 + 1.22 * lad; B = []
    r = np.zeros(m); y = np.zeros(m); B.append(A[0].copy()); K = 12
    for k in range(1, K + 1): a = fi * suave(.10, .75, k / K); r = r + an / K * np.cos(a); y = y + an / K * np.sin(a); B.append(np.stack([cx + dx * (rx + r), y0 + y, cz + dz * (rz + r)], 1))
    def lam(F): 
        n = len(F); T = []
        for i in range(n - 1):
            for k in range(m): l = (k + 1) % m; T += [(i * m + k, i * m + l, i * m + m + l), (i * m + k, i * m + m + l, i * m + m + k)]
        return M(np.vstack(F), T)
    co = haciaFuera(lam(A)); co.h = np.repeat(np.linspace(.35, .8, 12), m); al = lam(B); al.h = np.repeat(np.linspace(.2, .75, K + 1), m)
    if al.n()[m // 2, 1] < 0: al.t = al.t[:, ::-1]
    for x in (co, al): x.tinta(tres(x.h * .7 + .15 + .08 * ruido(x.v * 20), *FI), .08)
    al = al.forra(.007); L = [co, al, metal(tubo(B[-1], .0062, 7, cerrado=True))]
    ci = np.stack([cx + dx * (rx + .003), np.full(m, y0 + .020), cz + dz * (rz + .003)], 1); nn = np.stack([dx, dx * 0, dz], 1); b = cinta(ci, nn, .034, .004, True); tela(b, 0x7c2a2c, 0xb0423f, 0xd06a5e); L.append(b)
    i = int(m * .20); p = B[5][i]; n = uni(np.array([dx[i], .2, dz[i]])); L.append(metal(esfera(.016, 12, 8, (1, 1, .5)).mueve(ejes(n), B[6][i] + n * .020)))
    for k_, (la, g) in enumerate([(.25, -.55), (.21, -.88), (.17, -.25)]): f = pluma(la, .062 - .008 * k_, [0xf6f0e4, 0xf3ebdc, 0xe6d8bf, 0xc98a45, 0x9a5f2a], .30, k_ + 3); f.mueve(ejes((.95, .1, .35)) @ rot(-.12, 0, g), B[5][i] - n * (.012 + .004 * k_) + [0, .022, 0]); L.append(f)
    R_ = rot(-.07, 0, .05); o = np.array([cx, y0, cz])
    for x in L: x.v = (x.v - o) @ R_.T + o; x.pesa(I['head'])
    return L
def estira(C, L, ms, k, funda=None):
    """piernas algo mas largas, a la manera de los dibujos, sin cambiar la altura total"""
    yp = C.J['pelvis'][1]; sube = yp * (k - 1); y1 = C.v[:13380, 1].max(); e = y1 / (y1 + sube); f = lambda v: np.stack([v[..., 0], np.where(v[..., 1] < yp, v[..., 1] * k, v[..., 1] + sube), v[..., 2]], -1) * e
    for m in ms: m.v = f(m.v)
    C.J = {n: f(p) for n, p in C.J.items()}; d = L.saca(); d.update(zc=round(d['zc'] * e, 5), y0=round((d['y0'] + sube) * e, 5), y1=round((d['y1'] + sube) * e, 5))
    if funda: funda['p'] = np.round(f(np.array(funda['p'])), 4).tolist()
    return d

# ================= ELENA =================
def elena():
    C = Cuerpo([(m_ + 'caucasian-female-young', .72), (m_ + 'african-female-young', .12), (m_ + 'asian-female-young', .16), (m_ + 'universal-female-young-averagemuscle-averageweight', .7), (m_ + 'universal-female-young-maxmuscle-averageweight', .3), (m_ + 'proportions/female-young-averagemuscle-averageweight-idealproportions', .6), ('chin/chin-prominent-incr', .2), ('*cheek/?-cheek-bones-incr', .2), ('*eyes/?-eye-corner2-up', .5), ('nose/nose-scale-horiz-decr', .3), ('mouth/mouth-scale-horiz-incr', .2), ('head/head-oval', .5), ('chin/chin-width-decr', .35), ('cheek/l-cheek-volume-incr', .2), ('cheek/r-cheek-volume-incr', .2), ('mouth/mouth-lowerlip-volume-incr', .3), ('mouth/mouth-upperlip-volume-incr', .3), ('chin/chin-triangle', .5), ('mouth/mouth-angles-up', .45), ('nose/nose-point-up', .3), ('nose/nose-volume-decr', .3), ('torso/measure-waist-circ-decr', .35)], 1.7, 1.22, 1.5, 1.08)
    J = C.J; PIEL = (0xbd7c5a, 0xe0a680, 0xf6cba8); piel = cabeza(C, PIEL, lambda v, w: (w[:, iBRA].sum(1) < .5) & (v[:, 1] > 1.2) | (w[:, iBRA].sum(1) > .3) & ((C.tramo(v, 'upperarm', 'lowerarm', 'hand') > .85) | (v[:, 1] > 1.22)))
    L = Lamina(C); oj = C.ojo['l'][0]; e = oj[1]; P_, lab, zona = caraBase(C, L, 0xa8563c, (0xb0543f, .72), .5); R0 = np.random.default_rng(5); x, y = P_[..., 0], P_[..., 1]; pe = np.zeros(x.shape)
    for _ in range(16): cx = R0.normal(0, .028); cy = e - .036 + R0.normal(0, .008) - abs(cx) * .1; pe = np.maximum(pe, np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (R0.uniform(.0012, .0017) ** 2)) * zona * R0.uniform(.3, .7))
    L.capa(pe * .6, rgb(0x8a4a2c)); en = lambda a, b: [a, b, zf(C, abs(a), b)]
    for s in (1, -1): L.trazo([en(s * (oj[0] - .021), e + .0195), en(s * (oj[0] - .006), e + .0245), en(s * (oj[0] + .012), e + .0305), en(s * (oj[0] + .029), e + .0245)], [.0085, .0115, .0095, .0016], rgb(0x40281a), .97, 1.4)
    L.trazo([en(oj[0] + .004, e + .037), en(oj[0] + .0065, e + .028), en(oj[0] + .009, e + .019)], [.0004, .0017, .0005], rgb(0xf3cdb4), .9, 1) # cicatriz
    parpados(C, L, .0052, .0085); ojos = globo(*C.ojo['l'], 0x7a7a44, 1) + globo(*C.ojo['r'], 0x7a7a44, -1); [o.pesa(I['head']) for o in ojos]; R = [*ojos]
    # blusa caida de los hombros
    nadie = (W[:, iCAB].sum(1) < .3); bl = camisa(C, nadie, .97, LINO, .013, .014, .98); on = ruido(np.stack([bl.v[:, 0] * 14, bl.v[:, 0] * 0, bl.v[:, 2] * 14], 1)) - .5; v = bl.v; bl = bl.corta(1.288 - .05 * np.exp(-(v[:, 0] / .02) ** 2) * (v[:, 2] > 0) - .14 * np.maximum(0, np.abs(v[:, 0]) - .15) + .012 * on - v[:, 1]); R.append(bl.forra(.003)); R += mangas(C, bl, .95, LINO, .058, .016)
    for q in 'lr': # puno: volante de la manga caida
        s = 1 if q == 'l' else -1; nu = bl.v[(bl.v[:, 0] * s > .14)]; ej = uni(J['upperarm_' + q] - J['lowerarm_' + q]); P, N = anillo(nu, J['upperarm_' + q] - ej * .068, ej, 44, .002, .016); a = np.arange(44) / 44 * 2 * np.pi; f = np.sin(a * 11) * .003; sec = np.zeros((44, 6, 2)); 
        for j, (u, w) in enumerate([(-.012, 0), (-.012, .008), (.004, .011), (.017, .015), (.017, .011), (.002, .002)]): sec[:, j] = np.stack([u + f * (u > 0) * 1.4, w + f], 1)
        b = banda(P, N, ej, sec); b.h[:264] = np.repeat(.5 + f * 120, 6); tela(b, *LINO); R.append(C.pega(b, G(f'(clavicle|upperarm)_{q}')))
    P, N = anillo(bl.v[np.abs(bl.v[:, 0]) < .14], np.array([0, 1.274, .04]), (0, 1, .05), 72, .001, .012); P, N, a = abre(P, N, lambda a: np.abs(a) < 1.25); f = np.sin(a * 24) * .003; sec = np.zeros((len(P), 6, 2)); ce = np.exp(-(P[:, 0] / .02) ** 2)
    for j, (u, w) in enumerate([(-.012, 0), (-.012, .006), (.004, .009), (.016, .012), (.016, .008), (.002, .001)]): sec[:, j] = np.stack([u + f * (u > 0) * 1.6 - .042 * ce, w + f - .012 * ce], 1)
    b = banda(P, N, (0, 1, .05), sec, False); b.h[:len(P) * 6] = np.repeat(.5 + f * 120, 6); tela(b, *LINO); R.append(C.pega(b, iTOR))
    # corpino de cuero con cordones
    CU = (0x4a3024, 0x77523d, 0x9f7a5e); co = C.malla((W[:, iBRA].sum(1) < .6) & (C.v[:, 1] > .93) & (C.v[:, 1] < 1.33), 1); co = co.corta(co.v[:, 1] - .985); co.suaviza(9, .6); co.infla(.0175); v = co.v; bo = lambda x, z: np.where(z > .03, 1.140 + .62 * np.maximum(0, np.abs(x) - .03) ** 1.15 - .02 * np.exp(-(x / .018) ** 2), 1.225 - .25 * np.abs(x)); co = co.corta(bo(v[:, 0], v[:, 2]) - v[:, 1]); v = co.v; co = co.corta(np.where(v[:, 2] > .03, np.abs(v[:, 0]) - .012 - .05 * np.maximum(0, v[:, 1] - 1.08), 1)); co = co.corta(np.where(np.abs(co.v[:, 0]) > .1, .155 - np.abs(co.v[:, 0]), 1)); cuero(co, CU); v = co.v
    for a_ in (.55, 1.15, 1.9, 2.6): d = np.abs(np.abs(np.arctan2(v[:, 0], v[:, 2] - .04)) - a_) * .13; co.c[:, :3] *= (1 - .38 * np.exp(-(d / .004) ** 2))[:, None]
    orilla(co, 0xb08a6a, .6); R.append(co.forra(.006)); lin = C.malla((W[:, iBRA].sum(1) < .3) & (C.v[:, 1] > .9) & (C.v[:, 1] < 1.2), 1); lin = lin.corta(np.where(lin.v[:, 2] > .05, .04 - np.abs(lin.v[:, 0]), -1)); lin.infla(.0125); R.append(tela(lin, *LINO))
    ys = np.linspace(1.10, 1.0, 5); CO = (0x5a3a26, 0x8f6644, 0xc09468)
    for i, y_ in enumerate(ys):
        for s in (1, -1):
            p, n = frente(co, s * .027, y_); o = tubo([[np.cos(t) * .0055, np.sin(t) * .0055, 0] for t in np.linspace(0, 2 * np.pi, 10, endpoint=False)], .0018, 5, cerrado=True).mueve(ejes(n), p + n * .001); R.append(C.pega(metal(o), iTOR))
            if i < 4: q, m = frente(co, -s * .027, ys[i + 1]); c = np.array([p + n * .003, (p + q) / 2 + (n + m) * .004 + [0, 0, .002 * s], q + m * .003]); t = cuerda(curva(c, 9), .0034, 3, 6); t.tinta(tres(t.h * .3 + .5, *CO)); R.append(C.pega(t, iTOR))
    for i in range(3): # cordon del escote
        for s in (1, -1): p, n = frente(bl, s * .017, 1.268 - i * .016); q, m = frente(bl, -s * .017, 1.252 - i * .016); t = cuerda(curva([p + n * .003, (p + q) / 2 + n * .007, q + m * .003], 7), .0025, 3, 6); t.tinta(tres(t.h * .3 + .5, *CO)); R.append(C.pega(t, iTOR))
    tor = np.vstack([C.nube(), bl.v[np.abs(bl.v[:, 0]) < .15], co.v]); tor = tor[(tor[:, 1] > 1.06) & (tor[:, 1] < 1.45)]
    for s in (1, -1): # tirantes
        P, N = anillo(tor[np.abs(tor[:, 0]) < .155], np.array([s * .112, 1.24, .03]), (1, -s * .10, 0), 110, .004, .013); a = np.arctan2(N[:, 1], N[:, 2]); k = P[:, 1] > np.where(P[:, 2] > .03, 1.125, 1.12); i = [j for j in range(80) if k[j] and not k[j - 1]][0]; o = (np.arange(80) + i) % 80; o = o[:np.argmin(np.r_[k[o], False])]; b = cinta(P[o], N[o], .03, .006); cuero(b, CU); C.pega(b, iTOR); R.append(b)
    # bajos de la blusa, pantalon gastado con desgarrones y botas
    fc = faldon(C.nube(), np.linspace(.97, .8, 9), .013 + .014 * np.linspace(0, 1, 9), 96); v = fc.v; fc.h = pliegue(v * [22, 6, 22]) * .7; a = np.arctan2(v[:, 0], v[:, 2]); fc = fc.corta(v[:, 1] - .822 - .05 * np.abs((a * 3.2) % 2 - 1) - .02 * ruido(np.stack([a * 9, a * 0, a * 0], 1)) - 2.2 * np.maximum(0, .02 - np.abs(v[:, 0])) * (v[:, 2] > 0)); tela(fc, *LINO); R.append(cadera(C, fc.forra(.003)))
    PAN = (0x26221f, 0x474039, 0x6e6257); hu = lambda q, dx, y_, a_, b_, g: (np.array([J['calf_' + q][0] + dx, y_, J['calf_' + q][2] + .06]), a_, b_, g); pn = pantalon(C, 1.36, PAN, .95, .009, [hu('l', .012, .565, .034, .011, .35), hu('l', -.02, .515, .018, .006, -.2)]); R.append(pn)
    m = C.malla((W[:, iPIE].sum(1) > .5) & (C.v[:, 1] > .45) & (C.v[:, 1] < .63), 1); m.infla(.003).tinta(rgb(0xd49a74)); R.append(m); R += botas(C, CUERO, .425, .285, True)
    nu = C.nube(co); fj = faja(C, nu, .955, .105, (0x6c2026, 0xa23238, 0xc85a54), -.03, 2); R.append(fj); nu = np.vstack([nu, fj.v]); R += cinturon(C, nu, .935, .13, .034, 0, .004, CUERO, .012); s2 = cinturon(C, nu, .965, -.14, .03, 0, .003, CUEROB, 3, agujeros=False); R.append(s2[0]); RO = (0x6c2026, 0xa23238, 0xc85a54)
    p, n = frente(fj, -.118, .955); n = uni(n + [-.35, 0, 0]); R += [colgajo(C, p + n * .012, n, .36, .10, RO, 2, .05), colgajo(C, p + n * .018 + [.014, 0, 0], n, .27, .07, RO, 5, .05)]; no = esfera(.027, 12, 8, (1.1, 1.0, .75)); no.h = pliegue(no.v * 50); tela(no, *RO, 30, .9); no.v += p + n * .014; R.append(C.pega(no, [I['pelvis']]))
    n = uni(np.array([.90, 0, .30])); q = lado(nu, n, .945); Xf = ejes(n) @ rot(0, 0, .42); pf = q + n * .030 + [0, .02, .02]; fu = dict(m=np.round(Xf @ np.diag([1, -1, -1]), 4).tolist(), p=pf); va = vaina(); va.mueve(Xf @ np.diag([1, -1, -1]), pf); C.pega(va, [I['pelvis']]); k = .5 * suave(.86, .6, va.v[:, 1]); va.w *= (1 - k)[:, None]; va.w[:, I['thigh_l']] += k; R.append(va)
    # pelo suelto recogido arriba, trenzas y pluma
    H = Pelo(C, (0x2e1f15, 0x64472f, 0x98744f)); lin_ = lambda v: suave_linea(v, C, e + .068, e - .004, -.035); H.lin = lin_; at = H.p(180, 4, .016); tapa = e + .082; H.casco(lin_, at, .026, 15, 5, tapa); piel = piel.corta(np.where(piel.v[:, 1] > e, .022 - lin_(piel.v), 1)); R0 = np.random.default_rng(4); es = J['neck_01'][1]
    for g, la, an in [(-172, .02, .075), (172, .0, .075), (-146, -.02, .075), (146, .03, .075), (-120, .02, .07), (120, .0, .07), (-101, -.05, .055), (101, -.03, .055), (-158, .06, .06), (158, .05, .06), (180, .07, .06)]: # melena en mechones grandes
        s = np.sign(g); a = H.p(g, 8, .012); x_ = a[0]; c = R0.uniform(-.012, .012); H.mechon([H.p(g, 26, .004), a, H.p(g, -24, .022), [x_ * 1.06, es + .02, -.066 + .06 * (abs(x_) / .1) ** 2], [x_ * 1.24 + c, es - .06, -.110 + .045 * (abs(x_) / .1) ** 2], [x_ * 1.12 - c, es - .13 - la * .6, -.112 + .04 * (abs(x_) / .1) ** 2], [x_ * 1.26 + c, es - .19 - la, -.128 + .04 * (abs(x_) / .1) ** 2]], an, .026, 18, punta=.05, tono=(R0.random() - .5) * .2, pecho=1, raiz=.6)
    for s in (1, -1):
        a = H.p(s * 84, 6, .014); H.trenza([H.p(s * 74, 22, .012), a, H.p(s * 84, -28, .018), [s * .083, es + .012, .045], [s * .078, es - .06, .115], [s * .073, es - .10, .138]], .0165, 9)
        al = H.nace(s * 30); H.mechon([H.p(s * 24, al + 8, .010), H.p(s * 34, al - 4, .022), H.p(s * 54, al - 26, .024), H.p(s * 66, al - 52, .018), H.p(s * 74, al - 66, .030)], .032, .012, 14, punta=.05, raiz=.4, tono=.05)
    R += H.L; R += sombrero(C, np.vstack([x.v for x in H.L[:1]]), tapa); R = ligeras(R, 5000, .5); return C, piel, R, dict(cara=estira(C, L, [piel] + R, 1.08, fu), lanza=espada().pesa(0), funda=fu)

# ================= GUARDIAN DE LA MAREA =================
FIB = (0x4d3e27, 0x806a45, 0xb09868); PAJA = (0x5a5030, 0x92865a, 0xc8bc8c); CORT = (0x3f2a1c, 0x6e4c33, 0x977150)
def tira(p, N, largo, ancho, cols, semilla, cae=(0, -1, 0), abre_=.02, pico=.75):
    n = 6; N = uni(np.array(N, float)); X = uni(np.cross([0, 1, 0], N)); d = uni(np.array(cae, float)); t = np.linspace(0, 1, n); w = ancho / 2 * np.where(t < pico, .8 + .2 * t, (1 - t) / (1 - pico) * .95 + .03); R = np.random.default_rng(semilla); la = R.uniform(-.25, .25) * largo; v = []
    for i in range(n): c = p + d * t[i] * largo + X * la * t[i] ** 2 * .35 + N * (abre_ * np.sin(t[i] * 2.2) + .002); v += [c - X * w[i], c + N * .004, c + X * w[i]]
    T = []
    for i in range(n - 1):
        for k in range(2): b = i * 3 + k; T += [(b, b + 3, b + 4), (b, b + 4, b + 1)]
    m = M(v, T); m.tinta(tres(np.clip(np.tile([.15, .75, .35], n) + R.uniform(-.2, .2) - np.repeat(t, 3) * .15 + .1, 0, 1), *cols)); return m
def envoltura(C, h1, h2, q, t0, t1, cols, piel, semilla=0, hol=.008, abierto=.006):
    """cuero y fibra atados al miembro, con flecos en los bordes y cuerda cruzada"""
    a, b = C.J[f'{h1}_{q}'], C.J[f'{h2}_{q}']; e = uni(a - b); s = 1 if q == 'l' else -1; g = f'({h1}|{h2})_{q}'; nu = piel.v[(piel.w[:, G(g)].sum(1) > .5)]; n, m = 9, 28; P = []; NN = []
    for i in range(n): t = t0 + (t1 - t0) * i / (n - 1); p, N = anillo(nu, a + (b - a) * t, e, m, hol + abierto * abs(2 * i / (n - 1) - 1) ** 3, .016); P.append(p); NN.append(N)
    P, NN = np.array(P), np.array(NN); T = []
    for i in range(n - 1):
        for k in range(m): l = (k + 1) % m; T += [(i * m + k, i * m + l, (i + 1) * m + l), (i * m + k, (i + 1) * m + l, (i + 1) * m + k)]
    r = haciaFuera(M(P.reshape(-1, 3), T)); r.h = pliegue(np.stack([np.tile(np.arange(m) / m * 9, n), np.repeat(np.arange(n) * .25, m), np.zeros(n * m) + semilla], 1)); r.infla((r.h - .5) * .005); tela(r, *cols, 10, .9); L = [r.forra(.004)]; R = np.random.default_rng(semilla)
    for i, d, la in ((0, e, .035), (n - 1, -e, .035)):
        for k in range(0, m, 1): L.append(tira(P[i][k] - d * .008, NN[i][k], la * R.uniform(.6, 1.25), .011, cols, semilla * 99 + k + i, d, .010, .4))
    for sg in (1, -1):
        c = [P[0][0]]; c = []
        for j in range(40): f = j / 39; i = f * (n - 1); i0 = min(int(i), n - 2); k = int(sg * j * m / 39 * 1.6) % m; c.append((P[i0][k] * (1 - i + i0) + P[i0 + 1][k] * (i - i0)) + NN[i0][k] * .005)
        c = cuerda(np.array(c), .0042, 9, 6); c.tinta(tres(c.h * .3 + .45, 0x4b3520, 0x7d5d3a, 0xae8a5c)); L.append(c)
    for i in (1, n - 2): c = cuerda(P[i] + NN[i] * .005, .005, 12, 6, cerrado=True); c.tinta(tres(c.h * .3 + .45, 0x4b3520, 0x7d5d3a, 0xae8a5c)); L.append(c)
    return [C.pega(x, G(g)) for x in L]
def concha(r=.02):
    L = []; n = 9; v = [(0, r * .9, 0)]; 
    for i in range(n * 2 + 1): a = (i / (n * 2) - .5) * 2.3; k = r * (1.05 if i % 2 else .95); v.append((np.sin(a) * k, r * .9 - np.cos(a) * k * 1.7, .0045 if i % 2 else .001))
    v.append((0, r * .1, r * .42)); c = len(v) - 1; T = [(c, i, i + 1) for i in range(1, n * 2 + 1)] + [(c, 0, 1), (c, n * 2 + 1, 0)]; m = facetas(M(v, T), 8); m = M(np.vstack([m.v, m.v * [1, 1, -.3]]), np.vstack([m.t, m.t[:, ::-1] + len(m.v)])); m.tinta(tres(.35 + .45 * m.n()[:, 2] + .3 * m.n()[:, 0], 0xa89474, 0xe6d9c0, 0xfffaf0), .15); return m
def pinturaTribal(C):
    w, h, an, al = 512, 1024, .84, 1.85; e = 2; im = Image.new('L', (w * 2 * e, h * e)); oc = Image.new('L', im.size); J = C.J
    def tr(d, P, g, cara, esp=True):
        for s in ((1, -1) if esp else (1,)):
            q = curva(np.array(P, float), 60); x = (q[:, 0] * s / an + .5) * w * e + (w * e if cara else 0); y = (1 - q[:, 1] / al) * h * e; r = g * 1.3 / al * h * e / 2; p = np.stack([x, y], 1); D_ = ImageDraw.Draw(d)
            for i in range(59): k = r * min(1, .55 + i / 8, .55 + (59 - i) / 8); a, b = p[i], p[i + 1]; D_.line([tuple(a), tuple(b)], fill=255, width=max(1, int(k * 2))); D_.ellipse([b[0] - k, b[1] - k, b[0] + k, b[1] + k], fill=255)
    def esp_(cx, cy, r0, r1, vu, a0, ky=1): t = np.linspace(0, 1, 26); a = a0 + t * vu * 2 * np.pi; r = r0 + (r1 - r0) * t; return np.stack([cx + np.cos(a) * r, cy + np.sin(a) * r * ky], 1)
    def dien(cx, y, n, dx, a, b, cara, d=None):
        for s in (1, -1):
            for k in range(n):
                x0 = cx + (k - (n - 1) / 2) * dx; P = [(x0 - a, y), (x0 + a, y), (x0, y - b)]; ImageDraw.Draw(d or im).polygon([((s * x / an + .5) * w * e + (w * e if cara else 0), (1 - yy / al) * h * e) for x, yy in P], fill=255)
    f, b = 0, 1; y0 = J['upperarm_l'][1] - 1.388 # todo relativo al hombro
    F = lambda P: [(x, y + y0) for x, y in P]
    tr(im, F([(.012, 1.418), (.06, 1.425), (.13, 1.412), (.17, 1.395)]), .011, f); [dien(x, 1.402 + y0, 1, .01, .005, .018, f) for x in (.04, .062, .084, .106)]; tr(im, F([(0, 1.40), (0, 1.352)]), .014, f, False)
    tr(im, F([(.020, 1.33), (.045, 1.375), (.10, 1.378), (.155, 1.352)]), .014, f); tr(im, F(esp_(.092, 1.292, .046, .008, 1.5, 2.2)), .0125, f); tr(im, F([(.016, 1.34), (.026, 1.27), (.03, 1.215), (.062, 1.175), (.11, 1.16), (.155, 1.165)]), .015, f)
    tr(im, F([(.022, 1.20), (.05, 1.135), (.095, 1.11), (.15, 1.10)]), .013, f); dien(.095, 1.105 + y0, 4, .021, .007, .03, f); tr(im, F([(.15, 1.09), (.118, 1.045), (.15, .99)]), .012, f); tr(oc, F([(.155, 1.24), (.135, 1.205), (.16, 1.18)]), .010, f); tr(oc, F([(.05, 1.158), (.10, 1.138), (.145, 1.138)]), .007, f); tr(oc, F([(.03, 1.31), (.05, 1.345), (.09, 1.355)]), .006, f)
    for c in (f, b): # brazos, manos, piernas y pies
        tr(im, F(esp_(.226, 1.328, .044, .007, 1.7, 1.2, 1.15)), .011, c); a = J['upperarm_l'] + (J['lowerarm_l'] - J['upperarm_l']) * np.array([.55, .66, .78])[:, None]
        for k, q in enumerate(a): tr(im if k != 2 else oc, [(q[0] - .06, q[1] - .004), (q[0], q[1] - .009), (q[0] + .06, q[1] + .006)], .013, c)
        dien(a[2][0], a[2][1] - .018, 5, .02, .008, .02, c); q = J['lowerarm_l']; tr(im, [(q[0] - .05, q[1] - .02), (q[0], q[1] - .05), (q[0] + .05, q[1] - .03)], .011, c); tr(im, [(q[0] - .05, q[1] - .045), (q[0], q[1] - .075), (q[0] + .05, q[1] - .055)], .008, c)
        q = J['hand_l']; [tr(im, [(q[0] - .03, q[1] - .045 - d), (q[0], q[1] - .062 - d), (q[0] + .035, q[1] - .045 - d)], .008, c) for d in (0, .022)]; x = J['calf_l'][0]
        for k, y_ in enumerate((.74, .70, .655)): tr(im if k != 1 else oc, [(x - .09, y_ - .05), (x - .02, y_), (x + .08, y_ - .03)], .015 - .003 * (k == 1), c)
        tr(im, [(x - .05, .455), (x, .43), (x + .06, .45)], .010, c); x = J['foot_l'][0]; [tr(im, [(x - .04, y_), (x, y_ + .008), (x + .05, y_)], .007, c) for y_ in (.045, .062)]
    tr(im, F([(.0, 1.475), (.024, 1.44), (0, 1.405)]), .012, b); tr(im, F([(.03, 1.47), (.075, 1.415), (.135, 1.385), (.17, 1.375)]), .013, b); tr(im, F([(.032, 1.405), (.068, 1.34), (.062, 1.27), (.034, 1.20), (.04, 1.135), (.085, 1.085), (.15, 1.075)]), .017, b); tr(oc, F([(.055, 1.40), (.10, 1.345), (.10, 1.27), (.068, 1.205), (.075, 1.15), (.13, 1.115)]), .011, b); tr(im, F([(.16, 1.33), (.135, 1.26), (.16, 1.2)]), .011, b); tr(im, F([(.03, 1.06), (.08, 1.03), (.15, 1.035)]), .011, b); tr(oc, F([(.10, 1.40), (.14, 1.37)]), .008, b)
    X, Y = np.meshgrid(np.arange(w * 2) / 9, np.arange(h) / 9); g = ruido(np.stack([X, Y * .6, X * 0], -1)) * .6 + ruido(np.stack([X * 3, Y * 2, X * 0 + 3], -1)) * .4; g = suave(.22, .5, g) * .35 + .62; A = np.asarray(im.resize((w * 2, h), Image.LANCZOS)) / 255.; B = np.asarray(oc.resize((w * 2, h), Image.LANCZOS)) / 255.; al_ = np.maximum(A, B) * g; col = mez(np.broadcast_to(rgb(0xd8963a), A.shape + (3,)), np.broadcast_to(rgb(0xefe6d8), A.shape + (3,)), (A >= B) * 1.); return dict(foto=foto(Image.fromarray(np.uint8(np.dstack([col, al_]) * 255), 'RGBA')), ancho=an, alto=al)
def mascara(C):
    e = C.ojo['l'][0][1]; nz = zf(C, 0, e - .035) + .006; nx, ny = 61, 81; u = np.linspace(-1, 1, nx); t = np.linspace(0, 1, ny); U, T_ = np.meshgrid(u, t); esc = np.array([.115, .132, .150, .138, .155, .134, .146, .118]); top = e + esc[np.clip(((u + 1) / 2 * 8).astype(int), 0, 7)] + .006 * (ruido(np.stack([u * 9, u * 0, u * 0], 1)) - .5); bot = e - .158 + .030 * np.abs(u) ** 2.2; Y = bot + (top - bot) * T_; d = Y - e
    hw = np.interp(d, [-.16, -.125, -.075, -.02, .03, .08, .15], [.046, .062, .084, .101, .106, .103, .096]); X = U * hw; ax = np.abs(X); Z = nz - .012 + .012 * suave(-.16, -.05, d) - .085 * np.abs(U) ** 2.3 - .10 * np.maximum(0, d - .06); H = np.zeros_like(Z); pir = lambda a: np.maximum(0, 1 - np.abs(a))
    ceja = d - (.026 + .30 * ax); H += .019 * suave(.017, .008, np.abs(ceja - .002)) * suave(.100, .088, ax); H += .008 * suave(.0, .02, ceja) * (d < .075); cu = np.hypot((ax - .044) / .034, (d - .004 - .16 * (ax - .044)) / .020); H -= .026 * suave(1.15, .55, cu)
    an = np.interp(d, [-.062, -.045, .03], [.026, .024, .010]); H += np.interp(d, [-.066, -.056, -.03, .035, .05], [0, .038, .031, .014, 0]) * np.clip(pir(ax / an) * 1.7, 0, 1); H += .014 * pir((d + .035 + .5 * (ax - .06)) / .022) * suave(.03, .05, ax); H += .008 * pir((ax - .052 + .35 * (d + .1)) / .012) * (d < -.04)
    bo = np.maximum(np.abs(d + .098) / .020, ax / (.043 + .25 * np.maximum(0, d + .098))); lab = suave(1.75, 1.35, bo) * suave(.9, 1.0, bo); H += .015 * lab; H -= .030 * suave(1.0, .88, bo); H += .010 * pir((d + .140) / .02) * suave(.05, .03, ax) - .004 * suave(.0025, .0, np.abs(((ax + .008) % .016) - .008)) * (d < -.128)
    for x in (.0265, .062): H -= .007 * suave(.0035, .001, np.abs(ax - x + .006 * np.sin(d * 40))) * (d > .062)
    H = gaussian_filter(H, .9); Z = Z + H; v = np.stack([X, Y, Z], -1).reshape(-1, 3); T = []
    for i in range(ny - 1):
        for k in range(nx - 1): a = i * nx + k; T += [(a, a + 1, a + nx + 1), (a, a + nx + 1, a + nx)]
    m = M(v, T); suv = gaussian_filter(H, 2.2); hue = suave(-.006, .008, H - suv); z = ruido(np.stack([X * 60, Y * 7, X * 0], -1)); c = tres((.16 + .56 * hue + .20 * z).ravel(), 0x4a301c, 0x94683c, 0xcda066); negro = np.maximum(suave(1.0, .72, np.hypot((ax - .044) / .029, (d - .002 - .22 * (ax - .044)) / .0125)), suave(1.0, .88, bo)).ravel(); c = mez(c, rgb(0x0c0705), negro); m.tinta(c); L = [m.forra(.014)]
    sup = lambda x, y: np.array([x, e + y, m.v[np.argmin(np.hypot(m.v[:, 0] - x, m.v[:, 1] - e - y)), 2]]); HU = lambda q: q.tinta(tres(.45 + .35 * q.n()[:, 1] + .2 * q.n()[:, 2], *HUESO), .2)
    for sg, y, n in ((-1, -.082, 8), (1, -.114, 7)): # dientes
        for i in range(n): x = (i - (n - 1) / 2) * .0098; g = .0125 + .005 * (i in (1, n - 2)); q = torno([(0, g), (.0022, g * .6), (.0046, 0), (.004, -.004), (0, -.005)], 6, (0, sg, .12)); L.append(HU(facetas(q.mueve(np.eye(3), (x, e + y, nz - .016 - 9 * x * x)), 30)))
    for x, y, a, b in [(0, .072, .0105, .0145), (0, .047, .0055, .006)] + [(s * (.024 + k * .0165), .066 - .003 * k + .0045 * k * k * .5, .0045, .0062) for k in range(4) for s in (1, -1)]: q = esfera(1, 10, 7, (a, b, .006)); q.v += sup(x, y); L.append(HU(q))
    q = facetas(haciaFuera(M([(-.010, .103, 0), (.010, .103, 0), (0, .088, 0), (0, .098, .006)], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)])), 5); q.v[:, 1] += e; q.v[:, 2] += sup(0, .097)[2] - .001; L.append(HU(q))
    for s in (1, -1): q = esfera(1, 8, 6, (.007, .009, .005)); q.v += sup(s * .074, -.05); L.append(HU(q))
    NB = [0xf6f0e4, 0xf1e9da, 0xcfc8bf, 0x4a4a50, 0x222329]
    for i, (g, l, a) in enumerate([(-84, .135, .034), (-64, .17, .040), (-43, .215, .047), (-21, .25, .052), (3, .315, .062), (26, .26, .054), (47, .22, .047), (67, .175, .040), (86, .13, .034)]): r = np.radians(g); f = pluma(l, a, NB, .22, i + 20); f.mueve(rot(-.10, 0, -r), (np.sin(r) * .078, e + .070 + np.cos(r) * .050, nz - .075 - .004 * (i % 2))); L.append(f)
    ojos = [[s * .043, e + .001, float(sup(s * .043, .001)[2]) + .002] for s in (1, -1)]; return [x.pesa(I['head']) for x in L], np.round(ojos, 4).tolist()
def guardian():
    C = Cuerpo([(m_ + 'african-male-young', .5), (m_ + 'asian-male-young', .5), (m_ + 'universal-male-young-averagemuscle-averageweight', .2), (m_ + 'universal-male-young-maxmuscle-averageweight', .8), (m_ + 'proportions/male-young-maxmuscle-averageweight-idealproportions', .7), ('torso/torso-vshape-incr', .4)], 1.78, 1.16, 1.0, 1.16)
    J = C.J; e = C.ojo['l'][0][1]; nadie = lambda v, w: np.ones(len(v), bool); piel = cabeza(C, (0x7d4a30, 0xab6f4c, 0xcf9670), nadie); entera = piel.copia(); v = piel.v; piel = piel.queda(~((v[:, 1] > .80) & (v[:, 1] < .97) & (piel.w[:, iBRA].sum(1) < .2)) & ~((np.abs(v[:, 0]) < .075) & (v[:, 2] > J['head'][2] + .06) & (v[:, 1] > e - .10))); R = []
    L, ojos = mascara(C); R += L; H = Pelo(C, (0x120d0b, 0x2c2320, 0x54453c)); lin = lambda v: suave_linea(v, C, e + .055, e, -.03); H.casco(lin, H.p(180, -20, .01), .014, 17, 2); R0 = np.random.default_rng(6)
    for g in np.linspace(78, 282, 12):
        for a0, la in ((52, 34), (22, 34), (-2, 26)): q = g + R0.uniform(-7, 7); H.mechon([H.p(q, a0, .008), H.p(q, a0 - la * .5, .019), H.p(q + R0.uniform(-6, 6), a0 - la, .017)], .050, .014, 7, punta=.08, tono=(R0.random() - .5) * .15, raiz=.6)
    R += H.L; cab = np.vstack([x.v for x in H.L]); P, N = anillo(cab, np.array([0, e + .022, .02]), (0, 1, -.08), 48, .003, .02); b = cinta(P, N, .022, .005, True); cuero(b, CORT); R.append(b.pesa(I['head'])); i = np.argmin(P[:, 2]); no = esfera(.013, 8, 6, (1.3, 1, .8)); no.v += P[i] + N[i] * .008; R.append(cuero(no, CORT).pesa(I['head']))
    for s in (1, -1): R.append(tira(P[i] + N[i] * .008, N[i], .075, .015, CORT, 7 + s, (s * .35, -1, -.1)).pesa(I['head']))
    for q in 'lr': # aros de hueso en las orejas
        s = 1 if q == 'l' else -1; or_ = C.v[:13380][(W[:13380, I['head']] > .5) & (C.v[:13380, 0] * s > .085) & (C.v[:13380, 1] < e - .02)]; p = or_[np.argmin(or_[:, 1])] if len(or_) else np.array([s * .09, e - .05, .05]); a = tubo([[0, np.cos(t) * .017 - .015, np.sin(t) * .017] for t in np.linspace(0, 2 * np.pi, 16, endpoint=False)], .0055, 7, (1, 0, 0), cerrado=True); a.v += p + [s * .004, 0, 0]; R.append(a.tinta(rgb(0xe8dec8), .15).pesa(I['head']))
    # faldellin: corteza debajo, paja encima, cuerdas a la cintura
    nu = C.nube(); y0 = 1.0; fa = faldon(nu, np.linspace(y0, .60, 14), .010 + .055 * np.linspace(0, 1, 14), 96); a = np.arctan2(fa.v[:, 0], fa.v[:, 2]); fa.h = pliegue(np.stack([a * 7, fa.v[:, 1] * 2, a * 0], 1)); fa.v += np.stack([np.sin(a), a * 0, np.cos(a)], 1) * ((fa.h - .5) * .018)[:, None]; pic = np.abs((a * 9 / np.pi * 1.5) % 2 - 1); fa = fa.corta(fa.v[:, 1] - .665 + .075 * np.exp(-(a / .35) ** 2) + .05 * np.exp(-((np.abs(a) - np.pi) / .4) ** 2) - .055 * pic - .05 * ruido(np.stack([a * 6, a * 0, a * 0], 1))); tela(fa, *CORT, 12, .9); R.append(cadera(C, fa.forra(.004), .62))
    P, N = anillo(nu, np.array([0, y0 - .02, .02]), (0, 1, 0), 60, .014, .02)
    for capa, (n, l0, l1, an, dy, ab) in enumerate([(44, .15, .21, .042, -.02, .030), (52, .10, .16, .034, .0, .042)]):
        for k in range(n): j = k / n * 60; p = P[int(j)] * (1 - j % 1) + P[(int(j) + 1) % 60] * (j % 1); m = tira(p + [0, dy, 0] + N[int(j)] * .008 * capa, N[int(j)], R0.uniform(l0, l1) + .085 * abs(N[int(j)][2]) ** 4, an, PAJA, k + capa * 100, (N[int(j)][0] * .16, -1, N[int(j)][2] * .16), ab, .55); R.append(cadera(C, m, .6))
    for k in range(46): j = k / 46 * 60; m = tira(P[int(j)] + [0, .02, 0], N[int(j)], R0.uniform(.03, .055), .017, FIB, k + 300, (N[int(j)][0] * .5, 1, N[int(j)][2] * .5), .004, .35); R.append(C.pega(m, [I['pelvis'], I['spine_01']]))
    b = faja(C, nu, y0 - .012, .062, FIB, 0, 5); R.append(b); nu2 = np.vstack([nu, b.v])
    for y_, inc in ((y0 + .008, .06), (y0 - .008, -.07), (y0 - .028, .03), (y0 - .03, -.10)): p, n = anillo(nu2, np.array([0, y_, .02]), (np.sin(inc), 1, 0), 64, .006, .02); c = cuerda(p, .0085, 20, 8, cerrado=True); c.tinta(tres(c.h * .32 + .45, 0x4f3a22, 0x8a693f, 0xbf9b64)); R.append(C.pega(c, [I['pelvis'], I['spine_01']]))
    def cuelga(gx, y_, o, k=1.): n = uni(np.array([np.sin(gx), 0, np.cos(gx)])); q = lado(nu2, n, y_ + .03); q[1] = y_; h = tubo([q + n * .016 + [0, .05, 0], q + n * .045 + [0, .02, 0], q + n * .06], .003, 5).tinta(rgb(0x8a693f)); o.mueve(ejes(n) * k, q + n * .064); return [C.pega(h, [I['pelvis']]), C.pega(o, [I['pelvis']])]
    for g, y_, k in ((-1.05, .905, 1.15), (-.84, .90, 1.25), (-.62, .907, 1.1), (2.3, .905, 1.15), (2.55, .90, 1.2), (2.78, .905, 1.1)): R += cuelga(g, y_, concha(), k)
    q = facetas(tubo([[0, .03, 0], [.004, .0, 0], [0, -.05, 0], [-.006, -.08, 0]], [.006, .014, .010, .001], 7), 25); q.tinta(tres(.5 + .35 * q.n()[:, 1] + .2 * q.n()[:, 0], *HUESO), .15); R += cuelga(.42, .895, q, 1.)
    n = uni(np.array([.58, 0, .81])); q = lado(nu2, n, .985); d = daga(vaina=False); d.mueve(ejes(n) @ rot(0, 0, .52) * 1.18, q + n * .034 + [-.01, .012, 0]); R.append(C.pega(d, [I['pelvis']]))
    for q in 'lr': s = 1 if q == 'l' else 2; R += envoltura(C, 'lowerarm', 'hand', q, .42, .93, FIB, entera, s, .011); R += envoltura(C, 'calf', 'foot', q, .22, .86, FIB, entera, s + 4, .017, .010)
    for q in 'lr': # la piel tapada por las envolturas no hace falta
        for a_, b_, t0, t1 in (('lowerarm', 'hand', .47, .88), ('calf', 'foot', .27, .81)):
            a, b = J[f'{a_}_{q}'], J[f'{b_}_{q}']; d = b - a; t = (piel.v - a) @ d / (d @ d); piel = piel.queda(~((t > t0) & (t < t1) & (np.linalg.norm(piel.v - a - t[:, None] * d, axis=1) < .1)))
    piel = aligera(piel, .42); return C, piel, ligeras(R, 5000, .4), dict(pintura=pinturaTribal(C), lanza=lanza(1.56, 7).pesa(0), ojos=ojos)

# ================= empaquetado =================
if __name__ == '__main__':
    ant = {}
    if os.path.exists(SAL) and len(CUALES) < 3: ant = json.loads(open(SAL).read().split('DERIVA.DATOS.gente = ')[1].rstrip(';\n'))
    P = ant if 'mateo' in ant or 'elena' in ant or 'guardian' in ant else {}
    for n in CUALES:
        t0 = time.time(); print(n); C, piel, R, ex = globals()[n](); sombrea([piel] + R); d = dict(huesos=C.huesos(), piezas=dict(piel=empaqueta(piel, 'piel'), ropa=empaqueta(une(R), 'ropa')))
        for k, v in ex.items(): d[k] = empaqueta(v, k) if isinstance(v, M) else v
        P[n] = d
        if n == 'mateo': # los brazos que se ven en primera persona son los suyos
            br = lambda m: M(m.v, m.t[(m.w[:, iBRA].sum(1) > .5)[m.t].all(1)], m.w, m.c, m.h).limpia(); r = une(R); P['brazo'] = dict(huesos=C.huesos(), piezas=dict(piel=empaqueta(br(piel), 'brazo'), ropa=empaqueta(br(r), 'manga')))
        print('   ', round(time.time() - t0, 1), 's')
    with open(SAL, 'w') as f: f.write('// Generado por herramientas/personajes.py. El cuerpo base sale de MakeHuman (CC0). No editar a mano.\nDERIVA.DATOS.gente = '); json.dump(P, f, separators=(',', ':')); f.write(';\n')
    print(os.path.getsize(SAL) // 1024, 'KB')
