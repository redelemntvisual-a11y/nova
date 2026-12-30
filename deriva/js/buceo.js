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
    const alga = new THREE.PlaneGeometry(.17, 1.5, 1, 9); alga.translate(0, .75, 0); { const p = alga.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / 1.5; p.setX(i, p.getX(i) * (1 - k * .75) + Math.sin(k * 5) * .05); p.setZ(i, Math.sin(k * 3) * .07); } } const mata = D.junta([0, 1.3, 2.5, 3.8, 5].map((a, i) => [alga, D.matriz(Math.cos(a) * .13, 0, Math.sin(a) * .13, 0, a, 0, 1, .6 + i * .13, 1)]));
    const mA = new THREE.MeshLambertMaterial({ color: 0xffffff, side: 2 }); D.modifica(mA, [], {}, { id: 'alga', vIni: 'uniform float uT;', v: '{ float k_ = position.y * position.y * .16; vec4 o_ = instanceMatrix * vec4(0., 0., 0., 1.); transformed.x += sin(uT * 1.1 + o_.x * .6 + position.y * 1.3) * k_; transformed.z += cos(uT * .8 + o_.z * .5 + position.y) * k_ * .7; }' });
    D.vegetal = true; const rama = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, l = .5 + (i % 3) * .14, p = [v3(0, 0, 0), v3(Math.cos(a) * .12, l * .45, Math.sin(a) * .12), v3(Math.cos(a) * .3, l, Math.sin(a) * .3)]; rama.push([D.tubo(p, [.06, .045, .028], 6), D.matriz()], [new THREE.SphereGeometry(.036, 6, 5), D.matriz(p[2].x, p[2].y, p[2].z)]); } const cor = D.junta(rama), abanico = D.junta([[new THREE.SphereGeometry(.34, 14, 9), D.matriz(0, .16, 0, 0, 0, 0, 1, .7, 1)], [new THREE.SphereGeometry(.2, 12, 8), D.matriz(.32, .08, .1, 0, 0, 0, 1, .7, 1)]]), pie = new THREE.IcosahedronGeometry(.5, 1);
    D.vegetal = false; const mC = new THREE.MeshStandardMaterial({ roughness: .8 }), mP = new THREE.MeshStandardMaterial({ color: 0x6a6a5e, roughness: 1, flatShading: true }), mete = (G, m, L, k, cols) => { const o = new THREE.InstancedMesh(G, m, L.length); L.forEach(([x, y, z, r], i) => { const e = k * (.7 + r * .8); o.setMatrixAt(i, D.matriz(x, y - .05, z, 0, r * 40, 0, e, e * (.8 + (r * 7 % 1) * .6), e)); if (cols) o.setColorAt(i, D.col(cols[r * 97 % cols.length | 0])); }); o.receiveShadow = true; o.frustumCulled = false; g.add(o); }, g = W.fondoMar = new THREE.Group(); g.visible = false; W.scene.add(g);
    const de = (a, b) => S.filter(q => q[3] >= a && q[3] < b); mete(mata, mA, de(0, .62), 1.15, [0x3f6b2c, 0x5a7a2e, 0x2f5a3a, 0x7a6a2c]); mete(cor, mC, de(.62, .78), 1.2, [0xc8503a, 0xd8803a, 0xb84a78, 0xd0a040]); mete(abanico, mC, de(.78, .88), 1, [0xb08a4a, 0xa85a6a, 0x7a9a8a]); mete(pie, mP, de(.88, 1.01), 1.1);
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
