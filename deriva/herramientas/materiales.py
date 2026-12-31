#!/usr/bin/env python3
"""Materiales hechos por código (sin fotos de nadie): madera con veta, máscara de desgaste, cabo trenzado y el relieve
   de la tarima sacado de su propia foto. Todo se repite sin costura.
   python3 materiales.py ../datos/texturas.js ../datos/materiales.js [carpeta para verlas en png]"""
import sys, io, re, base64, json
import numpy as np
from PIL import Image
ENT, SAL, VER = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else None)
R = np.random.default_rng(7)

def ruido(n, fx, fy, b=1.5):
    """ruido periódico: blanco filtrado en frecuencia; fx, fy = ciclos por baldosa a lo ancho y a lo alto"""
    k = np.fft.fftfreq(n, 1 / n); kx, ky = np.meshgrid(k, k)
    f = 1 / (1 + (kx / fx) ** 2 + (ky / fy) ** 2) ** b; f[0, 0] = 0
    a = np.fft.ifft2(np.fft.fft2(R.standard_normal((n, n))) * f).real
    lo, hi = np.percentile(a, [1, 99]); return np.clip((a - lo) / (hi - lo), 0, 1)
def banda(n, f0, f1, ax=1., ay=1.):
    """ruido periódico con las frecuencias entre f0 y f1 (ax, ay estiran)"""
    k = np.fft.fftfreq(n, 1 / n); kx, ky = np.meshgrid(k, k); r = np.hypot(kx / ax, ky / ay)
    f = np.exp(-((r - (f0 + f1) / 2) / ((f1 - f0) / 2 + 1e-6)) ** 2)
    a = np.fft.ifft2(np.fft.fft2(R.standard_normal((n, n))) * f).real
    lo, hi = np.percentile(a, [1, 99]); return np.clip((a - lo) / (hi - lo), 0, 1)
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def difumina(a, s):
    k = np.fft.fftfreq(a.shape[0]); kx, ky = np.meshgrid(k, k); return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (kx ** 2 + ky ** 2))).real
def relieve(h, fuerza, rug):
    """altura → normal en rojo y verde, rugosidad en azul (0,5 = la del material)"""
    n = h.shape[0]; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * n / 2 * fuerza; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * n / 2 * fuerza
    l = np.sqrt(dx * dx + dy * dy + 1); return np.dstack([-dx / l * .5 + .5, dy / l * .5 + .5, np.clip(rug, 0, 1)])
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
o, medias = {}, {}
def guarda(nombre, a, q, lado=None):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    if lado and lado != im.width: im = im.resize((lado, lado), Image.LANCZOS)
    if VER: im.save(f'{VER}/{nombre}.png')
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); o[nombre] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
    if nombre.endswith('_c'): medias[nombre[:-2]] = [round(float(x), 3) for x in lin(np.asarray(im).astype(float) / 255).mean((0, 1))]
    print(nombre, len(o[nombre]) // 1024, 'KB')

# ---------- madera: anillos que se abren en aguas, fibra larga, poros y algún nudo. La veta corre a lo ancho ----------
def madera(n=1024):
    y, x = np.mgrid[0:n, 0:n] / n
    # las tablas salen de troncos distintos: cada franja lleva su corte, su tono y su desfase
    NT = 5; t = np.floor(y * NT); ft = y * NT - t; az = R.random((NT, 4)); pick = lambda k: az[t.astype(int) % NT, k]
    comba = ruido(n, 1.2, 2.2, 1.6) * 2 - 1; fina = ruido(n, 3, 14, 1.3) * 2 - 1
    # distancia al corazón del tronco: lejos da veta recta y cerca, aguas
    cor = (pick(0) - .5) * 1.6; d = np.sqrt((ft - .5 - cor) ** 2 + (.12 + .5 * pick(1)) ** 2 + .05 * comba) * (32 + 18 * pick(2)) + comba * 3.2 + fina * .4 + pick(3) * 9
    # nudos: tuercen los anillos a su alrededor
    nudo = np.zeros((n, n))
    for _ in range(7):
        cx, cy, r = R.random(), R.random(), R.uniform(.012, .028); dx = (x - cx + .5) % 1 - .5; dy = (y - cy + .5) % 1 - .5; q = np.sqrt((dx * .45) ** 2 + dy ** 2) / r
        d += 2.6 * np.exp(-q * q * .35) * (1 + .3 * fina); nudo = np.maximum(nudo, np.exp(-(np.hypot(dx, dy) / r * 1.5) ** 2))
    f = d % 1; tardia = suave(.45, .96, f) * suave(1., .97, f)   # madera de verano: oscura y dura, con el corte seco al final
    fibra = banda(n, 60, 260, 1 / 26., 1.) ; hebra = banda(n, 20, 90, 1 / 12., 1.)
    poro = suave(.72, .9, banda(n, 90, 300, 1 / 9., 1.)) * (.35 + .65 * (1 - tardia))
    tono = ruido(n, 1.5, 4, 1.4)
    v = .6 - .27 * tardia + .16 * (fibra - .5) + .12 * (hebra - .5) - .2 * poro + .16 * (tono - .5) + .1 * (pick(2) - .5) - .5 * nudo
    junta = suave(.012, .0, np.minimum(ft, 1 - ft) / NT)   # raya oscura entre tabla y tabla
    v = np.clip(v, 0, 1) * (1 - .55 * junta)
    # del valor al color: oscuro rojizo → miel
    A, B, C = np.array([.2, .105, .06]), np.array([.56, .36, .21]), np.array([.83, .64, .43]); v3 = v[..., None]
    col = np.where(v3 < .5, A + (B - A) * v3 * 2, B + (C - B) * (v3 - .5) * 2)
    col *= 1 + (ruido(n, 2, 6)[..., None] - .5) * np.array([.1, 0, -.14])   # zonas más rojas y más amarillas
    alt = difumina(-.3 * tardia - .7 * poro + .08 * (fibra - .5) - 1.4 * junta - .5 * nudo, 1.5)
    return col, relieve(alt, .0045, .5 + .12 * difumina(poro, 1.) - .06 * tardia + .2 * junta)
col, nor = madera(); guarda('nogal_c', col, 80); guarda('nogal_n', nor, 70, 512)

# ---------- desgaste: rojo = mugre en manchas con borde, verde = grano y arañazos, azul = desconchado ----------
def desgaste(n=512):
    m = ruido(n, 2.2, 2.2, 1.25); m2 = banda(n, 5, 16); mugre = suave(.38, .72, m * .72 + m2 * .28)
    grano = banda(n, 30, 140) * .6 + banda(n, 6, 30) * .4
    ara = np.zeros((n, n)); yy, xx = np.mgrid[0:n, 0:n]
    for _ in range(170):   # arañazos: rayas finas, casi todas en la misma dirección
        a = R.normal(.3, .5) if R.random() < .75 else R.uniform(0, np.pi); cx, cy, l, w = R.uniform(0, n), R.uniform(0, n), R.uniform(12, 90), R.uniform(.5, 1.1)
        dx = (xx - cx + n / 2) % n - n / 2; dy = (yy - cy + n / 2) % n - n / 2; u = dx * np.cos(a) + dy * np.sin(a); v = -dx * np.sin(a) + dy * np.cos(a)
        ara = np.maximum(ara, np.exp(-(v / w) ** 2) * suave(l, l * .6, np.abs(u)) * R.uniform(.35, 1))
    g = np.clip(.5 + (grano - .5) * .75 + ara * .32, 0, 1)
    des = suave(.5, .62, banda(n, 4, 12) * .55 + banda(n, 14, 50) * .45)
    return np.dstack([mugre, g, des])
guarda('uso', desgaste(), 68)

# ---------- cabo: tres cordones torcidos, cada uno con sus hilos ----------
def cabo(n=256, K=4):
    y, x = np.mgrid[0:n, 0:n] / n; s = (x + y) * K; f = s % 1; lomo = np.sin(f * np.pi)   # cordones en diagonal
    hilo = .5 + .5 * np.sin(((x - y) * 3 + f * 1.6) * 2 * np.pi * 3); pelo = banda(n, 30, 110, 1., 1.)
    alt = lomo ** .7 * (.82 + .18 * hilo) + .1 * (pelo - .5); v = .34 + .5 * lomo ** 1.3 + .14 * (hilo - .5) * lomo + .2 * (pelo - .5)
    t = ruido(n, 2, 2)[..., None]; col = np.clip(v, 0, 1)[..., None] * (np.array([.8, .66, .45]) * (1 - t) + np.array([.69, .6, .46]) * t) * 1.18
    return col, relieve(difumina(alt, .7), .022, .62 - .25 * lomo + .2 * (pelo - .5))
col, nor = cabo(); guarda('cabo_c', col, 82); guarda('cabo_n', nor, 84)

# ---------- roca: facetas talladas, grietas y picaduras; pintada a manchas anchas, sin el grano de las fotos ----------
def celdas(n, N, wx=0, wy=0, sx=1):
    """puntos repetidos en 3x3 para que las celdas no tengan costura: distancia a la 1.ª y 2.ª, y cuál es la 1.ª"""
    from scipy.spatial import cKDTree
    P = R.random((N, 2)) * [sx, 1]; Q = np.concatenate([P + [i * sx, j] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    y, x = np.mgrid[0:n, 0:n] / n; x = (x + wx) * sx; y = y + wy; d, k = cKDTree(Q).query(np.dstack([x, y]).reshape(-1, 2), 2)
    return d[:, 0].reshape(n, n), d[:, 1].reshape(n, n), (k[:, 0] % N).reshape(n, n), x - Q[k[:, 0], 0].reshape(n, n), y - Q[k[:, 0], 1].reshape(n, n)
def roca(n=1024):
    alt = np.zeros((n, n)); val = np.zeros((n, n)); grieta = np.zeros((n, n))
    wx = (ruido(n, 3, 3, 1.3) - .5) * .09 + (banda(n, 8, 24) - .5) * .02; wy = (ruido(n, 3, 3, 1.3) - .5) * .09 + (banda(n, 8, 24) - .5) * .02   # las celdas, torcidas: nada de polígonos rectos
    for N, pend, peso, tono in [(22, .8, 1., .15), (110, .8, .3, .06)]:
        d1, d2, k, dx, dy = celdas(n, N, wx, wy); g = R.normal(0, pend, (N, 2)); t = R.random(N)
        alt += peso * (g[k, 0] * dx + g[k, 1] * dy); val += tono * (t[k] - .5)   # cada celda, un plano inclinado con su tono
        if N == 22: grieta = suave(.009, .0, d2 - d1) * suave(.5, .72, ruido(n, 3, 3))
    val = difumina(val, 5); ancho = ruido(n, 2, 2, 1.4); medio = banda(n, 5, 20)
    pic = np.zeros((n, n)); yy, xx = np.mgrid[0:n, 0:n]
    for _ in range(120):
        cx, cy, r = R.uniform(0, n), R.uniform(0, n), R.uniform(1.5, 5) * (1 if R.random() < .9 else 2.4); dx = (xx - cx + n / 2) % n - n / 2; dy = (yy - cy + n / 2) % n - n / 2
        pic = np.maximum(pic, np.exp(-(dx * dx + (dy * R.uniform(.7, 1.4)) ** 2) / (r * r)))
    grano = banda(n, 60, 220)
    v = .56 + val + .2 * (ancho - .5) + .12 * (medio - .5) + .035 * (grano - .5) - .24 * grieta - .13 * pic
    alt = difumina(alt, 2.5); luz = alt; v += .55 * (luz - difumina(luz, 9))   # las aristas de las facetas, un punto más claras
    t = ruido(n, 1.6, 1.6)[..., None]; col = np.clip(v, 0, 1)[..., None] * (np.array([1.07, 1., .9]) * t + np.array([.98, 1., 1.0]) * (1 - t))
    h = difumina(alt * .05 - .012 * grieta - .012 * pic + .002 * (grano - .5) + .004 * (medio - .5), 1.1)
    return col, relieve(h, .16, .5 + .22 * grieta + .2 * pic - .12 * (ancho - .5) + .08 * (grano - .5))
col, nor = roca(); guarda('roca_c', col, 72); guarda('roca_n', nor, 66, 512)

# ---------- relieve de la tarima, de su foto: lo oscuro son juntas y grietas ----------
src = dict(re.findall(r'"(\w+)": "data:image/webp;base64,([^"]+)"', open(ENT).read()))
def de_foto(nombre, lado, fuerza, fino=.35):
    a = np.asarray(Image.open(io.BytesIO(base64.b64decode(src[nombre]))).convert('L').resize((lado, lado), Image.LANCZOS)).astype(float) / 255
    base = difumina(a, 14); d = a - base   # sin la diferencia de tono entre tablas: solo juntas, grietas y veta
    alt = difumina(np.clip(d, -.3, .12), .8) + fino * (difumina(a, .5) - difumina(a, 2.5))
    return relieve(alt, fuerza, .5 - np.clip(d, -.25, .25) * .9)
guarda('tarima_n', de_foto('tarima_c', 1024, .014), 55)

open(SAL, 'w').write('// Generado por herramientas/materiales.py: hechas por código, sin fotos\nObject.assign(DERIVA.DATOS.tex, ' + json.dumps(o, indent=0) + ');\nDERIVA.DATOS.medias = ' + json.dumps(medias) + ';\n')
