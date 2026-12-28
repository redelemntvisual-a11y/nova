// Lo que da miedo entre escena y escena: el hombre asomado detrás de un árbol y las cosas que la casa hace sola.
// Nunca pisa el guion: si la historia necesita al hombre, o hay un diálogo, esto se aparta.
const Miedo = {
  crear(g) { // g: lo que presta juego.js
    const { J, C, cam, H, suena, tapado, rayo, foco3, sinFoco } = g, P = C.P1, al = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.random() * l.length | 0], v = new THREE.Vector3(), dir = new THREE.Vector3();
    const fuera = () => !C.dentro(J.x, J.z, J.y), arriba = () => J.y > 2, abajo = () => J.y < 1 && !fuera(), en = (x0, x1, z0, z1) => J.x > x0 && J.x < x1 && J.z > z0 && J.z < z1;
    const angulo = (x, z) => { const a = Math.atan2(-(x - cam.position.x), -(z - cam.position.z)) - J.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); };

    // ---------- el hombre entre los árboles ----------
    const A = { on: false, prox: 6, veces: 0, visto: 0, t: 0, p: null };
    const soltar = (ruido = true) => { if (!A.on) return; A.on = false; if (A.luz) g.luego(.5, () => { if (A.luz) { A.luz = false; if (J.tieneLin) J.lin = true; } }); const f = C.fig.position; if (ruido) suena(f.x, 1, f.z, () => Math.random() < .6 ? Son.rama() : Son.hojas()); g.ocultar(); sinFoco(); A.prox = al(8, 19) + A.veces; };
    // andar() hace ceder a cualquier susto en marcha; este sigue siendo el nuestro
    const corredor = (a, b, v) => { const p = g.andar(a, b, v); A.on = A.corre = true; return p; };
    // no se desvanece: se mete detrás del tronco o echa a correr
    const escabulle = () => { if (!A.on || A.corre || !A.tronco) return soltar(); const f = C.fig.position, [x, z] = A.tronco, e = cam.position, d = Math.hypot(x - e.x, z - e.z) || 1; A.corre = true; suena(f.x, 1, f.z, () => { Son.rama(); Son.hojas(); }); corredor([f.x, f.y, f.z], [x + (x - e.x) / d * .5, f.y, z + (z - e.z) / d * .5], 5.5).then(() => { A.corre = false; if (A.on) soltar(false); }); };
    const piso = (x, z) => C.enFinca(x, z, 0) ? -.12 : C.suelo(x, z);
    // el guion le ha pedido que aparezca en otro sitio: se olvida del árbol sin tocar nada
    const ceder = () => { if (A.on) { sinFoco(); if (A.luz) { J.lin = true; A.luz = false; } } A.on = A.corre = false; A.prox = 25; };
    // ¿se le ve de verdad ahí? ni copas, ni matas, ni otros troncos entre los ojos y su cabeza
    const lim = (n, a, b) => Math.max(a, Math.min(b, n)), limpio = (px, pz) => { const e = cam.position; for (const y of [1.62, 1.15]) { const dx = px - e.x, dy = y - e.y, dz = pz - e.z, L2 = dx * dx + dy * dy + dz * dz; for (const f of C.follaje) { const rr = f.r * 1.02, ry = f.ry * 1.05, k = rr / ry, ay = dy * k, a = dx * dx + ay * ay + dz * dz; let t = ((f.x - e.x) * dx + (f.y - e.y) * k * ay + (f.z - e.z) * dz) / a; t = lim(t, 0, 1); if (Math.hypot(e.x + dx * t - f.x, (e.y + dy * t - f.y) * k, e.z + dz * t - f.z) < rr) return false; }
      for (const [x, z] of C.arboles) { const t = lim(((x - e.x) * dx + (z - e.z) * dz) / L2, 0, 1); if (t < 1 && Math.hypot(e.x + dx * t - x, e.z + dz * t - z) < .24) return false; } v.set(e.x + dx * .96, e.y + dy * .96, e.z + dz * .96); if (tapado(v)) return false; } return true; };
    const sitios = lejos => { const e = cam.position, r = []; for (const [x, z] of C.arboles) { const d = Math.hypot(x - e.x, z - e.z); if (d < (lejos ? 7 : 5.5) || d > (lejos ? 17 : 11.5)) continue; const w = Math.abs(angulo(x, z)); if (w > .95 || w < .06) continue; const ux = (x - e.x) / d, uz = (z - e.z) / d; for (const l of [-.5, .5, -.72, .72]) { const px = x + ux * .15 - uz * l, pz = z + uz * .15 + ux * l; if (limpio(px, pz)) { r.push([x, z, d, px, pz, Math.sign(l)]); break; } } } return r; };
    const asomar = s => {
      const [x, z, d, px, pz, l] = s, e = cam.position, ux = (x - e.x) / d, uz = (z - e.z) / d; const y = piso(px, pz); A.tronco = [x, z]; H.pose = null; g.ver(px, y, pz, Math.atan2(e.x - px, e.z - pz)); A.on = true; A.t = 0; A.visto = 0; A.p = [px, pz];
      foco3(px - ux * 1.5 - uz * l, y + 2.4, pz - uz * 1.5 + ux * l, 1.6, 0x9cc4e6, 4); suena(px, .6, pz, () => Son.rama());
    };
    const cruzar = (a, b) => { H.pose = null; suena(a[0], .6, a[1], () => Son.hojas()); const p = corredor([a[0], piso(a[0], a[1]), a[1]], [b[0], piso(b[0], b[1]), b[1]], 7); A.tronco = null; for (let i = 0; i < 5; i++) g.luego(i * .2, () => suena(a[0] + (b[0] - a[0]) * i / 5, .3, a[1] + (b[1] - a[1]) * i / 5, () => { const s = Son.suelo; Son.suelo = 'hierba'; Son.paso(1.5); Son.suelo = s; })); A.on = true; A.t = 0; A.visto = 0; A.corre = true; p.then(() => { A.corre = false; if (A.on) soltar(); }); };
    // pasa corriendo pegado al cristal, o ya estaba ahí mirando y sale disparado cuando lo ves
    const ventanazo = () => { const l = C.ventanas.filter(q => q.y < 2.5 && Math.hypot(q.x - J.x, q.z - J.z) < 6 && Math.abs(angulo(q.x, q.z)) < .75); if (!l.length) return false; const q = uno(l), o = [q.x - q.nx * 1.15, q.z - q.nz * 1.15], t = [-q.nz, q.nx], k = Math.random() < .5 ? 1 : -1, L = 3.4, a = [o[0] + t[0] * k * L, -.1, o[1] + t[1] * k * L], b = [o[0] - t[0] * k * L, -.1, o[1] - t[1] * k * L], fin = () => { A.corre = false; if (A.on) soltar(false); }; H.pose = null; A.t = A.visto = 0; A.golpe = A.aviso = true; A.tronco = null; A.veces++;
      const huella = (p, n) => { for (let i = 0; i < n; i++) g.luego(i * .19, () => suena(p[0] + (b[0] - p[0]) * i / n, .2, p[2] + (b[2] - p[2]) * i / n, () => Son.paso(2.2))); }; foco3(o[0] - q.nx * .9, 2.3, o[1] - q.nz * .9, 1.5, 0x9cc4e6, 5);
      if (Math.random() < .5) { corredor(a, b, 7).then(fin); A.on = A.corre = true; huella(a, 5); g.luego(.3, () => { rayo(.9); Son.susto('leve'); }); } else { const c = [o[0] + q.nx * .35, -.1, o[1] + q.nz * .35]; g.ver(c[0], c[1], c[2], Math.atan2(cam.position.x - c[0], cam.position.z - c[2])); A.on = A.corre = true; suena(c[0], 1.4, c[2], () => Son.cristal()); g.luego(.55, () => { rayo(1, false); Son.susto('ventana'); }); g.luego(1.15, () => { if (A.on) { corredor(c, b, 7).then(fin); huella(c, 3); } }); } return true; };
    // la linterna falla y, cuando vuelve, lo tienes delante. Un parpadeo más y ya no
    const delante = () => { const p = g.delante(3, 4.6, .16); if (!p) return false; const f = [cam.position.x - p[0], cam.position.z - p[2]], d = Math.hypot(...f); A.on = A.corre = true; A.t = 0; A.golpe = A.aviso = true; A.tronco = null; J.lin = false; Son.clic(); g.luego(.3, () => { if (!A.on) return; H.pose = null; g.ver(p[0], p[1], p[2], Math.atan2(f[0], f[1])); A.on = A.corre = true; foco3(p[0] + f[0] / d * .9, p[1] + 2.05, p[2] + f[1] / d * .9, 2.4, 0xbcd6ea, 4.5); J.lin = true; Son.susto('espejo'); }); g.luego(g.suave() ? 1.1 : .8, () => { if (!A.on) return; J.lin = false; A.corre = false; soltar(false); }); g.luego(1.5, () => { if (J.tieneLin && C.momento !== 'alba') J.lin = true; Son.latido(); }); return true; };
    // echa a correr hacia ti y desaparece con el relámpago a un paso
    const embiste = () => { const p = g.delante(9, 13, .3); if (!p) return false; const e = [J.x, J.z], d = Math.hypot(p[0] - e[0], p[2] - e[1]), q = [e[0] + (p[0] - e[0]) / d * 1.5, e[1] + (p[2] - e[1]) / d * 1.5]; for (let i = 1; i < 9; i++) if (g.choca(p[0] + (q[0] - p[0]) * i / 9, p[2] + (q[1] - p[2]) * i / 9, C.alto(p[0] + (q[0] - p[0]) * i / 9, p[2] + (q[1] - p[2]) * i / 9, J.y))) return false; H.pose = null; g.ver(p[0], p[1], p[2], Math.atan2(e[0] - p[0], e[1] - p[2])); A.on = A.corre = true; A.t = 0; A.golpe = A.aviso = true; A.tronco = null; foco3(p[0], p[1] + 2.3, p[2], 2, 0x9cc4e6, 5); rayo(.9, false); suena(p[0], p[1] + 1, p[2], () => Son.respira(2)); Son.subida(1.5);
      g.luego(.8, () => { if (!A.on) return; for (let i = 0; i < 7; i++) g.luego(i * .2, () => suena(C.fig.position.x, C.fig.position.y, C.fig.position.z, () => Son.paso(2.8))); corredor(p, [q[0], 0, q[1]], 7).then(() => { if (!A.on) return; Son.susto('nevera'); rayo(1); J.lin = false; A.corre = false; soltar(false); g.luego(1.3, () => { if (J.tieneLin && C.momento !== 'alba') J.lin = true; Son.respira(1.2); Son.latido(); }); }); }); return true; };
    const acecho = dt => {
      const et = g.etapa(), ok = et >= 1 && et < 4 && et !== 2.5 && et !== 3.5 && C.momento !== 'alba';
      if (A.on) {
        A.t += dt; const f = C.fig.position, d = Math.hypot(f.x - J.x, f.z - J.z), w = Math.abs(angulo(f.x, f.z)); if (!ok || g.ocupado() > 1) { soltar(false); return; }
        if (w < .32) A.visto += dt; if (A.corre) return; if (d < 4.6) { escabulle(); return; } if (A.t > 5 && !A.visto && !A.aviso) { A.aviso = true; suena(f.x, 1, f.z, () => Son.rama()); }
        if (A.visto > .28 && !A.golpe) { A.golpe = true; A.veces++; A.luz = J.lin; J.lin = false; rayo(1, false); // se va la linterna y es el relámpago quien lo recorta
          Son.susto(A.veces < 3 || Math.random() < .3 ? 'arbol' : 'leve'); }
        if (A.visto > .85 || A.t > 16) { escabulle(); if (A.luz) { A.luz = false; g.luego(.45, () => { if (J.tieneLin) J.lin = true; }); } if (A.veces === 1 && A.golpe && !A.dicho && !g.ocupado()) { A.dicho = true; g.luego(1.3, () => { if (!g.ocupado()) g.pienso('Había alguien detrás de ese árbol.'); }); } }
        return;
      }
      if (!ok || H.modo || g.ocupado()) return; if ((A.prox -= dt) > 0) return; A.prox = 1; const ventana = !fuera() && C.ventanas.some(q => Math.abs(q.y - J.y - 1.5) < 1.4 && Math.hypot(q.x - J.x, q.z - J.z) < 3.4 && Math.abs(angulo(q.x, q.z)) < .6); if (!fuera() && !ventana) return;
      const s = sitios(ventana || J.y > 2); if (ventana && J.y < 1 && Math.random() < .55) { ventanazo(); return; } if (!s.length) return; A.golpe = A.aviso = false; if (s.length > 1 && Math.random() < .3) { const a = uno(s), b = s.filter(q => q !== a && Math.hypot(q[0] - a[0], q[1] - a[1]) < 8)[0]; if (b) return cruzar(a, b); } asomar(uno(s));
    };

    // ---------- la casa ----------
    const pasos = (x, y, z, dx, dz, n, k = 1.9) => { for (let i = 0; i < n; i++) g.luego(i * al(.5, .62), () => suena(x + dx * i, y, z + dz * i, () => { Son.paso(k); if (Math.random() < .35) Son.crujido(); })); };
    const puerta = f => { const l = []; for (const id in C.puertas) { const p = C.puertas[id]; if (p.corre || ['entrada', 'jardin', 'cochera', 'garaje', 'cocina', 'balcon'].includes(id) || Math.abs(p.y0 - J.y) > 1 || id === 'dorm' && g.etapa() < 3) continue; const d = Math.hypot(p.x - J.x, p.z - J.z); if (d > 2 && d < 8 && f(p)) l.push(p); } return l.length ? uno(l) : null; };
    const COSAS = {
      pasosArriba: { si: () => abajo() && J.z < 11.5, f: () => { const z = al(-1, 9); pasos(5.6, P + .1, z, 0, .62, 5); } },
      pasosAbajo: { si: arriba, f: () => pasos(5.5, 0, al(3, 6), 0, .62, 5) },
      escalera: { si: () => !fuera() && !C.enEscalera(J.x, J.z), f: () => { for (let i = 0; i < 4; i++) g.luego(i * .7, () => suena(8 + i * .4, .4 + i * .25, 8.5, () => Son.paso(1.8))); } },
      chirria: { si: () => !fuera() && puerta(p => !p.obj), f: () => { const p = puerta(q => !q.obj); if (!p) return; suena(p.x, p.y, p.z, () => Son.chirrido()); p.lento = .8; p.obj = p.giro * .55; g.luego(5, () => { p.lento = 0; }); } },
      delante: { si: () => J.lin && Math.random() < .55, f: () => delante() }, embiste: { si: () => J.lin && !g.suave() && Math.random() < .4, f: () => embiste() },
      ventana: { si: () => abajo() && C.ventanas.some(q => q.y < 2.5 && Math.hypot(q.x - J.x, q.z - J.z) < 5 && Math.abs(angulo(q.x, q.z)) < .7), f: () => ventanazo() },
      corre: { si: () => !fuera(), f: () => { const s = arriba() ? 0 : P + .1, z = al(-2, 3); for (let i = 0; i < 9; i++) g.luego(i * .17, () => suena(5.7, s, z + i * .95, () => Son.paso(2.6))); g.luego(1.7, () => suena(5.7, s, z + 9, () => Son.golpe())); } },
      portazo: { si: () => !fuera() && puerta(p => p.obj), f: () => { const p = puerta(q => q.obj); if (!p) return; p.obj = 0; g.luego(.28, () => suena(p.x, p.y, p.z, () => Son.portazo())); } },
      caldera: { si: () => abajo() && J.z > 5, f: () => suena(9.8, 1, 15.2, () => Son.caldera()) },
      hacha: { si: () => abajo() && J.z > 11.5, f: () => { suena(2.6, .8, 14.3, () => Son.metal()); g.luego(.9, () => suena(J.x - 1.5 * Math.sin(J.yaw + Math.PI), 1, J.z - 1.5 * Math.cos(J.yaw + Math.PI), () => Son.respira(1.2))); } },
      saco: { si: () => arriba() && J.z < 9, f: () => { C.sacoV = 1.9; suena(3.75, P + 1.2, .9, () => Son.saco()); } },
      bombo: { si: () => arriba() && J.z < 13 && !en(0, 4.5, 2, 5.8), f: () => { suena(2.8, P + .6, 4.4, () => Son.bombo()); } },
      balon: { si: () => arriba() && J.z < 12, f: () => suena(8.6, P + .2, 4.6, () => Son.rueda()) },
      grifo: { si: () => !fuera() && C.grifos.some(q => !q.on && Math.abs(q.p.y - J.y - 1) < 1.6 && Math.hypot(q.p.x - J.x, q.p.z - J.z) < 8), f: () => { const q = uno(C.grifos.filter(o => !o.on && Math.abs(o.p.y - J.y - 1) < 1.6 && Math.hypot(o.p.x - J.x, o.p.z - J.z) < 8)); q.on = q.g.visible = true; suena(q.p.x, q.p.y, q.p.z, () => Son.clic()); } },
      cristal: { si: () => !fuera() && C.ventanas.some(q => Math.abs(q.y - J.y - 1.5) < 1.4 && Math.hypot(q.x - J.x, q.z - J.z) < 6), f: () => { const q = uno(C.ventanas.filter(o => Math.abs(o.y - J.y - 1.5) < 1.4 && Math.hypot(o.x - J.x, o.z - J.z) < 6)); suena(q.x, q.y, q.z, () => Son.cristal()); } },
      nuca: { si: () => J.lin && Math.random() < .5, f: () => suena(J.x + Math.sin(J.yaw) * .8, J.y + 1.6, J.z + Math.cos(J.yaw) * .8, () => Son.susurro()) },
      linterna: { si: () => J.lin, f: () => { [0, .12, .2, .5, .58].forEach((t, i) => g.luego(t, () => { J.lin = i % 2 === 1; })); g.luego(.95, () => { J.lin = true; }); Son.clic(); } },
      relampago: { si: () => !fuera(), f: () => rayo(1) },
      cadena: { si: () => fuera() && J.y < 1 && Math.hypot(J.x + 4.75, J.z + 6.5) < 25, f: () => suena(-4.75, 1, -6.5, () => { Son.verja(); Son.cadena(); }) },
      aullido: { si: () => fuera(), f: () => suena(J.x + al(-30, 30), 2, J.z + 40, () => Son.aullido()) },
      ronda: { si: () => !!J.oculto && !fuera(), f: () => { const s = Math.sin(J.yaw), c = Math.cos(J.yaw), p = [-3.4, -2.5, -1.7, -1.2]; p.forEach((d, i) => g.luego(i * .85, () => suena(J.x + s * d - c * (2 - i * .6), J.y, J.z + c * d + s * (2 - i * .6), () => { Son.paso(2.1); if (i === 2) Son.crujido(); }))); g.luego(3.9, () => suena(J.x - s * 1.1, J.y + 1.6, J.z - c * 1.1, () => Son.respira(1.5))); g.luego(4.6, () => Son.latido()); [1.3, 2.2, 3.2, 4.2, 5.2].forEach((d, i) => g.luego(7 + i * .75, () => suena(J.x - s * 1.2 + c * d, J.y, J.z - c * 1.2 - s * d, () => Son.paso(2)))); } },
      siguen: { si: () => fuera() && J.y < 1, f: () => { sig = { n: 7, d: 0 }; } }
    };
    let prox = 16, sig = null; const ultimas = [];
    const casa = dt => {
      const et = g.etapa(); if (et < 2 || et >= 5.4 || et === 2.5 || C.momento === 'alba' || g.ocupado() || !J.lin && et === 2 && !J.oculto || A.on) return; if ((prox -= dt * (J.oculto ? 2.5 : 1)) > 0) return; prox = 2;
      const l = Object.keys(COSAS).filter(k => !ultimas.includes(k) && COSAS[k].si()); if (!l.length) return; const k = l.includes('ronda') ? 'ronda' : uno(l); ultimas.push(k); if (ultimas.length > 5) ultimas.shift(); api.ultima = k; COSAS[k].f(); prox = al(13, 27); if (Math.random() < .35) g.luego(1.6, () => Son.latido());
    };
    // pisadas en la hierba detrás de ti: van a tu paso y dan una de más cuando te paras
    let mx = J.x, mz = J.z, quieto = 0; const seguir = dt => { if (!sig) { mx = J.x; mz = J.z; return; } if (!fuera()) { sig = null; return; } const d = Math.hypot(J.x - mx, J.z - mz); mx = J.x; mz = J.z; const paso = () => { sig.n--; suena(J.x + Math.sin(J.yaw) * 2.4, J.y, J.z + Math.cos(J.yaw) * 2.4, () => { const s = Son.suelo; Son.suelo = 'hierba'; Son.paso(1.45); Son.suelo = s; }); }; if (d > .002) { quieto = 0; sig.d += d; if (sig.d > .8) { sig.d = 0; g.luego(.3, () => { if (sig) paso(); }); } } else if (sig.n < 7 && (quieto += dt) > .45) { paso(); g.luego(.5, () => suena(J.x + Math.sin(J.yaw) * 1.6, 1.5, J.z + Math.cos(J.yaw) * 1.6, () => Son.respira(1))); sig = null; } if (sig && sig.n <= 0) sig = null; };
    const api = { A, COSAS, ventanazo, delante, embiste, ceder, ultima: '', ya: k => { if (k) COSAS[k].f(); else prox = 0; }, yaArbol: () => { A.prox = 0; }, paso: dt => { acecho(dt); casa(dt); seguir(dt); } }; return api;
  }
};
