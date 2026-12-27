// Control, interacción y guion.
{
  const $ = i => document.getElementById(i), C = Casa, L = C.L, body = document.body;
  const lerp = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const ren = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
  const tac = matchMedia('(pointer:coarse)').matches; if (tac) body.classList.add('tac');
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping;
  const cam = new THREE.PerspectiveCamera(68, 1, .05, 260); cam.rotation.order = 'YXZ'; C.scene.add(cam);
  const talla = () => { ren.setPixelRatio(Math.min(devicePixelRatio, tac ? 1.25 : 1.5)); ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 82 : 68; cam.updateProjectionMatrix(); if (luz) luz.talla(); }; let luz = null; addEventListener('resize', talla); talla();

  // ---------- ajustes y partida ----------
  const CL = 'pastor-trevejo-1'; let sav = {}; try { sav = JSON.parse(localStorage.getItem(CL)) || {}; } catch (e) { sav = {}; }
  const guardar = () => { try { localStorage.setItem(CL, JSON.stringify(sav)); } catch (e) { /* sin almacenamiento */ } };
  sav.aj = Object.assign({ brillo: 1.2, sens: 1, vol: .8, suave: matchMedia('(prefers-reduced-motion:reduce)').matches, cal: tac ? 'movil' : 'alta' }, sav.aj); sav.el = sav.el || {};
  const aplicar = () => { ren.toneMappingExposure = sav.aj.brillo; Son.vol(sav.aj.vol); };
  ['brillo', 'sens', 'vol'].forEach(k => { $(k).value = sav.aj[k]; $(k).oninput = () => { sav.aj[k] = +$(k).value; aplicar(); guardar(); }; });
  $('suave').checked = sav.aj.suave; $('suave').onchange = () => { sav.aj.suave = $('suave').checked; guardar(); }; aplicar();
  luz = Luz.crear(ren, C.scene, cam, C); luz.poner(sav.aj.cal); const esp2 = luz.espejo = Espejo.crear(ren, C.scene, cam, C); $('cal').value = sav.aj.cal; $('cal').onchange = () => { sav.aj.cal = $('cal').value; luz.poner(sav.aj.cal); guardar(); };
  $('ctl').innerHTML = tac ? '<b>Palanca izquierda</b> para andar. <b>Arrastra</b> la pantalla para mirar. Los botones salen cuando puedes usar algo.' : '<b>WASD</b> andar, <b>Mayús</b> deprisa, <b>ratón</b> mirar, <b>E</b> o clic para usar, <b>F</b> linterna, <b>rueda y clic</b> responder, <b>Esc</b> pausa.';

  // ---------- jugador ----------
  const J = { x: 3.2, y: 0, z: 1.5, yaw: Math.PI / 2, pit: 0, lin: false, libre: false, paso: 0, bob: 0, ojos: 1.62, tieneLin: false };
  let jugando = false, pausa = true, etapa = 0, hoja = false;
  const tec = {}; let palo = [0, 0];
  // hoja de la puerta como tabique que gira: distancia del jugador a la hoja
  const hojaD = (p, x, z, a = p.a) => { const ux = p.bis * Math.cos(a), uz = p.bis * Math.sin(a), dx = x - p.hx, dz = z - p.hz, k = lim(dx * ux + dz * uz, 0, p.w); return Math.hypot(dx - ux * k, dz - uz * k); };
  const choca = (x, z, y, sin) => { for (const k in C.puertas) { const p = C.puertas[k]; if (p !== sin && Math.abs(p.a) > .03 && Math.abs(y - p.y0) < 1.2 && hojaD(p, x, z) < .21 && hojaD(p, x, z) <= hojaD(p, J.x, J.z)) return true; } const r = .23; for (const c of C.cols) if (c.on && x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r && y + 1.65 > c.y0 && y + .35 < c.y1) return true; return x < -5.5 || x > 12 && z > 5 || z > 21.8 || z > 5 && x > 11.8; };
  const mover = dt => {
    let f = (tec.KeyW || tec.ArrowUp ? 1 : 0) - (tec.KeyS || tec.ArrowDown ? 1 : 0) - palo[1], s = (tec.KeyD || tec.ArrowRight ? 1 : 0) - (tec.KeyA || tec.ArrowLeft ? 1 : 0) + palo[0];
    const l = Math.hypot(f, s); if (J.asiento && l > .5 && J.libre && reloj > J.asiento.t) { levantar(); return; } if (l < .08 || !J.libre || J.asiento) { J.bob *= .9; return; } if (l > 1) { f /= l; s /= l; }
    const v = (tec.ShiftLeft || tec.ShiftRight ? 3.3 : 2) * dt, dx = (-Math.sin(J.yaw) * f + Math.cos(J.yaw) * s) * v, dz = (-Math.cos(J.yaw) * f - Math.sin(J.yaw) * s) * v; const x0 = J.x, z0 = J.z;
    if (!choca(J.x + dx, J.z, J.y)) J.x += dx; if (!choca(J.x, J.z + dz, J.y)) J.z += dz;
    const d = Math.hypot(J.x - x0, J.z - z0); J.paso += d; J.bob = lerp(J.bob, 1, .1); if (J.paso > .78) { J.paso = 0; Son.paso(J.z > 5.1 && J.y < 1 ? .6 : 1); }
  };
  const mirar = (dx, dy) => { if (pausa || hoja || !J.libre && !J.mira) return; const k = .0022 * sav.aj.sens; J.yaw -= dx * k; J.pit = lim(J.pit - dy * k, -1.35, 1.35); };

  // sentarse, tumbarse o meterse en la ducha: se sale moviéndose
  const des = { x: 0, z: 0 }; const saltar = (x, z) => { des.x += J.x - x; des.z += J.z - z; J.x = x; J.z = z; };
  const sentar = (x, z, yaw, ojos, pit = 0) => { const v = { x: J.x, z: J.z }; saltar(x, z); let d = yaw - J.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); J.giro = d; J.pit = pit; J.ojos = ojos; J.asiento = { v, t: reloj + .7 }; };
  const levantar = () => { if (!J.asiento) return; const v = J.asiento.v; J.asiento = null; J.giro = 0; J.ojos = 1.62; saltar(v.x, v.z); };

  // ---------- entrada ----------
  const cv = $('c'); let arr = null; const conPuntero = () => document.pointerLockElement === cv;
  const atrapar = () => { if (tac) return; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { /* se mira arrastrando */ } };
  addEventListener('wheel', e => { if (op && jugando && !pausa) marcar(op.sel + Math.sign(e.deltaY)); }, { passive: true });
  addEventListener('mousemove', e => { if (conPuntero()) mirar(e.movementX, e.movementY); });
  cv.addEventListener('pointerdown', e => { if (!jugando || pausa) return; if (conPuntero()) { if (e.button === 0) accion(); return; } if (!tac) atrapar(); arr = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
  cv.addEventListener('pointermove', e => { if (conPuntero() || !arr || arr.id !== e.pointerId) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; arr.x = e.clientX; arr.y = e.clientY; arr.m += Math.abs(dx) + Math.abs(dy); mirar(dx * 2.2, dy * 2.2); });
  const suelta = e => { if (arr && arr.id === e.pointerId) { if (arr.m < 6) avanzar(); arr = null; } }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
  let tuvo = false; document.addEventListener('pointerlockchange', () => { if (conPuntero()) tuvo = true; else if (tuvo && jugando && !pausa && !hoja) pausar(); });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; if (/^(Arrow|Space)/.test(e.code) && jugando && !pausa) e.preventDefault(); if (e.repeat) return; tec[e.code] = true; if (!jugando) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (hoja) cerrarHoja(); else if (!pausa) pausar(); return; } if (pausa) return;
    if (hoja) { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); cerrarHoja(); } return; }
    if (e.code === 'KeyF') linterna(); if (e.code === 'KeyE') accion(); if (e.code === 'Space' || e.code === 'Enter') avanzar(); const n = +e.key; if (n >= 1 && n <= 4) elegir(n - 1); if (J.vista && op && e.code === 'KeyS') elegir(op.n - 1);
  }); addEventListener('keyup', e => { tec[e.code] = false; }); addEventListener('blur', () => { for (const k in tec) tec[k] = false; });
  { const p = $('palo'), b = p.firstElementChild; let id = null; const m = e => { const r = p.getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 46, y = (e.clientY - r.top - 60) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } palo = [x, y]; b.style.transform = `translate(${x * 36}px,${y * 36}px)`; }; p.onpointerdown = e => { id = e.pointerId; p.setPointerCapture(id); m(e); }; p.onpointermove = e => { if (e.pointerId === id) m(e); }; p.onpointerup = p.onpointercancel = () => { id = null; palo = [0, 0]; b.style.transform = ''; }; }
  $('tlin').onclick = () => linterna(); $('tpau').onclick = () => pausar(); $('usar').onclick = () => accion(); $('cerrar').onclick = () => cerrarHoja();
  const linterna = () => { if (!J.tieneLin || C.momento === 'alba') return; J.lin = !J.lin; Son.clic(); };
  const pausar = () => { pausa = true; $('menu').hidden = false; $('nuevo').textContent = 'Volver al juego'; $('seguir').hidden = false; $('seguir').textContent = 'Empezar de cero'; if (conPuntero()) document.exitPointerLock(); body.classList.remove('jug'); if (Son.ctx) Son.ctx.suspend(); };
  const reanudar = () => { pausa = false; $('menu').hidden = true; body.classList.add('jug'); Son.iniciar(); atrapar(); $('nuevo').blur(); };

  // ---------- tiempo de juego (se para con la pausa) ----------
  let reloj = 0; const esp = []; const espera = s => new Promise(r => esp.push({ t: reloj + s, r })); const hasta = f => new Promise(r => esp.push({ f, r }));

  // ---------- textos ----------
  let dl = null, op = null, cola = Promise.resolve();
  const di = (q, t, seg) => { const p = cola.then(() => new Promise(r => { $('dlg').className = 'on' + (q === '' ? ' pen' : ''); $('quien').textContent = q; $('txt').textContent = t; $('ops').innerHTML = ''; dl = { fin: reloj + (seg || 1.5 + t.length * .055), min: reloj + .25, r }; })); cola = p; return p; };
  const pienso = t => di('', t); const avanzar = () => { if (dl && reloj > dl.min) dl.fin = 0; };
  const pregunta = (...a) => { const p = cola.then(() => new Promise(r => {
    $('dlg').className = 'on'; $('quien').textContent = ''; $('txt').textContent = ''; $('ops').innerHTML = '';
    a.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; const n = document.createElement('b'); n.textContent = i + 1; b.append(n, t); b.onclick = () => elegir(i); $('ops').append(b); });
    if (!tac) { const h = document.createElement('small'); h.textContent = a.length > 1 ? 'Rueda del ratón y clic, o los números' : 'Clic o 1'; $('ops').append(h); }
    op = { r, n: a.length, sel: 0, t: reloj + .5 }; if (!tac) marcar(0);
  })); cola = p; return p; };
  const marcar = i => { op.sel = (i + op.n) % op.n; $('ops').querySelectorAll('button').forEach((b, k) => b.classList.toggle('sel', k === op.sel)); };
  const elegir = i => { if (!op || i >= op.n) return; const o = op; op = null; $('ops').innerHTML = ''; $('dlg').className = ''; Son.clic(); o.r(i); };
  const obj = t => { $('obj').classList.toggle('on', !!t); if (t) $('obj').textContent = t; }; const cob = t => { $('cob').textContent = t; };
  let hojaR = null; const leer = (html, img) => new Promise(r => { hoja = true; $('hoja').className = img ? 'img' : ''; $('hoja').innerHTML = html; $('papel').hidden = false; Son.papel(); hojaR = r; });
  const cerrarHoja = () => { hoja = false; $('papel').hidden = true; Son.papel(); const r = hojaR; hojaR = null; if (r) r(); };
  const negro = { v: 1, o: 1, k: 1 }; const fundir = (o, s) => { negro.o = o; negro.k = 1 / Math.max(s, .01); return espera(s); };
  const cine = v => body.classList.toggle('cine', v);

  // ---------- cosas que se pueden usar ----------
  const cosas = []; const cosa = (x, y, z, txt, f, si = () => true, r = 2.1) => { const c = { p: new THREE.Vector3(x, y, z), txt, f, si, r }; cosas.push(c); return c; };
  let foco = null; const vd = new THREE.Vector3(), dr = new THREE.Vector3();
  const tapado = p => { const a = cam.position; for (let i = 1; i < 14; i++) { const t = i / 15, x = lerp(a.x, p.x, t), y = lerp(a.y, p.y, t), z = lerp(a.z, p.z, t); if (Math.hypot(x - p.x, y - p.y, z - p.z) < .28) break; for (const c of C.cols) if (c.on && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && z > c.z0 && z < c.z1) return true; } return false; };
  const buscar = () => { let b = null, bs = 1e9; if (J.libre && !op && !hoja) { cam.getWorldDirection(vd); for (const c of cosas) { if (!c.si()) continue; dr.copy(c.p).sub(cam.position); const d = dr.length(); if (d > c.r) continue; const an = Math.acos(lim(dr.dot(vd) / d, -1, 1)), tol = Math.atan(.3 / d) + .07; if (an < tol && an * d < bs && !tapado(c.p)) { bs = an * d; b = c; } } } foco = b; $('mira').className = b ? 'on' : ''; $('usar').className = b ? 'on' : ''; if (b) { const t = typeof b.txt === 'function' ? b.txt() : b.txt; const s = tac ? t : 'E  ' + t; if ($('usar').textContent !== s) $('usar').textContent = s; } else if (J.asiento && J.libre && !op && !hoja) { $('usar').className = 'on'; $('usar').textContent = 'Muévete para levantarte'; } };
  // distancia a la pared que se mira: la linterna se adapta para no quemar los blancos
  const alcance = () => { cam.getWorldDirection(vd); const p = cam.position; for (let d = .3; d < 7; d += .2) { const x = p.x + vd.x * d, y = p.y + vd.y * d, z = p.z + vd.z * d; if (y < 0 || J.y > 2 && y < C.P1) return d; for (const c of C.cols) if (c.on && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && z > c.z0 && z < c.z1) return d; } return 7; };
  const accion = () => { if (hoja) cerrarHoja(); else if (op) { if (reloj > op.t) elegir(op.sel); } else if (foco && J.libre && foco.si()) foco.f(); else avanzar(); };
  const oido = () => ({ x: J.x, y: J.y + 1.6, z: J.z, yaw: J.yaw }); const suena = (x, y, z, f) => Son.en(x, y, z, f, oido());
  const abrir = (id, v) => { const p = C.puertas[id]; p.obj = v ? p.giro : 0; suena(p.x, p.y, p.z, () => Son.bisagra()); };
  for (const id of ['cocina', 'bano', 'dorm']) { const p = C.puertas[id]; const c = cosa(p.x, p.y, p.z, () => p.obj ? 'Cerrar' : 'Abrir', () => abrir(id, !p.obj), () => true, 1.8); c.id = id; }
  // armarios, cajones y horno
  for (const a of C.abribles) cosa(a.p.x, a.p.y, a.p.z, () => (a.obj ? 'Cerrar ' : 'Abrir ') + a.nom, () => { a.obj = a.obj ? 0 : 1; suena(a.p.x, a.p.y, a.p.z, () => a.nom === 'el cajón' ? Son.cajon() : Son.madera()); if (a.obj && a.txt && !a.dicho && !dl && etapa !== 1) { a.dicho = true; pienso(a.txt); } }, () => true, 1.75);
  // nevera: libre siempre, salvo cuando toca encontrarla abierta
  cosa(9.6, 1.2, 4, () => C.nev.obj > .5 ? 'Cerrar la nevera' : 'Abrir la nevera', () => { C.nev.obj = C.nev.obj > .5 ? 0 : 1.9; Son.madera(); if (C.nev.obj && !dl && etapa !== 1) pienso(etapa > 3 && etapa < 6 ? 'No quiero volver a verlo.' : 'Cerveza, mostaza y un limón. Qué nivel.'); }, () => etapa !== 3, 2.2);
  for (const g of C.grifos) cosa(g.p.x, g.p.y, g.p.z, () => (g.on ? 'Cerrar ' : 'Abrir ') + g.nom, () => { g.on = g.g.visible = !g.on; suena(g.p.x, g.p.y, g.p.z, () => Son.clic()); if (g.on && !g.dicho && !dl && etapa !== 1) { g.dicho = true; pienso(g.txt); } }, () => true, 1.9);
  cosa(9.6, .62, -.42, 'Tirar de la cadena', () => suena(9.6, .5, -.4, () => Son.cisterna()), () => true, 1.9);
  for (const [k, x, y, z, n] of C.interruptores) cosa(x, y, z, () => (C.luces[k] && C.hayLuz() ? 'Apagar ' : 'Encender ') + n, () => { Son.clic(); if (!C.hayLuz()) { if (!dl) pienso('Nada. No hay luz en toda la casa.'); return; } C.luces[k] = C.luces[k] ? 0 : 1; C.aplicarLuces(); }, () => !C.habOcupada, 1.7);
  cosa(5.72, .88, 1.02, () => C.tele.on ? 'Apagar la tele' : 'Encender la tele', () => { Son.clic(); if (!C.hayLuz()) { if (!dl) pienso('Sin luz no hay tele.'); return; } C.tele.on = !C.tele.on; }, () => true, 3.4);
  cosa(3.2, .5, .95, 'Sentarte en el sofá', () => { sentar(3.2, .78, Math.PI, 1.08); Son.muelles(); }, () => !J.asiento, 1.9);
  cosa(1.58, .6, 2.07, 'Sentarte en la silla', () => { sentar(1.5, 2.07, Math.PI / 2, 1.14, -.12); Son.madera(); }, () => !J.asiento, 1.7);
  cosa(10.3, C.P1 + .55, 3.9, 'Tumbarte en la cama', () => { sentar(10.85, 3.95, Math.PI / 2, .95, .1); Son.muelles(); }, () => !J.asiento, 1.9);
  cosa(10.55, .6, .75, 'Meterte en la ducha', () => { sentar(10.58, .15, 0, 1.72); C.ducha.on = C.ducha.g.visible = true; }, () => !J.asiento, 1.7);
  cosa(7.1, C.P1 + 1.4, 3.55, () => C.venta.abierta ? 'Cerrar la ventana' : 'Abrir la ventana', () => { C.venta.abierta = C.venta.abierta ? 0 : 1; Son.bisagra(); if (etapa === 2 && !C.venta.abierta && !dl) pienso('Juraría que la había dejado cerrada.'); }, () => true, 2.4);
  const cerca = (x, z, r) => Math.hypot(J.x - x, J.z - z) < r;

  // detalles opcionales
  let visto = {}; const mirarCosa = (x, y, z, txt, fr, si, r) => { let i = 0; cosa(x, y, z, txt, () => { pienso(fr[Math.min(i, fr.length - 1)]); i++; }, () => !dl && (!si || si()), r); };
  cosa(.52, .82, 1.52, 'Hojear tu libro', async () => { visto.libro = true; await leer('<h2>EL PASTOR DE TREVEJO</h2><p>«…el informe no deja lugar a dudas. José Francisco Jiménez Santos bajó esa noche al pueblo. Nadie lo vio, pero todos lo supieron.»</p><p>«Las niñas y su madre aparecieron al alba.»</p><p>En el margen, a lápiz y con tu letra: <i>¿Nadie lo vio? Preguntar al sargento.</i></p>'); pienso(sav.el.duda ? 'Nunca le pregunté al sargento. Lo anoté y seguí escribiendo.' : 'Esa nota es mía. No recuerdo qué me contestó.'); }, () => !dl);
  mirarCosa(.95, .85, 1.62, 'Mirar las latas', ['Cinco cervezas y ni una línea. Buen ritmo.', 'Cinco. Quizá seis.']);
  mirarCosa(2.4, 1.2, 4.6, 'Mirar los libros', ['Once ediciones del mismo libro. Y nada después.']);
  mirarCosa(4.1, 1.6, 4.9, 'Mirar el cuadro', ['La sierra, desde el puente. Al otro lado empiezan Las Hurdes.']);
  mirarCosa(15.45, 2.6, 1.35, 'Mirar la garrafa', ['La garrafa ya estaba aquí cuando alquilé la casa. Huele a aceite viejo.'], null, 2.4);
  mirarCosa(8.62, 1.55, 1.3, 'Mirarte al espejo', ['Tengo cara de llevar un mes sin dormir.', 'No mires tanto rato, Miguel.'], () => J.x > 8.9); { const c = cosas[cosas.length - 1], f = c.f; c.f = () => { J.acerca = 5; J.giro = Math.atan2(Math.sin(Math.PI / 2 - J.yaw), Math.cos(Math.PI / 2 - J.yaw)); J.pit = 0; f(); }; }
  mirarCosa(11.2, C.P1 + .64, 2.83, 'Mirar la foto de la mesilla', ['Antonio, el sargento y yo. El día que salió el libro.'], () => etapa < 2);
  mirarCosa(11, 1.6, 3.1, 'Mirar la foto', ['La presentación del libro. Todo el mundo sonríe. Yo también.']);

  // ---------- el hombre ----------
  const H = { modo: '', t: 0, ruta: null, v: 0, fin: null }; const fg = C.fig;
  const ver = (x, y, z, ry) => { fg.visible = true; fg.position.set(x, y, z); fg.rotation.y = ry; H.modo = 'quieto'; }; const ocultar = () => { fg.visible = false; H.modo = ''; };
  const andar = (a, b, v) => new Promise(r => { ver(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2])); H.modo = 'anda'; H.b = b; H.v = v; H.fin = r; });
  const hombre = dt => { if (!H.modo) return; H.t += dt; if (H.modo === 'quieto') { C.pose(H.pose || 'quieto', H.t); return; } if (H.modo !== 'anda') return; C.pose('anda', H.t * H.v * 4.2); const b = H.b, dx = b[0] - fg.position.x, dz = b[2] - fg.position.z, d = Math.hypot(dx, dz), m = H.v * dt; fg.rotation.y = Math.atan2(dx, dz); if (d < m + .02) { H.modo = 'quieto'; const f = H.fin; H.fin = null; if (f) f(); return; } fg.position.x += dx / d * m; fg.position.z += dz / d * m; };
  // luz fría puesta a mano sobre él (usa la lámpara de baño y dormitorio)
  const foco3 = (x, y, z, i, col = 0x9fd0f5, alc = 6) => { C.habOcupada = true; L.hab.color.set(col); L.hab.distance = alc; L.hab.position.set(x, y, z); L.hab.intensity = i; }; const sinFoco = () => { C.habOcupada = false; C.aplicarLuces(); };

  // ---------- relámpagos ----------
  const Ray = { k: 0, prox: 8, seq: [] }; const rayo = (cer = 1, son = true) => { Ray.seq = sav.aj.suave ? [[0, .35], [.7, .25], [1.6, 0]] : [[0, 1], [.09, .15], [.2, .8], [.34, .1], [.9, 0]]; Ray.t = 0; if (son) Son.trueno(cer); };
  const cielo = dt => { if (C.momento === 'alba') return; if (Ray.seq.length) { Ray.t += dt; let a = Ray.seq[0]; for (const s of Ray.seq) if (Ray.t >= s[0]) a = s; Ray.k = lerp(Ray.k, a[1], sav.aj.suave ? .05 : .45); if (Ray.t > 2.4) { Ray.seq = []; Ray.k = 0; } C.destello(Ray.k); } if (jugando && (Ray.prox -= dt) < 0) { Ray.prox = 13 + Math.random() * 16; rayo(.35 + Math.random() * .3); } };

  // ---------- guion ----------
  const marca = n => { etapa = n; C.cab.visible = n >= 3 && n < 6; if (n > 0) { sav.et = n; guardar(); } };
  const vibra = async f => { while (f()) { Son.vibrar(); C.M.mpan.emissiveIntensity = 1; await espera(1.1); C.M.mpan.emissiveIntensity = .3; await espera(1.1); } C.M.mpan.emissiveIntensity = 0; };
  const poner = (x, y, z, yaw, pit = 0) => Object.assign(J, { x, y, z, yaw, pit });
  const rotulo = async (t, s) => { $('carta').textContent = t; await espera(s); $('carta').textContent = ''; };

  const inicio = async () => {
    marca(0); C.foto(false); C.ambiente('noche'); C.pantalla('CAPÍTULO 8'); Son.tiempo('tormenta'); Son.tension(0); poner(3, 0, 1.45, Math.PI / 2 - .1, -.1); J.libre = false; J.ojos = .95; negro.v = 1;
    await espera(.6); await rotulo('La Pesga, norte de Cáceres\nDiciembre, 23:45', 3.6); fundir(0, 2.5); let c = true; vibra(() => c); await espera(1.6);
    await pienso('El móvil. A estas horas solo puede ser Antonio.'); J.ojos = 1.62; J.libre = true; J.mira = true; obj('Coge el móvil, está en la mesa'); etapa = .5;
    await new Promise(r => { cogeMovil = r; }); c = false; C.movil.visible = false; Son.clic(); etapa = 1; obj('Habla con Antonio. Puedes andar por la casa'); cob('Antonio, en llamada'); await llamada();
  };
  let cogeMovil = null; cosa(.92, .78, 2.55, 'Coger el móvil', () => { const r = cogeMovil; cogeMovil = null; if (r) r(); }, () => !!cogeMovil);

  const llamada = async () => {
    await di('Miguel', '¿Diga?'); await di('Antonio', '¡Miguel, buenas noches! Perdona las horas. ¿Has conseguido pasar ya del capítulo 8?');
    const a = await pregunta('Qué va. Aún no lo he empezado.', 'Casi lo tengo.', 'Son las doce de la noche, Antonio.');
    if (a === 0) await di('Antonio', 'Buf. Sabes que no me gusta decirte esto, pero los de arriba ya están metiendo prisa.'); if (a === 1) await di('Antonio', '«Casi» me dijiste en octubre, Miguel. Los de arriba ya están metiendo prisa.'); if (a === 2) await di('Antonio', 'Ya, ya lo sé. Pero los de arriba no duermen, y están metiendo prisa.');
    await di('Antonio', 'O sales rentable o fuera, ya sabes cómo es esta gente. Desde aquel libro del asesino no has vuelto a estar arriba. ¿Cómo se llamaba?'); await di('Miguel', 'El pastor de Trevejo.'); await di('Antonio', '¡Ese! La gente quiere cosas así.');
    const b = await pregunta('Aquel tío estaba loco. Déjalo donde está.', 'Hubo cosas de ese caso que nunca me cuadraron.', '(No decir nada)'); sav.el.duda = b === 1; sav.el.pastor = b; guardar();
    if (b === 0) await di('Antonio', 'Pues por eso. Los locos venden, y ese ya se pudrió en la cárcel.'); if (b === 1) { await di('Antonio', '¿Ahora? Miguel, el informe te lo dio la Guardia Civil. Tú solo lo contaste.'); await di('Miguel', 'Ya. Eso me digo.'); } if (b === 2) await di('Antonio', '¿Miguel? ¿Sigues ahí?');
    await di('Antonio', 'Tú piénsalo. Una historia así, y volvemos a… Mig… ¿me oy…?', 3); cob('Sin cobertura'); await di('Miguel', '¿Antonio? ¿Hola?', 1.8);
    apagon();
  };

  const apagon = async cargada => {
    marca(2); if (cargada) { C.ambiente('apagon'); C.movil.visible = false; poner(3, 0, 2.8, -Math.PI / 2); J.libre = J.mira = true; Son.tiempo('tormenta'); fundir(0, 1.5); } else { rayo(1); await espera(.18); C.ambiente('apagon'); Son.clic(); }
    C.foto(true); C.venta.abierta = 1; C.pantalla('CAPÍTULO 8'); cob('Sin cobertura'); J.tieneLin = true; Son.tension(.3); if (!cargada) { await espera(1); await di('Miguel', '¡Joder con la tormenta!', 2); }
    obj(tac ? 'Enciende la linterna con el botón Luz' : 'Pulsa F para encender la linterna'); await hasta(() => J.lin); await espera(1.6); suena(10, 4, 3.5, () => { Son.golpe(); Son.golpe(); }); await espera(1); await pienso('Eso ha sido arriba.'); obj('Sube a ver qué ha sido ese golpe');
    await hasta(() => J.x > 12.5 || etapa > 2); if (etapa === 2) suena(9, 4.5, 1, () => Son.crujido());
  };

  // dormitorio
  cosa(10.75, C.P1 + .08, 2.75, 'Recoger la foto rota', async () => {
    marca(2.5); levantar(); C.marcoF.visible = false; J.libre = J.mira = false; obj(''); Son.tension(.5);
    const paso3 = x => suena(x, C.P1, 1, () => { Son.paso(2.2); if (Math.random() < .5) Son.crujido(); });
    const pasos = (async () => { await espera(1.6); for (const x of [6.3, 6.8, 7.3, 7.7]) { paso3(x); await espera(.8); } })(); // empiezan mientras miras la foto
    await leer('<h2>Una foto antigua</h2><p>Tres hombres delante de una librería de Cáceres. Antonio, tú, y el sargento que te pasó el informe.</p><p>Detrás, a bolígrafo: <i>«Al escritor, que supo no hacer preguntas.»</i></p>');
    J.mira = true; await pasos; di('', '(Alguien se ha parado en el pasillo)', 2.6); suena(8.4, C.P1 + 1.5, 1.2, () => Son.respira(1.6)); await espera(2.3);
    const p = C.puertas.dorm; Son.tension(.85); if (Math.abs(p.obj) < .1) { suena(p.x, p.y, p.z, () => Son.chirrido()); p.lento = .9; p.obj = p.giro; p.c.on = false; await espera(2.6); p.lento = 0; }
    foco3(7, C.P1 + 1.9, .45, 2.4); andar([6.4, C.P1, 1.05], [11.9, C.P1, 1.05], 1.15).then(() => { ocultar(); sinFoco(); }); for (let i = 0; i < 8; i++) { paso3(6.4 + i * .66); await espera(.57); }
    await di('Miguel', '¿Hola?', 1.4); for (let i = 0; i < 6; i++) { suena(13.5, 2.4 - i * .4, i < 3 ? 1 : 2.5, () => Son.paso(2)); await espera(.27); } suena(8, 1, 3.2, () => { Son.golpe(); }); J.libre = true; bajar();
  }, () => etapa === 2, 2.4);

  let pita = false; const pitar = async () => { if (pita) return; pita = true; while (pita) { if (Math.hypot(J.x - 9.7, J.z - 3.6) < 9 && J.y < 2.5) suena(9.7, 1.4, 3.6, () => { Son.pitido(); Son.pitido(); }); await espera(1.5); } };
  const bajar = async cargada => {
    marca(3); if (cargada) { base(); poner(10.2, C.P1, 2.4, Math.PI * .7); C.marcoF.visible = false; C.venta.abierta = 0; } C.nev.obj = .3; C.nota.visible = true; if (!C.puertas.cocina.obj) { C.puertas.cocina.obj = C.puertas.cocina.giro; C.puertas.cocina.c.on = false; } obj('Vuelve abajo'); if (!cargada) await pienso('Hay alguien en la casa. Tengo que encontrar cobertura.');
    pitar(); await hasta(() => J.y < .3 && J.x < 13); if (etapa !== 3) return; obj('Algo pita en la cocina'); await pienso('¿La nevera? No hay luz en toda la casa.');
  };
  cosa(9.6, 1.2, 4, 'Abrir la nevera', async () => {
    marca(3.5); levantar(); pita = false; C.nev.obj = 1.9; Son.bisagra(); J.libre = false; J.mira = true; await espera(.55); Son.susto(); Son.tension(1); await espera(.5); await di('Miguel', '¡Dios!', 1.2);
    const x = J.x, z = J.z; for (let i = 0; i < 26; i++) { const k = i / 25; if (!choca(x, lerp(z, 5.3, k), 0)) J.z = lerp(z, 5.3, k); await espera(.02); } J.libre = true; for (let i = 0; i < 3; i++) { Son.latido(); await espera(.9); } if (etapa === 3.5) { obj('Date la vuelta'); }
  }, () => etapa === 3, 2.2);
  cosa(9.5, 1.55, 6.7, 'Leer la nota', async () => { marca(4); obj(''); await leer('<img src="nota.jpg" alt="Papel clavado con un cuchillo. Pone: Cuenta la verdad">', true); await espera(1.2); golpes(); }, () => etapa === 3.5, 2.4);

  const golpes = async cargada => {
    if (cargada) { base(); poner(9.4, 0, 5.4, 0); C.marcoF.visible = false; C.venta.abierta = 0; C.nota.visible = true; C.nev.obj = 1.9; const p = C.puertas.cocina; p.obj = p.giro; p.c.on = false; C.sombras(); await espera(1); }
    const toc = v => suena(5.05, 1.4, 5, () => Son.puerta(3, v)); marca(4); if (C.puertas.entrada.obj) { abrir('entrada', false); Son.tiempo('tormenta'); await espera(1.5); } toc(2); await espera(1.6); await di('Miguel', '¿Quién es?', 1.6); await pienso('Nadie contesta.'); llaman = true; obj('Mira por la mirilla de la puerta de entrada'); while (etapa === 4) { await espera(11); if (etapa === 4 && !mirando) toc(1.7); }
  };
  let mirando = false, llaman = false;
  const asomar = v => { $('mirilla').hidden = !v; mirando = v; J.libre = J.mira = !v; J.vista = v ? { x: 5.05, y: 1.5, z: 5.13, yaw: Math.PI, pit: -.03, fov: 92 } : null; if (v) { levantar(); foco3(4.75, 2.1, 5.5, 2.1, 0xc4e2f2, 5); C.M.piloto.emissiveIntensity = 1; } else { sinFoco(); C.M.piloto.emissiveIntensity = 0; ocultar(); } };
  const VOLVER = 'Apartarte de la puerta';
  cosa(5.05, 1.5, 4.95, 'Mirar por la mirilla', async () => {
    asomar(true); if (etapa !== 4) { await espera(.6); await pregunta(VOLVER); asomar(false); return; }
    obj(''); ver(5.05, -.02, 6.35, Math.PI); suena(5.05, 1.5, 5.6, () => Son.respira(1.2)); await espera(1.6); const r = await pregunta('¿Qué quiere?', '¡Váyase o llamo a la policía!', '(Contener la respiración)', VOLVER);
    if (r === 3) { asomar(false); J.pit = 0; obj('Sigue ahí fuera. Vuelve a la mirilla cuando te atrevas'); return; }
    sav.el.puerta = r; guardar(); if (r === 0) await di('Miguel', '¿Qué quiere de mí?'); if (r === 1) await di('Miguel', '¡Váyase! ¡Váyase o llamo a la policía!'); if (r === 2) await espera(1.8);
    for (let i = 0; i < 20; i++) { fg.position.z -= .023; await espera(.03); } await di('El hombre', ['Lo mismo que dice el papel.', 'Llame. Ellos ya se saben la historia.', 'Le oigo respirar, Miguel.'][r]);
    rayo(1); await espera(.45); L.hab.intensity = 0; C.M.piloto.emissiveIntensity = 0; await espera(.5); ocultar(); L.hab.intensity = 2.1; C.M.piloto.emissiveIntensity = 1; await espera(1.1); await pienso('Ya no está.'); asomar(false); J.pit = -.2; await espera(.4); C.cap1.visible = true; Son.papel(); marca(4.5); obj('Recoge el papel del suelo'); pienso('Ha metido algo por debajo de la puerta.');
  }, () => !mirando && !C.puertas.entrada.obj && !(J.z > 5 && J.x < 6.9) && etapa !== 5.6 && (etapa === 4 ? llaman : !dl), 1.9);
  cosa(5.06, .06, 4.55, 'Recoger el papel', async () => { marca(5); C.cap1.visible = false; await leer('<h2>CAPÍTULO 1</h2><p>El resto de la hoja está en blanco.</p>'); pendrive(); }, () => etapa === 4.5, 2.4);

  const pendrive = async cargada => { if (cargada) { base(); poner(4.6, 0, 4, Math.PI * .35); C.marcoF.visible = false; C.venta.abierta = 0; C.nota.visible = true; } marca(5); C.pen.visible = true; C.pantalla('cuenta_la_verdad', 'Reproducir audio', false); L.port.intensity = 1.8; Son.tension(.4); obj('Escucha el audio del portátil'); await pienso('El portátil se ha encendido solo. Y ese pendrive no es mío.'); };
  cosa(.7, .95, 2.05, () => etapa === 5 ? 'Reproducir el audio' : 'Mirar el portátil', async () => {
    if (etapa !== 5) { if (!dl) pienso('Capítulo 8. Y el cursor, parpadeando.'); return; }
    marca(5.2); obj(''); Son.clic(); const V = 'Voz grabada';
    await di(V, 'Hola, Miguel. No sabes quién soy, pero yo sí sé quién eres tú.'); await di(V, 'Hace años escribiste sobre mi padre, José Francisco Jiménez Santos. Tú lo conoces como el pastor de Trevejo.'); await di(V, 'Mi padre no mató a nadie. Confundieron su nombre con el de otro, y a quien era rojo no se le preguntaba dos veces.');
    await di(V, 'A mi madre la mataron. A él lo torturaron hasta que se murió en la cárcel. Yo era un niño, y me escapé.'); if (sav.el.duda) await di(V, 'En tu libro escribiste que nadie lo vio bajar al pueblo. Lo tenías delante, y seguiste escribiendo.'); else await di(V, 'Y luego llegaste tú, y lo vendiste en las estaciones de tren.');
    await di(V, 'Los guardias ya están muertos. No quiero venganza. Quiero que nadie vuelva a llamar asesino a mi padre.'); await di(V, 'Cuenta la verdad.', 3); await espera(1.2); suena(5.05, 1.4, 5, () => Son.puerta(3, 2)); await espera(1.4); marca(5.4); obj('Abre la puerta');
  }, () => (etapa === 5 || !dl) && etapa !== 5.2 && etapa < 6);
  cosa(5.05, 1.05, 5, () => C.puertas.entrada.obj ? 'Cerrar la puerta' : 'Abrir la puerta', async () => {
    const p = C.puertas.entrada; if (etapa >= 4 && etapa < 5.4) { if (!dl) pienso(etapa < 4.5 ? 'Ni loco abro esta puerta.' : 'Puede seguir ahí. No abro.'); return; }
    if (etapa !== 5.4) { if (p.obj && cerca(p.x, p.z, .6)) return; abrir('entrada', !p.obj); if (C.momento !== 'alba') Son.tiempo(p.obj ? 'fuera' : 'tormenta'); return; }
    if (!p.obj) { abrir('entrada', true); Son.tiempo('fuera'); rayo(.9); await espera(1); await pienso('No hay nadie. Solo la lluvia y los olivos.'); obj('Cierra la puerta'); abierta = true; }
    else if (abierta && J.z < 4.9) { abierta = false; abrir('entrada', false); Son.tiempo('tormenta'); obj(''); final(); }
  }, () => etapa !== 5.6, 2.6); let abierta = false;

  const final = async () => {
    marca(5.6); sav.et = 5; guardar(); J.libre = false; J.mira = true; Son.tension(1); for (let i = 0; i < 2; i++) { Son.latido(); await espera(1); } J.lin = false; Son.clic(); await espera(.8); await pienso('No. Ahora no.'); Son.paso(1.3, .5); await espera(.35); Son.paso(1.3, .3);
    J.libre = J.mira = false; const hacia = async (x, z, n) => { const a = J.yaw; let d = Math.atan2(J.x - x, J.z - z) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); for (let i = 1; i <= n; i++) { J.yaw = a + d * i / n; J.pit = lerp(J.pit, 0, .25); await espera(.016); } };
    const en = k => [lerp(5.72, J.x, k), lerp(2.55, J.z, k)], S = sav.aj.suave; const flash = async (k, pose, luz, t) => { const [x, z] = en(k); H.pose = pose; ver(x, 0, z, Math.atan2(J.x - x, J.z - z)); C.pose(pose, H.t); await hacia(x, z, 1); foco3(lerp(x, J.x, .55) - .75, 2.15, lerp(z, J.z, .55), S ? luz * .6 : luz); await espera(t); ocultar(); L.hab.intensity = 0; };
    await hacia(5.8, 2.5, 26); suena(6.3, 1.6, 2.5, () => Son.respira(2.4)); await espera(1.7);
    rayo(1, false); Son.trueno(.8); await flash(0, 'quieto', 5, .5); await espera(1); for (const k of [.1, .22, .34]) { suena(en(k)[0], 0, en(k)[1], () => Son.paso(3)); await espera(.17); }
    rayo(1, false); await flash(.42, 'corre', 5, .24); for (const k of [.55, .7]) { suena(en(k)[0], 0, en(k)[1], () => Son.paso(3.4)); await espera(.15); }
    Son.susto(); J.temblor = 1; const dist = Math.hypot(J.x - 5.72, J.z - 2.55); await flash(1 - .62 / dist, 'agarra', 3.4, S ? .8 : .55); J.temblor = 0; H.pose = null;
    negro.v = negro.o = 1; sinFoco(); Son.golpe(); Son.tiempo('calma'); Son.tension(0); await espera(1.4); suena(J.x + .3, 1.6, J.z, () => Son.respira(1.6)); await di('El hombre', 'Cuéntala.', 2.4); await espera(1.6); alba();
  };

  const alba = async cargada => {
    marca(6); levantar(); for (const g of C.grifos) g.on = g.g.visible = false; C.tele.on = false; if (C.puertas.entrada.obj) abrir('entrada', false); C.ambiente('alba'); L.port.intensity = .4; C.nev.obj = 0; C.nota.visible = false; C.pen.visible = true; C.marcoF.visible = false; C.venta.abierta = 0; J.lin = false; C.movil.visible = true; C.pantalla('CAPÍTULO 8'); Son.tiempo('calma'); cob(''); C.sombras(); poner(3, 0, 1.45, Math.PI / 2 - .1, .1); J.ojos = .8; J.libre = false; J.mira = true; pajaros(); await fundir(0, 4);
    await pienso('El sofá. Los pájaros. Una pesadilla, y ya está.'); J.ojos = 1.62; J.libre = true; obj('Mira tu móvil, o sal a que te dé el aire'); await new Promise(r => { cogeMovil = r; }); Son.clic(); await di('Antonio, mensaje', 'Buenos días, Miguel. Anoche se cortó y no pude volver a llamarte. Dime cómo va el capítulo 8.'); await pienso('El pendrive sigue ahí.'); etapa = 6.5; obj('Acércate al portátil');
  };
  const pajaros = async () => { while (etapa >= 6) { Son.pajaro(); await espera(1.5 + Math.random() * 4); } };
  cosa(5, .9, 20.8, 'Mirar hacia el puente', () => pienso('El puente. Al otro lado empiezan Las Hurdes. Si alguien se acuerda del pastor, vive allí.'), () => etapa >= 6 && !dl, 3.2);
  cosa(.7, .95, 2.05, 'Abrir el pendrive', async () => {
    etapa = 7; J.libre = false; cine(true); obj(''); await leer('<h2>cuenta_la_verdad</h2><p>acta_original_1968.pdf<br>nombres.txt<br>fotos_trevejo<br>carta_de_mi_madre.jpg</p><p>En el acta, el nombre del detenido está tachado y escrito encima. El segundo apellido no coincide.</p>'); await pienso('No fue una pesadilla.'); Son.vibrar(); await espera(1); await di('Antonio', '¡Miguel! ¿Ya estás despierto? ¿Cómo llevas el capítulo 8?');
    const r = await pregunta('Olvídate del capítulo 8. Tengo algo mejor.', 'Antonio, el libro del pastor era mentira.', 'Bien. Sigo con ello.'); sav.el.final = r; guardar();
    if (r === 0) { await di('Antonio', '¡Eso quería oír! ¿Venderá?', 2.6); await pienso('No le dije que no.'); } if (r === 1) { await di('Antonio', 'Miguel, piensa bien lo que vas a decir. Hay contratos. Está tu nombre.', 3.5); await di('Miguel', 'Y el suyo.', 2); } if (r === 2) { await pienso('Cerré la carpeta. El cursor seguía parpadeando.'); }
    await fundir(1, 1.5); if (r !== 2) { for (let i = 0; i < 22; i++) { Son.tecla(); await espera(.07 + Math.random() * .14); } $('carta').innerHTML = '<img src="capitulo.jpg" alt="Capítulo 1. La verdad oculta" style="width:min(820px,90vw);display:block">'; await espera(5); }
    await rotulo(['Vas a contar la verdad. O a venderla.\nTodavía no lo sabes.', 'Vas a contar la verdad.\nPrimero tendrás que demostrarla.', 'Esa noche volvieron a llamar a la puerta.'][r], 5.5); await rotulo('La historia sigue al otro lado del puente.', 4.5); $('carta').textContent = 'El pastor de Trevejo\nPrototipo de la primera noche'; await espera(3.5);
    delete sav.et; guardar(); location.reload();
  }, () => etapa === 6.5);

  const base = () => { C.ambiente('apagon'); C.movil.visible = false; J.tieneLin = J.lin = true; J.libre = J.mira = true; Son.tiempo('tormenta'); Son.tension(.6); cob('Sin cobertura'); fundir(0, 1.5); };
  const cargar = e => e >= 6 ? alba(true) : e >= 5 ? pendrive(true) : e >= 4 ? golpes(true) : e >= 2.5 ? bajar(true) : e >= 2 ? apagon(true) : inicio();

  // ---------- menú ----------
  if (sav.et) { $('seguir').hidden = false; }
  const arrancar = e => { jugando = true; reanudar(); cargar(e); };
  $('nuevo').onclick = () => { if (jugando) return reanudar(); delete sav.et; sav.el = {}; guardar(); arrancar(0); };
  $('seguir').onclick = () => { if (jugando) { delete sav.et; guardar(); location.reload(); return; } arrancar(sav.et); };

  // ---------- bucle ----------
  const giraA = (o, k, v, dt) => { o[k] = lerp(o[k], v, 1 - Math.exp(-dt * 5)); };
  let ant = performance.now(), ojosA = 1.62, tm = 0, linI = 0; const q1 = new THREE.Vector3(3, 1.2, 2.4);
  { const g = new THREE.Vector3(), c0 = new THREE.Color(); let i0 = 0; esp2.antes = e => { C.miguel.ver(jugando && !J.vista); const l = L.flexo; g.copy(l.position); i0 = l.intensity; c0.copy(l.color); if (e.id === 'bano' && !J.lin && C.luces.bano && C.hayLuz()) { l.position.set(8.8, 1.75, cam.position.z - .3); l.color.set(0xffd9b0); l.intensity = .45; } if (e.id === 'bano' && J.lin) { l.position.set(8.72, 1.62, cam.position.z + .05); l.color.set(0xe6f0fa); l.intensity = .26 * lim(-Math.cos(J.yaw - Math.PI / 2 + Math.PI), .15, 1); } }; esp2.despues = () => { C.miguel.ver(false); const l = L.flexo; l.position.copy(g); l.intensity = i0; l.color.copy(c0); }; }
  const ambientes = dt => { // agua, tele
    L.techo.intensity = J.y < 1.6 ? C.techo || 0 : 0; let ag = 0; for (const g of C.grifos) if (g.on) { ag = Math.max(ag, (g === C.ducha ? 1.5 : .8) / (1 + 1.1 * Math.max(0, Math.hypot(J.x - g.p.x, J.z - g.p.z, (J.y + 1.4 - g.p.y) * 2) - .8))); g.g.position.x += Math.sin(tm * 60) * .0004; g.g.scale.x = 1 + Math.sin(tm * 23) * .12; } Son.agua(ag);
    const t = C.tele; if (!C.hayLuz()) t.on = false; C.M.tele.emissiveIntensity = t.on ? .9 : 0; t.t += dt; if (t.t > .11) { t.t = 0; if (t.on) t.pinta(tm); Son.tele(t.on ? 1 / (1 + .5 * Math.hypot(J.x - 5.7, J.z - 1, J.y * 2)) : 0); }
  };
  const cuadro = dt => {
    tm += dt; if (jugando && !pausa) {
      reloj += dt; for (let i = esp.length - 1; i >= 0; i--) { const e = esp[i]; if (e.f ? e.f() : reloj >= e.t) { esp.splice(i, 1); e.r(); } } if (dl && reloj > dl.fin) { const d = dl; dl = null; if (!op) $('dlg').className = ''; d.r(); }
      if (!hoja) { mover(dt); buscar(); hombre(dt); } J.y = lerp(J.y, C.alto(J.x, J.z, J.y), 1 - Math.exp(-dt * 16));
    }
    if (!pausa || !jugando) { cielo(dt); if (C.lluvia.visible) C.llover(dt); }
    let mueve = false; for (const k in C.puertas) { const p = C.puertas[k], b = p.a;
      if (p.ult !== p.obj) { p.ult = p.obj; if (Math.abs(p.a) < .03) p.mt = .5; } p.mt = Math.max(0, p.mt - dt); p.man.rotation.z = -p.bis * Math.sin(Math.min(1, p.mt / .5) * Math.PI) * .5 * -1;
      if (p.mt < .28) { giraA(p, 'a', p.obj, dt * (p.lento ? .28 : 1)); const mg = Math.abs(p.a) < Math.abs(b) ? .21 + .16 * lim(1 - Math.abs(p.a) / .5, 0, 1) : .21; if (p.a !== b && jugando && Math.abs(J.y - p.y0) < 1.2 && hojaD(p, J.x, J.z) < mg - .01) { // empuja al jugador; si no cabe, la puerta espera
        const s = Math.sign(p.a - b), tx = -p.bis * Math.sin(p.a) * s, tz = p.bis * Math.cos(p.a) * s, f = mg - hojaD(p, J.x, J.z) + .005; if (!J.asiento && !choca(J.x + tx * f, J.z + tz * f, J.y, p)) { J.x += tx * f; J.z += tz * f; } else p.a = b; } }
      p.c.on = Math.abs(p.a) < .03; p.g.rotation.y = -p.a; if (Math.abs(p.obj - b) > .02) mueve = true; } for (const o of C.abribles) { if (Math.abs(o.obj - o.a) < .002) continue; giraA(o, 'a', o.obj, dt); mueve = true; for (const q of o.piezas) { if (q.eje === 'z') q.g.position.z = o.a * q.max; else q.g.rotation[q.eje === 'rx' ? 'x' : 'y'] = o.a * q.max; } } if (Math.abs(C.nev.obj - C.nev.a) > .02) mueve = true; giraA(C.nev, 'a', C.nev.obj, dt); C.nev.g.rotation.y = C.nev.a; const ln = C.nev.a > .06 && (C.hayLuz() || etapa >= 3) ? .55 + Math.min(.45, C.nev.a) : 0; L.nev.intensity = ln * 2.4; C.M.nevera.emissiveIntensity = ln * .45; if (mueve) C.sombras(); ambientes(dt); giraA(C.venta, 'a', C.venta.abierta, dt); C.hoja.rotation.y = C.venta.a * 1.3; C.hoja2.rotation.y = -C.venta.a * 1.1; C.visD.rotation.x = 0; C.visD.position.x = 7.2 + C.venta.a * (.12 + Math.sin(tm * 2.1) * .1); C.visD.rotation.y = Math.PI / 2 + C.venta.a * Math.sin(tm * 1.7) * .12; C.colg.rotation.x = Math.sin(tm * 1.1) * .03;
    if (jugando) { ojosA = lerp(ojosA, J.ojos, 1 - Math.exp(-dt * 2.5)); const b = Math.sin(J.paso / .78 * Math.PI) * .028 * J.bob; const kd = Math.exp(-dt * 6); des.x *= kd; des.z *= kd; if (J.giro) { const g = J.giro * (1 - kd); J.yaw += g; J.giro -= g; if (Math.abs(J.giro) < .01) J.giro = 0; }
      const q = J.vista, tb = J.temblor ? .016 : 0; if (q) { cam.position.set(q.x, q.y, q.z); cam.rotation.set(q.pit + Math.sin(tm * .9) * .006, q.yaw + Math.sin(tm * .6) * .01, 0); } else { J.acerca = Math.max(0, (J.acerca || 0) - dt); if (J.bob > .3) J.acerca = 0; J.inc = lerp(J.inc || 0, J.acerca > 0 ? 1 : 0, 1 - Math.exp(-dt * 3)); cam.position.set(J.x + des.x - Math.sin(J.yaw) * .42 * J.inc, J.y + ojosA + b - .05 * J.inc, J.z + des.z - Math.cos(J.yaw) * .42 * J.inc); cam.rotation.set(J.pit + tb * Math.sin(tm * 71), J.yaw + tb * Math.sin(tm * 57), tb * 2 * Math.sin(tm * 43)); }
      const fv = q ? q.fov : cam.aspect < 1 ? 82 : 68; if (cam.fov !== fv) { cam.fov = fv; cam.updateProjectionMatrix(); } } else { cam.position.set(4.7 + Math.sin(tm * .12) * .15, 1.5, 3.9); cam.lookAt(q1.x - 2.4, 1.05, q1.z - .5); }
    if (J.lin) { linI = lerp(linI || 4, 2.4 * Math.pow(lim(alcance(), .5, 7), 1.12), 1 - Math.exp(-dt * 6)); } else linI = 0; L.lin.intensity = J.vista ? 0 : linI; const s = Math.sin(J.yaw), c = Math.cos(J.yaw); L.lin.position.set(cam.position.x + c * .16, cam.position.y - .22, cam.position.z - s * .16); cam.getWorldDirection(vd); L.lin.target.position.copy(cam.position).addScaledVector(vd, 5);
    if (negro.v !== negro.o) negro.v = negro.v < negro.o ? Math.min(negro.o, negro.v + dt * negro.k) : Math.max(negro.o, negro.v - dt * negro.k); $('negro').style.opacity = jugando ? negro.v : 0;
    C.miguel.pon(cam, J, dt, tm); luz.pinta(tm);
  };
  const bucle = t => { requestAnimationFrame(bucle); const dt = Math.min(.05, (t - ant) / 1000); ant = t; cuadro(dt); };
  $('carga').remove(); requestAnimationFrame(bucle);
  window.juego = { J, C, sav, cosas, mover: (n, dt = .05) => { for (let i = 0; i < n; i++) cuadro(dt); }, luz, foto: () => luz.pinta(tm, true), get etapa() { return etapa; }, get foco() { return foco && (typeof foco.txt === 'function' ? foco.txt() : foco.txt); }, get opciones() { return !!op; }, get hoja() { return hoja; }, tec, choca, cargar: arrancar };
}
