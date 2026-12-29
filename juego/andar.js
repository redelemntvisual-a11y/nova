// El cuerpo al andar: arranca y frena con peso, rodea esquinas y troncos en vez de clavarse, salta, cae, sube a lo que le llega
// a la rodilla y entra en el agua por su pie. Y la vida y el aguante, que bajan con caídas, frío y carreras y suben al comer y beber.
const Andar = {
  crear(g) {
    const { J, C, tec, choca, pisa, son, dl, visto, pienso, tac } = g, lim = (v, a, b) => Math.max(a, Math.min(b, v)), YA = C.caminos.yAgua;
    const A = { vx: 0, vz: 0, vy: 0, aire: false, dip: 0, corre: 0, fondo: 0, y0: 0 }; let lado = 1, atasco = 0, salta = 0; J.fase = 0; J.vida = 1; J.aguante = 1;
    const paseando = () => !J.coche && !J.barca && !J.buzo && !J.asiento && !J.vista;

    // ---------- en qué se apoya ----------
    // el suelo, o la tapa de lo que quede a la altura de la rodilla: así se puede saltar encima de una mesa y bajar de ella
    A.apoyo = (x, z, y) => { let s = C.alto(x, z, y); if (C.interior) return s; for (const c of C.cols) if (c.on && c.y1 > s + .05 && c.y1 <= y + .36 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && c.x1 - c.x0 > .24 && c.z1 - c.z0 > .24) s = c.y1; return s; };

    // ---------- dar un paso ----------
    // prueba de frente y, si algo estorba, abriéndose poco a poco a un lado o a otro
    const AB = [0, .3, .6, .9, 1.2, 1.42]; const da = (dx, dz) => { const l = Math.hypot(dx, dz); if (l < 1e-5) return 0; const a0 = Math.atan2(dz, dx); for (const a of AB) for (const s of a ? [lado, -lado] : [1]) { const k = l * Math.cos(a), x = J.x + Math.cos(a0 + a * s) * k, z = J.z + Math.sin(a0 + a * s) * k; if (choca(x, z, J.y)) continue; if (a) lado = s; J.x = x; J.z = z; return k; }
      if (!choca(J.x + dx, J.z, J.y)) { J.x += dx; return Math.abs(dx); } if (!choca(J.x, J.z + dz, J.y)) { J.z += dz; return Math.abs(dz); } return 0; };
    // si por lo que sea ha acabado dentro de algo, sale por el hueco más cercano
    const libera = dt => { if (!choca(J.x, J.z, J.y)) { atasco = 0; return; } if ((atasco += dt) < .25) return; for (let r = .15; r < 3; r += .15) for (let i = 0; i < 16; i++) { const a = J.yaw + i * .3927, x = J.x - Math.sin(a) * r, z = J.z - Math.cos(a) * r; if (choca(x, z, J.y)) continue; g.saltar(x, z); atasco = 0; return; } J.y += .3; };

    A.mover = dt => {
      const p = g.palo(); let f = (tec.KeyW || tec.ArrowUp ? 1 : 0) - (tec.KeyS || tec.ArrowDown ? 1 : 0) - p[1], s = (tec.KeyD || tec.ArrowRight ? 1 : 0) - (tec.KeyA || tec.ArrowLeft ? 1 : 0) + p[0]; let l = Math.hypot(f, s);
      if (J.asiento && l > .5 && J.libre && g.reloj() > J.asiento.t) { g.levantar(); return; } if (l < .08 || !J.libre || J.asiento) f = s = l = 0; if (l > 1) { f /= l; s /= l; l = 1; }
      if (J.asiento) { A.vx = A.vz = 0; J.bob *= .9; return; }
      // con el dedo se corre dejando la palanca a tope un momento
      A.tope = tac && l > .97 && f > .5 ? (A.tope || 0) + dt : 0; const caza = g.caza(), quiere = (tec.ShiftLeft || tec.ShiftRight || A.tope > (caza ? 0 : 1.1)) && l > .5 && !J.agach && !J.nada, corre = quiere && (J.aguante > .04 || caza || A.corre && J.aguante > 0);
      J.aguante = lim(J.aguante + dt * (corre && !caza ? -.055 : l ? .07 : .14), 0, 1); if (J.aguante < .05 && !A.jadeo) { A.jadeo = 1; son.respira(.8); if (!visto.aguante && !dl() && J.explora) { visto.aguante = 1; pienso('Ya no estoy para carreras. Beber algo me vendría bien.'); } } if (J.aguante > .4) A.jadeo = 0; A.corre = corre;
      const agua = J.nada || C.interior ? 0 : Math.max(0, Math.min(1.2, YA - J.y)) * (C.agua(J.x, J.z) > 0 ? 1 : 0); A.agua = agua;
      let v = (J.freno ?? 1) * (J.nada ? 1.15 : J.agach ? 1.05 : corre ? 3.5 : 2) * (1 - .5 * agua) * (f < 0 && !s ? .8 : 1) * (J.vida < .25 ? .8 : 1); const sy = Math.sin(J.yaw), cy = Math.cos(J.yaw), ux = -sy * f + cy * s, uz = -cy * f - sy * s;
      // las cuestas pesan: hacia arriba se va más despacio
      if (l && !A.aire && !J.nada) { const e = .6, d = A.apoyo(J.x + ux * e, J.z + uz * e, J.y + .5) - J.y; if (Math.abs(d) < .9) v /= 1 + Math.max(0, d / e) * .8; }
      const k = 1 - Math.exp(-dt * (A.aire ? 1.2 : l ? 9 : 12)); A.vx += (ux * v - A.vx) * k; A.vz += (uz * v - A.vz) * k; if (!l && Math.hypot(A.vx, A.vz) < .05) A.vx = A.vz = 0;
      let d = 0; const vv = Math.hypot(A.vx, A.vz); if (vv) { const n = Math.ceil(vv * dt / .12); for (let i = 0; i < n; i++) d += da(A.vx * dt / n, A.vz * dt / n); if (d < vv * dt * .3) { A.vx *= .6; A.vz *= .6; } }
      if (l || vv) libera(dt);
      // el paso: la zancada se alarga al correr y cada pie suena cuando toca el suelo
      const andando = l && d > dt * .25 && !A.aire; J.bob += ((andando ? 1 : 0) - J.bob) * (1 - Math.exp(-dt * (andando ? 7 : 9))); if (A.aire) return; const zan = J.agach ? .6 : corre ? 1.12 : .78, n0 = Math.floor(J.fase / Math.PI); J.fase += d / zan * Math.PI; J.corre = (J.corre || 0) + ((corre ? 1 : 0) - (J.corre || 0)) * (1 - Math.exp(-dt * 6));
      if (Math.floor(J.fase / Math.PI) !== n0) { if (J.nada || agua > .45) son.brazada(); else { son.suelo = agua > .02 ? 'hierba' : pisa(); if (agua > .02) son.gotea(); son.paso(J.agach ? .4 : corre ? 1.35 : 1); if (C.enEscalera(J.x, J.z) && Math.random() < .3 || J.y > 2 && C.enFinca(J.x, J.z, 0) && Math.random() < .05) son.crujido(); } }
    };

    // ---------- saltar ----------
    A.saltar = () => { if (!paseando() || !J.libre || A.aire) return false; if (J.nada) return A.sal(); if (J.agach) { g.agachar(false); return true; } if (A.agua > .7) return false; A.aire = true; A.vy = 3.35; A.y0 = J.y; const v = Math.hypot(A.vx, A.vz); if (v > .5) { A.vx *= 1.12; A.vz *= 1.12; } son.toca('tela*2', { v: .3 }); return true; };
    // de la piscina se sale a pulso por el borde que tengas más cerca
    A.sal = () => { const q = C.terreno.PI0, l = [[J.x - q.x0, q.x0 - .45, J.z], [q.x1 - J.x, q.x1 + .45, J.z], [J.z - q.z0, J.x, q.z0 - .45], [q.z1 - J.z, J.x, q.z1 + .45]].sort((a, b) => a[0] - b[0]); for (const [d, x, z] of l) if (d < 1.1 && !choca(x, z, C.terreno.G)) { son.brazada(); J.nada = false; const y = J.y; g.saltar(x, z); J.y = C.terreno.G; g.alza(y - J.y); return true; } return false; };

    // ---------- arriba y abajo ----------
    A.vertical = dt => {
      A.dip *= Math.exp(-dt * 7); if (!paseando()) { A.aire = false; A.vy = 0; if (!J.coche && !J.barca && !J.buzo) J.y += (C.alto(J.x, J.z, J.y) - J.y) * (1 - Math.exp(-dt * 16)); return; }
      if (J.nada || C.vaso(J.x, J.z) && J.y < 1 && J.y > -1.7 && C.alto(J.x, J.z, J.y) < -.3) { A.aire = false; A.vy = 0; J.y += (C.alto(J.x, J.z, J.y) - J.y) * (1 - Math.exp(-dt * 5)); return; }
      const s = A.apoyo(J.x, J.z, J.y + (A.aire ? 0 : .1));
      if (!A.aire) { if (s < J.y - .6) { A.aire = true; A.vy = 0; A.y0 = J.y; } else { J.y += (s - J.y) * (1 - Math.exp(-dt * (s > J.y ? 17 : 20))); if (Math.abs(s - J.y) > .4) J.y = s + Math.sign(J.y - s) * .4; } }
      if (A.aire) { A.vy -= 10.4 * dt; J.y += A.vy * dt; if (A.vy < 0 && J.y <= s) { const v = -A.vy; J.y = s; A.aire = false; A.vy = 0; A.dip = Math.min(.34, v * .032); son.suelo = pisa(); son.paso(Math.min(2.2, .7 + v * .16)); if (v > 7.5) { son.golpe(); A.duele(lim((v - 7.5) / 9, .05, 1), 'Ay. La rodilla.'); } } }
      // cuando el agua llega al pecho, se nada
      if (!C.interior && C.agua(J.x, J.z) > 1.14 && J.y < YA - 1.08) { const v = A.aire ? -A.vy : 0; A.aire = false; A.vy = 0; A.vx = A.vz = 0; g.alAgua(v); }
    };

    // ---------- vida ----------
    let frio = 0, quieto = 9; A.duele = (k, t) => { J.vida = lim(J.vida - k, 0, 1); quieto = 0; J.golpeV = 1; if (t && !dl()) pienso(t); if (J.vida <= 0) g.cae(); };
    A.cura = (vida, agua) => { J.vida = lim(J.vida + vida, 0, 1); J.aguante = lim(J.aguante + agua, 0, 1); };
    A.paso = dt => { quieto += dt; if (J.buzo) { J.aguante = lim(J.aguante - dt * .012, 0, 1); frio += dt; if (frio > 75) { J.vida = lim(J.vida - dt * .008, .12, 1); if (!visto.frio && !dl()) { visto.frio = 1; pienso('No siento los dedos. Tengo que salir del agua.'); } } } else frio = Math.max(0, frio - dt * 3); if (quieto > 25 && J.vida < .4 && J.vida > 0) J.vida = Math.min(.4, J.vida + dt * .004); };
    A.quieto = () => { A.vx = A.vz = A.vy = 0; A.aire = false; };
    return A;
  }
};
