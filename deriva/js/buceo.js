// DERIVA · buceo: lo que se ve, se oye y se respira bajo el agua. El movimiento vive en jugador.js; aquí, el ambiente de los dos mares.
(() => {
  const D = window.DERIVA, U = D.U, J = D.jugador, UI = D.ui, A = D.audio, v3 = D.v3, az = (a, b) => a + Math.random() * (b - a), Q = D.buceo = { dentro: false };
  const col = D.col(0), adentro = D.col(0); let antes = null, bu = 0, aviso = 0, lat = 0, eP = null, soplo = false;

  // cada mar lleva sus haces de sol y sus burbujas; el fondo de la isla, además, su jardín
  Q.monta = W => {
    const g = new THREE.Group(); for (let i = 0; i < D.segun(9, 7, 4); i++) { const a = i * 2.4, r = 2.5 + i * 1.5, x = Math.cos(a) * r, z = Math.sin(a) * r; g.add(D.haz(v3(x, 1, z), v3(x - 3.2, -19, z + 2.4), .3 + i % 3 * .25, 1.7 + i % 4 * .5, 0x9fe8dc, .09 + i % 3 * .035)); } g.visible = false; W.scene.add(g);
    W.buceo = { g, b: new D.Particulas(W.scene, { n: 90, color: 0xbfeef2, orden: 12 }), p: new D.Particulas(W.scene, { n: 70, color: 0x9fd8d0, orden: 12 }) }; if (W.nombre === 'isla') jardin(W);
  };
  // algas que se mecen, corales y piedras donde el agua cubre
  const jardin = W => {
    const R = D.azar(77), T = W.T, S = []; for (let i = 0; i < 2600 && S.length < D.segun(520, 340, 150); i++) { const x = R.en(-72, 72), z = R.en(84, 150), h = T.alto(x, z); if (h > -1.9 || h < -13 || D.ruido(x * .11 + 4, z * .11) < .42) continue; S.push([x, h, z, R()]); }
    // alga de lazo: hojas largas de canto rizado, oscuras al pie y doradas arriba; y pradera de posidonia, baja y tupida
    const cinta = (n, al, an, sep, sem, riz) => { const r = D.azar(sem), P = [], N = [], C = [], I = [], m = al > 1 ? D.segun(24, 18, 11) : D.segun(8, 6, 4); for (let b = 0; b < n; b++) { const a = b * 2.39996, q = Math.sqrt(b / n) * sep, ca = Math.cos(a), sa = Math.sin(a), h = al * r.en(.55, 1.1), cu = r.en(.1, .34), g = r() * 6.28, cg = Math.cos(g), sg = Math.sin(g), o = P.length / 3; for (let i = 0; i <= m; i++) { const t = i / m, w = an * Math.pow(Math.sin(Math.PI * Math.min(1, .1 + t * .9)), .55) * (t > .98 ? .1 : 1), x = ca * q + ca * cu * t * t * h + Math.sin(t * 5 + b) * .05 * h, z = sa * q + sa * cu * t * t * h + Math.cos(t * 4 + b) * .05 * h; for (const s of [-1, 0, 1]) { const o2 = riz * an * Math.sin(t * 15 + b + s) * Math.abs(s), k = D.mez(.34, 1.25, t) * (s ? 1 : .8); P.push(x + cg * s * w * .5 - sg * o2, t * h, z + sg * s * w * .5 + cg * o2); N.push(-sg * .5 + cg * s * .3, .75, cg * .5 + sg * s * .3); C.push(k * D.mez(.9, 1.2, t), k, k * .8); } if (i) for (const s of [0, 1]) { const u = o + (i - 1) * 3 + s; I.push(u, u + 1, u + 3, u + 1, u + 4, u + 3); } } } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); return G; };
    const mata = cinta(D.segun(9, 7, 5), 1.9, .1, .2, 5, .34), prado = cinta(D.segun(34, 24, 12), .52, .03, .42, 9, 0);
    const mA = new THREE.MeshLambertMaterial({ color: 0xffffff, side: 2, vertexColors: true }); D.modifica(mA, [], {}, { id: 'alga', vIni: 'uniform float uT;', v: '{ float k_ = position.y * position.y * .16; vec4 o_ = instanceMatrix * vec4(0., 0., 0., 1.); transformed.x += sin(uT * 1.1 + o_.x * .6 + position.y * 1.3) * k_; transformed.z += cos(uT * .8 + o_.z * .5 + position.y) * k_ * .7; }' });
    const mC = D.mat('coralM', { rug: .6, vertexColors: true, side: 2, extra: D.piezas.PULI }), mP = D.mat('piedraM', { color: 0x8a8672, rug: .95, mods: ['roca'], metrosRoca: 1.8, musgo: .5 }), g = W.fondoMar = new THREE.Group(); g.visible = false; W.scene.add(g);
    const mete = (G, m, L, k, cols) => { if (!L.length) return; const o = new THREE.InstancedMesh(G, m, L.length); L.forEach(([x, y, z, r, f = 1], i) => { const e = k * f * (.7 + r * .8); o.setMatrixAt(i, D.matriz(x, y - .05, z, 0, r * 40, 0, e, e * (.8 + (r * 7 % 1) * .5), e)); if (cols) o.setColorAt(i, D.col(cols[r * 97 % cols.length | 0])); }); o.receiveShadow = true; o.frustumCulled = false; g.add(o); };
    // arrecifes: unas peñas juntas y los corales apretados alrededor y encima; entre uno y otro, praderas y algún coral suelto
    const algas = [], pasto = [], pie = [], cor = [[], [], [], [], [], []], en = (x, z, d = 0) => { const h = T.alto(x, z); return h > -1.7 || h < -13.5 ? null : h + d; }; let nA = 0; const CEN = [];
    for (const q of S) { if (nA >= D.segun(17, 13, 7)) break; if (CEN.some(c => Math.hypot(c[0] - q[0], c[1] - q[2]) < 9)) continue; CEN.push([q[0], q[2]]); nA++; const e = R.en(.8, 1.5), top = Math.max(.4, Math.min(1.5 * e, -q[1] - 1.1)); for (let i = 0; i < 5; i++) { const a = i * 1.257 + R(), d = i ? R.en(.7, 1.5) * e : 0, x = q[0] + Math.cos(a) * d, z = q[2] + Math.sin(a) * d, h = en(x, z); if (h !== null) pie.push([x, h - .12, z, R(), (i ? R.en(.4, .75) : 1) * top * .8]); }
      for (let i = 0; i < D.segun(20, 15, 9); i++) { const a = i * 2.39996, d = .9 * e + Math.sqrt(i / 20) * 2.1 * e, x = q[0] + Math.cos(a) * d, z = q[2] + Math.sin(a) * d, h = en(x, z); if (h !== null) cor[(nA * 2 + (i * 7 % 4) + (i / 9 | 0)) % 6].push([x, h, z, R(), R.en(.7, 1.35)]); } for (let i = 0; i < 6; i++) { const a = R() * 6.28, d = R.en(2, 3.6) * e, x = q[0] + Math.cos(a) * d, z = q[2] + Math.sin(a) * d, h = en(x, z); if (h !== null) (i % 2 ? algas : pasto).push([x, h, z, R(), 1]); } }
    S.forEach((q, i) => { if (q[3] < .34) algas.push([q[0], q[1], q[2], R(), Math.min(1.25, Math.max(.45, (-q[1] - .5) / 2.4))]); else if (q[3] < .9) { pasto.push([...q.slice(0, 3), R(), 1.1]); for (let k = 0; k < D.segun(3, 2, 0); k++) { const x = q[0] + R.en(-1.3, 1.3), z = q[2] + R.en(-1.3, 1.3), h = en(x, z); if (h !== null) pasto.push([x, h, z, R(), R.en(.7, 1.2)]); } } else cor[i % 6].push([...q.slice(0, 3), R(), .9]); });
    mete(mata, mA, algas, 1.1, [0x7f9a3c, 0x9a9a38, 0x5f8a4a, 0xa8843a]); mete(prado, mA, pasto, 1.05, [0x6fae4c, 0x5a9a50, 0x8ab04a]); for (let k = 0; k < 6; k++) mete(D.piezas.coral(k), mC, cor[k], 1.05, [0xf0604a, 0xf0983a, 0xe060a0, 0xf0c850, 0xa070e0, 0x40c8b8, 0x5a90f0]); mete(D.roca(8, 2, .85), mP, pie, 1);
  };

  const pon = (W, si) => {
    Q.dentro = si; const q = W.buceo; q.g.visible = si; if (W.fondoMar) W.fondoMar.visible = si || J.nado; D.cielo.bajo = si ? 1 : 0; if (W.m.cupula) W.m.cupula.visible = !si; if (W.lluvia && si) W.lluvia.visible = false; D.imagenFinal.agua = si ? .55 : 0; if (!si) W.scene.background = null;
    if (si) { antes = A.quiere; A.ambiente({ bajoagua: 1 }); A.chapuzon2 && A.chapuzon2(null); for (let i = 0; i < 26; i++) burbuja(W, .5, az(.3, 1.4)); } else { if (antes) A.ambiente(antes); antes = null; A.chapuzon2 && A.chapuzon2(null); D.juego.roc = 1; }
  };
  const c = v3(); const burbuja = (W, r, vy) => { W.buceo.b.suelta(c.x + az(-r, r), c.y - .25 + az(-.3, .1), c.z + az(-r, r), { vy, vida: az(1, 2.4), tam: az(.02, .07), op: .55, vuela: .25, brillo: 1.1 }); };
  J.alBracear = hondo => { if (hondo) { for (let i = 0; i < 5; i++) burbuja(D.mundo, .35, az(.5, 1.1)); } else A.chapuzon2 && A.chapuzon2(null); }; J.alSaltar = () => { A.paso('madera'); };

  Q.paso = (dt, W, cam) => {
    if (!W.buceo) { if (Q.dentro) Q.fuera(); U.bodega.value = 0; return; } U.bodega.value = W.nombre === 'barco' && J.y < -.9 && !W.nada && !D.cine ? 1 : 0;
    document.body.classList.toggle('nadando', !!J.nado); if (W.fondoMar && !Q.dentro) W.fondoMar.visible = J.nado; if (W.cardumen && !W.fauna.fondo) { W.cardumen.o.visible = !!W.nada; W.cardumen.pausa = !W.nada; }
    if (J.nado && !aviso) { aviso = 1; UI.nota(D.tactil ? '<b>Al agua</b>Palo a fondo: nadar deprisa. Bajar y Salto: hundirte y subir' : '<b>Al agua</b>Mayús: nadar deprisa. C: bucear. Espacio: subir', 9); }
    cam.updateWorldMatrix(true, false); cam.getWorldPosition(c); const si = !D.cine && J.nado && J.kb > .3 && cam.position.y < J.superficie() - .02; if (si !== Q.dentro) pon(W, si);
    W.buceo.b.paso(dt); W.buceo.p.paso(dt);
    if (Q.dentro) {
      const q = D.cielo.act, h = D.lim(-c.y / 16); col.copy(q.som).lerp(q.prof, .35 + .55 * h).multiplyScalar(.8 - .4 * h); W.scene.background = D.cielo.colBajo = adentro.copy(col); if (W.isla) W.isla.visible = false; if (W.nombre === 'barco' && D.libre.isl) D.libre.isl.forEach(o => { o.visible = false; });
      const e = 5; W.buceo.g.position.set(Math.round(c.x / e) * e, .5, Math.round(c.z / e) * e); const s = q.luna > .5 ? .25 : D.lim(q.k * .45, .1, 1); W.buceo.g.children.forEach((o, i) => { o.k.value = (.1 + i % 3 * .04) * s * (.7 + .3 * Math.sin(U.t.value * .7 + i)); });
      if ((bu -= dt) < 0) { bu = J.corre ? .14 : .4; burbuja(W, .12, az(.5, .9)); const a = az(0, 6.28), r = az(1.5, 6); W.buceo.p.suelta(c.x + Math.cos(a) * r, c.y + az(-2, 2), c.z + Math.sin(a) * r, { vy: az(-.05, .08), vida: 5, tam: az(.012, .03), op: .4, vuela: .1 }); }
      J.pecho = Math.max(0, J.pecho - dt / (J.vel > 2.6 ? 34 : 52)); if (J.pecho < .28) { if ((lat -= dt) < 0) { lat = .55 + J.pecho * 2; A.latido(1.1); } if (!soplo) { soplo = true; UI.nota('<b>Sin aire</b>Sube a respirar', 3); } }
    } else { if (soplo && J.pecho < .4) A.jadeo && A.jadeo(); soplo = false; J.pecho = Math.min(1, J.pecho + dt / 3.2); }
    if (!eP) { eP = document.createElement('div'); eP.className = 'pecho'; eP.innerHTML = '<i></i>'; document.querySelector('#ui').append(eP); } eP.classList.toggle('ve', J.pecho < .995); eP.classList.toggle('poco', J.pecho < .28); eP.firstChild.style.transform = `scaleX(${J.pecho.toFixed(3)})`; if (Q.dentro || Q.ahogo) { Q.ahogo = Q.dentro; D.imagenFinal.frio = Q.dentro ? .35 * D.lim(1 - J.pecho / .28) : 0; }
  };
  Q.fuera = () => { for (const n of ['barco', 'isla']) if (D.mundos[n]) { const W = D.mundos[n]; if (Q.dentro && W.buceo.g.visible) pon(W, false); if (W.fondoMar) W.fondoMar.visible = false; W.buceo.g.visible = false; } J.pecho = 1; document.body.classList.remove('nadando'); if (eP) eP.classList.remove('ve'); };
})();
