// Conducir y remar: la física del coche y de la barca. caminos.js y cuartos.js ponen las piezas; aquí se mueven.
const Viajes = {
  crear(g) {
    const { J, C, K, tec, espera, pienso, cosa, noche, visto } = g, X = C.caminos, { RIO, U, W, aX, aZ } = C.terreno, lim = (v, a, b) => Math.max(a, Math.min(b, v)), v = new THREE.Vector3(), TAU = Math.PI * 2;
    const ejes = () => { const p = g.palo(); return [lim((tec.KeyW || tec.ArrowUp ? 1 : 0) - (tec.KeyS || tec.ArrowDown ? 1 : 0) - p[1], -1, 1), lim((tec.KeyA || tec.ArrowLeft ? 1 : 0) - (tec.KeyD || tec.ArrowRight ? 1 : 0) - p[0], -1, 1)]; };
    const V = {};

    // ---------- el coche ----------
    // modelo de bicicleta: el eje trasero empuja, el delantero gira, y la carrocería sigue el suelo con las cuatro ruedas
    const EJ = 1.12, ANC = .68, LARGO = 1.72, MEDIO = .74, car = K.g; car.rotation.order = 'YZX'; K.v = 0; K.gi = 0; K.mar = 0; let des = 0, dv = 0, ruido = 0, avisoL = 0;
    const PER = []; for (const s of [-1, 1]) { for (const l of [-1, -.5, 0, .5, 1]) PER.push([l * LARGO, s * MEDIO]); PER.push([s * LARGO, 0]); }
    // cuánto se sale del camino: lo de dentro de la finca lo paran las cosas; fuera, el borde
    const topa = (x, z, r, y) => { const c = Math.cos(r), s = Math.sin(r); for (const [a, b] of PER) { const px = x + a * c + b * s, pz = z - a * s + b * c; if (C.enFinca(px, pz, 0) || Math.abs(pz + 6.5) < 1.2) { for (const q of C.cols) if (q.on && q !== K.col && px > q.x0 && px < q.x1 && pz > q.z0 && pz < q.z1 && q.y1 > y + .22 && q.y0 < y + 1.3) return true; if (C.puertas.cochera.a < .85 && Math.abs(px) < .12 && pz > 12.6 && pz < 16) return true; } else for (const q of g.moviles || []) if (Math.hypot(q.x - px, q.z - pz) < q.r) return true; } return false; };
    const fuera = (x, z) => { if (C.enFinca(x, z, .9)) return null; const q = C.via(x, z, 1.5); return q; };
    const alza = (x, z) => C.alto(x, z, car.position.y + .3);
    const asienta = dt => { const c = Math.cos(car.rotation.y), s = Math.sin(car.rotation.y), p = car.position, h = (a, b) => { let y = alza(p.x + a * c + b * s, p.z - a * s + b * c); return Math.abs(y - p.y) > 1.2 ? p.y : y; }, a = h(-EJ, ANC), b = h(-EJ, -ANC), d = h(EJ, ANC), e = h(EJ, -ANC), k = 1 - Math.exp(-dt * 14); p.y += (Math.max((a + b + d + e) / 4, Math.max((a + e) / 2, (b + d) / 2)) - p.y) * k; car.rotation.z += (-Math.atan2((a + b - d - e) / 2, EJ * 2) + lim(-dv * .006, -.03, .03) - car.rotation.z) * k; car.rotation.x += (-Math.atan2((a + d - b - e) / 2, ANC * 2) + lim(K.gi * K.v * .012, -.04, .04) - car.rotation.x) * k; };
    K.pend = () => -car.rotation.z;
    V.conducir = dt => {
      let [f, s] = J.libre && !K.quieto && !J.atras ? ejes() : [0, 0]; const v0 = K.v, mano = J.libre && !tec.ShiftLeft && tec.Space && !g.dl(); K.pisa = false; K.gas = 0;
      const motor = K.on && K.t > .9;
      if (f > .05) { if (K.v < -.3) { K.v += 9 * dt; K.pisa = true; } else if (motor) { K.v += f * lim(4.6 - K.v * .27, 0, 4.6) * dt; K.gas = f; } } else if (f < -.05) { if (K.v > .3) { K.v -= 9.5 * -f * dt; K.pisa = true; } else if (motor) { K.v -= -f * lim(2.6 + K.v * .7, 0, 2.6) * dt; K.gas = -f * .7; } }
      const pe = Math.sin(K.pend()); if (Math.abs(K.v) > .12 || motor && Math.abs(f) > .05) K.v -= pe * 4.2 * dt; else K.v = 0; // la cuesta tira; parado, se queda frenado
      K.v *= Math.exp(-dt * (mano ? 3.6 : f ? .05 : motor ? .5 : .9)); if (mano) K.pisa = true; if (!f && Math.abs(K.v) < .1) K.v = 0; K.v = lim(K.v, -3.4, 13.5);
      const av = Math.abs(K.v), tope = .6 / (1 + av * .13); K.gi += lim(s * tope - K.gi, -dt * 1.6, dt * 1.6); if (!s) K.gi *= Math.exp(-dt * (1 + av * .6)); K.vol.rotation.z = K.gi * 5.2;
      if (K.v) {
        const r0 = car.rotation.y, da = K.v * Math.tan(K.gi) / (EJ * 2) * dt, r = r0 + da, px = car.position.x + EJ * Math.cos(r0), pz = car.position.z - EJ * Math.sin(r0); // gira sobre el eje de atrás
        let nx = px - Math.cos(r) * K.v * dt - Math.cos(r) * EJ, nz = pz + Math.sin(r) * K.v * dt + Math.sin(r) * EJ;
        const choque = topa(nx, nz, r, car.position.y) && !topa(car.position.x, car.position.z, r0, car.position.y);
        if (choque) { if (av > 1.6) { Son.golpe(); Son.metal(); J.golpe = .5; K.golpe = 1; } K.v *= -.22; if (Math.abs(K.v) < .25) K.v = 0; }
        else { let roz = 0; for (const e of [-1, 1]) { const ex = nx + Math.cos(r) * e * EJ, ez = nz - Math.sin(r) * e * EJ, q = fuera(ex, ez); if (!q) continue; const m = q.e + (q.k === 'cancela' ? .3 : .62); if (m > 0) { const dx = q.x - ex, dz = q.z - ez, l = Math.hypot(dx, dz) || 1, k = Math.min(m, 1.5 + av * dt * 2); nx += dx / l * k * .5; nz += dz / l * k * .5; roz = Math.max(roz, m); const lado = (dx * Math.sin(r) + dz * Math.cos(r)) * (e < 0 ? 1 : -1) * Math.sign(K.v); V.desvia = lado; } }
          let r2 = r; if (roz > .004) { K.v *= Math.exp(-dt * 1.7); r2 = r + lim(V.desvia, -1, 1) * dt * .9 * Math.min(1, av / 3); J.golpe = Math.max(J.golpe || 0, .12 * Math.min(1, av / 5)); if (av > 2 && (avisoL -= dt) < 0) { avisoL = .55 + Math.random() * .5; Son.hojas(); } }
          car.position.x = nx; car.position.z = nz; car.rotation.y = r2; J.yaw += r2 - r0; }
      }
      dv = (K.v - v0) / Math.max(dt, .001); asienta(dt); des += K.v * dt; for (const [i, q] of K.ruedas.entries()) { q.w.rotation.z = des / .3; if (i < 2) q.e.rotation.y = K.gi; }
      const kmh = av * 3.6 * 1.6, M = [0, 9, 20, 34, 99]; let m = K.v < -.1 ? -1 : 0; if (m >= 0) while (kmh > M[m + 1]) m++; if (m !== K.mar && av > .5) { if (m > 0 && K.mar >= 0) Son.clic(); K.mar = m; K.mete = .5; } K.rpm = av < .1 ? K.gas : lim(.18 + .75 * (m < 0 ? av / 3.4 : (kmh - M[m]) / (Math.min(48, M[m + 1]) - M[m])) + K.gas * .12, 0, 1); K.kmh = kmh;
      const firme = C.via(car.position.x, car.position.z).k, tierra = /pista|bajada|cancela/.test(firme) || C.enFinca(car.position.x, car.position.z, 0); Son.rueda(Math.min(1, av / 9), tierra); if (tierra && av > 2.5) J.golpe = Math.max(J.golpe || 0, .05 + .05 * Math.random() * av / 9);
      J.x = car.position.x; J.z = car.position.z; J.y = car.position.y; J.bob = 0; K.lista(); K.col.y0 = car.position.y - .3; K.col.y1 = car.position.y + 1.4;
      if (av > 3 && !visto.conduce && !g.dl()) { visto.conduce = 1; if (noche()) pienso('Si me ha oído el motor, ya sabe por dónde voy.'); }
    };
    // al bajarse se queda como está: sin inercia, con la rueda girada
    V.para = () => { K.v = 0; K.gas = 0; K.pisa = false; Son.rueda(0); K.lista(); };
    V.casa = () => { car.position.set(2.9, 0, 14.35); car.rotation.set(0, 0, 0); K.v = K.gi = 0; K.on = false; K.lista(); K.col.y0 = 0; K.col.y1 = 1.4; };

    // ---------- la barca ----------
    const b = X.barca, A0 = [b.position.x, b.position.z, b.rotation.y], B = V.barca = { v: 0, w: 0, lat: 0, f: 0, on: false, en: 'muelle' }, HOJA = [0, 0]; let te = 0, chap = 0;
    // sitios donde se puede atracar: el muelle, y la escalerilla del paseo si el pueblo está abierto
    const PUEBLO = X.escala, SITIOS = [{ k: 'muelle', x: A0[0], z: A0[1], r: A0[2], a: () => X.muelle, si: () => true }, { k: 'pueblo', x: PUEBLO.x, z: PUEBLO.z, r: PUEBLO.r, a: () => PUEBLO.a, si: () => C.pasoPuente() }];
    const cerca = () => SITIOS.find(s => s.si() && Math.hypot(b.position.x - s.x, b.position.z - s.z) < 4.6);
    const hondo = (x, z) => C.campoY(x, z) < X.yAgua - .32, PIL = C.pilares || [];
    const cabe = (x, z, r) => { const s = Math.sin(r), c = Math.cos(r); for (const l of [-2.1, 0, 2.2]) { const px = x + s * l, pz = z + c * l; if (!hondo(px, pz)) return false; const vv = W(px, pz), o = U(px, pz) - RIO(vv); if (vv < -128 || vv > 92 || o > 24.7) return false; if (o < -12.6 && vv > -34 && vv < -29.7) return false; for (const p of PIL) if (Math.abs(U(px, pz) - p) < 1.7 && Math.abs(vv + 56) < 3.3) return false; for (const m of X.barcas || []) if (Math.hypot(m[0] - px, m[1] - pz) < 1.7) return false; } return true; };
    V.subir = () => { if (J.buzo) C.buceo.salir(); J.barca = true; B.on = true; B.v = B.w = 0; J.agach = false; J.ojos = 1.1; J.yaw = b.rotation.y + Math.PI; J.pit = -.06; J.x = b.position.x; J.z = b.position.z; J.y = b.position.y; Son.madera(); Son.remo(.6); X.faroB.visible = C.momento !== 'alba'; document.body.classList.add('barca'); if (!visto.barca) { visto.barca = 1; pienso(noche() ? 'Es del abuelo de alguien. Que no me oiga remar.' : 'Hacía años que no cogía unos remos.'); } };
    V.bajar = () => { const s = cerca(); if (!s) return; b.position.x = s.x; b.position.z = s.z; b.rotation.y = s.r; const [x, y, z] = s.a(); V.suelta(); J.x = x; J.z = z; J.y = C.alto(x, z, y + .2); };
    V.suelta = () => { J.barca = false; B.on = false; B.v = B.w = 0; J.ojos = 1.62; document.body.classList.remove('barca'); Son.madera(); };
    V.casaB = () => { b.position.x = A0[0]; b.position.z = A0[1]; b.rotation.y = A0[2]; };
    V.OP = [{ txt: 'Amarrar y bajar', f: () => V.bajar(), si: () => !!cerca() && B.v < 1.2 }, { txt: 'Tirarse al agua', f: () => { V.suelta(); C.buceo.entrar(b.position.x + Math.cos(b.rotation.y) * 1.5, b.position.z - Math.sin(b.rotation.y) * 1.5); }, si: () => B.v < 1.2 && C.buceo && C.buceo.hondo(b.position.x + Math.cos(b.rotation.y) * 1.5, b.position.z - Math.sin(b.rotation.y) * 1.5) }];
    // dos remos: juntos avanzan, a destiempo giran. Solo empujan mientras la pala está dentro del agua
    const remar = dt => { const [f, s] = J.libre ? ejes() : [0, 0], es = Math.max(Math.abs(f), Math.abs(s) * .8), dir = f < -.05 ? -1 : 1; if (es > .05) B.f += dt * 2.9 * (.55 + .45 * es) * dir; else { const q = Math.PI * .5, d = Math.atan2(Math.sin(q - B.f), Math.cos(q - B.f)); B.f += d * Math.min(1, dt * 2); }
      const dentro = Math.max(0, -Math.sin(B.f)); if (dentro > .1 && chap <= .1 && es > .05) Son.remo(.5 + .5 * es); if (dentro < .1 && chap >= .1 && es > .05) Son.gotea(); chap = dentro; B.v += f * dentro * 2.6 * dt; B.w += s * dentro * 1.25 * dt * (f < -.05 ? 1 : 1);
      B.v *= Math.exp(-dt * .42); B.w *= Math.exp(-dt * .95); B.v = lim(B.v, -1.5, 2.9); J.golpe = 0;
      const r = b.rotation.y + B.w * dt, x = b.position.x + Math.sin(r) * B.v * dt, z = b.position.z + Math.cos(r) * B.v * dt; if (cabe(x, z, r)) { b.position.x = x; b.position.z = z; b.rotation.y = r; J.yaw += B.w * dt; } else if (cabe(b.position.x, b.position.z, r)) { b.rotation.y = r; J.yaw += B.w * dt; if (Math.abs(B.v) > .7) Son.madera(); B.v *= -.3; } else { // varada: se deja salir hacia el centro del río
        const vv = W(b.position.x, b.position.z), u = RIO(vv), cx = aX(u, vv) - b.position.x, cz = aZ(u, vv) - b.position.z, l = Math.hypot(cx, cz) || 1; b.position.x += cx / l * dt * .7; b.position.z += cz / l * dt * .7; B.v *= .9; B.w *= .9; }
      J.x = b.position.x; J.z = b.position.z; J.y = b.position.y; J.bob = 0; };
    V.remar = remar;
    // de noche, río adentro, algo toca el casco; y al que rema o conduce lo esperan
    let solo = 0, rod = 0; const miedos = dt => { if (!g.miedo()) return; if (B.on && !V.susto && Math.hypot(b.position.x - A0[0], b.position.z - A0[1]) > 14 && (solo += dt) > 7) { V.susto = 1; Son.golpe(); Son.burbujas(); J.golpe = 1; B.w += .5; B.v *= .2; espera(1.4).then(() => { if (B.on) pienso('Eso no ha sido una piedra.'); return espera(5); }).then(() => { if (B.on) g.orilla(X.muelle); }); }
      if (J.coche && K.v > 3.5 && !V.susto2 && !C.enFinca(J.x, J.z, 0) && (rod += dt) > 9 && !g.dl()) { if (g.aparece(12, .75)) { V.susto2 = 1; K.on = false; K.v *= .3; Son.golpe(); espera(2.2).then(() => { if (J.coche && !g.dl()) pienso('Se ha calado. Venga. Venga, arranca.'); }); } else rod = 6; } };
    // cabeceo con el agua y los remos a su sitio; vale también amarrada
    V.paso = (dt, tm) => { miedos(dt); { const w = W(J.x, J.z), d = Math.abs(U(J.x, J.z) - RIO(w)) - 24; Son.rio(C.dentro(J.x, J.z, J.y) ? 0 : Math.max(0, 1 - Math.max(0, d) / 45) ** 1.6); } if (Math.hypot(J.x - b.position.x, J.z - b.position.z) < 90) { b.position.y = X.yAgua + .1 + Math.sin(tm * .9) * .022 + Math.sin(tm * 1.7 + 1) * .012; b.rotation.z = Math.sin(tm * .75) * .02 + B.w * .05; b.rotation.x = Math.sin(tm * .62 + 2) * .014 - (B.on ? B.v * .008 : 0);
        for (const q of X.remos) { const on = B.on ? 1 : 0, fase = B.f, sube = on ? .1 + .17 * Math.sin(fase) : .13, bar = on ? .5 * Math.cos(fase) : 1.25; q.r.rotation.y += (q.l * bar * (on ? 1 : -1) - q.r.rotation.y) * Math.min(1, dt * 9); q.p.rotation.z += (q.l * (sube - .16) - q.p.rotation.z) * Math.min(1, dt * 9); q.p.rotation.x = on ? .5 * Math.cos(fase * .5) ** 2 : 0; }
        if (X.faroB.visible) { b.updateMatrixWorld(); X.faroB.getWorldPosition(v); X.luzB.x = v.x; X.luzB.y = v.y + .1; X.luzB.z = v.z; } if (!B.on) X.faroB.visible = false; } };
    cosa(0, 0, 0, 'Subir a la barca', () => { if (!g.navega()) { pienso('Ahora no. En el agua no tengo dónde esconderme.'); return; } V.subir(); }, () => !J.barca && !J.coche && !J.asiento, 3).pos = p => p.set(b.position.x, b.position.y + .55, b.position.z);
    return V;
  }
};
