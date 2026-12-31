// DERIVA · Exploración: sin historia. Se zarpa de San Telmo, se navega el archipiélago, se fondea y se anda la isla y el templo al paso de uno.
// Coordenadas de travesía: la isla está en el origen; el barco tiene posición propia (px, pz) y las demás islas salen de la carta.
(() => {
  const D = window.DERIVA, J = D.jugador, O = D.objetos, UI = D.ui, A = D.audio, hip = Math.hypot, v3 = D.v3;
  const HORAS = ['amanecer', 'dia', 'tarde', 'ocaso', 'crepusculo', 'noche'], NOM = ['Amanece', 'Mediodía', 'Media tarde', 'Se pone el sol', 'Última luz', 'Noche cerrada'], PX = .207, RITMO = 5.6;
  const ISLAS = [['San Telmo', 240, 690, 1.15], ['Las Hermanas', 420, 810, .75], ['Punta Triste', 560, 560, .55], ['Isla de la Sal', 160, 400, .9], ['La Ciega', 830, 730, .6]];
  const L = D.libre = { on: false, ISLAS };

  const ambiente = () => { const n = D.mundo.nombre, h = L.h, no = h >= 4, ll = n !== 'templo' && (agOn || D.cielo.lluvia > .02) && A.quiere ? A.quiere.lluvia || 0 : 0; if (n === 'barco') A.ambiente({ mar: .5, viento: .16, crujido: .5, aves: no ? 0 : .3 }); else if (n === 'isla') A.ambiente({ orilla: .5, mar: .12, viento: .1, aves: no ? 0 : .9, grillos: no ? .5 : 0, selva: .3 }); else A.ambiente({ cueva: .6, cascada: .06 }); if (ll) A.nivel('lluvia', ll, 1); /* cambiar la hora no calla el chubasco */ };
  const hora = (h, s = 0) => { L.h = h; L.th = 0; { const W = D.mundos.barco, on = h === 3 || h === 4 ? 1 : h === 1 ? 0 : -1; if (on >= 0) W.enciende(on); } if (D.mundo.nombre !== 'templo') { D.cielo.pon(HORAS[h], s); D.anima(Math.max(.1, s), k => { D.mar.bio = D.mez(D.mar.bio, h === 5 ? (L.corona ? .8 : .35) : 0, k); }); ambiente(); } };
  // pasar el rato: se apaga la vista y vuelve a otra hora
  const espera = async h => { J.libre = false; await D.funde(0, 1.4); hora(h); await UI.cartel(NOM[h], '', 2); await D.funde(1, 1.8); J.libre = true; };
  L.espera = espera; L.sitio = () => { const l = hip(L.px, L.pz) || 1, k = Math.min(1, 210 / l); return [L.px * k, L.pz * k]; }; L.pregunta = async primera => { const r = await D.elige(primera, 'Hasta el amanecer', 'Hasta el atardecer', 'Hasta la noche'); if (r) await espera([0, 0, 3, 5][r]); return r; };
  const sentado = L.sentado = (x, z, yaw, t) => { J.libre = false; const a = [J.x, J.z, J.alto], y0 = J.yaw; let k = 0; D.modo = { t, sale() { D.modo = null; J.alto = 1.62; J.pon(a[0], a[1], J.yaw, D.mundo.alto(a[0], a[1], J.y)); J.libre = true; }, paso(dt) { if (k >= 1) return; k = Math.min(1, k + dt * .9); const s = D.suave(0, 1, k); J.x = D.mez(a[0], x, s); J.z = D.mez(a[1], z, s); J.y = D.mundo.alto(J.x, J.z, J.y); J.alto = D.mez(a[2], .92, s); J.yaw = y0 + D.difAng(y0, yaw) * s; } }; };

  // ---- cambios de sitio ----
  const alBarco = async (junto = true) => { J.libre = false; if (junto) { A.chapuzon(); await D.funde(0, 1.2); } vuelveCasco(); D.entra('barco'); O.guarda(); D.cielo.giro = (196 - 325) / 57.3; hora(L.h); A.pon('mar'); J.pon(...(junto ? [1.6, 1.6, -.4] : [-.5, 3.2, 0]), 0); if (junto) { D.objetivo('Leva el ancla, suelta trapo y pon rumbo a donde quieras'); await D.dormir(.8); await D.funde(1, 1.6); J.libre = true; } };
  const aLaIsla = async () => { J.libre = false; if (D.modo) D.modo.sale(); J.libre = false; D.B.anclaM = 1; A.chapuzon(); await D.funde(0, 1.3); const W = D.entra('isla'), o = W.o; O.guarda(); D.cielo.giro = 0; o.bote.visible = true; o.cBote.forEach(c => { c.on = true; }); o.fPlaya.G.visible = o.fPlaya.lena.visible = true; if (!D.baja) { const g = D.mundos.barco.g; L.casco = L.casco || g.parent; W.scene.add(g); g.position.set(26, 2.2, 205); g.rotation.set(0, 1.9, 0); g.pasoVelas(0, .4, 0); } hora(L.h); A.pon('isla'); J.pon(-21, 77.5, .25); await D.dormir(.8); D.objetivo('Anda por donde quieras. La montaña, la laguna, el templo. Hay fuegos donde sentarse'); if (!L.piso) { L.piso = true; UI.cartel('La isla', 'Exploración', 3); } await D.funde(1, 1.8); J.libre = true; UI.nota('<b>La isla</b>El bote te espera en la playa. El mapa del morral se va dibujando según andas. Junto a los restos hay un toldo viejo', 7); };
  // chubascos: entran, descargan algo más de un minuto y se van; un techo de palma ya vale
  let agL = 0, agT = 150, agOn = false; const chubasco = (dt, isla) => { if (!isla) { if (agL > 0) { agL = Math.max(0, agL - dt * .5); D.cielo.lluvia = agL; if (!agL) A.nivel('lluvia', 0, 2); } agOn = false; return; } if ((agT -= dt) < 0) { agOn = !agOn; agT = agOn ? 75 : 200 + Math.random() * 180; A.nivel('lluvia', agOn ? .34 : 0, 7); if (agOn) UI.nota('<b>Se nubla</b>Un techo no vendría mal', 5); else UI.nota('<b>Escampa</b>Huele a tierra', 4); } const q = agOn ? .72 : 0; if (agL !== q) { agL += D.lim(q - agL, -dt * .12, dt * .12); D.cielo.lluvia = agL; } };
  L.llueve = () => { agT = 0; agOn = false; };
  const vuelveCasco = () => { if (L.casco) { L.casco.add(D.mundos.barco.g); L.casco = null; } };
  const alTemplo = async () => { J.libre = false; await D.funde(0, 1.2); D.entra('templo'); D.cielo.pon('templo'); D.mar.bio = 0; A.pon('templo'); ambiente(); J.pon(0, 23, 0); await D.dormir(.5); await D.funde(1, 1.6); J.libre = true; };
  const saleTemplo = async () => { J.libre = false; await D.funde(0, 1.2); const W = D.entra('isla'); hora(L.h); A.pon('isla'); J.pon(W.o.pTemplo.x, W.o.pTemplo.z + 2, Math.PI); await D.dormir(.4); await D.funde(1, 1.6); J.libre = true; };

  // ---- a bordo ----
  const barco = W => {
    const B = D.B, abajo = () => J.y < 1.5, cerca = () => B.dist < 640 && !B.tormenta && !W.cal && !W.nada;
    if (!L.isl) { const m0 = W.isla.material; L.isl = ISLAS.map(([n, x, y, k]) => { const o = new THREE.Mesh(W.isla.geometry, new THREE.ShaderMaterial({ fog: false, uniforms: { ...m0.uniforms, bruma: { value: .6 } }, vertexShader: m0.vertexShader, fragmentShader: m0.fragmentShader })); o.scale.setScalar(k); o.rotation.y = x; o.renderOrder = -5; W.scene.add(o); o.u = { n, x: (x - 930) / PX, z: (y - 300) / PX, r: 150 * k + 70 }; return o; }); } L.isl.forEach(o => { o.visible = false; });
    for (const e of W.escalas) D.cosa(W, { p: e.d, r: 2, an: .6, t: 'Echar el ancla y bajar al bote', si: () => cerca() && J.y < .5 && J.y > -.4, f: aLaIsla });
    D.cosasBordo(W, { historia: false }); D.luzTimon(W); B.sinTimon = false;
    D.cosa(W, { p: v3(0, 1.25, 1.6), t: () => B.velas > .5 ? 'Recoger las velas' : 'Soltar las velas', r: 1.9, si: () => !B.tormenta && !W.cal && J.y > -.4 && !W.nada && !(J.z > 1.6 && Math.abs(J.x) < .5 && J.pitch > .18), f: () => { B.velas = B.velas > .5 ? 0 : 1; A.vela(); A.cuerda(); } });
    D.cosa(W, { p: v3(.05, .9, 9.6), t: 'Estudiar el mapa', r: 2.2, si: () => abajo() && J.y > -.4 && !B.tormenta && !W.cal, f: () => W.aLaMesa(() => UI.abreMapa(B.av || 0)) });
    W.hacha.visible = W.astro.visible = false; W.duerme = async () => { await L.pregunta('Solo cerrar los ojos un momento'); };
    B.anclaM = 0;
  };
  const ojo = v3(); const mar = dt => { // la travesía de verdad: rumbo, viento y distancias
    const B = D.B, W = D.mundos.barco, f = B.vel * RITMO * dt, nx = L.px - Math.sin(B.rumbo) * f, nz = L.pz - Math.cos(B.rumbo) * f, d0 = hip(L.px, L.pz), d1 = hip(nx, nz); let ch = d1 < 430 && d1 < d0;
    for (const o of L.isl) { const q = o.u, d = hip(nx - q.x, nz - q.z); if (d < q.r && d < hip(L.px - q.x, L.pz - q.z)) { ch = true; if (L.toca !== q.n) { L.toca = q.n; UI.nota(`<b>${q.n}</b>Roca y gaviotas. Vira antes de tocar fondo`); } } }
    if (ch) { B.vel = D.hacia(B.vel, 0, 1.4, dt); } else { L.px = nx; L.pz = nz; }
    const l = hip(L.px, L.pz); if (l > 4600) { L.px *= 4600 / l; L.pz *= 4600 / l; if (!L.lejos) { L.lejos = 1; UI.nota('<b>Mar abierto</b>Más allá no hay carta. Vira hacia levante'); } } else L.lejos = 0;
    B.dist = hip(L.px, L.pz); B.azIsla = Math.atan2(L.px, L.pz); B.av = D.lim(1 - B.dist / 3100, 0, .98); W.isla.rotation.y = .35;
    for (const o of L.isl) { const x = o.u.x - L.px, z = o.u.z - L.pz, d = hip(x, z); o.position.set(x, -3, z); o.visible = d < D.segun(2600, 2400, 1500); o.material.uniforms.bruma.value = D.lim(.24 + d / 2700 + (D.cielo.lluvia > .3 ? .12 : 0), 0, .95); }
    if (B.dist < 640 && !L.fondea && !W.cal && !B.tormenta) { L.fondea = true; UI.nota('<b>La isla</b>Hay fondo. Acércate a la escala de cualquier banda para bajar al bote', 7); A.campana(); D.objetivo('Baja al bote por la escala de la borda'); } else if (B.dist > 900) L.fondea = false;
    if (!L.vista && B.dist < 2100) { L.vista = true; UI.nota('<b>Tierra</b>Una costa que no sale en ninguna carta'); }
    // el viento rola cada pocos minutos: la bandera lo canta y las velas hay que volver a orientarlas
    if (!L.ocup && !W.cal && !W.nada && (L.vt -= dt) < 0) { L.vt = 120 + Math.random() * 90; L.vd = B.viento + (Math.random() < .5 ? -1 : 1) * (.7 + Math.random() * .9); const w = D.difAng(B.rumbo, L.vd), a = Math.abs(w); A.vela(); UI.nota(L.nv++ ? a < .8 ? '<b>Rola el viento</b>Ahora entra por la popa: a correr' : a > 2.35 ? '<b>Rola el viento</b>Ahora entra por la proa: se andará menos' : w < 0 ? '<b>Rola el viento</b>Ahora entra por babor' : '<b>Rola el viento</b>Ahora entra por estribor' : '<b>Rola el viento</b>Mira la bandera y orienta las velas en los cabos de la borda', 6); }
    if (!L.trapo && !W.nada && (B.izado || 0) > .8 && (B.lleno ?? 1) < .35 && !L.ocup && !W.cal && !(D.modo && D.modo.cabos)) { if ((L.tTr += dt) > 14) { L.trapo = 1; UI.nota('<b>El trapo flamea</b>Oriéntalo en los cabos de la borda y el barco andará más', 7); } } else L.tTr = 0;
    if (L.vd !== null) { const d = D.difAng(B.viento, L.vd); B.viento += D.lim(d, -dt * .07, dt * .07); if (Math.abs(d) < .002) L.vd = null; }
    if (B.borneo) { B.borneo = false; if (!L.born) { L.born = 1; UI.nota('<b>Ancla al fondo</b>El barco bornea sobre la cadena: así se vira en seco', 6); } }
    // por el catalejo, cada isla dice su nombre y a cuánto queda
    if (O.mirando && O.actual === 'catalejo' && D.imagenFinal.lente > .8) { D.cam.getWorldDirection(ojo); let n = '', dn = 0; if (Math.abs(ojo.y) < .16) { const a = Math.atan2(ojo.x, ojo.z); for (let i = -1; i < L.isl.length; i++) { const o = i < 0 ? W.isla : L.isl[i]; if (!o.visible) continue; const x = o.position.x, z = o.position.z, r = i < 0 ? 420 : o.u.r, d = hip(x, z); if (d < 2500 && d > r && (!n || d < dn) && Math.abs(D.difAng(a, Math.atan2(x, z))) < D.lim(r / d, .035, .3)) { n = i < 0 ? L.piso ? 'La isla' : 'Tierra sin nombre' : o.u.n; dn = d; } } }
      if (n && n === L.ojoN) { if ((L.ojoT += dt) > .6 && L.ojoV !== n) { L.ojoV = n; const k = Math.round(dn / 420); A.papel(); UI.nota(k < 1 ? `<b>${n}</b>A menos de una legua` : k === 1 ? `<b>${n}</b>A una legua` : `<b>${n}</b>A unas ${k} leguas`, 5); } } else { L.ojoN = n; L.ojoT = 0; if (!n) L.ojoV = ''; } } else L.ojoV = L.ojoN = '';
  };
  // con sorpresas: el megalodón ronda, estalla una tormenta y, una vez por travesía, sube el kraken
  const sorpresas = async dt => {
    const W = D.mundos.barco, B = D.B; if (!L.sor || L.ocup || W.nada || B.dist < 800 || D.modo && !B.gobierna) return; if ((L.te -= dt) > 0) return; L.ocup = true; const e = L.ne++ % 3;
    if (e === 0) { W.fauna.mega.t = 0; L.te = 55; } else if (e === 1) await temporal(W); else { await D.calamar(W); B.sinTimon = false; hora(3); L.te = 160; } L.ocup = false;
  };
  const temporal = async W => { const B = D.B; B.tormenta = false; const h = L.h; D.cielo.pon('tormenta', 9); L.th = -200; A.pon('tormenta'); A.nivel('lluvia', .4, 5); D.anima(8, k => { D.cielo.lluvia = k; D.mar.ola = 1 + k * .75; }); D.cielo.tormenta = true; D.cielo.alRayo = k => A.trueno(k); UI.nota('<b>Temporal</b>Recoge trapo y mantén la proa a la mar'); D.anima(8, k => { B.fuerza = 1 + .32 * k; }); let mal = 0; for (const s of [14, 15, 14, 13]) { await D.dormir(s); if (!L.on) return; const tr = (B.izado || 0) > .35, la = Math.random() < .5 ? -1 : 1; J.temblor = tr ? 3 : 2; A.golpe(); A.crujido(1); /* el golpe de mar: a palo seco se aguanta; con trapo, la racha atraviesa el barco */ B.guinada = la * (tr ? .5 : .1); if (tr) { A.vela(); D.juego.roc = .9; if (!mal++) UI.nota('<b>¡Racha!</b>Tanto trapo atraviesa el barco. Arría velas', 5); } } await D.dormir(10); if (!L.on) return; D.cielo.tormenta = false; D.anima(8, k => { D.cielo.lluvia = 1 - k; D.mar.ola = 1.75 - .75 * k; B.fuerza = 1.32 - .32 * k; }); A.nivel('lluvia', 0, 5); A.pon('mar'); hora(h, 10); UI.nota(mal > 1 ? '<b>Amaina</b>Ni una gota en la bodega, pero el rumbo se fue con las rachas' : '<b>Amaina</b>Ni una gota en la bodega. Buen barco'); L.te = 120; };

  // ---- en tierra ----
  const isla = W => {
    const o = W.o, C = D.isla2; C.vuelve = [-13, 77, .3];
    D.cosa(W, { p: v3(D.LUG.bote[0], W.T.alto(...D.LUG.bote) + .5, D.LUG.bote[1]), t: 'Volver a La Esperanza en el bote', r: 3.6, an: .4, f: () => alBarco() });
    for (const f of [o.fPlaya, o.fCueva]) { const p = f.sitio.clone().add(v3(0, .4, 0)); D.cosa(W, { p, r: 2.9, an: .6, t: () => f.on ? 'Sentarte junto al fuego' : 'Encender la hoguera', f: async () => { if (!f.on) { f.on = 1; A.llama(); return; } const a = Math.atan2(J.x - f.sitio.x, J.z - f.sitio.z), x = f.sitio.x + Math.sin(a) * 1.9, z = f.sitio.z + Math.cos(a) * 1.9; if (!await L.pregunta('Quedarte mirando el fuego')) sentado(x, z, a, 'Levantarte'); } }); }
    D.cosa(W, { p: v3(o.asiento.x, W.T.alto(o.asiento.x, o.asiento.z) + .5, o.asiento.z), r: 2.4, an: .5, t: 'Sentarte frente a la cascada', f: () => sentado(o.asiento.x, o.asiento.z, Math.atan2(o.asiento.x - 56, o.asiento.z + 12), 'Levantarte') });
    o.pebetero.forEach(f => D.cosa(W, { p: f.g.position, r: 3, an: .75, t: () => f.on ? 'Apagar el pebetero' : 'Prender el pebetero', f: () => { f.on = f.on ? 0 : 1; f.on ? A.llama() : A.apaga(); } }));
    // el galeón fondeado: se llega a nado y se trepa por la red
    W.tope = -99; const q = v3(), casco = (x, z) => { const a = D.mundos.barco.g; return L.casco ? q.set(x, 0, z).sub(a.position).applyAxisAngle(v3(0, 1, 0), -a.rotation.y) : null; }; W.buque = (x, z, y) => { const p = casco(x, z); return !!p && y > -6.5 && Math.abs(p.z) < 14.4 && Math.abs(p.x) < D.barcoForma.costado(D.lim(y - 1, -4.8, 0), D.lim(p.z, -13.5, 13.5)) + .4; };
    D.cosa(W, { p: () => { const p = casco(J.x, J.z), a = D.mundos.barco.g; if (!p) return v3(0, -99, 0); return v3((Math.sign(p.x) || 1) * 4, 0, D.lim(p.z, -11, 11)).applyAxisAngle(v3(0, 1, 0), a.rotation.y).add(a.position).setY(J.y + J.alto); }, r: 4.5, an: -1, t: 'Trepar a La Esperanza', si: () => !!L.casco && J.nado, f: () => alBarco() });
    D.cosa(W, { p: o.puerta, t: 'Entrar en el templo', r: 4.6, an: .55, f: alTemplo });
  };
  // el templo, con su puzle entero y el tesoro
  const templo = W => {
    let as = false; D.cosa(W, { p: W.boca, t: () => O.actual === 'antorcha' ? 'Prender el aceite de la canaleta' : 'Aceite. Hace falta la antorcha en la mano', r: 3.4, an: .55, si: () => W.prendido < 0, f: () => { if (O.actual !== 'antorcha') return UI.nota('Mantén Tab y elige la antorcha'); O.golpea(); A.llama(); W.prende(); } });
    D.cosa(W, { p: W.A.clone().add(v3(0, -.5, 0)), t: 'Colocar el astrolabio en el pedestal', r: 3, an: .6, si: () => !as, f: () => { as = true; O.quita('astrolabio'); W.coloca(); A.encaja(); } }); D.espejos(W);
    D.hasta(() => W.hecho).then(async () => { await D.abreTemplo(W); W.velas.forEach(f => { f.on = 1; }); O.da('astrolabio'); UI.nota('<b>Morral</b>Recuperas el astrolabio. La losa del norte ha bajado'); });
    D.cosa(W, { p: W.corona.position, r: 3.4, an: .5, t: () => L.corona ? 'Devolver la Corona a su altar' : 'Coger la Corona de la Marea', si: () => W.seco >= 1, f: () => { L.corona = !L.corona; W.corona.visible = !L.corona; A.monedas(); A.encaja(); A.acorde('Bb'); W.rota = 4; A.engranaje(3); J.temblor = .5; calma(); UI.nota(L.corona ? '<b>La Corona de la Marea</b>Mientras la lleves, nada del fondo te tocará, y de noche el mar arde en azul' : '<b>La Corona</b>El mar vuelve a ser de quien vive en él', 7); } });
  };
  const calma = () => { const c = !L.sor || L.corona; D.sinTiburon = c; for (const n of ['barco', 'isla']) { const f = D.mundos[n].fauna; f.sinMega = c; f.embiste = !c; } };

  // con sorpresas, de noche hay ojos entre los árboles
  const sombras = dt => { const W = D.mundos.isla, no = L.sor && L.h >= 4; if (no && !L.ac) { L.ac = new D.Acecho(W, 4, { rmin: 10, rmax: 20 }); L.ac.golpe = D.isla2.golpe; D.isla2.ac = L.ac; } if (!L.ac) return; L.ac.on = no && D.costa(J.x, J.z) > 12; L.ac.paso(dt); if (!no && !L.ac.L.some(g => g.g.visible)) { A.silencio(false); L.ac.quita(); L.ac = null; } };

  L.fin = () => { L.ac = null; A.silencio(false); vuelveCasco(); D.busca.fin(); if (!L.on) return; L.on = false; { const W = D.mundos.isla; W.tope = undefined; W.buque = null; } if (agL) { agL = 0; D.cielo.lluvia = 0; } agOn = false; agT = 150; D.tick = null; D.navega = null; D.mundos.barco.duerme = null; D.sinFieras = D.sinTiburon = false; for (const n of ['barco', 'isla']) { const f = D.mundos[n].fauna; f.sinMega = f.embiste = false; } if (L.isl) L.isl.forEach(o => { o.visible = false; }); };
  D.fases.libre = async () => {
    Object.assign(L, { on: true, px: -2700, pz: 1500, h: 2, th: 0, te: 40, ne: 0, ocup: false, sor: false, corona: false, fondea: false, vista: false, piso: false, toca: '', vt: 75, vd: null, nv: 0, trapo: 0, tTr: 0, born: 0, ojoN: '', ojoV: '', ojoT: 0 }); D.B.rumbo = -.75; D.B.velas = D.B.izado = 0;
    D.navega = { enMapa: () => [930 + L.px * PX, 300 + L.pz * PX] }; D.destino = () => D.mundo.nombre === 'barco' ? { x: -L.px, z: -L.pz } : { x: D.LUG.templo[0], z: D.LUG.templo[1] };
    if (!D.partida.diario.length) O.quita('diario');
    barco(D.mundos.barco); isla(D.mundos.isla); templo(D.mundos.templo); D.busca.empieza(); await alBarco(false); J.libre = false; J.mira = true; D.sinFieras = true; calma();
    D.tick = dt => { if (!L.on) return; const n = D.mundo.nombre; if (n === 'barco') { mar(dt); D.busca.mar(dt); sorpresas(dt); } D.busca.paso(dt); if (n === 'isla') sombras(dt); else if (L.ac) { A.silencio(false); L.ac.quita(); L.ac = null; } /* al irse de la isla, el acecho y su frío se quedan en ella */ chubasco(dt, n === 'isla'); if ((L.th += dt) > 170 && !D.mundos.barco.cal && !L.ocup && n !== 'templo') hora((L.h + 1) % 6, 50); if (n === 'templo' && J.z > 24.6 && J.libre) saleTemplo(); };
    D.funde(1, 3); await UI.cartel('Mar abierto', 'Exploración', 3.2); D.objetivo('¿Cómo quieres el mar?'); L.sor = (await D.elige('Con sorpresas: tormentas, el megalodón y lo que haya debajo', 'En calma: solo el viento, la isla y yo')) === 0; D.sinFieras = !L.sor; calma(); J.libre = true;
    D.objetivo('Suelta las velas en el palo mayor y pon rumbo a donde quieras. La aguja del astrolabio busca la isla');
    { const s = D.busca.st(); if (s.f === 'ini') UI.nota('<b>Alguien ha dejado algo</b>Una botella lacrada y una pala, sobre los cajones de estribor', 9); else if (s.cl) UI.nota('<b>Sigue la busca</b>La pista del tesoro está en el morral', 7); else if (s.f === 'cofre') UI.nota('<b>Queda un cofre por abrir</b>Está donde lo dejaste', 7); }
  };
})();
