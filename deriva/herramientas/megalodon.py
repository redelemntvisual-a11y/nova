import sys, time; from escultor import *; from PIL import Image
T0 = time.time(); PASO = float(sys.argv[1]) if len(sys.argv) > 1 else .0105; TIB = 'tiburon' in sys.argv; # el mismo molde, sin cicatrices ni púas y con la piel limpia, da el tiburón corriente
AB = .64 # la boca se esculpe abierta
M = Molde([0, -1.0, -1.78], [1.25, 1.12, 2.02], PASO); X, Y, Z = M.X, M.Y, M.Z
#           z     ancho  lomo  vientre centro
E = [[-1.66, .012, .150, .100, .125], [-1.61, .085, .195, .050, .125], [-1.50, .165, .245, -.030, .11], [-1.32, .245, .305, -.150, .08], [-1.12, .315, .365, -.262, .05], [-.88, .385, .435, -.365, .03], [-.55, .445, .520, -.450, .02], [-.12, .450, .545, -.460, .02], [.30, .365, .455, -.375, .02], [.70, .235, .310, -.235, .03], [1.08, .120, .185, -.115, .035], [1.40, .062, .125, -.055, .035], [1.62, .03, .09, -.02, .035]]
if TIB: E[0], E[1], E[2], E[3], E[4] = [-1.70, .012, .128, .095, .11], [-1.62, .072, .165, .055, .112], [-1.50, .145, .215, -.025, .10], [-1.32, .235, .285, -.145, .075], [-1.12, .312, .350, -.262, .05]
L = Loft(E, 2.15)
hy, hz = -.135, -.74; ym = lambda z: np.interp(z, [-1.7, -1.5, -1.25, -1., -.74], [.085, .035, -.035, -.095, -.135]).astype(F)
giro = lambda y, z, a: (hy + (y - hy) * np.cos(a) - (z - hz) * np.sin(a), hz + (y - hy) * np.sin(a) + (z - hz) * np.cos(a))
Hc = L(X, Y, Z); YQ, ZQ = giro(Y, Z, AB); Hq = L(X, YQ, ZQ)
A = smax(Hc, ym(Z) - Y, .035); B = smax(smax(Hq, YQ - ym(ZQ), .035), elip(X, YQ, ZQ, (0, -.18, -.72), (.40, .60, .735)), .05); C = smax(Hc, -.83 - Z, .05)
B = smax(B, ZQ - (-.60), .06); f = smin(smin(A, C, .05), B, .075)
# paladar, garganta y suelo de la boca
cA = smax(smax(Hc + .078, Y - (ym(Z) + .125), .06), Z - (-.74), .08); cB = smax(smax(Hq + .072, (ym(ZQ) - .085) - YQ, .05), ZQ + .74, .08); cB = smax(cB, elip(X, YQ, ZQ, (0, -.18, -.72), (.33, .6, .665)), .04)
gar = smax(elip(X, Y, Z, (0, -.215, -.78), (.27, .17, .32)), np.minimum(Hc, Hq) + .065, .03); CAV = smin(smin(cA, cB, .05), gar, .06); f = smax(f, -CAV, .028)
# lengua
LY, LZ = YQ, ZQ; f = smin(f, elip(X, LY, LZ, (0, -.225, -.93), (.165, .062, .34)), .03)
# encías: cordón carnoso con un bulto por diente
def borde(baja, z0, z1, n=70, met=.042): # media arcada: del morro a la comisura
    z = np.linspace(z0, z1, n); y = ym(z); xs = np.linspace(0, .5, 900); o = []
    for a, b in zip(z, y):
        q = L(xs, np.full(900, b, F), np.full(900, a, F))
        if baja: q = np.maximum(q, elip(xs, b, a, (0, -.18, -.72), (.40, .60, .735)))
        i = np.argmax(q > 0); o.append([max(0, xs[i] - met), b, a])
    o = np.array(o); o[0, 0] = 0
    if baja: yy, zz = giro(o[:, 1], o[:, 2], -AB); o[:, 1], o[:, 2] = yy, zz
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; s = np.linspace(0, d[-1], 120); return np.stack([np.interp(s, d, o[:, i]) for i in range(3)], 1), s
def zfin(baja): # primer z con anchura
    z = np.linspace(-1.7, -1.2, 400); q = L(np.zeros(400), ym(z), z); 
    if baja: q = np.maximum(q, elip(0, ym(z), z, (0, -.18, -.72), (.40, .60, .735)))
    return z[np.argmax(q < -.03)]
gU, sU = borde(0, zfin(0), -.80); gL, sL = borde(1, zfin(1), -.80)
def cordon(g, s, r, k): caja = f < .12; t = cKDTree(g); d, i = t.query(np.stack([X[caja], Y[caja], Z[caja]], 1), workers=-1); o = np.full(f.shape, 9, F); o[caja] = d - (r + .009 * np.abs(np.sin(s[i] / k * np.pi)) - .012 * sm(.75, 1, s[i] / s[-1])); return o
pU, pL = sU[-1] / 9.5, sL[-1] / 8.5; ENC = np.minimum(cordon(gU, sU, .027, pU), cordon(gL, sL, .026, pL)); f = smin(f, ENC, .022)
# comisura: pliegue que une las dos mandíbulas
c0, c1 = gU[-1], gL[-1]; mid = (c0 + c1) / 2 + [.012, 0, .035]; f = smin(f, cadena(X, Y, Z, catmull([c0, mid, c1], 5), [.03] * 11), .03)
# ojo: cuenca, ceño furioso y párpado bajo
ez, ey = -1.17, .125; M.f = f; e = M.rayo([1, ey, ez], [-1, 0, 0]); ex = e[0]; f = smax(f, -(np.sqrt((X - ex - .028) ** 2 + (Y - ey) ** 2 * 1.35 + (Z - ez) ** 2 * .72) - .094), .02)
def piel(z, y, d=0.): q = M.rayo([1.2, y, z], [-1, 0, 0]); return [q[0] + d, y, z]
if not TIB: f = smin(f, cadena(X, Y, Z, catmull([piel(-1.36, .135, -.012), piel(-1.24, .165, .012), piel(-1.12, .218, .012), piel(-.98, .272, -.012), piel(-.86, .29, -.03)], 4), np.interp(np.arange(17), [0, 6, 11, 16], [.022, .042, .044, .02])), .035); f = smin(f, cadena(X, Y, Z, catmull([piel(-1.27, .078, -.008), piel(-1.17, .052, 0), piel(-1.06, .085, -.004)], 4), [.018] * 9), .022)
f = smax(f, -capsula(X, Y, Z, piel(-1.45, .125, .008), piel(-1.41, .145, .004), .015, .02), .014); f = smin(f, capsula(X, Y, Z, piel(-1.455, .152, -.006), piel(-1.395, .172, -.008), .014, .014), .016) # nariz
f = smin(f, cadena(X, Y, Z, catmull([piel(-1.02, -.02, -.03), piel(-.86, -.0, -.02), piel(-.76, -.08, -.02)], 4), [.05] * 9), .09) # músculo de la mandíbula
if TIB: f = smin(f, cadena(X, Y, Z, catmull([piel(-1.27, .15, -.03), piel(-1.17, .20, -.022), piel(-1.06, .16, -.03)], 4), [.028] * 9), .05)
# branquias: solapas en escalón
zz = Z + .34 * (Y - .0) ** 2 * 1.3 - .05 * Y; ph = (zz + .735) / .088; saw = ph - np.floor(ph); lat = sm(.12, .24, X); mk = sm(-.33, -.18, Y) * sm(.33, .16, Y) * sm(0, .3, ph) * sm(5.02, 4.98, ph) * lat; f = f - (.050 * saw ** 1.7 - .014) * mk
# aletas: perfil dibujado y grueso de lente
def aleta(P, U, V, W, g0, g1, vlo, vhi, k): d = poli2d(P, np.array(P).min(0) - .25, np.array(P).max(0) + .25)(U, V); gr = np.interp(V, [vlo, vhi], [g0, g1]).astype(F) * np.clip(sm(-.01, .16, -d) + .12, 0, 1); return smax(np.abs(W) - gr, d, .012), d
D1 = np.r_[catmull([[-.50, .30], [-.33, .60], [-.12, .84], [.10, 1.01], [.20, 1.045]], 6), [[.185, .97], [.150, .93], [.205, .90], [.17, .82], [.125, .80], [.185, .745], [.15, .67], [.115, .655], [.17, .60], [.165, .53], [.27, .47], [.36, .30]]]; D1 = np.r_[catmull([[-.50, .30], [-.33, .60], [-.12, .84], [.08, .985], [.19, 1.02]], 6), catmull([[.215, 1.0], [.175, .86], [.165, .70], [.20, .54], [.28, .45], [.36, .30]], 5)] if TIB else D1; a, _ = aleta(D1, Z, Y, X, .075, .016, .45, 1.04, 0); f = smin(f, a, .06)
D2 = np.r_[catmull([[.66, .22], [.78, .37], [.90, .44]], 5), [[.90, .385], [.875, .375], [.905, .32], [.96, .26], [.98, .14], [.66, .12]]]; a, _ = aleta(D2, Z, Y, X, .032, .01, .2, .44, 0); f = smin(f, a, .035)
D3 = np.r_[catmull([[.74, -.12], [.88, -.30], [1.0, -.36]], 5), [[.99, -.29], [1.02, -.2], [1.05, -.04], [.74, -.04]]]; a, _ = aleta(D3, Z, -Y, X, .028, .01, .1, .36, 0) if 0 else aleta(D3, Z, Y, X, .026, .026, -1, 1, 0); f = smin(f, a, .03)
CO = np.r_[catmull([[1.28, .10], [1.44, .34], [1.62, .66], [1.80, .93], [1.93, 1.05]], 6), [[1.915, .95], [1.875, .88], [1.90, .84], [1.855, .72], [1.80, .69], [1.83, .62], [1.765, .47], [1.735, .33], [1.69, .28], [1.70, .14], [1.68, -.02], [1.70, -.14], [1.755, -.24], [1.735, -.30], [1.80, -.42], [1.84, -.58]], catmull([[1.88, -.70], [1.74, -.58], [1.56, -.36], [1.40, -.13], [1.28, -.03]], 5)]; CO = np.r_[catmull([[1.28, .10], [1.44, .34], [1.62, .66], [1.78, .88], [1.90, .98]], 6), catmull([[1.925, .95], [1.85, .72], [1.76, .45], [1.70, .20], [1.69, .02], [1.72, -.16], [1.79, -.36], [1.86, -.55]], 5), catmull([[1.84, -.60], [1.72, -.52], [1.55, -.34], [1.40, -.13], [1.28, -.03]], 5)] if TIB else CO; a, _ = aleta(CO, Z, Y, X, .034, .034, -9, 9, 0); f = smin(f, a, .05)
def lateral(root, s, P, g0, g1, k): # aleta con su propio plano
    s = np.array(s, float); s /= np.linalg.norm(s); c = np.array([0, 0, 1.]) - s * s[2]; c /= np.linalg.norm(c); n = np.cross(s, c); q = [X - root[0], Y - root[1], Z - root[2]]; U, V, W = [q[0] * a[0] + q[1] * a[1] + q[2] * a[2] for a in (s, c, n)]; W = W + .10 * np.clip(U, 0, 2) ** 2; d = poli2d(P, np.array(P).min(0) - .3, np.array(P).max(0) + .3)(U, V); gr = np.interp(U, [0, P[:, 0].max()], [g0, g1]).astype(F) * np.clip(sm(-.01, .13, -d) + .12, 0, 1); return smax(np.abs(W) - gr, d, .012), (s, c, n)
PE = np.r_[catmull([[-.12, -.21], [.18, -.20], [.50, -.13], [.82, .04], [1.03, .25], [1.09, .37]], 6), [[1.02, .345], [.97, .30], [.94, .335], [.86, .27], [.79, .25], [.76, .285], [.66, .215], [.55, .20], [.51, .235], [.42, .20], [.28, .21], [.10, .27], [-.12, .25]]]; PE = np.r_[catmull([[-.12, -.21], [.18, -.20], [.50, -.12], [.82, .05], [1.03, .25], [1.08, .37]], 6), catmull([[1.05, .375], [.86, .245], [.62, .185], [.36, .20], [.10, .26], [-.12, .25]], 5)] if TIB else PE; rP = [.33, -.27, -.36]; sP = [.80, -.46, .40]; a, eP = lateral(rP, sP, PE, .085, .016, 0); f = smin(f, a, .07)
PV = np.r_[catmull([[-.08, -.10], [.16, -.06], [.32, .08], [.40, .20]], 5), [[.33, .18], [.30, .21], [.18, .14], [-.08, .14]]]; a, _ = lateral([.17, -.27, .46], [.62, -.66, .42], PV, .04, .012, 0); f = smin(f, a, .035)
# púas de hueso que nacen de la piel
M.f = f; PU = [(-1.02, 8, .13), (-.86, 34, .12), (-.70, 6, .15), (-.62, 48, .17), (-.50, 26, .14), (-.40, 62, .20), (-.24, 40, .19), (.10, 52, .15), (.34, 22, .15), (.46, 58, .13), (.55, 3, .15), (1.04, 0, .10), (1.18, 0, .08), (-.92, 58, .09)]; PU = [] if TIB else PU; puas = []
for z, g, l in PU: a = np.radians(g); q = M.rayo([np.sin(a) * 1.2, .05 + np.cos(a) * 1.2, z], [-np.sin(a), -np.cos(a), 0]); n = M.normal(q[None], 3)[0]; d = n + [0, 0, .55]; d /= np.linalg.norm(d); puas.append((q, d, l)); P = np.array([q - n * .03 + d * l * t + np.array([0, 0, 1]) * l * .28 * t * t for t in np.linspace(0, 1, 6)]); f = smin(f, cadena(X, Y, Z, P, l * .40 * (1 - np.linspace(0, 1, 6)) ** .85 + .004, .01), .03)
f += .0035 * ruido(f.shape, 5, 3) * sm(.0, .06, -CAV * -1 + .06)
print('volumen', round(time.time() - T0)); p, n, t = M.malla(f, 11000 if TIB else 15500); ao = M.ao(p, n); print('malla', len(p), len(t), round(time.time() - T0))

# ---------- a qué zona pertenece cada punto ----------
mu = lambda G: M.en(p, G); dU, iU = cKDTree(gU).query(p); dL, iL = cKDTree(gL).query(p); enc = np.minimum(dU, dL) < .046; dentro = (mu(CAV) < .024) & ~enc; yq, zq = giro(p[:, 1], p[:, 2], AB); leng = dentro & (((p[:, 0] / .175) ** 2 + ((yq + .225) / .085) ** 2 + ((zq + .93) / .35) ** 2) < 1.2)
ang = np.arctan2(-(p[:, 1] - hy), -(p[:, 2] - hz)); r = np.hypot(p[:, 1] - hy, p[:, 2] - hz); qm = sm(.18, .46, ang) * sm(2.4, 1.5, ang) * sm(.03, .30, r) * (p[:, 2] < -.55); qm = qm * sm(-.56, -.74, p[:, 2]); qm = np.maximum(qm, 0)
rel = p - rP; u_ = rel @ eP[0]; c_ = rel @ eP[1]; n_ = rel @ eP[2]; al = sm(.06, .30, u_) * (np.abs(n_ + .1 * np.clip(u_, 0, 2) ** 2) < .11) * (c_ > -.3) * (c_ < .42)
# ---------- pintura de costado ----------
W, Hh = (1024, 544) if TIB else (2048, 1088); z0, z1, y0, y1 = -1.78, 2.02, -.95, 1.07; zc = z0 + (np.arange(W) + .5) / W * (z1 - z0); yc = y1 - (np.arange(Hh) + .5) / Hh * (y1 - y0); ZT, YT = np.meshgrid(zc, yc); R = np.random.default_rng(4); N = lambda s, k: ruido((Hh, W), s, k)
col = lambda h: np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255.
mz = lambda a, b, k: a + (b - a) * k[..., None]
tr = N((5, 34), 1) * .6 + N((3, 14), 2) * .4; gd = N(60, 3); fin = N((1.6, 7), 5); me = N(16, 6)
lomo = mz(col(0x557896)[None, None], col(0x2b4259)[None, None], sm(-.05, .62, YT + gd * .06)); lomo = mz(lomo, col(0x7ba3c0)[None, None], np.clip(.15 * tr + .06, 0, .4)); lomo = mz(lomo, col(0x1c3250)[None, None], np.clip(-.16 * tr + .14 * (me < -.7), 0, .5)); lomo = mz(lomo, col(0x5a5f8c)[None, None], np.clip(gd * .10, 0, .3))
vien = mz(col(0xd6d4c6)[None, None], col(0xa9bcc4)[None, None], np.clip(.16 - .14 * tr + sm(-.2, -.5, YT) * .22, 0, .7)); vien = mz(vien, col(0xc9b7a4)[None, None], np.clip(gd * .1, 0, .22))
if TIB: lomo = mz(col(0x7d8a92)[None, None], col(0x3e4c56)[None, None], sm(-.05, .55, YT + gd * .06)); lomo = mz(lomo, col(0x98a6ad)[None, None], np.clip(.12 * tr + .05, 0, .3)); lomo = mz(lomo, col(0x2b3640)[None, None], np.clip(-.14 * tr, 0, .35)); vien = mz(col(0xe4e6e2)[None, None], col(0xc3ccd0)[None, None], np.clip(.12 - .1 * tr + sm(-.2, -.5, YT) * .2, 0, .6))
lin = np.interp(ZT, [-1.7, -1.45, -1.2, -.95, -.72, -.35, .2, .8, 1.15, 1.4, 2], [.115, .075, .03, .0, -.12, -.20, -.18, -.12, -.09, -.75, -.9]) + N(22, 7) * .020 + N(8, 8) * .014 + N(3, 9) * .005; v_ = sm(.006, -.006, YT - lin); co = mz(lomo, vien, v_); bor = np.exp(-((YT - lin - .014) / .012) ** 2); co = mz(co, col(0x1d3049)[None, None], bor * (.2 if TIB else .55))
ch = (N(7, 11) > (9 if TIB else 2.05)) & (np.abs(YT - lin) < .13); co = mz(co, np.where(v_[..., None] > .5, col(0x35506c), col(0xd5d9d2)), gaussian_filter(ch.astype(float), .8)) # descascarado
co *= (1 + .07 * fin)[..., None]
for i in range(60 if TIB else 420): # poros y verrugas
    a, b, s = R.uniform(-1.5, 1.4), R.uniform(-.4, .45), R.uniform(1.5, 5); x, y = int((a - z0) / (z1 - z0) * W), int((y1 - b) / (y1 - y0) * Hh); q = np.exp(-(((np.arange(x - 9, x + 10) - x)[None] ** 2 + (np.arange(y - 9, y + 10) - y)[:, None] ** 2) / s ** 2)); co[y - 9:y + 10, x - 9:x + 10] = mz(co[y - 9:y + 10, x - 9:x + 10], col(0x22364f)[None, None], q * .55)
def raja(a, b, c, d, g): # cicatriz abierta: borde oscuro, carne rosa y un brillo
    global co; l = np.hypot(c - a, d - b); x0, x1 = min(a, c) - .05, max(a, c) + .05; j0, j1 = int((x0 - z0) / (z1 - z0) * W), int((x1 - z0) / (z1 - z0) * W); i0, i1 = int((y1 - max(b, d) - .05) / (y1 - y0) * Hh), int((y1 - min(b, d) + .05) / (y1 - y0) * Hh); i0, j0 = max(i0, 0), max(j0, 0); zt, yt = ZT[i0:i1, j0:j1], YT[i0:i1, j0:j1]; u = ((zt - a) * (c - a) + (yt - b) * (d - b)) / l ** 2; w = (-(zt - a) * (d - b) + (yt - b) * (c - a)) / l + .10 * l * np.sin(u * np.pi); an = g * np.clip(np.sin(np.clip(u, 0, 1) * np.pi), 0, 1) ** .7; s = co[i0:i1, j0:j1]
    for h, k, o in ((0x1b2338, 2.0, 0), (0x8e3b48, 1.25, 0), (0xe58f8e, .62, .15)): s = mz(s, col(h)[None, None], sm(k * an + .002, k * an - .002, np.abs(w - o * an)) * (an > g * .06))
    co[i0:i1, j0:j1] = s
for q in [(-1.02, .02, -.86, .17, .0115), (-.86, .01, -1.01, .18, .0115), (-1.42, .20, -1.33, .27, .007), (-1.0, .30, -.90, .33, .007), (-.72, .30, -.60, .36, .009), (-.28, .22, -.14, .33, .010), (-.22, .10, -.10, .20, .009), (-.17, .06, -.05, .15, .008), (.12, .05, .26, .15, .010), (.35, .18, .47, .25, .008), (.02, -.06, .10, .02, .007), (.62, .02, .74, .12, .008), (.9, .05, .98, .11, .006), (-.58, -.30, -.50, -.20, .006), (1.55, .5, 1.62, .42, .008), (-.05, .74, .06, .66, .008), (.0, .86, .1, .83, .006), (-1.2, -.02, -1.12, .03, .005), (.2, .3, .28, .40, .008)][:2 if TIB else None]:
    if not TIB: raja(*q)
# puntas de aleta amoratadas
pt = lambda d: d[..., None]
co = co + (col(0x2c363f if TIB else 0x8a4356) - co) * pt(np.clip(sm(.66, 1.0, YT) * sm(-.4, .1, ZT) * (ZT < .5) * (.85 + .15 * tr) + sm(.62, 1.0, YT) * (ZT > 1.2) * .75 + sm(-.36, -.66, YT) * (ZT > 1.2) * .8 + sm(.34, .44, YT) * (ZT > .7) * (ZT < 1.1) * .7, 0, .92))
im = Image.fromarray((np.clip(co, 0, 1) * 255).astype('u1'))
# ---------- color por vértice: sombra de los pliegues y zonas de carne ----------
s_ = np.clip(.34 + .72 * ao, 0, 1); c = np.repeat(s_[:, None], 3, 1) ** np.array([1.12, 1.0, .92]); lin_ = lambda h: col(h) ** 2.2; uv = np.stack([(p[:, 2] - z0) / (z1 - z0), (p[:, 1] - y0) / (y1 - y0)], 1); libre = np.zeros(len(p))
def pon(m, h, k=1.): c[m] = lin_(h) * (s_[m][:, None] * k + (1 - k) * .6); libre[m] = 1
pon(dentro, 0x7e3840); pr = sm(-.98, -.62, p[:, 2])[:, None]; c[dentro] = (c * (1 - pr) + lin_(0x1c0509) * pr)[dentro]; pon(leng, 0x99505a); pon(enc, 0xa05a60); br = (np.sin(iU / 119 * 9.5 * np.pi) ** 2 * (dU < dL) + np.sin(iL / 119 * 8.5 * np.pi) ** 2 * (dL <= dU))[:, None]; c[enc] = (c * (.72 + .5 * br))[enc]
for q, d, l in puas: k = np.clip(((p - q) @ d) / l, 0, 1.3); e_ = np.linalg.norm(p - q - d * (l * k)[:, None] - np.array([0, 0, 1]) * (l * .28 * k * k)[:, None], axis=1); m = (e_ < l * .40 * np.clip(1 - k, 0, 1) ** .7 + .022) & (k > .16); g = sm(.16, .9, k)[:, None]; c[m] = ((lin_(0x55425a) * (1 - g) + lin_(0xa8686e) * g) * (.35 + .8 * ao[:, None]))[m]; libre[m] = 1
pa = al > .02; k = sm(.55, 1.05, u_)[:, None]; fr = .9 + .22 * (np.sin(c_ * 55 + u_ * 14) * np.sin(u_ * 23 + c_ * 9))[:, None]; env = (n_ + .1 * np.clip(u_, 0, 2) ** 2) # cara de arriba oscura, la de abajo clara
arr = sm(-.02, .02, env * np.sign(eP[2][1]))[:, None]; pc = (lin_(0xb9c4c6) * (1 - arr) + lin_(0x46545e if TIB else 0x3a546e) * arr); pc = pc * (1 - k * .85) + lin_(0x303b44 if TIB else 0x8a4356) * k * .85; m = pa & (al > .5); c[m] = (pc * fr * (.35 + .75 * ao[:, None]))[m]; libre[m] = 1
# caras entre pintura y carne: se parte la costura para que el dibujo no se estire
ti = libre[t].max(1) > .5; usa = np.unique(t[ti]); nu = np.full(len(p), -1); nu[usa] = len(p) + np.arange(len(usa)); su = usa[libre[usa] < .5]
def base(ix): # color de la pintura en ese punto
    x = np.clip((uv[ix, 0] * W).astype(int), 0, W - 1); y = np.clip(((1 - uv[ix, 1]) * Hh).astype(int), 0, Hh - 1); return co[y, x] ** 2.2
c2 = c.copy(); c2[su] = c[su] * base(su); p = np.r_[p, p[usa]]; n = np.r_[n, n[usa]]; c = np.r_[c, c2[usa]]; qm = np.r_[qm, qm[usa]]; al = np.r_[al, al[usa]]; uv = np.r_[uv, np.full((len(usa), 2), -1.)]; t[ti] = nu[t[ti]]; k = np.unique(t); mp = np.zeros(len(p), int); mp[k] = np.arange(len(k)); p, n, c, qm, al, uv, t = p[k], n[k], c[k], qm[k], al[k], uv[k], mp[t]
p, n, t, c, qm, al, uv = espeja(p, n, t, c, qm, al, uv)
PZ = [(p, n, t, c, np.stack([qm, al], 1), uv)]; tot = lambda: sum(len(q[0]) for q in PZ)
def mete(m, colr, w=(0, 0)): v, nn, tt = m; cc = colr if isinstance(colr, np.ndarray) else np.broadcast_to(lin_(colr), v.shape).copy(); w = np.broadcast_to(np.array(w, float), (len(v), 2)); PZ.append((v, nn, tt, cc, w.copy(), np.full((len(v), 2), -1.)))
def par(m, colr, w=(0, 0)): mete(m, colr, w); v, nn, tt = m; s = np.array([-1, 1, 1]); mete((v * s, nn * s, tt[:, ::-1]), colr, w)
# ---------- dientes: curvos, desiguales, con la raíz manchada ----------
def dientes(g, s, paso, n, baja):
    for fila, (e, dx) in enumerate([(1, 0), (.62, .03)]):
        for i in range(n):
            d = (i + (.5 if not baja else .0) + fila * .5) * paso; 
            if d > s[-1] * .97: continue
            q = np.array([np.interp(d, s, g[:, j]) for j in range(3)]); T = np.array([np.interp(d + .02, s, g[:, j]) - np.interp(d - .02, s, g[:, j]) for j in range(3)]); T /= np.linalg.norm(T); up = np.array([0, np.cos(AB), -np.sin(AB) * -1]) if baja else np.array([0, -1., 0]); 
            if baja: up = np.array([0, np.cos(AB), -np.sin(AB)])
            ext = np.cross(T, up); ext *= np.sign(ext[0] + 1e-6) if q[0] > .03 else 1; ext = ext if ext @ np.array([q[0], 0, -.3]) > 0 else -ext; l = e * (.140 if not baja else .135) * (1 - .55 * (d / s[-1]) ** 1.6) * (.62 + .55 * abs(np.sin(i * 2.3 + baja * 1.4 + fila))) * (.62 if TIB else 1); r = l * (.30 if TIB else .235) + .004; b = q - ext * dx + up * .012; m = cuerno(b, up + ext * .22, l, r, -ext * .38, 5, 8); h = np.clip(((m[0] - b) @ up) / l, 0, 1); cc = lin_(0xc9b79a if TIB else 0x8a6238) * (1 - sm(0, .34, h))[:, None] + lin_(0xf4f0e4 if TIB else 0xf0e6c6) * sm(0, .34, h)[:, None]; w = (1. if baja else 0., 0)
            (mete if q[0] < .02 else par)(m, cc, w)
dientes(gU, sU, pU, 10, 0); dientes(gL, sL, pL, 9, 1)
# ---------- ojos de brasa ----------
def bola(c0, r, h, esc=(1, 1, 1), nu_=12, nv=9):
    v = []; 
    for i in range(nv + 1):
        for j in range(nu_): a, b = i / nv * np.pi, j / nu_ * 2 * np.pi; v.append([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)])
    v = np.array(v); tt = []
    for i in range(nv):
        for j in range(nu_): a, b = i * nu_ + j, i * nu_ + (j + 1) % nu_; tt += [[a, b, a + nu_], [b, b + nu_, a + nu_]]
    return (np.array(c0) + v * r * np.array(esc)).astype(F), v.astype(F), np.array(tt)
par(bola([ex - .03, ey, ez], .072, 0), 0x050708 if TIB else 0x0c1420); OJO = [ex + .012, ey - .002, ez - .012]
# ---------- lo que arrastra de otros barcos ----------
def pega(z, g, fuera=0.): a = np.radians(g); q = M.rayo([np.sin(a) * 1.3, .03 + np.cos(a) * 1.3, z], [-np.sin(a), -np.cos(a), 0]); nn = M.normal(np.array([[abs(q[0]), q[1], q[2]]], F), 3)[0] * [np.sign(q[0]) or 1, 1, 1]; return q + nn * fuera, nn
def soga(P, r, h=0xa98a55): P = catmull(P, 3); m = tubo(P, r, 5); i = np.arange(len(m[0]) - 2); s = .78 + .3 * np.sin((i // 5) * 1.9 + (i % 5) * 1.257); mete(m, lin_(h) * np.r_[s, .8, .8][:, None])
if not TIB:
  for z, a, b in [(-.40, .16, 0), (-.34, .15, .4), (.36, .10, 2.1)]: soga([pega(z + a * np.sin(np.radians(g) * 1 + b) + .05 * np.cos(np.radians(2 * g)), g, .010)[0] for g in np.arange(-104, 105, 8)], .0135)
  for s in (1, -1): # red colgando del costado
      G = [[pega(-.26 + .50 * i / 9 + .02 * np.sin(j), s * (52 + 9.5 * j * (1 - .55 * abs(i / 4.5 - 1) ** 1.5)), .010 + .010 * np.sin(j * 1.3 + i))[0] for i in range(10)] for j in range(7)]
      for j in range(6):
          for i in range(9):
              if j > 3 and (i * 7 + j * 3) % 5 == 0: continue
              for a, b in ((G[j][i], G[j + 1][i + 1]), (G[j][i + 1], G[j + 1][i])): mete(tubo([a, (a + b) / 2 + np.array([s * .004, -.004, 0]), b], .0048, 3), 0xb79a62)
def arpon(z, g, l, inc):
    q, nn = pega(z, g, -.05); d = nn + np.array(inc); d /= np.linalg.norm(d); mete(tubo([q, q + d * l * .5, q + d * l], [.017, .015, .016], 7), 0x7a5a38); 
    for k in (.72, .78, .84): mete(tubo([q + d * l * k, q + d * l * (k + .035)], .021, 7), 0xb59a62)
    lado = np.cross(d, [0, 0, 1.]); lado /= np.linalg.norm(lado); P = q + d * l
    for e, k in ((d, .15), (lado * .75 - d * .45, .10), (-lado * .75 - d * .45, .10)): mete(cuerno(P + d * .01, e, k, .022, (0, 0, 0), 2, 4), 0x9a8f80)
if not TIB: arpon(-.62, -24, .40, (.1, .1, .25)); arpon(-.16, 38, .46, (.1, .2, .5)); arpon(.24, -62, .34, (0, .1, .5)); arpon(.12, 74, .30, (0, .1, .7))
if not TIB:
  RG = np.random.default_rng(9)
  for z, g, k in [(-1.0, 18, 6), (-.92, -26, 6), (-.42, 14, 7), (-.02, -32, 7), (.30, 60, 7), (.30, -70, 6), (.62, 20, 6), (-.66, -52, 5)]:
      for i in range(k): # percebes: volcancitos hundidos en la piel
          q, nn = pega(z + RG.uniform(-.075, .075), g + RG.uniform(-13, 13), -.006); r = RG.uniform(.014, .030); P = [q, q + nn * r * .9, q + nn * r * 1.25, q + nn * r * 1.1, q + nn * r * .4]; m = tubo(P, np.array([1.15, .78, .56, .40, .28]) * r, 7); cc = np.repeat(np.repeat(np.array([[.55], [.8], [1.], [.3], [.06]]), 7, 0), 3, 1) * lin_(0xe3d8c0); mete(m, np.r_[cc, cc[:1], cc[-1:]])
o = 0; P_ = [[], [], [], [], [], []]
for q in PZ:
    for i, a in enumerate(q): P_[i].append(a + o if i == 2 else a)
    o += len(q[0])
p, n, t, c, w, uv = [np.concatenate(a) for a in P_]; print('total', len(p), 'vértices', len(t), 'triángulos')
d = empaca(p.astype(F), n, c, t, w=w, uv=np.where(uv < 0, 0, uv), s=(uv[:, 0] < 0).astype(float)); d.update(ab=AB, hy=hy, hz=hz, ojo=[float(v) for v in OJO], raiz=[float(v) for v in rP]); b = io.BytesIO(); im.save(b, 'JPEG', quality=80); d['tex'] = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
SAL = 'tiburon' if TIB else 'megalodon'; open('../datos/' + SAL + '.js', 'w').write('// malla y pintura propias, hechas con herramientas/megalodon.py\nDERIVA.DATOS.' + SAL + '=' + json.dumps(d) + ';\n'); import os; print(os.path.getsize('../datos/' + SAL + '.js') // 1024, 'KB', round(time.time() - T0), 's')
