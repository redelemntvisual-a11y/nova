// Control, interacción y guion.
{
  const $ = i => document.getElementById(i), C = Casa, L = C.L, body = document.body;
  const lerp = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const ren = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
  const tac = matchMedia('(pointer:coarse)').matches; if (tac) body.classList.add('tac');
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping;
  const cam = new THREE.PerspectiveCamera(68, 1, .05, 460); cam.rotation.order = 'YXZ'; C.scene.add(cam);
  const talla = () => { ren.setPixelRatio(Math.min(devicePixelRatio, tac ? 1.25 : 1.5)); ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 82 : 68; cam.updateProjectionMatrix(); if (luz) luz.talla(); }; let luz = null; addEventListener('resize', talla); talla();

  // ---------- ajustes y partida ----------
  const CL = 'pastor-trevejo-1'; let sav = {}; try { sav = JSON.parse(localStorage.getItem(CL)) || {}; } catch (e) { sav = {}; }
  const guardar = () => { try { localStorage.setItem(CL, JSON.stringify(sav)); } catch (e) { /* sin almacenamiento */ } };
  sav.aj = Object.assign({ brillo: 1.2, sens: 1, vol: .8, suave: matchMedia('(prefers-reduced-motion:reduce)').matches, cal: tac ? 'movil' : 'alta' }, sav.aj); sav.el = sav.el || {};
  const aplicar = () => { ren.toneMappingExposure = sav.aj.brillo; Son.vol(sav.aj.vol); };
  ['brillo', 'sens', 'vol'].forEach(k => { $(k).value = sav.aj[k]; $(k).oninput = () => { sav.aj[k] = +$(k).value; aplicar(); guardar(); }; });
  $('suave').checked = sav.aj.suave; $('suave').onchange = () => { sav.aj.suave = $('suave').checked; guardar(); }; aplicar();
  luz = Luz.crear(ren, C.scene, cam, C); luz.poner(sav.aj.cal); const esp2 = luz.espejo = Espejo.crear(ren, C.scene, cam, C); $('cal').value = sav.aj.cal; $('cal').onchange = () => { sav.aj.cal = $('cal').value; luz.poner(sav.aj.cal); guardar(); };
  $('ctl').innerHTML = tac ? '<b>Palanca izquierda</b> para andar. <b>Arrastra</b> la pantalla para mirar. Los botones salen cuando puedes usar algo.' : '<b>WASD</b> andar, <b>Mayús</b> deprisa, <b>ratón</b> mirar, <b>E</b> o clic para usar, <b>F</b> linterna, <b>C</b> agacharte, <b>Q</b> bajar del coche, <b>G</b> tirar piedras, <b>rueda y clic</b> responder, <b>Esc</b> pausa.';

  // ---------- jugador ----------
  const J = { x: 7.2, y: 0, z: -2.35, yaw: Math.PI / 2, pit: 0, lin: false, libre: false, paso: 0, bob: 0, ojos: 1.62, tieneLin: false };
  let intemp = 0, ojosA = 1.62, ladeoA = 0, jugando = false, pausa = true, etapa = 0, hoja = false;
  const tec = {}; let palo = [0, 0];
  // hoja de la puerta como tabique que gira: distancia del jugador a la hoja
  const hojaD = (p, x, z, a = p.a) => { const [ux, uz] = p.dir(a), dx = x - p.hx, dz = z - p.hz, k = lim(dx * ux + dz * uz, 0, p.w); return Math.hypot(dx - ux * k, dz - uz * k); };
  const choca = (x, z, y, sin) => { for (const k in C.puertas) { const p = C.puertas[k]; if (!p.corre && p !== sin && Math.abs(p.a) > .03 && Math.abs(y - p.y0) < 1.2 && hojaD(p, x, z) < .21 && hojaD(p, x, z) <= hojaD(p, J.x, J.z)) return true; } const r = .23; for (const c of C.cols) if (c.on && x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r && y + (J.agach ? 1.02 : 1.65) > c.y0 && y + .35 < c.y1) return true; return C.limite(x, z) || C.alto(x, z, y) - y > .46; };
  const pisa = () => { const { x, z } = J; if (J.nada) return 'agua'; if (!C.dentro(x, z, J.y)) return J.y > 2 && C.enFinca(x, z, 0) || C.enSenda(x, z, .9) || !C.enFinca(x, z, 0) && z > 34 && J.x > -28 && !C.enSenda(x, z, 3) || x > 13.6 && x < 17.9 && z > 6.3 && z < 10.1 ? 'gres' : 'hierba'; if (C.enEscalera(x, z)) return 'gres'; if (J.y > 2) return x > 4.55 && x < 6.95 && z > 15.05 ? 'gres' : 'madera'; return z < 2 ? x > 3.4 && x < 7.1 && z < -.4 && z > -2.6 ? 'tela' : 'madera' : 'gres'; };
  const mover = dt => {
    if (J.coche) { conducir(dt); return; }
    let f = (tec.KeyW || tec.ArrowUp ? 1 : 0) - (tec.KeyS || tec.ArrowDown ? 1 : 0) - palo[1], s = (tec.KeyD || tec.ArrowRight ? 1 : 0) - (tec.KeyA || tec.ArrowLeft ? 1 : 0) + palo[0];
    const l = Math.hypot(f, s); if (J.asiento && l > .5 && J.libre && reloj > J.asiento.t) { levantar(); return; } if (l < .08 || !J.libre || J.asiento) { J.bob *= .9; return; } if (l > 1) { f /= l; s /= l; }
    const v = (J.freno ?? 1) * (J.nada ? 1.15 : J.agach ? 1.05 : tec.ShiftLeft || tec.ShiftRight ? 3.3 : tac && l > .96 && etapa > 5.5 && etapa < 6 ? 3.1 : 2) * dt, dx = (-Math.sin(J.yaw) * f + Math.cos(J.yaw) * s) * v, dz = (-Math.cos(J.yaw) * f - Math.sin(J.yaw) * s) * v; const x0 = J.x, z0 = J.z;
    if (!choca(J.x + dx, J.z, J.y)) J.x += dx; if (!choca(J.x, J.z + dz, J.y)) J.z += dz;
    const d = Math.hypot(J.x - x0, J.z - z0); J.paso += d; J.bob = lerp(J.bob, 1, .1); if (J.paso > .78) { J.paso = 0; const su = pisa(); if (su === 'agua') { Son.brazada(); return; } Son.suelo = su; Son.paso(J.agach ? .4 : tec.ShiftLeft || tec.ShiftRight ? 1.35 : 1); if (C.enEscalera(J.x, J.z) && Math.random() < .3 || J.y > 2 && Math.random() < .05) Son.crujido(); }
  };
  const mirar = (dx, dy) => { if (pausa || hoja || !J.libre && !J.mira) return; const k = .0022 * sav.aj.sens; J.yaw -= dx * k; J.pit = lim(J.pit - dy * k, -1.35, 1.35); };

  // sentarse, tumbarse o meterse en la ducha: se sale moviéndose
  const des = { x: 0, z: 0 }; const saltar = (x, z) => { des.x += J.x - x; des.z += J.z - z; J.x = x; J.z = z; };
  const sentar = (x, z, yaw, ojos, pit = 0) => { const v = { x: J.x, z: J.z }; saltar(x, z); let d = yaw - J.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); J.giro = d; J.pit = pit; J.ojos = ojos; J.agach = false; $('tagac').classList.remove('sel'); J.rebote = 1; J.asiento = { v, t: reloj + .7 }; };
  const levantar = () => { soltarCoche(); if (!J.asiento) return; const v = J.asiento.v, s = J.asiento.sin; if (s) s(); J.oculto = ''; body.dataset.capa = ''; J.asiento = null; J.giro = 0; J.ojos = 1.62; saltar(v.x, v.z); };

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
    if (e.code === 'KeyF') linterna(); if (e.code === 'KeyG') { if (fis.mano) fis.lanzar(); else rin.tira(); } if (e.code === 'KeyC') agachar(); if (e.code === 'KeyQ' && J.coche && !hoja) salirCoche(); if (e.code === 'KeyE') { if (fis.mano && !hoja && !op) fis.soltar(); else accion(); } if (e.code === 'Space' || e.code === 'Enter') avanzar(); const n = +e.key; if (n >= 1 && n <= 4) elegir(n - 1); if (J.vista && op && e.code === 'KeyS') elegir(op.n - 1);
  }); addEventListener('keyup', e => { tec[e.code] = false; }); addEventListener('blur', () => { for (const k in tec) tec[k] = false; });
  { const p = $('palo'), b = p.firstElementChild; let id = null; const m = e => { const r = p.getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 46, y = (e.clientY - r.top - 60) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } palo = [x, y]; b.style.transform = `translate(${x * 36}px,${y * 36}px)`; }; p.onpointerdown = e => { id = e.pointerId; p.setPointerCapture(id); m(e); }; p.onpointermove = e => { if (e.pointerId === id) m(e); }; p.onpointerup = p.onpointercancel = () => { id = null; palo = [0, 0]; b.style.transform = ''; }; }
  $('tlin').onclick = () => linterna(); $('tagac').onclick = () => agachar(); $('tpie').onclick = () => rin.tira(); $('tsal').onclick = () => salirCoche(); $('tpau').onclick = () => pausar(); $('usar').onclick = () => accion(); $('cerrar').onclick = () => cerrarHoja();
  let agachar = () => { }, soltarCoche = () => { };
  const linterna = () => { if (!J.tieneLin || C.momento === 'alba' || J.coche) return; J.lin = !J.lin; Son.clic(); };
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
  const Gu = { t: 0, on: false, txt: '' }; const obj = t => { Gu.txt = t; Gu.t = .3; Gu.on = false; $('obj').classList.remove('on'); if (t) $('obj').textContent = t; };
  // la guía sale en el centro, late despacio unos cinco segundos y vuelve cada minuto mientras no se haga
  const guia = dt => { if (!Gu.txt) return; const calla = !!(hoja || op || dl || J.vista || negro.v > .3); if (Gu.on && calla) { Gu.on = false; Gu.t = 1; $('obj').classList.remove('on'); return; } if ((Gu.t -= dt) > 0) return; if (Gu.on) { Gu.on = false; Gu.t = 55; $('obj').classList.remove('on'); } else if (calla) Gu.t = .5; else { Gu.on = true; Gu.t = 5.2; $('obj').classList.add('on'); } }; const cob = t => { $('cob').textContent = t; };
  let hojaR = null; const leer = (html, img) => new Promise(r => { hoja = true; $('hoja').className = img ? 'img' : ''; $('hoja').innerHTML = html; $('papel').hidden = false; Son.papel(); hojaR = r; });
  const cerrarHoja = () => { hoja = false; $('papel').hidden = true; Son.papel(); const r = hojaR; hojaR = null; if (r) r(); };
  const negro = { v: 1, o: 1, k: 1 }; const fundir = (o, s) => { negro.o = o; negro.k = 1 / Math.max(s, .01); return espera(s); };
  const cine = v => body.classList.toggle('cine', v);

  // ---------- cosas que se pueden usar ----------
  const cosas = []; const cosa = (x, y, z, txt, f, si = () => true, r = 2.1) => { const c = { p: new THREE.Vector3(x, y, z), txt, f, si, r }; cosas.push(c); return c; };
  let foco = null; const vd = new THREE.Vector3(), dr = new THREE.Vector3();
  const tapado = p => { const a = cam.position; for (let i = 1; i < 14; i++) { const t = i / 15, x = lerp(a.x, p.x, t), y = lerp(a.y, p.y, t), z = lerp(a.z, p.z, t); if (Math.hypot(x - p.x, y - p.y, z - p.z) < .28) break; for (const c of C.cols) if (c.on && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && z > c.z0 && z < c.z1) return true; } return false; };
  // en el coche no hay que apuntar: arrancar, y si ya no quieres nada, bajarte
const apunta = (x, y, z, t = .985) => { cam.getWorldDirection(vd); return local(x, y, z, dr).sub(cam.position).normalize().dot(vd) > t; };
  const EN = [{ txt: 'Volver delante', f: () => plaza(0), si: () => J.atras && apunta(-.3, .95, .1, .9) }, { txt: () => ['Encender la radio', 'Buscar otra emisora', 'Apagar la radio'][K.radioOn || 0], f: () => radio(), si: () => apunta(-.384, .69, 0) }, { txt: () => C.guantera.a > .5 ? tengo('bateria') ? 'Cerrar la guantera' : 'Coger la batería externa' : 'Abrir la guantera', f: () => { if (C.guantera.a > .5 && !tengo('bateria')) cosas.find(c => c.txt === 'Coger la batería externa').f(); else { C.guantera.obj = C.guantera.a > .5 ? 0 : 1; Son.madera(); } }, si: () => { if (J.atras) return false; cam.getWorldDirection(vd); return dr.copy(C.guantera.p).sub(cam.position).normalize().dot(vd) > .9; } },
    { txt: 'Meter primera', f: () => primera(), si: () => K.on && apunta(-.17, .62, 0, .955) }, { txt: () => K.largas ? 'Quitar las largas' : 'Dar las largas', f: () => { K.largas = !K.largas; Son.clic(); }, si: () => K.on && apunta(-.34, .85, .47, .99) }, { txt: 'Leer la nota del taller', f: () => pienso('«Embrague roto. No mover. La grúa viene el lunes.» Es la letra del mecánico.'), si: () => !J.atras && apunta(-.394, .82, .19, .9935) }, { txt: 'Tocar el claxon', f: () => Son.claxon(), si: () => K.on && apunta(-.3, .86, .33, .985) },
    { txt: 'Girar la llave', f: () => llave(), si: () => !K.on && !J.atras && (apunta(-.32, .795, .262, .955) || apunta(-.43, .948, .34, .955)) }, { txt: 'Quitar el contacto', f: () => { Son.clic(); K.on = false; }, si: () => K.on && !J.atras && apunta(-.32, .795, .262, .985) }, { txt: 'Pasarte al asiento de atrás', f: () => plaza(1), si: () => !J.atras && apunta(1.05, .72, 0, .87) },
    { txt: 'Bajar del coche', f: () => salirCoche(), si: () => true }];
  const salirCoche = () => { if (!J.coche || !J.libre) return; if (K.on) Son.clic(); K.on = false; soltarCoche(); };
  const buscar = () => { let b = null, bs = 1e9; if (J.libre && !op && !hoja) { cam.getWorldDirection(vd); for (const c of J.coche ? [] : cosas) { if (c.pos) c.pos(c.p); if (Math.abs(c.p.y - J.y - 1.1) > 1.6 || !c.si()) continue; dr.copy(c.p).sub(cam.position); const d = dr.length(); if (d > c.r) continue; const an = Math.acos(lim(dr.dot(vd) / d, -1, 1)), tol = Math.atan(.3 / d) + .07; if (an < tol && an * d < bs && !tapado(c.p)) { bs = an * d; b = c; } } } if (fis && J.libre && !op && !hoja && !J.coche) { if (fis.mano) { b = MANO; } else { const m = fis.mira(tapado); if (m && (!b || m[1] < bs)) { b = COGE; COGE.b = m[0]; COGE.txt = 'Coger ' + m[0].T.nom; } } } if (J.coche && J.libre && !op && !hoja) b = EN.find(c => c.si()) || null; else if (J.oculto && J.asiento && J.libre) b = reloj > J.asiento.t && J.asiento.mas || null; else if (!b && J.asiento && J.asiento.mas && J.libre && !op && !hoja && reloj > J.asiento.t) b = J.asiento.mas; foco = b; $('mira').className = b ? 'on' : ''; $('usar').className = b ? 'on' : ''; if (b) { const t = typeof b.txt === 'function' ? b.txt() : b.txt; const s = tac ? t : 'E  ' + t; if ($('usar').textContent !== s) $('usar').textContent = s; } else if (J.asiento && J.libre && !op && !hoja) { $('usar').className = 'on'; $('usar').textContent = 'Muévete para levantarte'; } };
  // distancia a la pared que se mira: la linterna se adapta para no quemar los blancos
  const alcance = () => { cam.getWorldDirection(vd); const p = cam.position; if (C.fig.visible) { const f = C.fig.position, x = f.x - p.x, z = f.z - p.z, d = Math.hypot(x, z), h = Math.hypot(vd.x, vd.z) || 1; if (d < 5 && Math.abs(f.y - J.y) < 1.4 && (x * vd.x + z * vd.z) / (d * h || 1) > .9) return Math.max(.4, d - .2); } for (let d = .3; d < 7; d += .2) { const x = p.x + vd.x * d, y = p.y + vd.y * d, z = p.z + vd.z * d; if (y < (C.enFinca(J.x, J.z, 0) ? J.y > 2 ? C.P1 : 0 : J.y - .05 + d * 0) && (J.y > -.5 || y < J.y)) return d; for (const c of C.cols) if (c.on && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && z > c.z0 && z < c.z1) return d; } return 7; };
  const accion = () => { if (hoja) cerrarHoja(); else if (op) { if (reloj > op.t) elegir(op.sel); } else if (foco && J.libre && (!foco.si || foco.si())) foco.f(); else avanzar(); };
  const oido = () => ({ x: J.x, y: J.y + 1.6, z: J.z, yaw: J.yaw }); const suena = (x, y, z, f) => Son.en(x, y, z, f, oido());
  const abrir = (id, v) => { const p = C.puertas[id]; p.obj = v ? p.giro : 0; suena(p.x, p.y, p.z, () => v ? Son.bisagra() : Son.cierra()); };
  // todas las puertas; las que dan a la calle no se abren mientras él puede estar fuera
  const SALIDAS = ['jardin', 'cochera'], miedo = () => etapa >= 4 && etapa < 6; const cierraTodo = () => { for (const id of [...SALIDAS, 'garaje']) C.puertas[id].obj = 0; };
  const tirador = (p, id, q) => { if (id === 'cochera') return q.set(p.x, 1.05, p.z); if (p.hojas) { let b = 1e9; for (const h of p.hojas) { const x = h.g.position.x - h.s * .345, d = Math.abs(x - J.x); if (d < b) { b = d; q.set(x, 1.05, p.z); } } return q; } const [u, w] = p.dir(p.a), l = p.w - .065; return q.set(p.hx + u * l, p.y0 + 1.03, p.hz + w * l); };
  for (const id in C.puertas) if (id !== 'entrada') { const p = C.puertas[id], sale = SALIDAS.includes(id), por = id === 'cochera' ? ' el portón' : ''; const c = cosa(p.x, p.y, p.z, () => (p.obj ? 'Cerrar' : 'Abrir') + por, () => { if (sale && !p.obj && miedo() && !Z.on) { if (!dl) pienso(etapa > 5.5 ? '¡No abre!' : 'Ni loco abro ahora.'); return; } if (p.corre) { p.obj = p.obj ? 0 : 1; suena(p.x, p.y, p.z, () => id === 'cochera' ? Son.porton() : Son.corredera()); } else abrir(id, !p.obj); }, () => !(id === 'garaje' && etapa >= 5.5 && etapa < 6), p.corre ? 2.4 : 1.9); c.id = id; c.pos = q => tirador(p, id, q); }
  // armarios, cajones y horno
  for (const a of C.abribles) cosa(a.p.x, a.p.y, a.p.z, () => (a.obj ? 'Cerrar ' : 'Abrir ') + a.nom, () => { a.obj = a.obj ? 0 : 1; suena(a.p.x, a.p.y, a.p.z, () => a.nom === 'el cajón' ? Son.cajon() : a.nom === 'el maletero' ? a.obj ? Son.metal() : Son.golpe() : Son.madera()); if (a.obj && a.txt && !a.dicho && !dl && etapa !== 1) { a.dicho = true; pienso(a.txt); } }, () => true, 1.75);
  // nevera: libre siempre, salvo cuando toca encontrarla abierta
  cosa(7.75, 1.2, 2.82, () => C.nev.obj > .5 ? 'Cerrar la nevera' : 'Abrir la nevera', () => { C.nev.obj = C.nev.obj > .5 ? 0 : 1.9; Son.madera(); if (C.nev.obj && !dl && etapa !== 1) pienso(etapa > 3 && etapa < 6 ? 'No quiero volver a verlo.' : 'Cerveza, mostaza y un limón. Qué nivel.'); }, () => etapa !== 3, 2.2);
  for (const g of C.grifos) cosa(g.p.x, g.p.y, g.p.z, () => (g.on ? 'Cerrar ' : 'Abrir ') + g.nom, () => { g.on = g.g.visible = !g.on; suena(g.p.x, g.p.y, g.p.z, () => Son.clic()); if (g.on && !g.dicho && !dl && etapa !== 1) { g.dicho = true; pienso(g.txt); } }, () => true, 1.9);
  for (const [x, y, z] of [[3.35, .62, 11.1], [5.78, C.P1 + .62, 16.6]]) cosa(x, y, z, 'Tirar de la cadena', () => suena(x, y, z, () => Son.cisterna()), () => true, 1.9);
  for (const [k, x, y, z, n] of C.interruptores) cosa(x, y, z, () => (C.luces[k] && C.hayLuz() ? 'Apagar ' : 'Encender ') + n, () => { Son.clic(); if (!C.hayLuz()) { if (!dl) pienso(C.momento === 'alba' ? 'Sigue sin haber luz.' : 'Nada. No hay luz en toda la casa.'); return; } C.luces[k] = C.luces[k] ? 0 : 1; C.aplicarLuces(); }, () => !C.habOcupada, 1.7);
  cosa(7.7, .88, 1.58, () => C.tele.on ? 'Apagar la tele' : 'Encender la tele', () => { Son.clic(); if (!C.hayLuz()) { if (!dl) pienso('Sin luz no hay tele.'); return; } C.tele.on = !C.tele.on; }, () => true, 3.4);
  // dónde sentarse o tumbarse: [x, y, z, texto, x, z, giro, altura de ojos, inclinación, sonido]
  const P = C.P1, Q = Math.PI / 2, blando = () => Son.muelles(), cama = () => Son.cama(), duro = () => Son.madera();
  for (const [x, y, z, t, a, b, g, o, i, f] of [[5.3, .5, -2.95, 'Sentarte en el sofá', 5.3, -3.02, Math.PI, 1.1, -.05, blando], [7.55, .5, -2.2, 'Sentarte en el sofá pequeño', 7.6, -2.2, Q, 1.1, -.05, blando], [2.48, .6, -1.13, 'Sentarte en la silla', 2.4, -1.13, Q, 1.14, -.12, duro], [2.2, P + .55, 15.6, 'Tumbarte en la cama', 2.2, 16.35, 0, .92, .1, cama],
    [9.5, P + .55, -2.88, 'Tumbarte en la cama', 10.5, -2.88, Q, .95, .1, cama], [9.5, P + .55, -.88, 'Tumbarte en la cama', 10.5, -.88, Q, .95, .1, cama], [1.5, P + .55, 7.1, 'Tumbarte en la cama', .55, 7.1, -Q, .95, .1, cama], [1.5, P + .55, 9.3, 'Tumbarte en la cama', .55, 9.3, -Q, .95, .1, cama],
    [1.9, .5, 10.97, 'Meterte en la bañera', 2.35, 10.97, Q, .78, 0, duro], [8, P + .58, 16.12, 'Sentarte en el sofá', 8, 16.35, 0, 1.08, -.05, blando], [1.2, P + .6, 3.3, 'Sentarte al ordenador', 1.2, 3.25, 0, 1.16, -.06, duro], [9.56, P + .45, 15.12, 'Sentarte en el balcón', 9.62, 15.12, -Q, 1.14, -.02, duro], [9.56, P + .45, 16.42, 'Sentarte en el balcón', 9.62, 16.42, -Q + .15, 1.14, -.02, duro], [15.9, .4, 7.4, 'Sentarte en el porche', 15.9, 7.35, .15, 1.1, 0, duro], [15.2, .3, .1, 'Tumbarte en la tumbona', 15.2, -.35, Math.PI - .1, .95, .12, duro]]) cosa(x, y, z, t, () => { sentar(a, b, g, o, i); f(); if (f === cama) J.asiento.mas = { txt: 'Taparte con la manta', f: () => manta() }; if (t.includes('bañera') && C.banera.n > .15) Son.brazada(); }, () => !J.asiento, 1.9);
  cosa(6.45, P + .7, 15.5, 'Meterte en la ducha', () => { sentar(6.55, 16.2, 0, 1.72); C.ducha.on = C.ducha.g.visible = true; }, () => !J.asiento, 1.7);
  cosa(.1, P + 1.4, 15.05, () => C.venta.abierta ? 'Cerrar la ventana' : 'Abrir la ventana', () => { C.venta.abierta = C.venta.abierta ? 0 : 1; Son.bisagra(); if (etapa === 2 && !C.venta.abierta && !dl) pienso('Juraría que la había dejado cerrada.'); }, () => true, 2.4);
  const cerca = (x, z, r) => Math.hypot(J.x - x, J.z - z) < r;

  // detalles opcionales
  let visto = {}; const mirarCosa = (x, y, z, txt, fr, si, r) => { let i = 0; cosa(x, y, z, txt, () => { pienso(fr[Math.min(i, fr.length - 1)]); i++; }, () => !dl && (!si || si()), r); };
  cosa(1.42, .82, -1.68, 'Hojear tu libro', async () => { visto.libro = true; await leer('<h2>EL PASTOR DE TREVEJO</h2><p>«…el informe no deja lugar a dudas. José Francisco Jiménez Santos bajó esa noche al pueblo. Nadie lo vio, pero todos lo supieron.»</p><p>«Las niñas y su madre aparecieron al alba.»</p><p>En el margen, a lápiz y con tu letra: <i>¿Nadie lo vio? Preguntar al sargento.</i></p>'); pienso(sav.el.duda ? 'Nunca le pregunté al sargento. Lo anoté y seguí escribiendo.' : 'Esa nota es mía. No recuerdo qué me contestó.'); }, () => !dl);
  mirarCosa(5.58, .52, -1.66, 'Mirar las latas', ['Cinco cervezas y ni una línea. Buen ritmo.', 'Cinco. Quizá seis.']);
  mirarCosa(9.32, 1.3, 1.4, 'Mirar los libros', ['Once ediciones del mismo libro. Y nada después.']);
  mirarCosa(3.1, 1, -3.5, 'Mirar las fotos', ['Mi madre en Trevejo. La sierra. Antonio, el sargento y yo.', 'En todas sonreímos. En ninguna me acuerdo de por qué.']); mirarCosa(1.9, 1.6, 1.9, 'Mirar el cuadro', ['La sierra, desde el puente. Al otro lado empiezan Las Hurdes.']);
  for (const [id, x, y, z, ry, si] of [['bano', .1, 1.55, 9.05, Q, () => J.x < 4], ['dorm', .1, P + 1.5, 13.85, Q, () => etapa !== 2.5], ['banoA', 5.05, P + 1.55, 16.88, Math.PI, () => J.z > 15], ['gym', 1.9, P + 1.5, -3.66, 0, () => true]]) { mirarCosa(x, y, z, 'Mirarte al espejo', id === 'gym' ? ['Un mes pagando la barra y sigue con el mismo polvo.', 'Venga. Mañana.'] : ['Tengo cara de llevar un mes sin dormir.', 'No mires tanto rato, Miguel.'], si, id === 'gym' ? 2.6 : 2.1); const c = cosas[cosas.length - 1], f = c.f; c.f = () => { J.acerca = 5; J.giro = Math.atan2(Math.sin(ry - J.yaw), Math.cos(ry - J.yaw)); J.pit = 0; f(); }; }
  mirarCosa(.28, P + 1, 13.55, 'Mirar la foto de la cómoda', ['Antonio, el sargento y yo. El día que salió el libro.'], () => etapa < 2);
  mirarCosa(4.1, 1.6, 3.7, 'Mirar la foto', ['La presentación del libro. Todo el mundo sonríe. Yo también.']); mirarCosa(5.75, P + 1.55, 14.9, 'Mirar el cuadro', ['La sierra otra vez. En esta casa la sierra está en todas partes.']);
  const paisaje = () => pienso(etapa >= 6 ? 'El puente. Al otro lado empiezan Las Hurdes. Si alguien se acuerda del pastor, vive allí.' : C.momento === 'apagon' ? 'En el pueblo hay luz. Es solo mi casa.' : 'La Pesga, y el río debajo. Desde aquí parece un sitio tranquilo.');
  for (const [x, y, z, d] of [[10.95, P + 1.1, 12.9, 2.6], [20.1, 1.1, 12, 3.2]]) cosa(x, y, z, () => etapa >= 6 ? 'Mirar hacia el puente' : 'Mirar el pueblo', paisaje, () => !dl, d);
  // cosas sueltas de los cuartos nuevos
  const HACE = { plomos: () => C.momento === 'noche' ? 'Todo en su sitio. De momento.' : C.momento === 'apagon' ? 'Los plomos están bien. Todos subidos. Entonces, ¿quién ha cortado la luz?' : 'Alguien ha bajado el general. Desde dentro.', ordenador: () => { if (!C.hayLuz()) return 'Sin luz no enciende.'; C.pcOn = !C.pcOn; return C.pcOn ? 'Tres horas de audios grabados y ni uno que sirva.' : ''; } };
  for (const t of C.toques) { if (t.frase === 'pueblo') continue; let i = 0; const siT = t.si || (() => true); cosa(t.x, t.y, t.z, t.txt, () => {
    if (t.son === 'consola') { if (!C.hayLuz()) { Son.clic(); if (!dl) pienso('Sin luz, nada.'); return; } C.tele2on = !C.tele2on; Son.clic(); if (C.tele2on) { Son.consola(); if (!dl) pienso('Sigue guardada la partida del verano pasado.'); } return; }
    if (t.son) suena(t.x, t.y, t.z, () => Son[t.son]()); if (t.saco) C.sacoV = 1.6; if (dl && t.son) return; const f = typeof t.frase === 'string' ? HACE[t.frase]() : t.frase[Math.min(i++, t.frase.length - 1)]; if (f && (!t.son || i < 2 || typeof t.frase === 'string')) pienso(f);
  }, () => siT() && (!!t.son || !dl), t.r || 1.9); }

  // ---------- cosas que se llevan encima ----------
  const NOM = { bateria: 'Batería externa', cable: 'Cable del móvil', llaves: 'Llaves del coche', recorte: 'Recorte de 1968', cencerro: 'Cencerro oxidado', sobre: 'Sobre sin abrir', copia: 'Copia de las llaves de la casa', cizalla: 'Cizalla', foto: 'Foto de la familia del pastor' };
  sav.inv = sav.inv || []; const tengo = k => sav.inv.includes(k), wp = new THREE.Vector3(); J.bat = sav.bat ?? .78;
  const sueltos = []; const bolsa = () => { $('bolsa').textContent = sav.inv.length ? 'Llevas: ' + sav.inv.map(k => NOM[k]).join(', ').toLowerCase() + '.' : ''; }; bolsa();
  const coger = (k, o) => { if (!tengo(k)) sav.inv.push(k); if (o) o.visible = false; guardar(); bolsa(); Son.clic(); };
  const enchufar = () => { if (!(tengo('bateria') && tengo('cable'))) return false; J.bat = sav.bat = 1; guardar(); Son.vibrar(); pienso('Cable y batería. El móvil vuelve a la vida. Ya puedo ver lo que piso.'); return true; };
  const suelto = (k, o, txt, f, si = () => true, r = 1.7) => { o.visible = !tengo(k); sueltos.push(o); const c = cosa(0, 0, 0, txt, () => { coger(k, o); f(); }, () => !tengo(k) && si(), r); c.pos = p => o.getWorldPosition(p); return c; };
  suelto('bateria', C.power, 'Coger la batería externa', () => { if (!enchufar()) pienso('La batería externa. Está cargada. Me falta el cable, estará en la mesilla.'); }, () => C.guantera.a > .5);
  suelto('cable', C.cable, 'Coger el cable del móvil', () => { if (!enchufar()) pienso('El cable. Ahora solo falta de dónde sacar corriente. Tengo una batería en la guantera del coche.'); }, () => C.cajonCable.a > .5);
  { const en1 = (x, z) => p => C.coche.g.localToWorld(p.set(x, .52, z)), ab = () => C.maletero.a > .6;
    suelto('cizalla', C.maletas.cizalla, 'Coger la cizalla', () => pienso('La cizalla de mi padre. Con esto no hay cadena que valga.'), ab, 2.2).pos = en1(1.68, .3);
    suelto('foto', C.maletas.foto, 'Mirar en el zurrón', async () => { await leer(`<img src="${C.fotoFam.image.toDataURL('image/jpeg', .9)}" alt="Una foto vieja: un pastor con sombrero, su mujer, dos niñas y un niño delante de una majada" style="width:min(560px,84vw)"><p>Por detrás, con letra de otra persona:</p><p><i>«José Francisco Jiménez Sánchez, su Dolores y sus hijos. Diciembre del 68.»</i></p>`); await pienso('Un zurrón de pastor. Esto no es mío. Alguien lo ha metido aquí.'); await pienso('Sánchez. En mi libro pone Santos.'); }, ab, 2.2).pos = en1(1.68, -.33); }
  { const { dec, cil, din, grupo, en, tex } = C.h, M = C.M, piso = (k, x, y, z, r, f) => { let g; en(k, () => { g = din(grupo(x, y, z, r)); f(g); }); return g; };
    const ll = piso('b', 2.05, .768, 7.76, .5, g => { const a = new THREE.Mesh(new THREE.TorusGeometry(.017, .0025, 8, 22), M.cromo); a.rotation.x = Math.PI / 2; g.add(a); [[.4, M.cromo], [-.35, M.laton]].forEach(([r, m]) => { const q = grupo(.018, .002, 0, r, g); dec(.0, .022, -.001, .002, -.009, .009, m, q); dec(.022, .058, -.001, .002, -.004, .004, m, q); }); dec(-.06, -.018, -.002, .006, -.013, .013, M.sangre, g); });
    suelto('llaves', ll, 'Coger las llaves del coche', () => pienso('Las llaves del coche.'));
    const papel = (t, f) => new THREE.MeshLambertMaterial({ map: tex(256, 160, f), side: 2 });
    const rc = piso('a', 9.0, P + .02, 5.9, .7, g => { const m = papel('', (q, w, h) => { q.fillStyle = '#c9b88e'; q.fillRect(0, 0, w, h); q.fillStyle = '#1d1810'; q.font = 'bold 25px Georgia'; q.fillText('CRIMEN EN LA SIERRA', 8, 34); for (let i = 0; i < 12; i++) q.fillRect(10 + (i % 2) * 124, 50 + (i / 2 | 0) * 16, 100 + Math.random() * 14, 4); }), o = new THREE.Mesh(new THREE.PlaneGeometry(.2, .13), m); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; g.add(o); });
    suelto('recorte', rc, 'Recoger el papel del suelo', () => leer('<h2>CRIMEN EN LA SIERRA</h2><p>Diciembre de 1968. «El detenido, un pastor de la zona, dijo llamarse José Francisco Jiménez <b>Sánchez</b>…»</p><p>Alguien ha subrayado el segundo apellido.</p>').then(() => pienso('Sánchez. En mi libro es Santos.')), undefined, 2.2);
    const sb = piso('b', 2.5, .764, 7.8, -.3, g => { dec(-.09, .09, 0, .003, -.055, .055, M.papel, g); dec(.05, .08, .003, .004, -.045, -.02, M.sangre, g); });
    suelto('sobre', sb, 'Abrir el sobre', () => leer('<p>Sin remite. Dentro, una sola frase escrita a máquina:</p><p><b>«¿A cuánto la página, escritor?»</b></p><p>El matasellos es de hace tres semanas.</p>').then(() => pienso('Llevaba aquí desde que llegué. Pensé que era publicidad.')));
    const cn = piso('x', -8.35, -.1, -2.9, .9, g => { g.rotation.z = 1.35; cil(0, .07, 0, .035, .055, .13, M.laton, g, 16); cil(0, .145, 0, .008, .008, .03, M.hierro, g); dec(-.03, .03, .155, .17, -.006, .006, M.mesa, g); });
    suelto('cencerro', cn, 'Recoger el cencerro', () => { Son.cencerro(.25, 0, 3); pienso('Un cencerro oxidado. Ninguna de las ovejas de ahí fuera ha llevado uno así.'); }, () => !sav.colg, 2.4); cn.visible = cn.visible && !sav.colg;
  }

  // ---------- agacharse y esconderse ----------
  const DEPIE = 1.62, BAJO = .92, cabeDePie = () => !C.cols.some(c => c.on && J.x > c.x0 - .2 && J.x < c.x1 + .2 && J.z > c.z0 - .2 && J.z < c.z1 + .2 && J.y + 1.65 > c.y0 && J.y + .35 < c.y1);
  agachar = v => { if (!jugando || pausa || hoja || J.asiento || J.coche || !J.libre) return; v = v ?? !J.agach; if (!v && !cabeDePie()) return; J.agach = v; J.ojos = v ? BAJO : DEPIE; $('tagac').classList.toggle('sel', v); if (J.nada && v) Son.burbujas(); else Son.toca('tela*2', { v: .25 }); };
  const escondite = (x, y, z, txt, a, b, yaw, ojos, pit, capa, f, frase) => cosa(x, y, z, txt, () => { sentar(a, b, yaw, ojos, pit); J.oculto = capa; body.dataset.capa = capa; f(); J.asiento.mas = capa === 'manta' ? { txt: 'Quitarte la manta', f: () => { J.oculto = ''; body.dataset.capa = ''; J.asiento.mas = null; f(); } } : null; if (!dl && !visto['e' + capa] && etapa !== 1) { visto['e' + capa] = 1; pienso(frase); } }, () => !J.asiento && !J.coche, 1.9);
  const manta = () => { J.oculto = 'manta'; body.dataset.capa = 'manta'; Son.toca('tela*2', { v: .8, t: .6 }); J.asiento.mas = { txt: 'Quitarte la manta', f: () => { J.oculto = ''; body.dataset.capa = ''; Son.toca('tela*2', { v: .6, t: .7 }); J.asiento.mas = { txt: 'Taparte con la manta', f: manta }; } }; };
  escondite(3.42, P + 1.0, 11.48, 'Esconderte en el armario', 3.16, 11.56, Math.PI, 1.5, -.04, 'armario', () => Son.madera(), 'Huele a naftalina. Si no respiro, no estoy.');
  for (const z of [7.1, 9.3]) escondite(2.12, P + .14, z, 'Meterte debajo de la cama', 1.75, z, -Q, .2, .06, 'bajo', () => Son.cama(), 'Polvo, y una canica. Desde aquí se ven los pies de cualquiera.');
  for (const [x, z, r] of C.matas) escondite(x, .5, z, 'Esconderte entre las ramas', x + (5 - x) / Math.hypot(5 - x, 7 - z) * r * .7, z + (7 - z) / Math.hypot(5 - x, 7 - z) * r * .7, Math.atan2(x - 5, z - 7), .95, .02, 'mata', () => Son.hojas(), 'Desde fuera no se me ve. Creo.').r = 1.9 + r * .4;

  // ---------- pesas ----------
  const G2 = { t: 0, n: 0, sube: 0 }; const rep = (que, frases) => { if (G2.sube > 0) return; G2.sube = 1; G2.n++; Son.esfuerzo(); if (que === 'barra') Son.hierro(); const f = frases[G2.n]; if (f && !dl) pienso(f); };
  cosa(.42, P + .72, .75, 'Coger las mancuernas', () => { sentar(1.35, -1.55, 0, 1.62, 0); G2.n = 0; Son.hierro(); C.pesas.visible = true; J.asiento.sin = () => { C.pesas.visible = false; Son.hierro(); }; J.asiento.depie = true; J.asiento.mas = { txt: 'Levantar las pesas', f: () => rep('pesas', { 1: 'Una.', 5: 'Cinco. Ya me arde el brazo.', 10: 'Diez. Antes hacía veinte.' }) }; }, () => !J.asiento, 2);
  cosa(2.35, P + .62, -.98, 'Tumbarte en el banco', () => { sentar(2.35, -2.02, Math.PI, .66, 1.12); G2.n = 0; Son.cama(); J.asiento.mas = { txt: 'Empujar la barra', f: () => rep('barra', { 1: 'Venga.', 4: 'Cuatro.', 8: 'Ocho. Suficiente para un escritor.' }) }; }, () => !J.asiento, 2);
  const pesas = dt => { if (G2.sube > 0) G2.sube = Math.max(0, G2.sube - dt / 1.15); const k = Math.sin(Math.min(1, 1 - G2.sube) * Math.PI) * (G2.sube > 0 ? 1 : 0); C.barraP.position.y = 1.17 - (J.asiento && J.ojos < .7 ? .24 * k : 0); if (C.pesas.visible) { const s = Math.sin(J.yaw), c = Math.cos(J.yaw), a = -.5 + .42 * k, d = .42 - .06 * k; C.pesas.position.set(cam.position.x - s * d, cam.position.y + a, cam.position.z - c * d); C.pesas.rotation.set(-k * .5, J.yaw, 0, 'YXZ'); } };

  // ---------- coche ----------
  const K = C.coche; const local = (x, y, z, p = new THREE.Vector3()) => K.g.localToWorld(p.set(x, y, z));
  const cochesi = () => !(etapa >= 4 && etapa < 6), aparcar = () => { K.on = false; K.radioOn = false; K.lista(); };
  const bajarse = () => { if (!J.coche) return; J.coche = false; J.atras = 0; if (K.luz && J.tieneLin && C.momento !== 'alba') J.lin = true; J.ojos = DEPIE; ojosA = 1.2; const l = [[.15, 1.25], [.15, -1.25], [2.3, 0], [-2.3, 0], [1.2, 1.35], [1.2, -1.35]].map(([a, b]) => local(a, 0, b)).find(p => !choca(p.x, p.z, 0)) || local(.15, 0, 1.25); J.x = l.x; J.z = l.z; Son.golpe(); body.classList.remove('coche'); }; soltarCoche = bajarse;
  const llave = () => { if (!tengo('llaves')) { pienso('Sin llaves no arranca. Las dejo siempre en el mueble de la entrada.'); return; } K.on = true; K.t = 0; Son.arranque(); if (!K.dicho && !dl) { K.dicho = 1; J.guion = setTimeout(() => { if (J.coche && K.on && !dl) pienso('Arrancar, arranca. Lo que no tiene es embrague: se fue hace dos semanas. De aquí no lo mueve ni Dios.'); }, 2600); } };
  // el pedal no vuelve: rasca la caja y no entra ninguna marcha
  const primera = () => { K.mete = 1; K.golpe = 1; J.golpe = .5; Son.rasca(); K.nm = (K.nm || 0) + 1; if (!dl) pienso(['El pedal se queda abajo. No entra. Embrague muerto.', 'Nada. Rasca y no entra.', 'Voy a romper también la caja.'][Math.min(2, K.nm - 1)]); };
  const plaza = v => { J.atras = v; Son.toca('tela*2', { v: .5, t: .7 }); if (v && !visto.atras && !dl) { visto.atras = 1; pienso('Desde aquí atrás no se ve quién se sienta delante.'); } };
  // la radio va con la batería: no hace falta arrancar. Dos emisoras que entran y se van
  const radio = () => { K.radioOn = ((K.radioOn || 0) + 1) % 3; Son.clic(); if (K.radioOn) Son.sintoniza(); K.sinto = K.radioOn === 1 ? .34 : .71; if (K.radioOn && !K.oido) { K.oido = 1; setTimeout(() => { if (!K.radioOn || !J.coche) return; if (C.momento === 'alba') { if (!dl) pienso('En este valle no entra ni la radio.'); } else { Son.susurro(); setTimeout(() => { if (J.coche && !dl) pienso('Eso no era una emisora.'); }, 1600); } }, 5200); } };
  { const c = cosa(0, 0, 0, 'Subir al coche', () => { if (!cochesi()) { if (!dl) pienso('La verja tiene candado y él está ahí fuera. En coche no llego a ninguna parte.'); return; } J.coche = true; J.atras = 0; if (!visto.coche && !tac) visto.coche = 1; J.agach = false; body.classList.add('coche'); J.yaw = K.g.rotation.y + Q; J.pit = -.08; K.luz = J.lin; J.lin = false; Son.madera(); }, () => !J.asiento && !J.coche, 2); c.pos = p => local(.02, .95, .79, p); }
  // el pie derecho sube las vueltas; el coche no se mueve del sitio
  const conducir = dt => { K.gas = J.libre && !K.quieto ? lim((tec.KeyW || tec.ArrowUp ? 1 : 0) + Math.max(0, -palo[1]), 0, 1) : 0; const s = (tec.KeyA || tec.ArrowLeft ? 1 : 0) - (tec.KeyD || tec.ArrowRight ? 1 : 0) - palo[0]; K.gi = lerp(K.gi, s * .12, 1 - Math.exp(-dt * 6)); K.vol.rotation.z = K.gi; J.x = K.g.position.x; J.z = K.g.position.z; J.bob = 0; };

  // ---------- piscina ----------
  { const L1 = [18.52, .42, 2.85]; cosa(...L1, () => J.nada ? 'Salir por la escalerilla' : 'Bajar a la piscina', () => { if (J.nada) saltar(19.15, 2.85); else saltar(18.0, 2.85); Son.brazada(); }, () => !J.asiento && !J.coche, 1.9); }
  const AGUA = -.31; const nadar = dt => { const n = C.vaso(J.x, J.z) && J.y < -.3 && !J.asiento; if (n && !J.nada && J.y < -.75) Son.chapuzon(); if (n && J.y < -.75) { if (!J.nada && !visto.agua && !dl && etapa !== 1) { visto.agua = 1; pienso(C.momento === 'alba' ? 'Está helada. Me hacía falta.' : 'Agua de diciembre. ¿En qué estaba pensando?'); } J.nada = true; if (J.lin && C.momento !== 'alba') J.lin = true; } else if (!n) J.nada = false; const b = J.nada && cam.position.y < AGUA + .02; if (b !== !!J.bajoAgua) { J.bajoAgua = b; body.classList.toggle('agua', b); Son.mojar(b); if (b) Son.burbujas(); } if (b && Math.random() < dt * .5) Son.burbujas(); };

  // ---------- bañera ----------
  const banera = dt => { const b = C.banera, g = C.grifos.find(q => q.nom === 'el grifo de la bañera'); { // llena del todo, se sale: lámina por el borde y charco en el suelo
      const fl = g.on && b.n >= 1; b.sale = lim(b.sale + (fl ? dt / 26 : -dt / 110), 0, 1); b.la.visible = fl || b.la.material.opacity > .02; b.la.material.opacity = lerp(b.la.material.opacity, fl ? .8 : 0, 1 - Math.exp(-dt * 2)); b.ch.visible = b.sale > .005; b.ch.material.alphaTest = .97 - .8 * Math.sqrt(b.sale); if (fl && !b.dicho && !dl && etapa !== 1) { b.dicho = true; pienso('Se está saliendo. Voy a inundar la casa.'); } }
    if (g.on) { b.n = Math.min(1, b.n + dt / 38); b.vacia = false; } else if (b.vacia) { b.n = Math.max(0, b.n - dt / 13); if (!b.n) b.vacia = false; } b.o.visible = b.n > .01; b.o.position.y = .14 + b.n * .431 + Math.sin(tm * 2.3) * .002; const s = .9 + .155 * b.n; b.o.scale.set(s, s, 1); g.g.scale.y = 1 - .69 * b.n; };
  cosa(1.95, .3, 10.75, 'Quitar el tapón', () => { C.banera.vacia = true; Son.cisterna(); }, () => C.banera.n > .05 && !C.banera.vacia && !C.grifos.some(g => g.on && g.nom === 'el grifo de la bañera'), 1.9);
  const sangre = dt => { const y = C.sangra(dt, C.nev.a > .3); if (y >= 0 && J.y < 2 && Math.hypot(J.x - 7.75, J.z - 2.8) < 7) suena(7.75, y, 2.8, () => Son.gota(y > .3 ? .05 : .09)); };
  // salpicaduras del grifo que tengas más cerca
  const SALP = (() => { const n = 46, q = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdcecf4, size: .011, transparent: true, opacity: .7, depthWrite: false })); o.frustumCulled = false; o.visible = false; C.scene.add(o); const v = Array.from({ length: n }, () => [0, 0, 0, Math.random() * .3]); return { o, n, q, g, v }; })();
  const salpica = dt => { let b = null, bd = 6; for (const g of C.grifos) if (g.on) { const d = Math.hypot(J.x - g.cae.x, J.z - g.cae.z, (J.y - g.g.position.y + 1) * 2); if (d < bd) { bd = d; b = g; } if (g.g.userData.cae) g.g.userData.cae(dt); } C.chorroT.offset.y += dt * 2.4; C.laminaT.offset.y += dt * 1.1; const S = SALP; S.o.visible = !!b; if (!b) return; const y0 = b.nom === 'el grifo de la bañera' ? Math.max(b.cae.y, C.banera.o.position.y) : b.cae.y; S.o.material.color.setScalar(C.momento === 'alba' || C.hayLuz() ? .8 : .14); for (let i = 0; i < S.n; i++) { const p = S.v[i], k = i * 3; p[3] -= dt; if (p[3] < 0) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * b.rr, w = .12 + Math.random() * .4; S.q[k] = b.cae.x + Math.cos(a) * r; S.q[k + 1] = y0 + .01; S.q[k + 2] = b.cae.z + Math.sin(a) * r; p[0] = Math.cos(a) * w; p[1] = .5 + Math.random() * .8; p[2] = Math.sin(a) * w; p[3] = .1 + Math.random() * .22; } else { p[1] -= 9.8 * dt * .7; S.q[k] += p[0] * dt; S.q[k + 1] = Math.max(y0, S.q[k + 1] + p[1] * dt); S.q[k + 2] += p[2] * dt; } } S.g.attributes.position.needsUpdate = true; };

  // ---------- batería del móvil, respiración a escondidas ----------
  let avisoB = false, resp = 0; const cuerpo = dt => {
    if (J.lin && J.tieneLin) { J.bat = Math.max(0, J.bat - dt / (tengo('bateria') && tengo('cable') ? 9000 : 2700)); if (Math.abs((sav.bat ?? 1) - J.bat) > .02) { sav.bat = J.bat; guardar(); } if (J.bat < .16 && !avisoB && !dl && etapa < 5.4) { avisoB = true; pienso(tengo('cable') ? 'Se me muere el móvil. La batería externa sigue en la guantera del coche.' : tengo('bateria') ? 'Se me muere el móvil. El cable tiene que estar en la mesilla.' : 'Se me muere el móvil. En la guantera del coche dejé una batería externa, y el cable está en mi mesilla.'); } }
    J.kb = J.bat > .2 ? 1 : .34 + .66 * J.bat / .2; if (J.bat < .1) J.kb *= Math.sin(tm * 2.1) * Math.sin(tm * 5.3 + 1) > .62 ? .25 + .5 * Math.random() : 1; const v = J.tieneLin && C.momento !== 'alba' && jugando, b = $('bat'); b.hidden = !v; if (v) { const p = Math.max(1, Math.round(J.bat * 100)); if (b.dataset.p !== '' + p) { b.dataset.p = p; b.lastElementChild.textContent = p + ' %'; b.style.setProperty('--p', p + '%'); b.classList.toggle('baja', p < 20); } }
    if (J.oculto) { resp -= dt; if (resp < 0) { resp = 3.1; if (C.momento !== 'noche' || etapa > 1) { Son.bajo(C.momento === 'alba' ? .5 : 1); if (C.momento === 'apagon') Son.latido(); } } }
  };

  // ---------- el corazón ----------
  // cuanto más cerca lo tienes, más fuerte y más deprisa late, y peor ves. Tarda en pasarse
  const Pa = { k: 0, t: 0, lat: 0, p: new THREE.Vector3() }; const pavor = dt => { let q = 0; if (fg.visible && jugando) { const f = fg.position, e = J.vista || cam.position, d = Math.hypot(f.x - e.x, f.z - e.z, (f.y - J.y) * 1.5); q = lim(1.08 - (d - 1) / 13, 0, 1); if (H.modo !== 'caza' && tapado(Pa.p.set(f.x, f.y + 1.5, f.z))) q *= .45; if (H.modo === 'caza') q = Math.max(q, .42); }
    Pa.k += (q - Pa.k) * (1 - Math.exp(-dt * (q > Pa.k ? 5 : .42))); if (Pa.k < .012 && !q) Pa.k = 0; Pa.lat *= Math.exp(-dt * 5.5); if (Pa.k > .06) { if ((Pa.t -= dt) <= 0) { Pa.t = lerp(1.02, .37, Pa.k); Pa.lat = 1; Son.latido(.35 + 1.5 * Pa.k, 1 + .22 * Pa.k); } } else Pa.t = 0;
    luz.miedo = Pa.k * (sav.aj.suave ? .4 : 1) * (dl || op ? .35 : 1); luz.lat = Pa.lat; if (luz.nivel === 'baja') { const b = luz.miedo > .05 ? `blur(${(luz.miedo * 3.2 * (.75 + .25 * Pa.lat)).toFixed(1)}px)` : ''; if (Pa.b !== b) { Pa.b = b; $('c').style.filter = b; } } else if (Pa.b) { Pa.b = ''; $('c').style.filter = ''; } };

  // ---------- el hombre ----------
  let miedos = null, rin = null; const H = { modo: '', t: 0, ruta: null, v: 0, fin: null }; const fg = C.fig;
  const ver = (x, y, z, ry) => { if (miedos) miedos.ceder(); fg.visible = true; fg.position.set(x, y, z); fg.rotation.y = ry; H.modo = 'quieto'; }; const ocultar = () => { fg.visible = false; H.modo = ''; };
  const andar = (a, b, v) => new Promise(r => { ver(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2])); H.modo = 'anda'; H.b = b; H.v = v; H.fin = r; });
  const hombre = dt => { if (!H.modo) return; H.t += dt; if (H.modo === 'caza') { caza(dt); return; } if (H.modo === 'quieto') { C.pose(H.pose || 'quieto', H.t); return; } if (H.modo !== 'anda') return; C.pose(H.v > 4 ? 'esprinta' : 'anda', H.t * Math.min(H.v, 8) * (H.v > 4 ? 2.1 : 4.2)); const b = H.b, dx = b[0] - fg.position.x, dz = b[2] - fg.position.z, d = Math.hypot(dx, dz), m = H.v * dt; fg.rotation.y = Math.atan2(dx, dz); if (d < m + .02) { H.modo = 'quieto'; const f = H.fin; H.fin = null; if (f) f(); return; } fg.position.x += dx / d * m; fg.position.z += dz / d * m; if (!C.enFinca(fg.position.x, fg.position.z, 0)) fg.position.y = C.suelo(fg.position.x, fg.position.z); };
  // luz fría puesta a mano sobre él (usa la lámpara de baño y dormitorio)
  const foco3 = (x, y, z, i, col = 0x9fd0f5, alc = 6) => { C.habOcupada = true; L.hab.color.set(col); L.hab.distance = alc; L.hab.position.set(x, y, z); L.hab.intensity = i; }; const sinFoco = () => { C.habOcupada = false; C.aplicarLuces(); };

  // la tormenta se oye según dónde estés: dentro, fuera o junto a una puerta abierta
  let cli = 'calma', cliA = ''; const clima = m => { cli = m; cliA = ''; }; const oirClima = dt => { // cuánto se oye la calle: puertas y ventanas abiertas, cristal cerca, o lo adentro que estés
    let v = 0, w = 0; const mide = (x, y, z, k) => { const dy = Math.abs(y - J.y - 1.2), d = Math.hypot(J.x - x, J.z - z) + (dy > 1.8 ? 4 : 0); if (d > 8) return; const o = tapado(dr.set(x, J.y + 1.3, z)) ? .45 : 1; v = Math.max(v, k * o * Math.pow(1 - d / 8, .8)); };
    if (!C.dentro(J.x, J.z, J.y)) v = 1; else { for (const k of ['entrada', 'jardin', 'balcon', 'cochera']) { const p = C.puertas[k], a = p.corre ? p.a : Math.min(1, Math.abs(p.a) / 1.2); if (a > .04) mide(p.x, p.y0 + 1.2, p.z, .35 + .55 * a); } if (C.venta.a > .04) mide(.2, P + 1.2, 15.05, .3 + .55 * C.venta.a); for (const q of C.ventanas) if (Math.hypot(q.x - J.x, q.z - J.z) < 3 && Math.abs(q.y - J.y - 1.5) < 1.4) w = Math.max(w, .3 * (1 - Math.hypot(q.x - J.x, q.z - J.z) / 3)); v = Math.max(v, .06 + w); } if (J.oculto === 'manta' || J.oculto === 'armario') v *= .45; if (J.coche) v = Math.min(v, .42);
    ab0 = lerp(ab0, v, 1 - Math.exp(-dt * 3)); if ((abT -= dt) < 0) { abT = .3; Son.abierto(ab0, ab0, J.y > 2); } if (cli !== cliA) { cliA = cli; Son.tiempo(cli); } }; let ab0 = .1, abT = 0;

  // ---------- relámpagos ----------
  const Ray = { k: 0, prox: 8, seq: [] }; const rayo = (cer = 1, son = true, de) => { if (de) C.rayoDe(...de); else if (fg.visible && Math.hypot(fg.position.x - J.x, fg.position.z - J.z) < 30) C.rayoDe(fg.position.x - J.x, fg.position.z - J.z, 5); else { const a = Math.random() * 6.283; C.rayoDe(Math.cos(a), Math.sin(a), 5 + Math.random() * 5); } Ray.seq = sav.aj.suave ? [[0, .35], [.7, .25], [1.6, 0]] : [[0, 1], [.09, .15], [.2, .8], [.34, .1], [.9, 0]]; Ray.t = 0; if (son) Son.trueno(cer); };
  const cielo = dt => { if (C.momento === 'alba') return; if (Ray.seq.length) { Ray.t += dt; let a = Ray.seq[0]; for (const s of Ray.seq) if (Ray.t >= s[0]) a = s; Ray.k = lerp(Ray.k, a[1], sav.aj.suave ? .05 : .45); if (Ray.t > 2.4) { Ray.seq = []; Ray.k = 0; } C.destello(Ray.k); if (fg.visible && Ray.k > .05) C.sombras(1); } if (jugando && (Ray.prox -= dt) < 0) { Ray.prox = 7 + Math.random() * 12; rayo(.35 + Math.random() * .35); } };

  // ocupado: 1 si hay texto en pantalla o no controlas a Miguel; 2 si además manda el guion
  miedos = Miedo.crear({ J, C, cam, H, suena, tapado, rayo, foco3, sinFoco, ver: (...a) => { ver(...a); }, ocultar, andar, pienso, etapa: () => etapa, ocupado: () => !J.libre || J.vista || op ? 2 : hoja || dl || rin && rin.escena ? 1 : 0, suave: () => sav.aj.suave, choca: (...a) => choca(...a), delante: (...a) => rin.delante(...a), luego: (s, f) => { espera(s).then(f); } });

  // ---------- cosas que se cogen, se lanzan y se rompen ----------
  let fis = null; const MANO = { txt: () => tac ? 'Lanzar' : 'soltar · Clic  lanzar', f: () => fis.lanzar() }, COGE = { txt: '', f: () => fis.coger(COGE.b) };
  // ---------- avisos breves arriba a la derecha ----------
  let avT = 0; const aviso = t => { $('aviso').textContent = t; $('aviso').classList.add('on'); clearTimeout(avT); avT = setTimeout(() => $('aviso').classList.remove('on'), 4200); };
  // un ruido lejos de ti lo despista un momento, pero no más de tres veces
  const ruido = (x, y, z) => { if (!Z.on || Z.dis >= 3 || Z.para > 0 || Math.hypot(x - Z.x, z - Z.z) > 14 || Math.hypot(x - J.x, z - J.z) < 2) return; Z.dis++; Z.oye = [x, z]; Z.para = 2.4 - Z.dis * .5; suena(Z.x, Z.y + 1.6, Z.z, () => Son.respira(2)); };

  // ---------- guion ----------
  const marca = n => { etapa = n; C.cab.visible = n >= 3 && n < 6; if (n > 0) { sav.et = n; guardar(); } };
  const vibra = async f => { while (f()) { suena(4.98, .5, -1.68, () => Son.vibrar()); C.M.mpan.emissiveIntensity = 1; await espera(1.1); C.M.mpan.emissiveIntensity = .3; await espera(1.1); } C.M.mpan.emissiveIntensity = 0; };
  const poner = (x, y, z, yaw, pit = 0) => Object.assign(J, { x, y, z, yaw, pit });
  const rotulo = async (t, s) => { $('carta').textContent = t; await espera(s); $('carta').textContent = ''; };

  // alguien cruza por delante de las ventanas del salón y el relámpago lo recorta
  const silueta = async () => { H.pose = null; andar([10.6, -.1, -4.95], [.6, -.1, -4.95], 6.4).then(ocultar); await espera(.4); rayo(.9); Son.susto('ventana'); await espera(.75); rayo(.6, false); };
  // tumbado de lado en el sofá, con la mesita a un palmo: las latas y el móvil
  const dormido = () => { poner(4.12, 0, -2.2, Math.PI, 0); J.asiento = { v: { x: 4.12, z: -2.2 }, t: 1e9 }; J.x = 4.42; J.z = -2.86; J.yaw = 3.62; J.pit = -.24; J.ojos = .8; ojosA = .8; J.ladeo = ladeoA = -.95; des.x = des.z = 0; };
  const despierta = async () => { J.ladeo = 0; await espera(.5); levantar(); J.libre = J.mira = true; };
  const inicio = async () => {
    marca(0); C.foto(false); C.ambiente('noche'); C.pantalla('CAPÍTULO 8'); clima('tormenta'); Son.dia = false; Son.tension(0); dormido(); J.libre = false; J.mira = true; negro.v = 1;
    await espera(.6); await rotulo('La Pesga, norte de Cáceres\nDiciembre, 23:45', 3.6); fundir(0, 2.5); let c = true; vibra(() => c); await espera(1.6);
    await pienso('El móvil. A estas horas solo puede ser Antonio.'); await despierta(); obj('Coge el móvil, está en la mesita'); etapa = .5;
    await new Promise(r => { cogeMovil = r; }); c = false; C.movil.visible = false; Son.clic(); etapa = 1; obj('Habla con Antonio. Puedes andar por la casa'); cob('Antonio, en llamada'); await llamada();
  };
  let cogeMovil = null; cosa(4.98, .48, -1.68, 'Coger el móvil', () => { const r = cogeMovil; cogeMovil = null; if (r) r(); }, () => !!cogeMovil);

  const llamada = async () => {
    await di('Miguel', '¿Diga?'); await di('Antonio', '¡Miguel, buenas noches! Perdona las horas. ¿Has conseguido pasar ya del capítulo 8?');
    const a = await pregunta('Qué va. Aún no lo he empezado.', 'Casi lo tengo.', 'Son las doce de la noche, Antonio.');
    if (a === 0) await di('Antonio', 'Buf. Sabes que no me gusta decirte esto, pero los de arriba ya están metiendo prisa.'); if (a === 1) await di('Antonio', '«Casi» me dijiste en octubre, Miguel. Los de arriba ya están metiendo prisa.'); if (a === 2) await di('Antonio', 'Ya, ya lo sé. Pero los de arriba no duermen, y están metiendo prisa.');
    await di('Antonio', 'O sales rentable o fuera, ya sabes cómo es esta gente. Desde aquel libro del asesino no has vuelto a estar arriba. ¿Cómo se llamaba?'); await di('Miguel', 'El pastor de Trevejo.'); await di('Antonio', '¡Ese! La gente quiere cosas así.');
    const b = await pregunta('Aquel tío estaba loco. Déjalo donde está.', 'Hubo cosas de ese caso que nunca me cuadraron.', '(No decir nada)'); sav.el.duda = b === 1; sav.el.pastor = b; guardar();
    if (b === 0) await di('Antonio', 'Pues por eso. Los locos venden, y ese ya se pudrió en la cárcel.'); if (b === 1) { await di('Antonio', '¿Ahora? Miguel, el informe te lo dio la Guardia Civil. Tú solo lo contaste.'); await di('Miguel', 'Ya. Eso me digo.'); } if (b === 2) await di('Antonio', '¿Miguel? ¿Sigues ahí?');
    await di('Antonio', 'Tú piénsalo. Una historia así, y volvemos a… Mig… ¿me oy…?', 3); cob('Sin cobertura'); await di('Miguel', '¿Antonio? ¿Hola?', 1.8); await silueta(); await espera(.8);
    apagon();
  };

  const apagon = async cargada => {
    marca(2); if (cargada) { C.ambiente('apagon'); C.movil.visible = false; poner(5.4, 0, .4, Math.PI / 2); J.libre = J.mira = true; clima('tormenta'); fundir(0, 1.5); } else { rayo(1); await espera(.18); C.ambiente('apagon'); Son.clic(); }
    C.foto(true); C.venta.abierta = 1; C.pantalla('CAPÍTULO 8'); cob('Sin cobertura'); J.tieneLin = true; Son.tension(.3); if (!cargada) { await espera(1); await di('Miguel', '¡Joder con la tormenta!', 2); }
    obj(tac ? 'Enciende la linterna con el botón Luz' : 'Pulsa F para encender la linterna'); await hasta(() => J.lin); await espera(1.6); suena(2, 4, 14.5, () => { Son.golpe(); Son.golpe(); }); await espera(1); await pienso('Eso ha sido arriba.'); obj('Sube a ver qué ha sido ese golpe');
    await hasta(() => C.enEscalera(J.x, J.z) || etapa > 2); if (etapa === 2) suena(5.7, 4.5, 12, () => Son.crujido());
  };

  // dormitorio
  cosa(1.3, C.P1 + .08, 14.2, 'Recoger la foto rota', async () => {
    marca(2.5); levantar(); C.marcoF.visible = false; J.libre = J.mira = false; obj(''); Son.tension(.5);
    const p = C.puertas.dorm, paso3 = z => suena(5.7, P, z, () => { Son.paso(2.2); if (Math.random() < .5) Son.crujido(); });
    const pasos = (async () => { await espera(1.6); for (const z of [9.6, 10.6, 11.6, 12.5, 13.2]) { paso3(z); await espera(.8); } })(); // empiezan mientras miras la foto
    await leer('<h2>Una foto antigua</h2><p>Tres hombres delante de una librería de Cáceres. Antonio, tú, y el sargento que te pasó el informe.</p><p>Detrás, a bolígrafo: <i>«Al escritor, que supo no hacer preguntas.»</i></p>');
    // te levantas frente al espejo de la cómoda, con la puerta a tu espalda
    p.obj = p.a = 0; p.ult = 0; saltar(1.75, 14.1); J.giro = Math.atan2(Math.sin(Q - J.yaw), Math.cos(Q - J.yaw)); J.pit = 0; await pasos; J.mira = true; di('', '(Alguien se ha parado al otro lado de la puerta)', 2.8); suena(4.8, P + 1.5, 13.95, () => Son.respira(1.6)); await espera(2.4);
    Son.tension(.85); suena(p.x, p.y, p.z, () => Son.chirrido()); p.lento = .9; p.obj = p.giro; await espera(1.1); Son.subida(1.9); await espera(1.2); const lz = J.lin; if (lz) { for (const v of [false, true, false]) { J.lin = v; Son.clic(); await espera(.13); } } await espera(.3); p.lento = 0; H.pose = null; ver(5.35, P, 13.62, -Q); await espera(.7);
    rayo(1, false); Son.susto('espejo'); foco3(4.1, P + 2.1, 13.7, 3.2, 0x9fd0f5, 5); await espera(sav.aj.suave ? 1.5 : 1.05); L.hab.intensity = 0; await espera(.35); L.hab.intensity = 2; await espera(.3); ocultar(); sinFoco(); await espera(.7); if (lz) { J.lin = true; Son.clic(); } await espera(.3);
    await di('Miguel', '¿Hola?', 1.4); for (let i = 0; i < 9; i++) { i < 4 ? paso3(12.6 - i * .8) : suena(8.5, 2.4 - (i - 4) * .5, 9.5, () => Son.paso(2)); await espera(.25); } suena(5.6, 1, 11.5, () => Son.golpe()); J.libre = true; bajar();
  }, () => etapa === 2, 2.4);

  let pita = false; const pitar = async () => { if (pita) return; pita = true; while (pita) { if (Math.hypot(J.x - 7.75, J.z - 2.6) < 9 && J.y < 2.5) suena(7.75, 1.4, 2.6, () => { Son.pitido(); Son.pitido(); }); await espera(1.5); } };
  const bajar = async cargada => {
    marca(3); if (cargada) { base(); poner(2.4, C.P1, 14.1, -Math.PI / 2); C.marcoF.visible = false; C.venta.abierta = 0; } C.nev.obj = .3; C.nota.visible = true; if (!C.puertas.cocina.obj) { C.puertas.cocina.obj = C.puertas.cocina.giro; C.puertas.cocina.c.on = false; } obj('Vuelve abajo'); if (!cargada) await pienso('Hay alguien en la casa. Tengo que encontrar cobertura.');
    pitar(); await hasta(() => J.y < .3 && !C.enEscalera(J.x, J.z)); if (etapa !== 3) return; obj('Algo pita en la cocina'); await pienso('¿La nevera? No hay luz en toda la casa.');
  };
  cosa(7.75, 1.2, 2.82, 'Abrir la nevera', async () => {
    marca(3.5); levantar(); pita = false; C.nev.obj = 1.9; Son.bisagra(); J.libre = false; J.mira = true; await espera(.55); Son.susto('nevera'); Son.tension(1); await espera(.5); await di('Miguel', '¡Dios!', 1.2);
    const x = J.x, z = J.z; for (let i = 0; i < 26; i++) { const k = i / 25; if (!choca(x, lerp(z, Math.max(z, 4.5), k), 0)) J.z = lerp(z, Math.max(z, 4.5), k); await espera(.02); } J.libre = true; for (let i = 0; i < 3; i++) { Son.latido(); await espera(.9); } if (etapa === 3.5) { obj('Date la vuelta'); }
  }, () => etapa === 3, 2.2);
  cosa(8.25, 1.55, 7.38, 'Leer la nota', async () => { marca(4); obj(''); await leer('<img src="nota.jpg" alt="Papel clavado con un cuchillo. Pone: Cuenta la verdad">', true); await espera(1.2); golpes(); }, () => etapa === 3.5, 2.4);

  const golpes = async cargada => {
    if (cargada) { base(); poner(8.3, 0, 5.3, Math.PI); C.marcoF.visible = false; C.venta.abierta = 0; C.nota.visible = true; C.nev.obj = 1.9; const p = C.puertas.cocina; p.obj = p.giro; p.c.on = false; C.sombras(); await espera(1); }
    cierraTodo(); const toc = v => suena(0, 1.4, 6.5, () => Son.puerta(3, v)); marca(4); if (C.puertas.entrada.obj) { abrir('entrada', false); clima('tormenta'); await espera(1.5); } toc(2); await espera(1.6); await di('Miguel', '¿Quién es?', 1.6); await pienso('Nadie contesta.'); llaman = true; obj('Mira por la mirilla de la puerta de entrada'); while (etapa === 4) { await espera(11); if (etapa === 4 && !mirando) toc(1.7); }
  };
  let mirando = false, llaman = false;
  const asomar = v => { $('mirilla').hidden = !v; mirando = v; J.libre = J.mira = !v; J.vista = v ? { x: -.13, y: 1.5, z: 6.5, yaw: Q, pit: -.03, fov: 92 } : null; if (v) { levantar(); foco3(-.5, 2.1, 6.2, 2.1, 0xc4e2f2, 5); C.M.piloto.emissiveIntensity = 1; } else { sinFoco(); C.M.piloto.emissiveIntensity = 0; ocultar(); } };
  const VOLVER = 'Apartarte de la puerta';
  cosa(.05, 1.5, 6.5, 'Mirar por la mirilla', async () => {
    asomar(true); if (etapa !== 4) { await espera(.6); await pregunta(VOLVER); asomar(false); return; }
    obj(''); ver(-1.35, -.03, 6.5, Q); suena(-.6, 1.5, 6.5, () => Son.respira(1.2)); await espera(.5); rayo(.8, true, [-1, .3, 5]); await espera(1.1); const r = await pregunta('¿Qué quiere?', '¡Váyase o llamo a la policía!', '(Contener la respiración)', VOLVER);
    if (r === 3) { asomar(false); J.pit = 0; obj('Sigue ahí fuera. Vuelve a la mirilla cuando te atrevas'); return; }
    sav.el.puerta = r; guardar(); if (r === 0) await di('Miguel', '¿Qué quiere de mí?'); if (r === 1) await di('Miguel', '¡Váyase! ¡Váyase o llamo a la policía!'); if (r === 2) await espera(1.8);
    for (let i = 0; i < 20; i++) { fg.position.x += .023; await espera(.03); } await di('El hombre', ['Lo mismo que dice el papel.', 'Llame. Ellos ya se saben la historia.', 'Le oigo respirar, Miguel.'][r]);
    rayo(1, true, [-1, .12, 4.4]); await espera(.45); L.hab.intensity = 0; C.M.piloto.emissiveIntensity = 0; await espera(.5); ocultar(); L.hab.intensity = 2.1; C.M.piloto.emissiveIntensity = 1; await espera(1.1); await pienso('Ya no está.'); asomar(false); J.pit = -.2; await espera(.4); C.cap1.visible = true; Son.papel(); marca(4.5); obj('Recoge el papel del suelo'); pienso('Ha metido algo por debajo de la puerta.');
  }, () => !mirando && !C.puertas.entrada.obj && J.x > 0 && !(etapa >= 5.4 && etapa < 6) && (etapa === 4 ? llaman : !dl), 1.9);
  cosa(.55, .06, 6.45, 'Recoger el papel', async () => { marca(5); C.cap1.visible = false; await leer('<h2>CAPÍTULO 1</h2><p>El resto de la hoja está en blanco.</p>'); pendrive(); }, () => etapa === 4.5, 2.4);

  const pendrive = async cargada => { if (cargada) { base(); poner(1.6, 0, 6.4, -Math.PI / 2); cierraTodo(); C.marcoF.visible = false; C.venta.abierta = 0; C.nota.visible = true; } marca(5); C.pen.visible = true; C.pantalla('cuenta_la_verdad', 'Reproducir audio', false); L.port.intensity = 1.8; Son.tension(.4); obj('Escucha el audio del portátil'); await hasta(() => J.z < 1.6 && J.y < 1 && J.x < 10 || etapa !== 5); if (etapa === 5) { silueta(); await pienso('El portátil se ha encendido solo. Y ese pendrive no es mío.'); } };
  cosa(1.6, .95, -1.15, () => etapa === 5 ? 'Reproducir el audio' : 'Mirar el portátil', async () => {
    if (etapa !== 5) { if (!dl) pienso('Capítulo 8. Y el cursor, parpadeando.'); return; }
    marca(5.2); obj(''); Son.clic(); const V = 'Voz grabada';
    await di(V, 'Hola, Miguel. No sabes quién soy, pero yo sí sé quién eres tú.'); await di(V, 'Hace años escribiste sobre mi padre, José Francisco Jiménez Santos. Tú lo conoces como el pastor de Trevejo.'); await di(V, 'Mi padre no mató a nadie. Confundieron su nombre con el de otro, y a quien era rojo no se le preguntaba dos veces.');
    await di(V, 'A mi madre la mataron. A él lo torturaron hasta que se murió en la cárcel. Yo era un niño, y me escapé.'); if (sav.el.duda) await di(V, 'En tu libro escribiste que nadie lo vio bajar al pueblo. Lo tenías delante, y seguiste escribiendo.'); else await di(V, 'Y luego llegaste tú, y lo vendiste en las estaciones de tren.');
    await di(V, 'Los guardias ya están muertos. No quiero venganza. Quiero que nadie vuelva a llamar asesino a mi padre.'); await di(V, 'Cuenta la verdad.', 3); await espera(1.2); suena(0, 1.4, 6.5, () => Son.puerta(3, 2)); await espera(1.4); marca(5.4); obj('Abre la puerta');
  }, () => (etapa === 5 || !dl) && etapa !== 5.2 && etapa < 6);
  cosa(0, 1.05, 6.5, () => C.puertas.entrada.obj ? 'Cerrar la puerta' : 'Abrir la puerta', async () => {
    const p = C.puertas.entrada; if (etapa >= 4 && etapa < 5.4) { if (!dl) pienso(etapa < 4.5 ? 'Ni loco abro esta puerta.' : 'Puede seguir ahí. No abro.'); return; }
    if (etapa !== 5.4) { if (p.obj && cerca(p.x, p.z, .6)) return; abrir('entrada', !p.obj); return; }
    if (!p.obj) { abrir('entrada', true); J.libre = false; await espera(.9); // el relámpago le cae detrás: primero entra su sombra por el suelo del recibidor, luego se le ve a él
        ver(-1.5, -.03, 6.5, Q); H.pose = null; Son.tension(1); rayo(1, true, [-1, .05, 4.2]); await espera(.16); Son.susto('ventana'); await espera(sav.aj.suave ? .9 : 1.25); ocultar(); await espera(.9); rayo(.9, false, [-1, .05, 4.2]); await espera(.8); J.libre = true; await pienso('No hay nadie. Solo la lluvia y los olivos.'); obj('Cierra la puerta'); abierta = true; }
    else if (abierta && J.x > .1) { abierta = false; abrir('entrada', false); clima('tormenta'); obj(''); garaje(); }
  }, () => etapa < 5.5 || etapa >= 6 || Z.on, 2.6); let abierta = false;

  // el ruido viene del garaje; él está dentro, esperando a que te acerques
  const garaje = async () => {
    marca(5.5); sav.et = 5; guardar(); cierraTodo(); aparcar(); await espera(1.4); suena(5.6, 1, 12.6, () => { Son.golpe(); Son.metal(); }); await espera(1.1); await pienso('Eso ha sido dentro. En el garaje.'); obj('Ve a la puerta del garaje'); Son.tension(.8);
    let k = 0; const it = (async () => { while (etapa === 5.5) { await espera(7); if (etapa === 5.5) suena(5.6, 1, 12.6, () => k++ % 2 ? Son.metal() : Son.respira(1.6)); } })(); void it;
    await hasta(() => J.y < .5 && J.z > 8.3 && J.z < 11.4 && J.x > 4 && J.x < 7); obj(''); final();
  };
  // ---------- la persecución ----------
  // Sale del garaje silbando, despacio. Sigue tu rastro por toda la casa, abre lo que cierres, y cada vez anda más deprisa: siempre llega.
  const Z = { on: false, t: 0, v: 0, r: [], x: 0, y: 0, z: 0, pasos: 0, para: 0, sil: 0, fin: null };
  const recta = (a, b, y) => { const d = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.ceil(d / .14); for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[2], b[2], i / n); for (const c of C.cols) if (c.on && x > c.x0 - .2 && x < c.x1 + .2 && z > c.z0 - .2 && z < c.z1 + .2 && y + 1.6 > c.y0 && y + .35 < c.y1) return false; } return true; };
  const cazar = () => new Promise(r => { Object.assign(Z, { on: true, t: 0, v: 0, x: 5.6, y: 0, z: 14.1, pasos: 0, para: 2.2, dis: 0, esc: 0, bus: null, sabe: false, h: [], tot: 0, gol: 0, oye: null, sil: 0, fin: r, r: [[5.6, 0, 12.4], [5.6, 0, 11.05], [J.x, J.y, J.z]] }); C.cuchillo.visible = true; ver(Z.x, 0, Z.z, Math.PI); H.modo = 'caza'; H.pose = null; C.pose('quieto', H.t); });
  // Si te escondes sin que te vea, se acerca, escucha y se va. Dos veces. A la tercera, o si te ha visto meterte, te saca de ahí.
  const busca = (dt, yo, dj, mismo) => {
    const oc = !!(J.oculto && J.asiento), B = Z.bus; if (oc && !Z.oc) { const ve = dj < 10 && Math.abs(J.y - Z.y) < 1.5 && !tapado(Pa.p.set(Z.x, Z.y + 1.55, Z.z)); if (Z.esc < 2 && Z.tot < 170 && dj > 2.6 && !ve) { Z.bus = { f: 0, t: 0 }; obj('No te muevas'); } else Z.sabe = true; } Z.oc = oc;
    if (!B) return; B.t += dt; if (!oc) { if (B.f >= 1) { Z.r = [...(B.vu || []), [J.x, J.y, J.z]]; if (B.vu) { let k = 0, b = 1e9; B.vu.forEach((p, i) => { const d = Math.hypot(p[0] - Z.x, p[2] - Z.z) + Math.abs(p[1] - Z.y) * 4; if (d < b) { b = d; k = i; } }); Z.r.splice(0, k); } Z.t = 11; Z.para = Math.max(Z.para, 1.2); } else Z.t = Math.min(Z.t, 14); Z.bus = null; obj('Corre'); return; }
    if (B.f === 0 && (mismo && dj < 2.3 || Z.r.length < 2 || B.t > 40)) { B.f = 1; B.t = 0; Z.para = 5.4; Z.esc++; suena(Z.x, Z.y + 1.6, Z.z, () => Son.respira(2.2)); espera(1.9).then(() => { if (Z.bus === B) suena(Z.x, Z.y + 1.6, Z.z, () => Son.respira(1.6)); }); espera(3.2).then(() => { if (Z.bus === B && !dl) di('El hombre', ['Le oigo el corazón, Miguel.', 'Yo también me escondí. En el monte. Tres días.'][Math.min(1, Z.esc - 1)], 2.6); }); return; }
    if (B.f === 1 && Z.para <= 0) { B.f = 2; B.t = 0; B.vu = Z.h.slice(-42); Z.r = B.vu.slice().reverse(); if (!Z.r.length) Z.r = [[Z.x, Z.y, Z.z]]; return; }
    if (B.f === 2 && B.t > 13 && !B.av) { B.av = 1; obj('Sal ahora, antes de que vuelva'); } if (B.f === 2 && B.t > 26) { Z.r = [...B.vu, yo]; Z.sabe = true; Z.t = 14; Z.bus = null; obj(''); } };
  const caza = dt => {
    if (!Z.on) return; Z.t += dt; const f = fg.position, yo = J.asiento ? [J.asiento.v.x, J.y, J.asiento.v.z] : [J.x, J.y, J.z], u = Z.r[Z.r.length - 1]; if (!(Z.bus && Z.bus.f) && u && Math.hypot(yo[0] - u[0], yo[1] - u[1], yo[2] - u[2]) > .22) Z.r.push(yo); Z.tot += dt; { const k = Z.h[Z.h.length - 1]; if (!k || Math.hypot(k[0] - Z.x, k[2] - Z.z) > .4) Z.h.push([Z.x, Z.y, Z.z]); }
    if ((Z.sil -= dt) < 0 && Z.v < 1.9) { Z.sil = 9.5; suena(Z.x, Z.y + 1.6, Z.z, () => Son.silbar(1)); } if (Z.v >= 1.9 && (Z.sil -= dt) < 0) { Z.sil = 3.2; suena(Z.x, Z.y + 1.6, Z.z, () => Son.respira(2)); Son.latido(); }
    const d = Math.hypot(yo[0] - Z.x, yo[2] - Z.z), dj = Math.hypot(J.x - Z.x, J.z - Z.z), mismo = Math.abs(yo[1] - Z.y) < .9;
    busca(dt, yo, dj, mismo);
    if (Z.gol < 3 && fis.golpea(fg)) { Z.gol++; Z.para = Math.max(Z.para, 1.9 - Z.gol * .3); suena(Z.x, Z.y + 1.5, Z.z, () => { Son.golpe(); Son.respira(2.4); }); } // un buen golpe lo frena un momento
    if (Z.para > 0) { Z.para -= dt; if (Z.oye) { const a = Math.atan2(Z.oye[0] - Z.x, Z.oye[1] - Z.z) - fg.rotation.y; fg.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 6); if (Z.para <= 0) Z.oye = null; } C.pose('quieto', H.t); } else {
      Z.v = Z.bus ? 1.25 : Math.min(4.8, Z.t < 11 ? 1.02 + Math.max(0, Z.t - 4) * .085 : 1.62 + (Z.t - 11) * .115); // corriendo le sacas ventaja unos 25 segundos; luego ya no
      // atajo: lo último del rastro que tenga a la vista en su misma planta
      if ((Z.mira = (Z.mira || 0) - dt) < 0) { Z.mira = .25; for (let i = Z.r.length - 1, k = 0; i > 0 && k < 26; i -= Math.max(1, Z.r.length / 26 | 0), k++) { const p = Z.r[i]; if (Math.abs(p[1] - Z.y) < .12 && !C.enEscalera(Z.x, Z.z) && !C.enEscalera(p[0], p[2]) && recta([Z.x, Z.y, Z.z], p, Z.y)) { Z.r.splice(0, i); break; } } }
      // puerta cerrada en su camino: la abre
      for (const id in C.puertas) { const p = C.puertas[id]; if (p.obj && p.a > .02 || Math.abs(p.y0 - Z.y) > 1 || Math.hypot(p.x - Z.x, p.z - Z.z) > .85 || p.y0 !== undefined && Math.abs(p.a) > .5) continue; const q = Z.r[0]; if (!q || p.obj) continue; const cruza = p.eje === 'z' ? (Z.x - p.x) * (q[0] - p.x) < .05 : (Z.z - p.z) * (q[2] - p.z) < .05; if (!cruza && Z.r.length < 2) continue; p.obj = p.corre ? 1 : p.giro; Z.para = Math.max(.25, .9 - Z.v * .18); suena(p.x, p.y, p.z, () => { Son.golpe(); if (p.corre) Son.corredera(); else Son.bisagra(); }); break; }
      let m = Z.v * dt; while (m > 0 && Z.r.length) { const q = Z.r[0], dx = q[0] - Z.x, dz = q[2] - Z.z, l = Math.hypot(dx, dz); if (l < .02 || l <= m) { Z.x = q[0]; Z.z = q[2]; Z.y = q[1]; m -= l; if (Z.r.length > 1) Z.r.shift(); else break; } else { Z.x += dx / l * m; Z.z += dz / l * m; fg.rotation.y += Math.atan2(Math.sin(Math.atan2(dx, dz) - fg.rotation.y), Math.cos(Math.atan2(dx, dz) - fg.rotation.y)) * Math.min(1, dt * 9); Z.pasos += m; m = 0; } }
      const ya = C.alto(Z.x, Z.z, Z.y); Z.y = Math.abs(ya - Z.y) < .8 ? ya : Z.y; Z.fase = (Z.fase || 0) + Z.v * dt * (Z.v > 3 ? 2.1 : Z.v > 2.4 ? 3.1 : 4.2); C.pose(Z.v > 3 ? 'esprinta' : 'anda', Z.fase); if (Z.pasos > (Z.v > 2.4 ? .95 : .7)) { Z.pasos = 0; suena(Z.x, Z.y, Z.z, () => Son.paso(Z.v > 2.4 ? 3.2 : 2.3)); }
    }
    f.set(Z.x, lerp(f.y, Z.y, 1 - Math.exp(-dt * 14)), Z.z); const k = Math.max(.001, dj), ax = (J.x - Z.x) / k, az = (J.z - Z.z) / k; C.habOcupada = true; foco3(Z.x + ax * .9 - az * .5, Z.y + 2.05, Z.z + az * .9 + ax * .5, (dj < 9 ? 1.7 : .8) * (.85 + .15 * Math.sin(tm * 9)), 0x9cc4e6, 4.2);
    if (mismo && (d < 1.2 || dj < 1.2) && !Z.bus && Z.t > 3 && (dj < .75 || Math.abs(f.y - J.y) < .6)) { Z.on = false; const g = Z.fin; Z.fin = null; if (g) g(); }
  };
  const final = async () => {
    marca(5.6); sav.et = 5; guardar(); const p = C.puertas.garaje, S = sav.aj.suave; obj(''); Son.tension(1); Son.latido(); await espera(.9); Son.latido(); await espera(.7);
    // la puerta se abre sola
    p.lento = .55; p.obj = p.giro; suena(p.x, p.y, p.z, () => { Son.bisagra(); Son.chirrido(); }); if (J.lin) { for (const v of [false, true, false, true]) { J.lin = v; await espera(.12); } } await espera(1.5); const caz = cazar(); Son.subida(3.2); await espera(1.7); p.lento = 0; rayo(.9, false); pienso('Está dentro. ¡Está dentro!'); obj('Corre');
    await caz; Z.on = false; const z0 = [Z.x, Z.z]; levantar(); if (J.agach) { J.agach = false; J.ojos = DEPIE; $('tagac').classList.remove('sel'); } J.libre = J.mira = false; obj(''); let ang = Math.atan2(J.x - z0[0], J.z - z0[1]); if (Math.hypot(J.x - z0[0], J.z - z0[1]) < .2) ang = J.yaw + Math.PI;
    // te agarra por detrás, te das la vuelta y ahí está
    Son.hueco(0, 1.4, 5); ocultar(); L.hab.intensity = 0; Son.golpe(); { const a = J.yaw, d = Math.atan2(Math.sin(ang - a), Math.cos(ang - a)), q = J.pit; for (let i = 1; i <= 14; i++) { J.yaw = a + d * i / 14; J.pit = lerp(q, .03, i / 14); await espera(.016); } }
    // lo tienes ahí. Viene andando, sin prisa, y el corazón se dispara
    const libre = r => !C.cols.some(c => c.on && J.x - Math.sin(ang) * r > c.x0 - .12 && J.x - Math.sin(ang) * r < c.x1 + .12 && J.z - Math.cos(ang) * r > c.z0 - .12 && J.z - Math.cos(ang) * r < c.z1 + .12 && J.y + 1.6 > c.y0 && J.y + .4 < c.y1); const hueco = a => { ang = a; let r = 0; while (r < 3.4 && libre(r + .2)) r += .2; return r; };
    let D = 0; { const a0 = ang; let mejor = [0, a0]; for (let i = 0; i < 8; i++) { const a = a0 + [0, .4, -.4, .785, -.785, 1.57, -1.57, 3.14][i], r = hueco(a); if (r > mejor[0] + .5) mejor = [r, a]; if (r > 2.8) break; } ang = mejor[1]; D = Math.max(1.12, mejor[0]); const a = J.yaw, d = Math.atan2(Math.sin(ang - a), Math.cos(ang - a)); if (Math.abs(d) > .05) for (let i = 1; i <= 12; i++) { J.yaw = a + d * i / 12; await espera(.016); } }
    const en = r => { const x = J.x - Math.sin(ang) * r, z = J.z - Math.cos(ang) * r; ver(x, C.alto(x, z, J.y), z, Math.atan2(J.x - x, J.z - z)); foco3(lerp(x, J.x, .55) - Math.cos(ang) * .45, J.y + 1.95, lerp(z, J.z, .55) + Math.sin(ang) * .45, S ? .8 : 1.2); }; C.cuchillo.visible = true; H.pose = 'nada0';
    Son.tension(1); Son.subida(2.6); Son.cuerdas(2.9, .075, 1.9, 330); rayo(.8, false, [-Math.sin(ang), -Math.cos(ang), 5]); { let t = 0, pl = 0, ps = 0; const T1 = Math.max(1.1, (D - 1.05) / 1.05), D0 = D; while (t < T1) { const u = t / T1; D = lerp(D0, 1.02, u); en(D); H.modo = ''; C.pose('anda', t * 4.6); if ((ps -= .033) <= 0) { ps = .62; Son.paso(2.6); } if ((pl -= .033) <= 0) { pl = lerp(.62, .26, u); Son.latido(1 + .8 * u, 1 + .3 * u); Pa.lat = 1; } J.temblor = u > .55 ? 1 : 0; t += .033; await espera(.033); } }
    // levanta el cuchillo, y del miedo todo se para: la imagen quieta, un velo blanco en los bordes y solo el corazón
    H.pose = 'alza'; en(1.02); C.pose('alza', H.t); H.modo = ''; rayo(1, false, [-Math.sin(ang), -Math.cos(ang), 5]); Son.susto('cuchillo'); await espera(S ? .5 : .34); J.helado = true; $('blanco').classList.add('on'); Son.hueco(0, 3, 4); Son.pitidoOido(2.6); for (const p of [.12, .62, .78]) { await espera(p); Son.latido(1.7, .72); } await espera(.75); J.helado = false; $('blanco').classList.remove('on'); ocultar(); L.hab.intensity = 0; J.temblor = 0; H.pose = null; C.cuchillo.visible = false;
    negro.v = negro.o = 1; sinFoco(); Son.golpe(); clima('calma'); Son.tension(0); await espera(1.4); suena(J.x + .3, J.y + 1.6, J.z, () => Son.respira(1.6)); await di('El hombre', 'Cuéntala.', 2.4); await espera(1.6); alba();
  };

  const alba = async cargada => {
    marca(6); levantar(); for (const g of C.grifos) g.on = g.g.visible = false; C.tele.on = C.tele2on = C.pcOn = false; aparcar(); C.banera.n = 0; C.banera.sale = 0; ocultar(); cierraTodo(); C.puertas.entrada.obj = 0; C.ambiente('alba'); L.port.intensity = .4; C.nev.obj = 0; C.nota.visible = false; C.pen.visible = true; C.marcoF.visible = false; C.venta.abierta = 0; J.lin = false; C.movil.visible = true; C.pantalla('CAPÍTULO 8'); clima('calma'); cob(''); C.sombras(); Son.dia = true; Son.tiempo('calma'); dormido(); J.libre = false; J.mira = true; await fundir(0, 4);
    await pienso('El sofá. Los pájaros. Una pesadilla, y ya está.'); await despierta(); obj('Mira tu móvil, o sal a que te dé el aire'); await new Promise(r => { cogeMovil = r; }); Son.clic(); await di('Antonio, mensaje', 'Buenos días, Miguel. Anoche se cortó y no pude volver a llamarte. Dime cómo va el capítulo 8.'); await pienso('El pendrive sigue ahí.'); etapa = 6.5; obj('Acércate al portátil');
  };
  cosa(1.6, .95, -1.15, 'Abrir el pendrive', async () => {
    etapa = 7; J.libre = false; cine(true); obj(''); await leer('<h2>cuenta_la_verdad</h2><p>acta_original_1968.pdf<br>nombres.txt<br>fotos_trevejo<br>carta_de_mi_madre.jpg</p><p>En el acta, el nombre del detenido está tachado y escrito encima. El segundo apellido no coincide.</p>'); await pienso('No fue una pesadilla.'); Son.vibrar(); await espera(1); await di('Antonio', '¡Miguel! ¿Ya estás despierto? ¿Cómo llevas el capítulo 8?');
    const r = await pregunta('Olvídate del capítulo 8. Tengo algo mejor.', 'Antonio, el libro del pastor era mentira.', 'Bien. Sigo con ello.'); sav.el.final = r; guardar();
    if (r === 0) { await di('Antonio', '¡Eso quería oír! ¿Venderá?', 2.6); await pienso('No le dije que no.'); } if (r === 1) { await di('Antonio', 'Miguel, piensa bien lo que vas a decir. Hay contratos. Está tu nombre.', 3.5); await di('Miguel', 'Y el suyo.', 2); } if (r === 2) { await pienso('Cerré la carpeta. El cursor seguía parpadeando.'); }
    await fundir(1, 1.5); if (r !== 2) { for (let i = 0; i < 22; i++) { Son.tecla(); await espera(.07 + Math.random() * .14); } $('carta').innerHTML = '<img src="capitulo.jpg" alt="Capítulo 1. La verdad oculta" style="width:min(820px,90vw);display:block">'; await espera(5); }
    await rotulo(['Vas a contar la verdad. O a venderla.\nTodavía no lo sabes.', 'Vas a contar la verdad.\nPrimero tendrás que demostrarla.', 'Esa noche volvieron a llamar a la puerta.'][r], 5.5); await rotulo('La historia sigue al otro lado del puente.', 4.5); $('carta').textContent = 'El pastor de Trevejo\nPrototipo de la primera noche'; await espera(3.5);
    delete sav.et; guardar(); location.reload();
  }, () => etapa === 6.5);

  const base = () => { C.ambiente('apagon'); C.movil.visible = false; J.tieneLin = J.lin = true; J.libre = J.mira = true; clima('tormenta'); Son.tension(.6); cob('Sin cobertura'); fundir(0, 1.5); };
  const cargar = e => e >= 6 ? alba(true) : e >= 5 ? pendrive(true) : e >= 4 ? golpes(true) : e >= 2.5 ? bajar(true) : e >= 2 ? apagon(true) : inicio();

  // ---------- menú ----------
  if (sav.et) { $('seguir').hidden = false; }
  const arrancar = e => { jugando = true; reanudar(); cargar(e); };
  const limpia = () => { delete sav.et; delete sav.bat; sav.el = {}; sav.inv = []; J.bat = .78; fis.reinicia(); sueltos.forEach(o => { o.visible = true; }); rin.reinicia(); guardar(); bolsa(); };
  $('nuevo').onclick = () => { if (jugando) return reanudar(); limpia(); arrancar(0); };
  $('seguir').onclick = () => { if (jugando) { limpia(); location.reload(); return; } arrancar(sav.et); };

  C.puertas.salon.a = C.puertas.salon.obj = 1;
  { const p = new THREE.Vector3(), d = new THREE.Vector3(-1, -.03, 0).normalize(), F = { p, d }; C.faros = () => { if (!K.on || K.t < .4) return null; local(-1.8, .665, 0, p); F.l = 1 + C.puertas.cochera.a * 11; F.i = K.largas ? .1 : .055; return F; }; }
  const FARO = C.lampara('coche', .4, .75, 14.35, 5, 0, 0, { d: 10, c: 0xffe2a8, on: () => C.coche.on }), PLAF = C.lampara('plafon', 2.9, 1.3, 14.35, 1.5, 0, 0, { d: 3, c: 0xffe6bc, on: () => J.coche && (!C.coche.on || C.guantera.a > .1) }); C.pcOn = true;

  // ---------- bucle ----------
  const giraA = (o, k, v, dt) => { o[k] = lerp(o[k], v, 1 - Math.exp(-dt * 5)); };
  let ant = performance.now(), tm = 0, linI = 0; const q1 = new THREE.Vector3(...C.mira);
  // delante de un espejo, un poco de luz para la cara de Miguel: la del cuarto o la que devuelve el cristal
  const CUARTO = { bano: 'bano', dorm: 'dormitorio', banoA: 'banoA', gym: 'gimnasio' };
  { const g = new THREE.Vector3(), c0 = new THREE.Color(); let i0 = 0; esp2.antes = e => { C.miguel.ver(jugando && !J.vista && !J.agach && !J.coche); const l = L.flexo; g.copy(l.position); i0 = l.intensity; c0.copy(l.color); if (!e.esp) return; const y = e.m.rotation.y, n = Math.sin(y), m = Math.cos(y), px = e.m.position.x, pz = e.m.position.z, lx = n ? px : cam.position.x, lz = n ? cam.position.z : pz, a = Math.max(.12, Math.hypot(cam.position.x - lx, cam.position.z - lz) - .62); if (!J.lin && C.luces[CUARTO[e.id]] && C.hayLuz()) { l.position.set(lx + n * a - m * .3, J.y + 1.75, lz + m * a - n * .3); l.color.set(0xffd9b0); l.intensity = .45; } if (J.lin) { l.position.set(lx + n * a, J.y + 1.62, lz + m * a + .05); l.color.set(0xe6f0fa); l.intensity = .26 * lim(Math.cos(J.yaw - y), .15, 1); } }; esp2.despues = () => { C.miguel.ver(null); const l = L.flexo; l.position.copy(g); l.intensity = i0; l.color.copy(c0); }; }
  // el azul de la noche entra por la ventana más próxima de la habitación en la que estás
  const vent0 = { v: null, k: 0 }; const ventanal = () => { let b = null, bd = 1e9; if (C.dentro(J.x, J.z, J.y)) for (const v of C.ventanas) { if (Math.abs(v.y - J.y - 1.5) > 1.4) continue; const x = v.x + v.nx * .55, z = v.z + v.nz * .55, d = Math.hypot(J.x - x, J.z - z); if (d < 7 && d < bd && !tapado(dr.set(x, v.y, z))) { bd = d; b = v; } } if (b !== vent0.v) { vent0.k *= .82; if (vent0.k < .06) { vent0.v = b; if (b) L.coc.position.set(b.x + b.nx * .55, b.y, b.z + b.nz * .55); } } else vent0.k = lerp(vent0.k, b ? 1 : 0, .12); const u = b ? 1 : 0; L.coc.userData.k = vent0.k * (vent0.v ? 1 : u); L.coc.intensity = (C.momento === 'alba' ? 3 : 1.1 + C.des * 8) * L.coc.userData.k; };
  const ambientes = dt => { // agua, tele
    C.repartir(J, tm); ventanal(); { const v = C.sacoV || 0; if (v > .01) { C.sacoV = v * Math.exp(-dt * .5); C.saco.rotation.x = Math.sin(tm * 3.1) * v * .16; } } { const c = C.coche.on ? 1 : 0; const K = C.coche, kx = K.g.position.x, kz = K.g.position.z; C.M.faro.emissiveIntensity = c * (K.largas ? 3 : 1.6); C.M.piloR.emissiveIntensity = c * .7; C.M.ambar.emissiveIntensity = c * .25; C.M.dial.emissiveIntensity = c * (K.radioOn ? 1.1 : .35) + (1 - c) * (K.radioOn ? .9 : 0); K.anima(dt, tm, { on: K.on, dentro: J.coche, llave: tengo('llaves'), rev: J.coche ? K.gas || 0 : 0, gas: J.coche ? K.gas || 0 : 0 }); C.M.plafC.emissiveIntensity = PLAF.on() ? 1.4 : 0; { const d = Math.hypot(J.x - kx, J.z - kz), cerc = C.fig.visible ? lim(1.25 - Math.hypot(C.fig.position.x - kx, C.fig.position.z - kz) / 13, 0, 1) : 0; Son.radio(K.radioOn && jugando ? (J.coche ? 1 : .55 / (1 + d * .55)) : 0, K.radioOn, cerc, J.coche); } /* si él ronda cerca, la señal se la come el ruido */ if (c) { const f = K.g.localToWorld(vd.set(-2.3, .7, 0)); FARO.x = f.x; FARO.z = f.z; FARO.i = (J.coche ? 1.5 : 5) * (K.largas ? 1.5 : 1); } if (J.coche) { K.g.localToWorld(vd.set(.05, 1.27, 0)); PLAF.x = vd.x; PLAF.y = vd.y; PLAF.z = vd.z; } const ju = !C.dentro(J.x, J.z, J.y) === !C.dentro(kx, kz, 0) && J.y < 1 && (C.dentro(kx, kz, 0) ? J.z > 11.4 : true); Son.motor(K.t < .9 ? 0 : J.coche ? c * .8 : c / (1 + .4 * Math.hypot(J.x - kx, J.z - kz, J.y * 2)) * (ju ? 1 : .4), K.rev); }
    C.uT.value = tm; C.fuegoU.t.value = tm; { const k = C.momento === 'alba' ? .12 : 1; C.fuegoU.k.value = k; Son.lumbre(jugando && J.y < 2 && C.dentro(J.x, J.z, J.y) ? k * .9 / (1 + .5 * Math.max(0, Math.hypot(J.x - 10, J.z + 2.7) - .8)) * (J.z < 1.9 ? 1 : .35) : 0); } { let a = C.venta.a; for (const q of ['entrada', 'jardin', 'balcon']) a = Math.max(a, Math.min(1, Math.abs(C.puertas[q].a) / 1.2)); C.uAire.value = lerp(C.uAire.value, C.momento === 'alba' ? .25 + .4 * a : .3 + .9 * a, 1 - Math.exp(-dt * 1.5)); }
    { const on = C.pcOn && C.hayLuz() ? 1 : 0; C.M.monitor.emissiveIntensity = C.M.monitor2.emissiveIntensity = on * .8; C.M.ledB.emissiveIntensity = on; } C.uContra.value = C.momento === 'alba' ? .8 : .015 + C.des * .5; C.uSol.value.copy(L.luna.position).sub(L.luna.target.position).normalize(); pesas(dt); banera(dt); sangre(dt); salpica(dt); cuerpo(dt); nadar(dt); if (!C.hayLuz()) C.tele2on = false; C.M.tele2.emissiveIntensity = C.tele2on ? .75 + .2 * Math.sin(tm * 9) * Math.sin(tm * 2.3) : 0; let ag = 0; for (const g of C.grifos) if (g.on) { ag = Math.max(ag, (g === C.ducha ? 1.5 : .8) / (1 + 1.1 * Math.max(0, Math.hypot(J.x - g.p.x, J.z - g.p.z, (J.y + 1.4 - g.p.y) * 2) - .8))); g.g.scale.x = 1 + (g === C.ducha ? 0 : Math.sin(tm * 23) * .12); } Son.agua(ag); { const c = (x, y, z, k) => 1 / (1 + k * Math.hypot(J.x - x, (J.y - y) * 2.2, J.z - z) ** 1.6), n = C.dentro(J.x, J.z, J.y); Son.frigo(jugando && C.hayLuz() && n ? c(7.75, 0, 2.6, .35) : 0); Son.pendulo(jugando && n ? c(5.5, 0, 2.6, .4) * .8 * rin.pendulo() : 0); Son.gotas(jugando && n && !ag ? Math.max(c(.4, 0, 9.05, .7), c(5.7, P, 16, .7)) : 0); }
    const t = C.tele; if (!C.hayLuz()) t.on = false; C.M.tele.emissiveIntensity = t.on ? .9 : 0; t.t += dt; if (t.t > .11) { t.t = 0; if (t.on) t.pinta(tm); Son.tele(t.on ? 1 / (1 + .5 * Math.hypot(J.x - 7.7, J.z - 1.6, J.y * 2)) : 0); }
  };
  const cuadro = dt => {
    tm += dt; if (jugando && !pausa) {
      reloj += dt; for (let i = esp.length - 1; i >= 0; i--) { const e = esp[i]; if (e.f ? e.f() : reloj >= e.t) { esp.splice(i, 1); e.r(); } } if (dl && reloj > dl.fin) { const d = dl; dl = null; if (!op) $('dlg').className = ''; d.r(); }
      if (!hoja) { mover(dt); buscar(); guia(dt); fis.paso(dt); hombre(dt); pavor(dt); miedos.paso(dt); rin.paso(dt, tm); fauna.acompana(dt, J); } J.y = lerp(J.y, C.alto(J.x, J.z, J.y), 1 - Math.exp(-dt * (J.nada || J.y < -.2 ? 5 : 16)));
    }
    if (!pausa || !jugando) { cielo(dt); if (C.lluvia.visible) C.llover(dt, cam.position.x, J.vista ? 0 : J.y, cam.position.z); C.cielo(tm); C.monte.paso(dt, tm, jugando ? J : cam.position); intemp += ((jugando && C.dentro(J.x, J.z, J.y) ? 0 : 1) - intemp) * Math.min(1, dt * 1.5); C.alAire(intemp); if (jugando) oirClima(dt); }
    let mueve = false; for (const k in C.puertas) { const p = C.puertas[k], b = p.a;
      if (p.corre) { const d = p.obj - p.a; if (Math.abs(d) > .001) { const q = p.a + Math.sign(d) * Math.min(Math.abs(d), dt * (k === 'cochera' ? .38 : .9)); if (d > 0 || !p.dentro(J.x, J.z) || J.y > 1) p.a = q; else p.obj = 1; p.piezas.forEach(f => f(p.a)); mueve = true; } else if (p.ini === undefined) { p.ini = 1; p.piezas.forEach(f => f(p.a)); } p.c.on = p.a < .9; continue; }
      if (p.ult !== p.obj) { p.ult = p.obj; if (Math.abs(p.a) < .03) p.mt = .5; } p.mt = Math.max(0, p.mt - dt); p.man.rotation.z = -p.bis * Math.sin(Math.min(1, p.mt / .5) * Math.PI) * .5 * -1;
      if (p.mt < .28) { giraA(p, 'a', p.obj, dt * (p.lento ? .28 : 1)); const mg = Math.abs(p.a) < Math.abs(b) ? .21 + .16 * lim(1 - Math.abs(p.a) / .5, 0, 1) : .21; if (p.a !== b && jugando && Math.abs(J.y - p.y0) < 1.2 && hojaD(p, J.x, J.z) < mg - .01) { // empuja al jugador; si no cabe, la puerta espera
        const s = Math.sign(p.a - b), [t0, t1] = p.tan(p.a), tx = t0 * s, tz = t1 * s, f = mg - hojaD(p, J.x, J.z) + .005; if (!J.asiento && !choca(J.x + tx * f, J.z + tz * f, J.y, p)) { J.x += tx * f; J.z += tz * f; } else p.a = b; } }
      p.c.on = Math.abs(p.a) < .03; p.g.rotation.y = -p.a; if (Math.abs(p.obj - b) > .02) mueve = true; } for (const o of C.abribles) { if (Math.abs(o.obj - o.a) < .002) continue; giraA(o, 'a', o.obj, dt); mueve = true; for (const q of o.piezas) { if (q.eje === 'z') q.g.position.z = o.a * q.max; else q.g.rotation[q.eje === 'rx' ? 'x' : q.eje === 'rz' ? 'z' : 'y'] = o.a * q.max; } } if (Math.abs(C.nev.obj - C.nev.a) > .02) mueve = true; giraA(C.nev, 'a', C.nev.obj, dt); C.nev.g.rotation.y = C.nev.a; const ln = C.nev.a > .06 && (C.hayLuz() || etapa >= 3 && etapa < 6) ? .55 + Math.min(.45, C.nev.a) : 0; L.nev.intensity = ln * 1.5; C.M.nevera.emissiveIntensity = ln * .45; if (mueve) C.sombras(); ambientes(dt); giraA(C.venta, 'a', C.venta.abierta, dt); C.hoja.rotation.y = C.venta.a * 1.3; C.hoja2.rotation.y = -C.venta.a * 1.1; C.visD.rotation.x = 0; C.visD.position.x = .2 + C.venta.a * (.12 + Math.sin(tm * 2.1) * .1); C.visD.rotation.y = Math.PI / 2 + C.venta.a * Math.sin(tm * 1.7) * .12; C.colg.rotation.x = Math.sin(tm * 1.1) * .03;
    if (jugando) { ojosA = lerp(ojosA, J.ojos, 1 - Math.exp(-dt * 2.5)); ladeoA = lerp(ladeoA, J.ladeo || 0, 1 - Math.exp(-dt * 2.2)); const b = Math.sin(J.paso / .78 * Math.PI) * .028 * J.bob; const kd = Math.exp(-dt * 6); des.x *= kd; des.z *= kd; if (J.giro) { const g = J.giro * (1 - kd); J.yaw += g; J.giro -= g; if (Math.abs(J.giro) < .01) J.giro = 0; }
      const q = J.vista, tb = J.temblor ? .016 : 0; if (q) { cam.position.set(q.x, q.y, q.z); cam.rotation.set(q.pit + Math.sin(tm * .9) * .006, q.yaw + Math.sin(tm * .6) * .01, 0); } else { J.acerca = Math.max(0, (J.acerca || 0) - dt); if (J.bob > .3) J.acerca = 0; J.inc = lerp(J.inc || 0, J.acerca > 0 ? 1 : 0, 1 - Math.exp(-dt * 3)); if (J.coche) { const p = C.coche.g.localToWorld(vd.set(J.atrasV = lerp(J.atrasV || 0, J.atras ? .84 : 0, 1 - Math.exp(-dt * 7)), 0, 0)); p.copy(C.coche.g.localToWorld(vd.set(.1 + J.atrasV, 1.13 - .05 * J.atrasV, .34 * (1 - J.atrasV * .1)))); if (J.golpe) J.golpe = Math.max(0, J.golpe - dt); const b = (C.coche.on ? C.coche.t < 1 ? .0035 : .0009 + C.coche.rev * .0012 : 0) + (J.golpe || 0) * .012; cam.position.set(p.x, p.y + Math.sin(tm * 67) * b, p.z); cam.rotation.set(J.pit, J.yaw, C.coche.g.rotation.z * Math.sin(J.yaw - C.coche.g.rotation.y) * 0); } else { J.rebote = (J.rebote || 0) * Math.exp(-dt * 3.2); const rb = J.asiento && !J.asiento.depie ? -.07 * J.rebote * Math.sin((1 - J.rebote) * 13) : 0, ola = J.nada ? Math.sin(tm * 1.7) * .025 + .05 : 0; cam.position.set(J.x + des.x - Math.sin(J.yaw) * .42 * J.inc, J.y + ojosA + b + rb + ola - .05 * J.inc, J.z + des.z - Math.cos(J.yaw) * .42 * J.inc); cam.rotation.set(J.pit + tb * Math.sin(tm * 71), J.yaw + tb * Math.sin(tm * 57), ladeoA + tb * 2 * Math.sin(tm * 43)); } }
      const fv = q ? q.fov : cam.aspect < 1 ? 82 : 68; if (cam.fov !== fv) { cam.fov = fv; cam.updateProjectionMatrix(); } } else { // portada: la casa desde la otra orilla, como en el plano del corto
      C.portada(true); const p = C.mirador, an = cam.aspect < 1 ? 58 : 34; if (cam.fov !== an) { cam.fov = an; cam.updateProjectionMatrix(); } cam.position.set(p[0] + Math.sin(tm * .1) * .25, p[1] + Math.sin(tm * .16) * .06, p[2]); cam.lookAt(q1); if (cam.aspect > 1) cam.rotateY(.15); const r = tm % 13; C.destello(.13 + (r < 1.1 && !sav.aj.suave ? .5 * Math.exp(-r * 4) + (r > .22 ? .35 * Math.exp((.22 - r) * 5) : 0) : 0)); }
    if (J.lin) { linI = lerp(linI || 1, 1.08 * Math.pow(lim(alcance(), .45, 7), 1.28), 1 - Math.exp(-dt * 6)); } else linI = 0; L.lin.intensity = J.vista ? 0 : linI * (J.kb ?? 1); const s = Math.sin(J.yaw), c = Math.cos(J.yaw); L.lin.position.set(cam.position.x + c * .16, cam.position.y - .22, cam.position.z - s * .16); cam.getWorldDirection(vd); L.lin.target.position.copy(cam.position).addScaledVector(vd, 5); if (!J.coche) L.lin.position.addScaledVector(vd, lim(alcance() - .25, 0, .46)); /* sale del móvil, por delante de la mano */ if (J.coche && C.coche.on) { L.lin.intensity = C.momento === 'alba' ? 0 : 34; C.coche.g.localToWorld(L.lin.position.set(-1.95, .68, 0)); C.coche.g.localToWorld(L.lin.target.position.set(-8, .1, 0)); }
    if (negro.v !== negro.o) negro.v = negro.v < negro.o ? Math.min(negro.o, negro.v + dt * negro.k) : Math.max(negro.o, negro.v - dt * negro.k); $('negro').style.opacity = jugando ? negro.v : 0;
    if (!pausa || !jugando) fauna.paso(dt, tm, { J, Z, cam, lin: J.lin || J.coche && C.coche.on ? L.lin : null, activo: jugando && !pausa }); C.miguel.pon(cam, J, dt, tm); C.miguel.yo(jugando && !J.vista && !J.coche && !J.oculto && !J.nada && !hoja, !!(fis && fis.mano), dt); if (jugando) C.portada(false); C.verPisos(J, !jugando || !!J.vista); if (J.helado) return; /* la imagen se queda parada */ refleja((C.momento === 'alba' ? .5 : C.momento === 'noche' ? .42 : .2) + C.des * 1.2); luz.pinta(tm);
  };
  // los animales de la finca: el mastín y el gato se dejan acariciar
  const fauna = C.fauna = Fauna.puebla(C, Son); { const mimo = (n, txt, h, f) => { const A = fauna.L.find(a => a.n === n); if (!A) return; const c = cosa(0, 0, 0, txt, () => { A.contento = 4; A.atento = 5; A.mira = J; A.a = null; A.t = 6; if (A.est !== 'avisa') { A.est = 'pasta'; A.pose = 'sienta'; } f(A); }, () => A.on && A.listo && A.est !== 'avisa', 2); c.pos = p => p.set(A.g.position.x, h, A.g.position.z); };
    let v1 = 0, v2 = 0; mimo('mastin', 'Acariciar al perro', .5, () => { Son.toca('tela1', { v: .3 }); pienso(C.momento === 'alba' ? ['Buen chico. Tú también has pasado mala noche.', 'Tú lo viste todo. Lástima que no puedas contarlo.'][v1++ % 2] : ['Eh, grandullón. ¿De quién eres tú?', 'Está temblando. Y no es por la lluvia.', 'Si oyes algo, avísame.'][v1++ % 3]); }); mimo('gato', 'Acariciar al gato', .2, () => { Son.ronroneo(); pienso(['El gato de Antonio. Entra y sale por donde quiere.', 'Ronronea. Al menos uno de los dos está tranquilo.'][v2++ % 2]); }); }
  rin = Rincones.crear({ J, C, cam, sav, guardar, cosa, leer, pienso, di, espera, suena, rayo, tengo, coger, suelto, fauna, choca, Z, K, tac, aviso, bolsa, apunta, ruido, tapado, ver, ocultar, andar, foco3, sinFoco, dl: () => dl, etapa: () => etapa, ocupado: () => !J.libre || J.vista || op ? 2 : hoja || dl ? 1 : 0, luego: (s, f) => { espera(s).then(f); } });
  fis = C.fis = Fisica.crear({ J, C, cam, suena, ruido: (x, y, z) => ruido(x, y, z), cogido: b => rin.cogido(b), roto: b => rin.roto(b) });
  EN.splice(1, 0, ...rin.EN);
  const refleja = Fotos.entorno(ren, C.M);
  const bucle = t => { requestAnimationFrame(bucle); const dt = Math.min(.05, (t - ant) / 1000); ant = t; cuadro(dt); };
  Fotos.listas().then(() => { $('carga').remove(); requestAnimationFrame(bucle); });
  window.juego = { fis, J, C, miedos, rin, fauna, sav, cosas, mover: (n, dt = .05) => { for (let i = 0; i < n; i++) cuadro(dt); }, luz, foto: () => luz.pinta(tm, true), Z, conducir, agachar: v => agachar(v), get etapa() { return etapa; }, get foco() { return foco && (typeof foco.txt === 'function' ? foco.txt() : foco.txt); }, get opciones() { return !!op; }, get hoja() { return hoja; }, tec, choca, cargar: arrancar };
}
