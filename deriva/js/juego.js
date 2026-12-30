// DERIVA · juego: arranque, bucle, mandos, interacción, menús y paso de una etapa a otra.
(() => {
  const D = window.DERIVA, U = D.U, J = D.jugador, O = D.objetos, UI = D.ui, $ = s => document.querySelector(s), G = D.juego = { estado: 'carga' };
  D.fases = {}; D.mundos = {}; let ren, cam, W = 1, H = 1, escala = 1, raton = false, libreRaton = false, foco = null, pulsa = false, hold = 0, ultima = 0; const teclas = {};
  const pon = (n, v) => document.body.classList.toggle(n, v);

  // ---------- mundos y etapas ----------
  D.entra = n => { const m = D.mundos[n]; if (D.mundo === m) return m; D.mundo = m; m.raiz.add(cam); D.cielo.dentro = m.dentro || 0; O.enMundo(m); foco = null; return m; };
  D.cosa = (m, o) => { m.cosas.push(o); return o; };
  // plano de cine: la cámara deja los ojos de Mateo y se mueve por el mundo
  D.ponCine = (f, fov = 50) => { if (!f) { D.cine = null; D.mundo.raiz.add(cam); return; } f.fov = fov; D.mundo.scene.add(cam); D.cine = f; };
  D.quitaCosa = o => { for (const n in D.mundos) { const L = D.mundos[n].cosas, i = L.indexOf(o); if (i >= 0) L.splice(i, 1); } };
  const limpia = () => { J.mira = true; D.modo = null; D.cine = null; if (D.mundo) D.mundo.raiz.add(cam); D.destino = null; D.sinRueda = false; UI.cine(false); UI.callado(); UI.eEl.classList.remove('ve'); UI.elN = 0; UI.saltable = false; if (UI.rueda) UI.cierraRueda(); J.lento = 1; J.alto = 1.62; J.inclina = 0; J.temblor = 0; O.zoom = 4; Object.assign(D.imagenFinal, { golpe: 0, agua: 0, sueno: 0, frio: 0 }); D.cielo.fd = 1; D.cielo.giro = 0; D.cielo.tormenta = false; D.cielo.lluvia = 0; D.mar.bio = 0; D.mar.ola = 1; D.mar.des.set(0, 0, 0); D.mar.muro.value.set(0, 0, 0, 0); for (const n in D.mundos) { const m = D.mundos[n]; m.cosas = m.cosas.filter(c => c.fija); m.limpia && m.limpia(); } };
  D.ve = et => { D.reloj.corta(); limpia(); D.partida.et = et; D.guarda(); G.etapa = et; D.fases[et]().catch(e => console.error(e)); };
  const OBJ_ET = [[], ['catalejo', 'diario'], ['diario'], ['diario', 'catalejo', 'astrolabio', 'hacha', 'antorcha', 'farol']];
  G.equipo = et => { O.tiene = {}; O.actual = null; O.da(...(OBJ_ET[Math.min(et, 3)])); O.farolOn = false; };

  // ---------- mandos ----------
  G.tomaRaton = () => { raton = true; J.mira = true; const c = ren.domElement; if (D.tactil || D.prueba || libreRaton) return; try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => { libreRaton = true; }); } catch (e) { libreRaton = true; } };
  G.sueltaRaton = () => { G.quieroSuelto = true; if (document.pointerLockElement) document.exitPointerLock(); for (const k in teclas) teclas[k] = false; };
  const gira = (dx, dy) => { if (UI.rueda) return UI.mueveRueda(dx, dy); if (UI.panel || G.estado !== 'juego' || !J.mira || D.cine) return; const k = .0021 * D.ajustes.sensibilidad / D.mez(1, O.zoom, D.imagenFinal.lente); J.yaw -= dx * k; J.pitch = D.lim(J.pitch - dy * k, -1.45, 1.45); };
  const usaE = v => { if (v && !pulsa) { if (UI.elN) { UI.elec = UI.elSel; return; } if (UI.salta()) return; if (D.modo) { D.modo.sale(); pulsa = true; return; } if (foco && !foco.man && !foco.al) { const f = foco; f.f && f.f(); } hold = 0; } pulsa = v; };
  const mandos = () => {
    const c = ren.domElement;
    addEventListener('keydown', e => { if (e.code === 'Tab') e.preventDefault(); if (e.repeat) return; if (G.estado === 'pausa' && e.code === 'Escape') return G.sigue(); if (G.estado !== 'juego') return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); teclas[e.code] = true;
      if (UI.panel) { if (['Escape', 'KeyE', 'KeyQ', 'Tab'].includes(e.code)) UI.cierra(); if (UI.panel === 'libro' && (e.code === 'KeyA' || e.code === 'ArrowLeft')) UI.pasaHoja(-1); if (UI.panel === 'libro' && (e.code === 'KeyD' || e.code === 'ArrowRight')) UI.pasaHoja(1); return; }
      if (UI.elN) { const n = +e.key; if (n >= 1 && n <= UI.elN) UI.elec = n - 1; if (e.code === 'KeyW' || e.code === 'ArrowUp') UI.marca(-1); if (e.code === 'KeyS' || e.code === 'ArrowDown') UI.marca(1); if (e.code === 'Enter') UI.elec = UI.elSel; }
      if (e.code === 'KeyE') usaE(true); else if (e.code === 'Space') { if (!UI.salta()) J.entrada.salta = true; } else if (e.code === 'Tab' || e.code === 'KeyQ') UI.abreRueda(); else if (e.code === 'KeyF') O.usa(); else if (e.code === 'Escape' && (libreRaton || !document.pointerLockElement)) G.pausa(); });
    addEventListener('keyup', e => { teclas[e.code] = false; if (e.code === 'KeyE') usaE(false); if (e.code === 'Tab' || e.code === 'KeyQ') UI.cierraRueda(); });
    document.addEventListener('mousemove', e => { if (document.pointerLockElement === c) gira(e.movementX, e.movementY); else if (libreRaton) { if (UI.rueda) UI.apuntaRueda(e.clientX, e.clientY); else if (e.buttons & 1 && e.target === c) { G.arr = (G.arr || 0) + Math.abs(e.movementX) + Math.abs(e.movementY); gira(e.movementX * 1.6, e.movementY * 1.6); } } });
    c.addEventListener('mousedown', e => { G.arr = 0; if (G.estado !== 'juego' || UI.panel || D.tactil) return; if (UI.rueda) return; if (!libreRaton && document.pointerLockElement !== c) return G.tomaRaton(); if (!libreRaton && e.button === 0 && !D.cine) O.usa(); });
    c.addEventListener('mouseup', e => { if (libreRaton && G.estado === 'juego' && !UI.panel && (G.arr || 0) < 6 && e.button === 0 && !D.cine) O.usa(); });
    c.addEventListener('contextmenu', e => e.preventDefault()); c.addEventListener('wheel', e => { if (D.imagenFinal.lente > .4) O.zoom = D.lim(O.zoom * (e.deltaY < 0 ? 1.18 : .85), 2.5, 14); e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { G.quieroSuelto = false; return; } if (G.quieroSuelto) { G.quieroSuelto = false; return; } if (G.estado === 'juego' && !UI.panel) G.pausa(); }); document.addEventListener('pointerlockerror', () => { libreRaton = true; });
    addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; pulsa = false; UI.cierraRueda(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && G.estado === 'juego' && !D.prueba) G.pausa(); }); addEventListener('resize', tam);
    // táctil: palo a la izquierda, mirar arrastrando a la derecha
    if (D.tactil) { pon('tactil', true); const T = {}, p = $('.palo'), pi = p.firstElementChild; const base = () => { const r = p.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      c.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { const [x, y] = base(); T[t.identifier] = Math.hypot(t.clientX - x, t.clientY - y) < 120 ? { palo: 1 } : { x: t.clientX, y: t.clientY }; } }, { passive: false });
      c.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const q = T[t.identifier]; if (!q) continue; if (q.palo) { const [x, y] = base(); let dx = (t.clientX - x) / 58, dy = (t.clientY - y) / 58; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } G.palo = { s: dx, f: -dy, corre: l > 1.35 }; pi.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`; } else { gira((t.clientX - q.x) * 2.3, (t.clientY - q.y) * 2.3); q.x = t.clientX; q.y = t.clientY; } } }, { passive: false });
      const fin = e => { for (const t of e.changedTouches) { const q = T[t.identifier]; if (q && q.palo) { G.palo = null; pi.style.transform = ''; } delete T[t.identifier]; } }; c.addEventListener('touchend', fin); c.addEventListener('touchcancel', fin);
      for (const b of document.querySelectorAll('#tactil button')) { const k = b.dataset.b; b.addEventListener('pointerdown', e => { e.preventDefault(); if (k === 'e') usaE(true); if (k === 'usa') O.usa(); if (k === 'salta') J.entrada.salta = true; if (k === 'rueda') { UI.rueda ? UI.cierraRueda() : UI.abreRueda(); } if (k === 'pausa') G.pausa(); }); b.addEventListener('pointerup', () => { if (k === 'e') usaE(false); }); } }
  };
  const lee = () => { const e = J.entrada, p = G.palo; e.f = (teclas.KeyW || teclas.ArrowUp ? 1 : 0) - (teclas.KeyS || teclas.ArrowDown ? 1 : 0); e.s = (teclas.KeyD || teclas.ArrowRight ? 1 : 0) - (teclas.KeyA || teclas.ArrowLeft ? 1 : 0); e.corre = !!(teclas.ShiftLeft || teclas.ShiftRight); if (p) { e.f = p.f; e.s = p.s; e.corre = p.corre; } if (UI.rueda || UI.elN) e.f = e.s = 0; if (D.robot) D.robot(e); };
  G.teclas = teclas; G.usaE = usaE;

  // ---------- qué se puede usar delante ----------
  const cd = D.v3(), pp = D.v3(); const busca = dt => {
    foco = null; if (!D.cine && J.mira && !UI.rueda && !UI.elN && !D.modo && D.imagenFinal.lente < .5) { let mejor = 1; cd.set(-Math.sin(J.yaw) * Math.cos(J.pitch), Math.sin(J.pitch), -Math.cos(J.yaw) * Math.cos(J.pitch)); for (const c of D.mundo.cosas) { if (c.si && !c.si()) continue; const p = typeof c.p === 'function' ? c.p() : c.p; pp.set(p.x - J.x, p.y - J.y - J.alto, p.z - J.z); const d = pp.length(), r = c.r || 2.5; if (d > r) continue; const a = pp.dot(cd) / Math.max(d, .01), an = c.an || .8; if (a < an && d > .7) continue; const v = (1 - a) + d / r * .18; if (v < mejor) { mejor = v; foco = c; } } }
    G.foco = foco; pon('foco', !!foco); if (D.modo) { UI.aviso(D.modo.t); if (D.modo.paso) D.modo.paso(dt); return; } if (!foco) { hold = 0; UI.aviso(''); return; }
    const t = typeof foco.t === 'function' ? foco.t() : foco.t; if (foco.al && pulsa) { foco.al(dt); hold = 0; } if (foco.man) { hold = pulsa ? hold + dt / foco.man : Math.max(0, hold - dt * 2); if (hold >= 1) { hold = 0; pulsa = false; foco.f(); UI.aviso(''); return; } } UI.aviso(t, D.tactil ? '·' : 'E', D.lim(hold));
  };
  G.pulsa = v => { usaE(v); };

  // ---------- bucle ----------
  const tam = () => { W = innerWidth; H = innerHeight; const p = Math.min(devicePixelRatio || 1, D.segun(1.5, 1.25, 1)) * escala; ren.setPixelRatio(p); ren.setSize(W, H, false); D.imagenFinal.tam(Math.round(W * p), Math.round(H * p)); G.p = p; };
  let suma = 0, cuenta = 0, bien = 0; const mide = ms => { suma += ms; if (++cuenta < (suma / cuenta > 34 ? 30 : 70)) return; const m = suma / cuenta; suma = cuenta = 0; G.fps = 1000 / m; if (m > 23 && escala > .5) { escala = Math.max(.5, escala * (m > 34 ? .8 : .9)); bien = 0; tam(); } else if (m > 26 && escala <= .5 && !D.Luz.ahorro) D.Luz.ahorro = true; else if (m < 17.4 && escala < 1 && ++bien > 6) { bien = 0; escala = Math.min(1, escala * 1.08); tam(); } };
  const cq = new THREE.Quaternion();
  // con lluvia: gotas en la lente y salpicaduras donde pisa el agua
  const lluviaCerca = (m, dt) => { const ll = D.cielo.lluvia * (1 - D.lim(D.cielo.dentro * 1.5)) * (m.lluvia ? 1 : 0); G.roc = Math.max(0, (G.roc || 0) - dt * .16); D.imagenFinal.mojada = D.hacia(D.imagenFinal.mojada, D.lim(Math.max(ll * (D.cine ? .35 : .5 + .5 * D.lim(J.pitch + .3)), G.roc)) * (1 - D.imagenFinal.lente), 1.2, dt); if (D.baja || !m.lluvia) return;
    const g = m.gotas || (m.gotas = new D.Particulas(m.raiz, { n: D.segun(260, 130, 1), suma: false, color: 0xbcd6e0 })); if (ll > .1 && m.alto) { const n = Math.min(12, D.segun(420, 200, 0) * dt * ll); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = .7 + Math.random() * 7, x = J.x + Math.cos(a) * r, z = J.z + Math.sin(a) * r, y = m.alto(x, z, J.y + .3); if (y < .05 && m.T) continue; g.suelta(x, y + .02, z, { vx: (Math.random() - .5) * .9, vz: (Math.random() - .5) * .9, vy: .7 + Math.random() * .9, vida: .26, tam: .035, crece: 1.6, op: .5, grav: 7, brillo: .55 + D.cielo.rayo * 3 }); } } g.paso(dt); };
  G.paso = dt => {
    const m = D.mundo, corre = G.estado === 'juego' && !UI.panel; if (corre || G.estado === 'menu' || G.estado === 'creditos') { const k = UI.rueda ? .25 : 1; dt *= k; U.t.value += dt; if (corre) { lee(); J.paso(dt); D.reloj.paso(dt); if (D.mundo !== m) return G.paso(1e-4); } m.paso(dt); D.tick && D.tick(dt);
      if (D.cine) D.cine(cam, dt); else J.ojos(cam, dt); const f = D.cine ? D.cine.fov || 55 : O.fov() * (J.corre && !D.cine ? 1.04 : 1); cam.fov += (f - cam.fov) * (D.cine ? 1 : 1 - Math.exp(-14 * dt)); cam.updateProjectionMatrix(); U.esc.value = D.imagenFinal.alto / (2 * Math.tan(cam.fov / 114.6)); cam.updateWorldMatrix(true, false); cam.getWorldPosition(U.camPos.value);
      m.luces.paso(dt, U.camPos.value); let c = 0; for (const x of m.fuegos) { const d = x.g.getWorldPosition(pp).distanceTo(U.camPos.value); x.paso(dt, d); c = Math.max(c, x.niv * Math.min(1, x.tam) * D.suave(9, 1.5, d)); } if (O.actual === 'antorcha') c = Math.max(c, .25); G.lumbre = c; O.paso(dt, cam); if (corre) busca(dt); else UI.aviso(''); }
    lluviaCerca(m, dt); if (m.fauna) m.fauna.paso(dt); D.cielo.paso(dt, m.m, U.camPos.value); U.solVista.value.copy(U.solDir.value).transformDirection(cam.matrixWorldInverse); if (m.lluvia) m.lluvia.paso(); if (m.mar) m.mar.paso(U.camPos.value, m.scene, m.luces); D.audio.paso_(dt, cam);
  };
  G.pinta = () => { O.cam.aspect = cam.aspect = W / H; O.cam.updateProjectionMatrix(); pon('lente', D.imagenFinal.lente > .5); D.imagenFinal.pinta(D.mundo.scene, cam, D.cine || !J.mira || !O.actual ? null : O); };
  const bucle = t => { requestAnimationFrame(bucle); const ms = t - ultima; ultima = t; if (document.hidden) return; if (ms < 200) mide(ms); G.paso(Math.min(.05, ms / 1000)); G.pinta(); };

  // ---------- menús ----------
  const ve = (id, v) => $(id).classList.toggle('ve', v);
  G.pausa = () => { if (G.estado !== 'juego') return; G.estado = 'pausa'; pon('jugando', false); UI.cierraRueda(); UI.aviso(''); G.sueltaRaton(); $('#obj-pausa').textContent = D.partida.obj_ || ''; ve('#pausa', true); if (D.audio.C) D.audio.C.suspend(); window.speechSynthesis && speechSynthesis.pause(); };
  G.sigue = () => { ve('#pausa', false); ve('#ajustes', false); G.estado = 'juego'; pon('jugando', true); if (D.audio.C) D.audio.C.resume(); window.speechSynthesis && speechSynthesis.resume(); G.tomaRaton(); };
  G.menu = () => { G.estado = 'menu'; D.reloj.corta(); limpia(); pon('jugando', false); ve('#pausa', false); ve('#creditos', false); ve('#menu', true); J.mira = false; J.libre = false; O.guarda(); $('#continuar').hidden = !(D.partida.et > 1); D.escenaMenu(); D.imagenFinal.fundido = 1; D.audio.pon('menu'); if (D.audio.C) D.audio.C.resume(); };
  G.empieza = async et => { D.audio.inicia(); ve('#menu', false); if (et === 1) { D.partida.diario = []; D.partida.obj_ = ''; } G.estado = 'juego'; pon('jugando', true); UI.eCart.classList.remove('ve'); G.equipo(et); J.mira = true; G.tomaRaton(); D.imagenFinal.fundido = 0; D.imagenFinal.color.set(0); D.ve(et); };
  G.creditos = () => { G.estado = 'creditos'; pon('jugando', false); G.sueltaRaton(); UI.callado(); UI.cine(false); ve('#creditos', true); D.partida.et = 0; D.partida.acabada = 1; D.guarda(); const d = $('#creditos div'); d.onanimationend = () => G.menu(); };
  const ajustes = () => { const a = D.ajustes; for (const o of document.querySelectorAll('[data-aj]')) { const k = o.dataset.aj; o.querySelectorAll('button').forEach(b => { const v = b.dataset.v; b.classList.toggle('si', String(a[k]) === v); b.onclick = () => { a[k] = v === 'true' ? true : v === 'false' ? false : v; D.guarda(); ajustes(); if (k === 'calidad') $('#recarga').hidden = a.calidad === G.cal0; D.audio.menu(); }; }); } for (const r of document.querySelectorAll('[data-rango]')) { const k = r.dataset.rango; r.value = a[k]; r.oninput = () => { a[k] = +r.value; if (k === 'volumen') D.audio.volumen(a[k]); D.guarda(); }; } };
  const botones = () => { const c = (id, f) => { $(id).onclick = () => { D.audio.inicia(); D.audio.menu(); f(); }; }; c('#nueva', () => G.empieza(1)); c('#continuar', () => G.empieza(D.partida.et)); c('#sigue', G.sigue); c('#almenu', G.menu); let de = '#menu'; const ab = x => () => { de = x; ve(x, false); ve('#ajustes', true); ajustes(); }; c('#ajustar', ab('#menu')); c('#ajustar2', ab('#pausa')); c('#volver', () => { ve('#ajustes', false); ve(de, true); }); c('#recarga', () => location.reload()); c('#saltar', G.menu); };

  // ---------- arranque ----------
  G.arranca = async () => {
    const pro = (k, x) => { $('#carga i').style.setProperty('--k', k); if (x) $('#carga p').textContent = x; return new Promise(r => setTimeout(r, 16)); }; G.cal0 = D.ajustes.calidad;
    try { ren = D.ren = new THREE.WebGLRenderer({ canvas: $('#lienzo'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('#carga p').textContent = 'Este navegador no puede dibujar en 3D. Prueba con Chrome, Edge, Firefox o Safari al día, con la aceleración gráfica activada.'; return; }
    ren.autoClear = false; ren.toneMapping = THREE.NoToneMapping; ren.outputColorSpace = THREE.LinearSRGBColorSpace; ren.shadowMap.enabled = !D.baja; ren.shadowMap.type = THREE.PCFSoftShadowMap; cam = D.cam = new THREE.PerspectiveCamera(66, 1, .06, 5000); D.imagenFinal.crea(ren); const t0 = D.imagenFinal.tam; D.imagenFinal.tam = (w, h) => { D.imagenFinal.alto = h; t0(w, h); }; UI.crea(); mandos(); botones(); tam();
    await pro(.12, 'Desplegando las cartas'); O.crea(); await pro(.2, 'Calafateando el casco'); D.mundos.barco = D.creaMundoBarco(); await pro(.4, 'Dibujando la costa'); D.mundos.isla = await D.creaIsla(pro); await pro(.7, 'Tallando la piedra'); D.mundos.templo = D.creaTemplo(); await pro(.78, 'Esperando al viento'); await D.todoListo(); try { await document.fonts.ready; } catch (e) { /* nada */ }
    // cada mundo se dibuja una vez con todo a la vista: así no hay tirones al llegar
    let k = .8; for (const n of ['templo', 'isla', 'barco']) { const m = D.entra(n); D.cielo.pon(m.hora0 || 'dia'); const oc = []; m.scene.traverse(o => { if (!o.visible && !o.isLight) { oc.push(o); o.visible = true; } }); J.pon(m.p0[0], m.p0[1], 0); m.paso(.01); J.ojos(cam, .01); cam.updateMatrixWorld(true); D.cielo.paso(.01, m.m, cam.position); ren.compile(m.scene, cam); for (const x of oc) x.visible = false; G.paso(.01); G.pinta(); await pro(k += .06); } for (const n of ['antorcha', 'farol', 'hacha', 'catalejo', 'astrolabio']) O.scene.traverse(o => { }); ren.compile(O.scene, O.cam);
    await pro(1); G.menu(); ve('#carga', false); window.listo = true; if (!D.prueba) requestAnimationFrame(t => { ultima = t; bucle(t); });
  };
  // para las pruebas: avanza el juego a mano
  G.avanza = (s, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) G.paso(dt); };
})();
