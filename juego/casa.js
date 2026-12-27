// La casa: geometría, materiales y luces. Medidas en metros.
// Distribución PROVISIONAL, deducida de los planos del corto. Cambiar aquí cuando haya plano real.
//   Salón   x 0..6    z 0..5       Cocina x 7..11    z 3.2..6.8
//   Pasillo x 6..12   z 1.8..3.2   Baño   x 8.5..11  z -0.6..1.8
//   Escalera x 12..15.56 (en U, con pavés al fondo)
//   Arriba (y = 2.9): pasillo x 6..12 z 0.3..1.7, dormitorio x 7..11.5 z 1.7..5.5
const Casa = (() => {
  const P1 = 2.9, H = 2.6;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050d1a);
  scene.fog = new THREE.Fog(0x050d1a, 9, 60);
  const cols = []; // colisiones: {x0,x1,y0,y1,z0,z1,on}

  // ---------- texturas dibujadas ----------
  const tex = (w, h, f, rep) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
  };
  let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mota = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '0,0,0'},${R() * a})`; g.fillRect(R() * w, R() * h, 1 + R() * 7, 1 + R() * 4); } };
  const T = {
    yeso: tex(256, 256, (g, w, h) => { g.fillStyle = '#d9d6cd'; g.fillRect(0, 0, w, h); mota(g, w, h, 1500, .035); }, [.5, .5]),
    madera: tex(256, 512, (g, w, h) => { g.fillStyle = '#8d6a42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(50,28,10,${.05 + R() * .16})`; g.lineWidth = .5 + R() * 2; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R() * 26 - 13, h * .3, x + R() * 26 - 13, h * .7, x, h); g.stroke(); } }, [1, 1]),
    roble: tex(256, 512, (g, w, h) => { g.fillStyle = '#b3956a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { g.strokeStyle = R() > .3 ? `rgba(110,78,44,${.05 + R() * .16})` : `rgba(226,204,164,${.05 + R() * .12})`; g.lineWidth = .6 + R() * 3; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R() * 34 - 17, h * .3, x + R() * 34 - 17, h * .7, x + R() * 10 - 5, h); g.stroke(); } }, [1, .5]),
    tarima: tex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = ['#6d4e34', '#65482f', '#74543a', '#6a4c31'][i]; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * 64, w, 2); g.fillRect((i * 97) % 256, i * 64, 2, 64); } mota(g, w, h, 500, .06); }, [.8, .8]),
    gres: tex(256, 256, (g, w, h) => { g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h); mota(g, w, h, 900, .07); g.strokeStyle = '#5d5952'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); }, [2, 2]),
    azulejo: tex(256, 256, (g, w, h) => { g.fillStyle = '#cfd6d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a4aeb0'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(12, 12, w - 24, 26); }, [2.2, 3.2]),
    listones: tex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#a5793f' : '#99703a'; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(30,14,0,.6)'; g.fillRect(0, i * 64, w, 4); } mota(g, w, h, 300, .08); }, [1, 2]),
    cortina: tex(256, 296, (g, w, h) => { // cubos dorados sobre negro, como en el salón del corto
      g.fillStyle = '#17151a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b98f5c'; g.lineWidth = 3; const s = 49.33;
      for (let r = -1; r < 5; r++) for (let q = -1; q < 4; q++) { const x = q * 85.33 + (r & 1 ? 42.66 : 0), y = r * s * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s); g.moveTo(x, y); g.lineTo(x - 42.66, y - s / 2); g.moveTo(x, y); g.lineTo(x + 42.66, y - s / 2); g.stroke(); g.beginPath(); g.moveTo(x, y + s); g.lineTo(x + 42.66, y + s * 1.5); g.moveTo(x, y + s); g.lineTo(x - 42.66, y + s * 1.5); g.stroke(); }
    }, [1.6, 5]),
    paves: tex(320, 320, (g, w, h) => {
      g.fillStyle = '#cfe3ee'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = i * 64 + 6, y = j * 64 + 6; const gr = g.createLinearGradient(x, y, x + 52, y + 52); gr.addColorStop(0, '#6e97c4'); gr.addColorStop(.5, '#2b4f86'); gr.addColorStop(1, '#5a86b8'); g.fillStyle = gr; g.fillRect(x, y, 52, 52); g.strokeStyle = 'rgba(220,240,255,.45)'; g.lineWidth = 1.2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + R() * 52, y + R() * 52); g.lineTo(x + R() * 52, y + R() * 52); g.stroke(); } }
    }),
    comic: tex(256, 128, (g) => { [['#b8443d', '#e9d9b0'], ['#e7c33f', '#253a55']].forEach((c, i) => { g.fillStyle = c[0]; g.fillRect(i * 128, 0, 126, 128); g.fillStyle = c[1]; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { g.beginPath(); g.arc(i * 128 + a * 22 + 10, b * 22 + 10, 4, 0, 7); g.fill(); } g.beginPath(); g.ellipse(i * 128 + 64, 66, 42, 24, -.2, 0, 7); g.fill(); g.fillStyle = c[0]; g.fillRect(i * 128 + 30, 62, 68, 6); }); }),
    lomo: tex(256, 64, (g) => { g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, 256, 64); }),
    libro: tex(180, 256, (g) => { g.fillStyle = '#14181d'; g.fillRect(0, 0, 180, 256); g.fillStyle = '#8d1518'; g.fillRect(0, 170, 180, 86); g.fillStyle = '#e8e2d2'; g.textAlign = 'center'; g.font = '600 25px Georgia'; g.fillText('EL PASTOR', 90, 60); g.fillText('DE TREVEJO', 90, 90); g.font = '14px Georgia'; g.fillText('Miguel Buenaventura', 90, 215); g.beginPath(); g.moveTo(60, 170); g.lineTo(90, 110); g.lineTo(120, 170); g.fill(); }),
    foto: tex(256, 192, (g) => { const s = g.createLinearGradient(0, 0, 0, 192); s.addColorStop(0, '#b9a57c'); s.addColorStop(1, '#6b5533'); g.fillStyle = s; g.fillRect(0, 0, 256, 192); [[70, '#2e2820'], [128, '#3a3024'], [188, '#2c3a2a']].forEach(([x, c], i) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, 170, 30, 62, 0, 0, 7); g.fill(); g.fillStyle = '#c69f77'; g.beginPath(); g.arc(x, 92, 15, 0, 7); g.fill(); if (i === 2) { g.fillStyle = '#14160f'; g.fillRect(x - 19, 76, 38, 8); g.fillRect(x - 13, 66, 26, 11); } }); }),
    monte: tex(256, 192, (g) => { g.fillStyle = '#8fb0bd'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#4f7480'; g.beginPath(); g.moveTo(0, 120); g.lineTo(70, 60); g.lineTo(130, 110); g.lineTo(190, 50); g.lineTo(256, 110); g.lineTo(256, 192); g.lineTo(0, 192); g.fill(); g.fillStyle = '#26434a'; g.fillRect(0, 140, 256, 52); }),
  };
  // relieve en grises para los materiales: juntas hundidas, veta, gotelé, trama de tela
  const rel = (w, h, f, rep) => { const t = tex(w, h, f, rep); t.colorSpace = THREE.NoColorSpace; return t; };
  const gris = v => `rgb(${v | 0},${v | 0},${v | 0})`;
  const nubes = (g, w, h, n, r, a) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, q = r * (.4 + R()), c = R() > .5 ? 255 : 0; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx < -q || x + dx > w + q || y + dy < -q || y + dy > h + q) continue; const s = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); s.addColorStop(0, `rgba(${c},${c},${c},${a})`); s.addColorStop(1, `rgba(${c},${c},${c},0)`); g.fillStyle = s; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } } };
  const Rl = {
    yeso: rel(512, 512, (g, w, h) => { g.fillStyle = gris(128); g.fillRect(0, 0, w, h); nubes(g, w, h, 260, 26, .1); nubes(g, w, h, 900, 6, .16); }, [.5, .5]),
    madera: rel(256, 512, (g, w, h) => { g.fillStyle = gris(150); g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(0,0,0,${.08 + R() * .25})`; g.lineWidth = .5 + R() * 1.5; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R() * 20 - 10, h * .3, x + R() * 20 - 10, h * .7, x, h); g.stroke(); } }, [1, 1]),
    tarima: rel(512, 512, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = gris(150 + R() * 40); g.fillRect(0, i * 128, w, 128); for (let k = 0; k < 34; k++) { g.fillStyle = `rgba(0,0,0,${R() * .2})`; g.fillRect(R() * w, i * 128 + R() * 124, 60 + R() * 220, 1 + R()); } g.fillStyle = gris(0); g.fillRect(0, i * 128, w, 5); g.fillRect((i * 194) % 512, i * 128, 4, 128); } }, [.8, .8]),
    losa: r => rel(512, 512, (g, w, h) => { g.fillStyle = gris(190); g.fillRect(0, 0, w, h); nubes(g, w, h, 60, 60, .06); g.strokeStyle = gris(20); g.lineWidth = 12; g.strokeRect(0, 0, w, h); g.strokeStyle = gris(110); g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); }, r),
    listones: rel(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = gris(170 + R() * 30); g.fillRect(0, i * 64, w, 64); g.fillStyle = gris(10); g.fillRect(0, i * 64, w, 5); } }, [1, 2]),
    trama: rel(256, 256, (g, w, h) => { for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { g.fillStyle = gris(110 + ((i + j) & 1) * 26 + R() * 40); g.fillRect(i * 4, j * 4, 4, 4); } }, [7, 7]),
    tierra: rel(512, 512, (g, w, h) => { g.fillStyle = gris(120); g.fillRect(0, 0, w, h); nubes(g, w, h, 240, 40, .16); nubes(g, w, h, 1500, 6, .3); }, [.21, .21]),
  };
  Rl.gres = Rl.losa([2, 2]); Rl.azulejo = Rl.losa([2.2, 3.2]);
  // nombre: [rugosidad, metal, relieve, fuerza]
  const FIS = { yeso: [.92, 0, 'yeso', 1.1], encalado: [.9, 0, 'yeso', 2.4], madera: [.5, 0, 'madera', .9], tarima: [.42, 0, 'tarima', 1.6], gres: [.26, 0, 'gres', 1.6], azulejo: [.16, 0, 'azulejo', 1], listones: [.6, 0, 'listones', 2], viga: [.75, 0, 'madera', 2],
    cortina: [.95, 0, 'trama', .5], blanco: [.32, 0], negro: [.35, 0], roble: [.45, 0, 'madera', .7], puertaE: [.5, 0, 'madera', 1], hierro: [.42, .5], metal: [.34, .55], sofa: [.95, 0, 'trama', .8], cojin: [.95, 0, 'trama', .8], manta: [1, 0, 'trama', .9], alfombra: [1, 0, 'trama', 1.2], mesa: [.38, 0, 'madera', .7], mesab: [.4, 0], teja: [.5, 0, 'yeso', 2], tierra: [.86, 0, 'tierra', 2], camino: [.6, 0, 'tierra', 2.5], piedra: [.5, 0, 'yeso', 3],
    tronco: [.85, 0, 'madera', 4], olivo: [.6, 0, 'tierra', 4], vidrio: [.06, 0], nevera: [.3, 0], pantalla: [.12, 0], tele: [.12, 0], agua: [.05, 0], lona: [.62, 0, 'yeso', .6], bota: [.3, 0], mano: [.85, 0], cara: [1, 0], visillo: [1, 0], paves: [.15, 0] };
  let pbr = true; try { pbr = JSON.parse(localStorage.getItem('pastor-trevejo-1')).aj.cal !== 'baja'; } catch (e) { /* sin partida */ }
  const fabrica = (n, o, K = THREE.MeshLambertMaterial) => { if (!pbr || K === THREE.MeshBasicMaterial) return new K(o); const p = FIS[n] || [.75, 0], q = Object.assign({}, o); delete q.specular; delete q.shininess; q.roughness = p[0]; q.metalness = p[1]; if (p[2]) { q.bumpMap = Rl[p[2]]; q.bumpScale = p[3]; } return new THREE.MeshStandardMaterial(q); };
  const M = {}; const mat = (n, o, K) => (M[n] = fabrica(n, o, K));
  mat('yeso', { map: T.yeso }); mat('madera', { map: T.madera }); mat('tarima', { map: T.tarima }); mat('gres', { map: T.gres });
  mat('azulejo', { map: T.azulejo }); mat('listones', { map: T.listones }); mat('viga', { color: 0x3a2413 });
  mat('cortina', { map: T.cortina, side: 2 }); mat('blanco', { color: 0xd8dcdc }); mat('negro', { color: 0x14161a }); mat('metal', { color: 0x8c949a });
  mat('sofa', { color: 0xc9b6a2 }); mat('cojin', { color: 0x9fc3cc }); mat('manta', { color: 0x3b4a66 }); mat('mesa', { color: 0x4b3527 }); mat('mesab', { color: 0xc9bfb2 });
  mat('alfombra', { color: 0x55454a }); mat('teja', { color: 0x7a4029 }); mat('encalado', { color: 0xb9b5aa }); mat('papel', { color: 0xe6e1d4 });
  mat('tierra', { color: 0x3a3226 }); mat('camino', { color: 0x61523e }); mat('tronco', { color: 0x3b2d20 }); mat('olivo', { color: 0x4f5f43 }); mat('piedra', { color: 0x6e6a62 });
  mat('figura', { color: 0x14171b }); mat('sangre', { color: 0x4a0d10 }); mat('lana', { color: 0xb5aa95 }); mat('cuerno', { color: 0x4a3a28 });
  mat('visillo', { color: 0x9fb8cc, transparent: true, opacity: .5, side: 2, emissive: 0x12325c, emissiveIntensity: .5, depthWrite: false });
  mat('paves', { map: T.paves, emissiveMap: T.paves, emissive: 0x4f9be0, emissiveIntensity: .35 });
  mat('vidrio', { color: 0x6fae90, transparent: true, opacity: .45, shininess: 90 }, THREE.MeshPhongMaterial);
  mat('nevera', { color: 0xdfe8ea, emissive: 0xbfe6ea, emissiveIntensity: 0 });
  mat('bomb', { color: 0xfff0d0, emissive: 0xffc27a, emissiveIntensity: 1 });

  // ---------- ayudas de construcción ----------
  const uvBox = (g, w, h, d) => { const u = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const k = s[i >> 2]; u.setXY(i, u.getX(i) * k[0], u.getY(i) * k[1]); } return g; };
  const col = (x0, x1, y0, y1, z0, z1) => { const c = { x0, x1, y0, y1, z0, z1, on: true }; cols.push(c); return c; };
  const box = (x0, x1, y0, y1, z0, z1, m, { c = true, uv = true, sh = true, p = scene } = {}) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0; let g = new THREE.BoxGeometry(w, h, d); if (uv) uvBox(g, w, h, d);
    const o = new THREE.Mesh(g, m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = sh; p.add(o); if (c) col(x0, x1, y0, y1, z0, z1); return o;
  };
  const dec = (x0, x1, y0, y1, z0, z1, m, p) => box(x0, x1, y0, y1, z0, z1, m, { c: false, p: p || scene });
  const cil = (x, y, z, r0, r1, h, m, p = scene, n = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const bola = (x, y, z, r, m, p = scene, e = [1, 1, 1]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); o.scale.set(...e); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  // pared con huecos: eje 'x' (z fijo) o 'z' (x fijo). hueco = [a, b, abajo, arriba]
  const G = .1;
  const pared = (eje, k, a, b, y0, y1, huecos = [], m = M.yeso) => {
    const p = (u0, u1, v0, v1) => { if (u1 - u0 < .005 || v1 - v0 < .005) return; eje === 'x' ? box(u0, u1, v0, v1, k - G / 2, k + G / 2, m) : box(k - G / 2, k + G / 2, v0, v1, u0, u1, m); };
    let u = a; huecos.sort((p, q) => p[0] - q[0]).forEach(h => { p(u, h[0], y0, y1); p(h[0], h[1], y0, h[2]); p(h[0], h[1], h[3], y1); u = h[1]; }); p(u, b, y0, y1);
  };
  const marco = (x0, x1, y0, y1, z, m = M.madera) => { [[x0 - .07, x0, y0, y1 + .07], [x1, x1 + .07, y0, y1 + .07], [x0, x1, y1, y1 + .07]].forEach(a => dec(a[0], a[1], a[2], a[3], z - .075, z + .075, m)); };
  const tela = (w, h, m, ondas, amp) => { const g = new THREE.PlaneGeometry(w, h, 40, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + .5) * Math.PI * 2 * ondas) * amp); g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h / 3); const o = new THREE.Mesh(g, m); scene.add(o); return o; };

  // ---------- suelos y techos ----------
  const suelo = (x0, x1, z0, z1, y, m) => dec(x0, x1, y - .1, y, z0, z1, m);
  suelo(0, 6.05, 0, 5, 0, M.tarima); suelo(6.05, 12, 1.8, 3.2, 0, M.gres); suelo(7, 11, 3.2, 6.8, 0, M.gres); suelo(8.5, 11, -.6, 1.8, 0, M.gres);
  dec(-.2, 6, H, P1 - .1, -.2, 5.2, M.yeso); dec(6, 12, H, P1 - .1, 1.7, 3.3, M.yeso); dec(6.9, 11.1, H, P1 - .1, 3.2, 6.9, M.yeso); dec(8.4, 11.1, H, P1 - .1, -.7, 1.8, M.yeso);
  suelo(6, 12, .3, 1.7, P1, M.tarima); suelo(7, 11.5, 1.7, 5.5, P1, M.tarima);
  const TE = 5.5; dec(5.9, 15.7, TE, TE + .15, .1, 3.3, M.listones); dec(6.9, 11.6, TE, TE + .15, 1.7, 5.6, M.listones);
  for (let x = 6.8; x < 15.4; x += 1.05) dec(x, x + .12, TE - .16, TE, .3, 3.2, M.viga);
  for (let x = 1; x < 6; x += 1.25) dec(x, x + .13, H - .14, H, 0, 5, M.viga);

  // ---------- paredes, planta baja ----------
  pared('z', 0, 0, 5, 0, H, [[1.3, 2.9, .8, 2.25]]);
  pared('x', 0, 0, 6, 0, H, [[2.3, 3.9, 1, 2.2]]);
  pared('x', 5, 0, 7, 0, H, [[4.6, 5.5, 0, 2.05]]);
  pared('z', 6, 0, 5, 0, H, [[2, 3, 0, 2.05]]);
  pared('x', 1.8, 6, 12, 0, H, [[9.2, 10, 0, 2.05]]);
  pared('x', 3.2, 6, 15.6, 0, H, [[7.6, 8.5, 0, 2.05]]);
  pared('z', 7, 3.2, 6.8, 0, H, [], M.azulejo); pared('z', 11, 3.2, 6.8, 0, H, [[5, 6.2, 1.15, 2.2]], M.azulejo); pared('x', 6.8, 7, 11, 0, H, [], M.azulejo);
  pared('z', 8.5, -.6, 1.8, 0, H, [], M.azulejo); pared('z', 11, -.6, 1.8, 0, H, [], M.azulejo); pared('x', -.6, 8.5, 11, 0, H, [], M.azulejo);
  // ---------- escalera ----------
  const ES = { x0: 12, x1: 14.16, m: 1.45 };
  for (let i = 0; i < 8; i++) { const w = 2.16 / 8, h = 1.45 / 8; dec(12 + i * w, 12 + (i + 1) * w, 0, (i + 1) * h - .02, 1.85, 3.15, M.blanco); dec(12 + i * w - .02, 12 + (i + 1) * w, (i + 1) * h - .03, (i + 1) * h, 1.85, 3.15, M.piedra); dec(14.16 - (i + 1) * w, 14.16 - i * w, 1.3, 1.45 + (i + 1) * h - .02, .35, 1.75, M.blanco); dec(14.16 - (i + 1) * w, 14.16 - i * w + .02, 1.45 + (i + 1) * h - .03, 1.45 + (i + 1) * h, .35, 1.75, M.piedra); }
  dec(14.16, 15.56, 1.3, 1.45, .3, 3.2, M.piedra);
  box(12, 14.0, 0, 2.9, 1.7, 1.8, M.yeso); box(12, 14.0, 2.9, 3.75, 1.7, 1.8, M.yeso); cil(14.0, 1.88, 1.75, .07, .07, 3.75, M.yeso);
  pared('z', 12, .3, 1.75, 0, P1 - .1); pared('z', 12, 1.75, 3.2, H, TE);
  pared('x', .3, 12, 15.6, 0, TE); pared('x', 3.2, 12, 15.6, H, TE);
  pared('z', 15.56, .3, 3.2, 0, TE, [[1, 2.5, 2.45, 4.15]]);
  const pv = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.7), M.paves); pv.position.set(15.6, 3.3, 1.75); pv.rotation.y = -Math.PI / 2; scene.add(pv);
  dec(15.36, 15.62, 2.41, 2.45, .95, 2.55, M.blanco);
  bola(15.45, 2.58, 1.3, .13, M.vidrio); cil(15.45, 2.75, 1.3, .03, .06, .12, M.vidrio);
  dec(15.4, 15.5, 2.45, 2.49, 1.95, 2.15, M.negro); cil(15.45, 2.58, 2.05, .015, .015, .2, M.metal); bola(15.45, 2.7, 2.05, .06, M.metal, scene, [1, .5, 1]);
  const colg = new THREE.Group(); scene.add(colg); colg.position.set(14.75, TE, 1.75); cil(0, -.45, 0, .008, .008, .9, M.negro, colg); cil(0, -.97, 0, .05, .19, .14, M.negro, colg); bola(0, -1.06, 0, .065, M.bomb, colg);
  // ---------- planta alta ----------
  pared('x', .3, 6, 12, P1, TE); pared('z', 6, .3, 1.7, P1, TE);
  pared('x', 1.7, 6, 12, P1, TE, [[8, 8.9, P1, P1 + 2.05]]);
  pared('z', 7, 1.7, 5.5, P1, TE, [[2.9, 4.2, P1 + .85, P1 + 2.1]]); pared('z', 11.5, 1.7, 5.5, P1, TE); pared('x', 5.5, 7, 11.5, P1, TE);

  // zócalos
  [[.05, 5.95, 0, .09, .05, .07], [6.05, 7.6, 0, .09, 3.13, 3.15], [8.5, 12, 0, .09, 3.13, 3.15], [6.05, 9.2, 0, .09, 1.85, 1.87], [10, 12, 0, .09, 1.85, 1.87]].forEach(a => dec(...a, M.madera));

  // ---------- puertas ----------
  const puertas = {};
  // lado: hacia qué z abre (1 o -1). bis: bisagras en x0 (1) o en x1 (-1). El eje va en la cara de apertura, como en una puerta real.
  const puerta = (id, x0, x1, y, z, lado, bis = 1, m = M.roble) => {
    marco(x0, x1, y, y + 2.05, z, M.roble); const E = M.roble, a = (q, w) => [Math.min(q, w), Math.max(q, w)];
    dec(x0, x0 + .02, y, y + 2.05, z - .073, z + .073, E); dec(x1 - .02, x1, y, y + 2.05, z - .073, z + .073, E); dec(x0 + .02, x1 - .02, y + 2.03, y + 2.05, z - .073, z + .073, E);
    const t = a(z - lado * .022, z + lado * .008); dec(x0 + .02, x0 + .034, y, y + 2.03, ...t, E); dec(x1 - .034, x1 - .02, y, y + 2.03, ...t, E); dec(x0 + .034, x1 - .034, y + 2.016, y + 2.03, ...t, E);
    const g = new THREE.Group(), w = x1 - x0 - .046; g.position.set(bis > 0 ? x0 + .023 : x1 - .023, y, z + lado * .05); scene.add(g);
    dec(...a(0, bis * w), .008, 2.026, ...a(-lado * .04, 0), m, g);
    [.25, 1.05, 1.8].forEach(q => cil(-bis * .001, q, lado * .006, .007, .007, .09, M.hierro, g));
    const man = new THREE.Group(); man.position.set(bis * (w - .065), 1.03, -lado * .02); g.add(man);
    [-1, 1].forEach(q => { dec(bis * (w - .065) - .02, bis * (w - .065) + .02, .93, 1.12, ...a(-lado * .02 + q * .0195, -lado * .02 + q * .025), M.hierro, g);
      const c = new THREE.CatmullRomCurve3([[0, 0, .02], [0, 0, .052], [-bis * .02, .004, .064], [-bis * .065, .008, .062], [-bis * .105, -.004, .058], [-bis * .125, -.014, .05]].map(v => new THREE.Vector3(v[0], v[1], v[2] * q))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 18, .0085, 9), M.hierro); o.castShadow = true; man.add(o); bola(-bis * .125, -.014, .05 * q, .0085, M.hierro, man); });
    puertas[id] = { g, man, w, bis, hx: g.position.x, hz: g.position.z, giro: lado * bis * 1.6, a: 0, obj: 0, ult: 0, mt: 0, c: col(x0, x1, y, y + 2.05, z - (lado > 0 ? .04 : .06), z + (lado > 0 ? .06 : .04)), x: (x0 + x1) / 2, y: y + 1.05, y0: y, z };
  };
  mat('puertaE', { color: 0x4a2c1b, map: T.madera }); mat('roble', { map: T.roble }); mat('hierro', { color: 0x23211f });
  // todas abren hacia dentro del cuarto, como en el corto
  puerta('entrada', 4.6, 5.5, 0, 5, -1, 1, M.puertaE); puerta('cocina', 7.6, 8.5, 0, 3.2, 1, 1); puerta('bano', 9.2, 10, 0, 1.8, -1, -1); puerta('dorm', 8, 8.9, P1, 1.7, 1, 1);
  [[5.92, 6.08, 0, 2.05, 1.93, 2], [5.92, 6.08, 0, 2.05, 3, 3.07], [5.92, 6.08, 2.05, 2.12, 1.93, 3.07]].forEach(a => dec(...a, M.madera));

  // ---------- salón ----------
  const pl = (w, h, m, x, y, z, ry = 0, rx = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.receiveShadow = true; scene.add(o); return o; };
  const visO = tela(1.7, 1.75, M.visillo, 9, .02); visO.position.set(.12, 1.45, 2.1); visO.rotation.y = Math.PI / 2;
  const visN = tela(1.7, 1.5, M.visillo, 9, .02); visN.position.set(3.1, 1.6, .12);
  [[1.08, 0], [3.12, 0]].forEach(([z]) => { const c = tela(.6, 2.3, M.cortina, 5, .035); c.position.set(.17, 1.22, z); c.rotation.y = Math.PI / 2; c.castShadow = true; });
  [2.05, 4.15].forEach(x => { const c = tela(.55, 2.3, M.cortina, 5, .035); c.position.set(x, 1.22, .15); c.castShadow = true; });
  dec(.13, .16, 2.38, 2.41, .7, 3.5, M.negro); dec(1.7, 4.5, 2.38, 2.41, .13, .16, M.negro);
  [1.7, 2.1, 2.5].forEach(z => dec(-.03, 0, .8, 2.25, z - .015, z + .015, M.blanco)); dec(-.03, 0, 1.5, 1.53, 1.3, 2.9, M.blanco); dec(3.085, 3.115, 1, 2.2, -.03, 0, M.blanco);
  box(.3, 1.1, .7, .75, 1.2, 3.1, M.mesab); [[.34, 1.24], [1.02, 1.24], [.34, 3.02], [1.02, 3.02]].forEach(([x, z]) => dec(x, x + .05, 0, .7, z, z + .05, M.mesab)); cols[cols.length - 1].y0 = 0;
  const port = new THREE.Group(); port.position.set(.68, .75, 2.05); scene.add(port); dec(-.13, .13, 0, .02, -.19, .19, M.metal, port); dec(-.1, .02, .02, .023, -.17, .17, M.negro, port);
  const cp = document.createElement('canvas'); cp.width = 512; cp.height = 320; const tp = new THREE.CanvasTexture(cp); tp.colorSpace = THREE.SRGBColorSpace;
  mat('pantalla', { color: 0, emissive: 0xffffff, emissiveMap: tp, emissiveIntensity: .8 });
  const tapa = new THREE.Group(); tapa.position.set(-.13, .02, 0); tapa.rotation.z = .25; port.add(tapa); dec(-.012, 0, 0, .25, -.19, .19, M.metal, tapa); const pan = new THREE.Mesh(new THREE.PlaneGeometry(.35, .22), M.pantalla); pan.position.set(.002, .13, 0); pan.rotation.y = Math.PI / 2; tapa.add(pan);
  const pen = dec(.72, .8, .757, .772, 2.245, 2.265, M.blanco); pen.visible = false;
  const pantalla = (t1, t2 = '', cur = true) => { const g = cp.getContext('2d'); g.fillStyle = '#eef2f4'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#b9c6ca'; g.fillRect(0, 0, 512, 26); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold 44px Georgia'; g.fillText(t1, 256, 150); g.font = 'bold 24px Georgia'; g.fillText(t2, 256, 200); if (cur) g.fillRect(90, 235, 3, 26); tp.needsUpdate = true; };
  const movil = new THREE.Group(); movil.position.set(.92, .755, 2.55); movil.rotation.y = .4; scene.add(movil); dec(-.038, .038, 0, .009, -.078, .078, M.negro, movil);
  mat('mpan', { color: 0x05070a, emissive: 0x9fd0e8, emissiveIntensity: 0 }); dec(-.034, .034, .009, .0105, -.073, .073, M.mpan, movil);
  [[.95, 1.62, 0], [.86, 1.5, 0], [.5, 2.78, 1], [1.0, 2.86, 0]].forEach(([x, z, t], i) => { const o = cil(x, t ? .785 : .81, z, .032, .032, .12, i % 2 ? M.olivo : M.negro); if (t) { o.rotation.x = Math.PI / 2; } });
  const lib = dec(.42, .62, .75, .78, 1.38, 1.66, M.papel); const tl = pl(.2, .28, new THREE.MeshLambertMaterial({ map: T.libro }), .52, .782, 1.52, Math.PI / 2, -Math.PI / 2); void lib; void tl;
  dec(.55, .85, .75, .752, 2.7, 2.92, M.papel).rotation.y = .3;
  cil(.42, .76, 1.28, .08, .09, .03, M.metal); cil(.42, .98, 1.28, .01, .01, .45, M.metal).rotation.x = -.2; dec(.42, .62, 1.17, 1.22, 1.28, 1.4, M.metal);
  box(1.35, 1.8, .42, .48, 1.85, 2.3, M.negro); dec(1.76, 1.81, .48, .95, 1.87, 2.28, M.negro); cil(1.58, .21, 2.07, .03, .03, .42, M.metal); cil(1.58, .02, 2.07, .22, .22, .03, M.negro); cols[cols.length - 1].y0 = 0;
  box(2, 4.4, 0, .42, .2, 1.1, M.sofa); dec(2, 4.4, .42, .85, .2, .42, M.sofa); dec(1.88, 2.05, 0, .62, .2, 1.1, M.sofa); dec(4.35, 4.52, 0, .62, .2, 1.1, M.sofa);
  const c1 = dec(2.1, 2.5, .43, .8, .42, .56, M.cojin); c1.rotation.x = -.25; dec(3.7, 4.3, .42, .47, .35, 1.12, M.manta); dec(3.9, 4.25, .45, .75, .42, .55, M.papel).rotation.x = -.25;
  box(2.5, 3.8, .3, .35, 1.85, 2.4, M.mesa); [[2.55, 1.9], [3.7, 1.9], [2.55, 2.3], [3.7, 2.3]].forEach(([x, z]) => dec(x, x + .05, 0, .3, z, z + .05, M.mesa)); cols[cols.length - 1].y0 = 0;
  cil(2.8, .41, 2.1, .032, .032, .12, M.negro); cil(3.05, .41, 2.25, .032, .032, .12, M.olivo); cil(3.45, .36, 2.1, .13, .1, .015, M.blanco);
  dec(1.7, 4.4, 0, .012, 1.3, 3.3, M.alfombra);
  box(1.4, 3.4, 0, 2.05, 4.65, 4.94, M.mesa); for (let r = 0; r < 4; r++) { dec(1.45, 3.35, .12 + r * .48, .52 + r * .48, 4.63, 4.655, M.negro); let x = 1.5; while (x < 3.25) { const w = .025 + R() * .035, h = .2 + R() * .13; if (R() > .12) dec(x, x + w, .12 + r * .48, .12 + r * .48 + h, 4.58, 4.65, [M.sangre, M.manta, M.papel, M.olivo, M.mesa, M.metal][R() * 6 | 0]); x += w + .004; } }
  box(5.55, 5.94, 0, .5, .3, 1.75, M.mesab); dec(5.72, 5.76, .56, 1.2, .45, 1.6, M.negro); dec(5.7, 5.85, .5, .56, .9, 1.15, M.negro);
  cil(4.9, .02, .5, .14, .14, .03, M.negro); cil(4.9, .85, .5, .012, .012, 1.65, M.metal); const pantalla2 = cil(4.9, 1.72, .5, .17, .07, .16, M.bomb); pantalla2.castShadow = false; col(4.8, 5, 0, 1.7, .4, .6);
  const cristales = []; const cuadro = (x, y, z, ry, w, h, t) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); dec(-w / 2 - .03, w / 2 + .03, -h / 2 - .03, h / 2 + .03, -.012, .008, M.negro, g); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); p.position.z = .01; g.add(p); cristales.push([g, w, h]); return g; };
  cuadro(5.93, 2.32, 2.5, -Math.PI / 2, .5, .2, T.monte); cuadro(4.1, 1.6, 4.94, Math.PI, .55, .4, T.monte); cuadro(6.9, 1.6, 1.86, 0, .4, .3, T.monte); cuadro(11, 1.6, 3.14, Math.PI, .4, .3, T.foto); cuadro(10.4, P1 + 1.6, 1.64, Math.PI, .45, .34, T.monte);
  // ---------- cocina ----------
  const mc = M.blanco;
  dec(10.36, 10.95, .88, .92, 4.28, 6.75, M.piedra); dec(10.84, 10.87, .92, 1.15, 5.54, 5.57, M.metal);
  pl(.5, .25, new THREE.MeshLambertMaterial({ map: T.comic }), 8.88, 1.25, 3.256); dec(8.85, 8.95, 1.0, 1.09, 3.25, 3.262, mc);
  const visC = tela(1.3, 1.1, M.visillo, 7, .015); visC.position.set(10.9, 1.7, 5.6); visC.rotation.y = -Math.PI / 2;
  // nevera
  const nev = { a: 0, obj: 0 }; mat('nevext', { color: 0xaeb6ba });
  box(9.35, 9.4, 0, 1.95, 3.27, 3.9, M.nevext); box(9.99, 10.04, 0, 1.95, 3.27, 3.9, M.nevext, { c: false }); dec(9.4, 9.99, 1.9, 1.95, 3.27, 3.9, M.nevext); dec(9.4, 9.99, 0, .5, 3.27, 3.88, M.nevext); dec(9.4, 9.99, .5, 1.9, 3.27, 3.3, M.nevera); dec(9.4, 9.42, .5, 1.9, 3.3, 3.88, M.nevera); dec(9.97, 9.99, .5, 1.9, 3.3, 3.88, M.nevera); col(9.35, 10.04, 0, 1.95, 3.27, 3.9);
  [.52, .92, 1.55].forEach(y => dec(9.42, 9.97, y, y + .012, 3.3, 3.8, M.nevera));
  nev.g = new THREE.Group(); nev.g.position.set(10.04, 0, 3.92); scene.add(nev.g); dec(-.69, 0, .02, 1.94, -.02, .04, M.nevext, nev.g); dec(-.66, -.64, .8, 1.4, .05, .08, M.metal, nev.g); [.6, 1, 1.4].forEach(y => dec(-.6, -.08, y, y + .09, -.13, -.02, M.nevera, nev.g)); cil(-.4, .78, -.075, .04, .04, .26, M.vidrio, nev.g); cil(-.28, .78, -.075, .036, .036, .28, M.negro, nev.g); dec(-.56, -.47, .69, .87, -.12, -.04, M.olivo, nev.g);
  cil(9.55, 1.62, 3.5, .04, .04, .12, M.sangre); cil(9.68, 1.62, 3.45, .04, .04, .1, M.papel); dec(9.5, 9.75, .54, .66, 3.4, 3.65, M.olivo);
  const cab = new THREE.Group(); cab.position.set(9.695, .935, 3.6); scene.add(cab); cil(0, .01, 0, .25, .22, .02, M.metal, cab).scale.z = .8; bola(0, .14, -.02, .12, M.lana, cab, [1, 1, 1.15]); const mo = cil(0, .1, .13, .055, .085, .18, M.lana, cab); mo.rotation.x = Math.PI / 2 + .25; bola(0, .07, .21, .05, M.negro, cab); [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.TorusGeometry(.075, .024, 8, 18, 4.6), M.cuerno); c.position.set(s * .13, .17, -.02); c.rotation.set(0, s * 1.2, s * .5); cab.add(c); bola(s * .075, .15, .09, .016, M.negro, cab); bola(s * .13, .12, .02, .035, M.lana, cab, [1.7, .6, 1]); }); bola(.02, .03, .08, .13, M.sangre, cab, [1.2, .12, 1]); bola(.05, .2, -.06, .06, M.sangre, cab, [1, .7, 1.2]);
  // nota clavada (la del corto)
  const nota = new THREE.Group(); nota.position.set(9.5, 1.55, 6.745); nota.rotation.y = Math.PI; scene.add(nota); nota.visible = false;
  const mn = new THREE.MeshLambertMaterial({ color: 0xffffff }); new THREE.TextureLoader().load('nota.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; mn.map = t; mn.color.set(0xd8e2e2); mn.needsUpdate = true; });
  const np = new THREE.Mesh(new THREE.PlaneGeometry(.42, .27), mn); np.position.z = .008; nota.add(np); const cu = cil(.02, .17, .1, .013, .013, .13, M.negro, nota); cu.rotation.x = Math.PI / 2 - .3; dec(.01, .03, .125, .15, 0, .06, M.metal, nota);
  // ---------- baño ----------
  box(8.6, 9.1, 0, .8, .9, 1.7, mc); dec(8.55, 8.572, 1.17, 1.93, .97, 1.63, M.hierro); box(9.4, 9.8, 0, .4, -.5, .1, mc); dec(9.38, 9.82, .4, .8, -.55, -.38, mc);
  // ---------- dormitorio ----------
  box(9.6, 11.4, P1, P1 + .45, 3.2, 4.8, M.mesa); dec(9.6, 11.4, P1 + .45, P1 + .6, 3.22, 4.78, M.manta); dec(11, 11.38, P1 + .6, P1 + .72, 3.3, 3.95, M.papel); dec(11, 11.38, P1 + .6, P1 + .72, 4.05, 4.7, M.papel); dec(11.38, 11.45, P1, P1 + 1.1, 3.1, 4.9, M.madera);
  const marcoF = new THREE.Group(); marcoF.position.set(10.75, P1 + .02, 2.75); marcoF.rotation.set(-Math.PI / 2, 0, .5); scene.add(marcoF); dec(-.16, .16, -.13, .13, -.01, .01, M.negro, marcoF); const mf = new THREE.Mesh(new THREE.PlaneGeometry(.27, .2), new THREE.MeshLambertMaterial({ map: T.foto })); mf.position.z = .012; marcoF.add(mf); for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.CircleGeometry(.03 + R() * .03, 3), M.vidrio); v.position.set(R() * .7 - .35, R() * .6 - .3, .004); v.rotation.z = R() * 6; marcoF.add(v); }
  const hoja = new THREE.Group(); hoja.position.set(7.05, P1 + .85, 2.9); scene.add(hoja); [[0, .05, 0, 1.25], [.6, .65, 0, 1.25], [0, .65, 0, .05], [0, .65, 1.2, 1.25]].forEach(a => dec(-.015, .015, a[2], a[3], a[0], a[1], M.blanco, hoja)); const hoja2 = hoja.clone(); hoja2.position.z = 4.2; hoja2.scale.z = -1; scene.add(hoja2);
  const visD = tela(1.4, 1.6, M.visillo, 6, .05); visD.position.set(7.2, P1 + 1.45, 3.55); visD.rotation.y = Math.PI / 2;
  const venta = { abierta: 0, a: 0 };

  // ---------- papel bajo la puerta ----------
  const cap1 = dec(4.92, 5.2, .012, .016, 4.45, 4.66, M.papel); cap1.rotation.y = .3; cap1.visible = false;

  // ---------- exterior ----------
  dec(-60, 70, -.35, -.12, -60, 90, M.tierra).receiveShadow = true; dec(3.9, 6.2, -.12, -.02, 5.05, 6.3, M.piedra);
  for (let i = 0; i < 14; i++) dec(4.2 + Math.sin(i * .5) * .5, 5.9 + Math.sin(i * .5) * .5, -.12, -.1, 6.3 + i * 1.3, 7.62 + i * 1.3, M.camino);
  dec(-.4, 6, P1 - .1, P1, -.4, 5.5, M.teja); dec(5.8, 15.9, TE + .15, TE + .3, -.1, 5.9, M.teja); dec(6.8, 11.2, P1 - .1, P1 - .02, 5.5, 7.1, M.teja);
  dec(3.8, 6.3, 2.3, 2.38, 5.05, 6.4, M.teja); [3.9, 6.1].forEach(x => { cil(x, 1.1, 6.25, .06, .06, 2.4, M.viga); col(x - .08, x + .08, -.2, 2.3, 6.17, 6.33); });
  const olivos = []; const olivo = (x, z, e) => { const g = new THREE.Group(); g.position.set(x, -.12, z); g.scale.setScalar(e); g.rotation.y = R() * 6; scene.add(g); const t = cil(0, .7, 0, .13, .24, 1.4, M.tronco, g, 7); t.rotation.z = .15; for (let i = 0; i < 6; i++) bola(Math.cos(i * 1.05) * .75 * (i ? 1 : 0), 1.8 + R() * .6, Math.sin(i * 1.05) * .75 * (i ? 1 : 0), .62 + R() * .3, M.olivo, g, [1, .75, 1]); if (Math.abs(z) < 30) col(x - .22, x + .22, -.2, 2, z - .22, z + .22); olivos.push(g); };
  [[1, 8.5, 1], [8.8, 9.5, 1.1], [-2.6, 10.5, .95], [1.4, 13, 1.15], [8.4, 14, .95], [-1.8, 16.5, 1.1], [2, 18.6, .9], [9.4, 19, 1.1], [-4, 3, 1.1], [-5, -1, 1], [-7, 6, 1.2], [-9, 1, 1], [12, 24, 1.2], [-6, 25, 1.2], [14, 13, 1.2], [-8, 15, 1.2]].forEach(a => olivo(...a));
  for (let x = -5; x < 12.5; x += .62) if (x < 3.8 || x > 6) { const o = bola(x, .12, 22.2, .36, M.piedra, scene, [1, .7 + R() * .4, .8]); o.rotation.y = R() * 6; }
  const sierra = (d, h, c, s) => { const g = new THREE.BufferGeometry(), v = []; let pr = null; for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, y = h * (.45 + .3 * Math.sin(a * 5 + s) + .2 * Math.sin(a * 11 + s * 2) + .08 * Math.sin(a * 31)); const q = [5 + Math.cos(a) * d, y, 5 + Math.sin(a) * d]; if (pr) v.push(...pr, ...q, pr[0], -3, pr[2], pr[0], -3, pr[2], ...q, q[0], -3, q[2]); pr = q; } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.MeshBasicMaterial({ color: c, side: 2, fog: false }); const o = new THREE.Mesh(g, m); scene.add(o); return m; };
  const s1 = sierra(150, 46, 0x0a1626, 1), s2 = sierra(105, 24, 0x07101d, 4);
  // el puente hacia Las Hurdes, a lo lejos
  mat('puente', { color: 0x0c1826, fog: false }, THREE.MeshBasicMaterial); const pte = new THREE.Group(); pte.position.set(2, 0, 82); scene.add(pte); dec(-34, 34, 5, 6, -1.5, 1.5, M.puente, pte); for (let i = -3; i <= 3; i++) dec(i * 9 - .7, i * 9 + .7, -3, 5, -1.2, 1.2, M.puente, pte);
  // lluvia: dos volúmenes fuera de la casa
  const NG = 900, lg = new THREE.BufferGeometry(), lp = new Float32Array(NG * 6), lv = []; for (let i = 0; i < NG; i++) { const y = i < 620; lv.push([y ? -7 + R() * 13.6 : -7 + R() * 6.6, R() * 6, y ? 6.5 + R() * 16 : -2 + R() * 8]); } lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const lluvia = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x8fb4d0, transparent: true, opacity: .32 })); lluvia.frustumCulled = false; scene.add(lluvia);
  const llover = dt => { for (let i = 0; i < NG; i++) { const p = lv[i]; p[1] -= dt * 11; if (p[1] < -.1) p[1] = 6; const k = i * 6; lp[k] = p[0]; lp[k + 1] = p[1]; lp[k + 2] = p[2]; lp[k + 3] = p[0] + .03; lp[k + 4] = p[1] + .32; lp[k + 5] = p[2]; } lg.attributes.position.needsUpdate = true; };

  // ---------- el hombre ----------
  const fig = new THREE.Group(); fig.visible = false; scene.add(fig); const F = M.figura;
  const tor = bola(0, 1.18, 0, .25, F, fig, [1, 1.45, .7]); void tor; bola(0, .92, 0, .2, F, fig, [1, 1, .75]); bola(0, 1.67, 0, .135, F, fig, [.95, 1.2, 1.05]); bola(0, 1.47, 0, .13, F, fig, [1.6, .6, .9]);
  const miem = (x, y, l, r) => { const g = new THREE.Group(); g.position.set(x, y, 0); fig.add(g); cil(0, -l / 2, 0, r, r * .75, l, F, g, 8); return g; };
  fig.userData = { bi: miem(-.29, 1.42, .68, .065), bd: miem(.29, 1.42, .68, .065), pi: miem(-.11, .92, .92, .09), pd: miem(.11, .92, .92, .09) };

  // ---------- luces ----------
  const L = {}; const mov = matchMedia('(pointer:coarse)').matches;
  L.amb = new THREE.HemisphereLight(0x3f78b4, 0x0a1220, .5); scene.add(L.amb);
  L.luna = new THREE.DirectionalLight(0x5fa8e8, .9); L.luna.position.set(-14, 11, 4.6); L.luna.target.position.set(4, 1.5, 2.6); scene.add(L.luna, L.luna.target); L.luna.castShadow = true; L.luna.shadow.mapSize.set(mov ? 1024 : 2048, mov ? 1024 : 2048); Object.assign(L.luna.shadow.camera, { left: -16, right: 20, top: 14, bottom: -14, near: 1, far: 60 }); L.luna.shadow.bias = -.0008; L.luna.shadow.normalBias = .03;
  const punto = (c, i, d, x, y, z, s) => { const p = new THREE.PointLight(c, i, d, 1.8); p.position.set(x, y, z); if (s) { p.castShadow = true; p.shadow.mapSize.set(512, 512); p.shadow.bias = -.004; p.shadow.camera.near = .05; } scene.add(p); return p; };
  L.lamp = punto(0xffa65e, 9, 9, 4.9, 1.95, .55, true); L.flexo = punto(0xffb877, 1.4, 2.6, .66, 1.12, 1.45); L.pas = punto(0xffb070, 2.2, 5, 9, 2.35, 2.5); L.esc = punto(0xffb070, 3, 6, 14.75, 4.35, 1.75);
  L.pav = punto(0x4f9be6, 3.2, 6.5, 14.9, 3.4, 1.75); L.coc = punto(0x3f8fe0, 1.1, 4, 10.3, 1.8, 5.6); L.nev = punto(0xcff4ff, 0, 5, 9.7, 1.4, 3.72, true); L.port = punto(0xcfe4f4, .5, 1.8, .95, 1.05, 2.05);
  L.lin = new THREE.SpotLight(0xeaf4ff, 0, 16, .62, 1, 1.15); L.lin.castShadow = true; L.lin.shadow.mapSize.set(mov ? 512 : 1024, mov ? 512 : 1024); L.lin.shadow.camera.near = .12; L.lin.shadow.bias = -.002; scene.add(L.lin, L.lin.target);
  [L.lamp, L.nev, L.luna].forEach(l => { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; });
  const sombras = () => [L.lamp, L.nev, L.luna].forEach(l => l.shadow.needsUpdate = true);

  // momento: 'noche' (con luz), 'apagon', 'alba'
  let momento = 'noche';
  const ambiente = m => {
    momento = m; const luz = m === 'noche', al = m === 'alba';
    L.lamp.intensity = luz ? 9 : 0; L.flexo.intensity = luz ? 1.4 : 0; L.pas.intensity = luz ? 2.2 : al ? 1 : 0; L.esc.intensity = luz ? 3 : 0; M.bomb.emissiveIntensity = luz ? 1 : 0;
    L.pas.color.set(al ? 0xffc49a : 0xffb070);
    L.amb.color.set(al ? 0xffd2b0 : 0x3f78b4); L.amb.groundColor.set(al ? 0x6b4a3a : 0x0a1220); L.luna.color.set(al ? 0xffb06a : 0x5fa8e8);
    L.pav.color.set(al ? 0xffd9b0 : 0x4f9be6); L.coc.color.set(al ? 0xffd9b0 : 0x3f8fe0); M.paves.emissive.set(al ? 0xffdcb8 : 0x4f9be0); M.visillo.emissive.set(al ? 0xffc48a : 0x12325c); M.visillo.color.set(al ? 0xfff0e0 : 0x9fb8cc); M.visillo.opacity = al ? .82 : .5;
    scene.background.set(al ? 0xf0b98c : 0x050d1a); scene.fog.color.set(al ? 0xf0b98c : 0x050d1a); scene.fog.far = al ? 120 : 60; s1.color.set(al ? 0xb98074 : 0x0a1626); s2.color.set(al ? 0x7f5a5c : 0x07101d); M.puente.color.set(al ? 0x4a3a44 : 0x0c1826);
    lluvia.visible = !al; destello(0); sombras();
  };
  const destello = k => { // k 0..1, relámpago
    const al = momento === 'alba'; L.amb.intensity = al ? 2 : .62 + k * 1.4; L.luna.intensity = al ? 3.2 : .9 + k * 9; L.pav.intensity = al ? 4 : 3.2 + k * 26; L.coc.intensity = al ? 3 : 1.1 + k * 8; M.paves.emissiveIntensity = al ? .8 : .35 + k; M.visillo.emissiveIntensity = al ? .95 : .5 + k * 3;
    if (!al) { scene.background.setRGB(.004 + k * .07, .012 + k * .14, .03 + k * .28); scene.fog.color.copy(scene.background); }
  };
  ambiente('noche'); pantalla('CAPÍTULO 8');

  // altura del suelo según zona
  const alto = (x, z, y) => {
    if (x >= 14.16 && z > .2 && z < 3.3) return 1.45;
    if (x >= 12 && x < 14.16 && z >= 1.75 && z < 3.3) return (x - 12) / 2.16 * 1.45;
    if (x >= 12 && x < 14.16 && z < 1.75 && z > .2) return 1.45 + (14.16 - x) / 2.16 * 1.45;
    return y > 1.45 ? P1 : z > 5.05 && x < 7 || z > 6.9 ? -.1 : 0;
  };
  return { cristales, fabrica, h: { dec, box, cil, bola, tex, col }, pantalla2, scene, cols, L, M, puertas, nev, cab, nota, marcoF, hoja, hoja2, venta, visD, cap1, pen, movil, pantalla, fig, llover, lluvia, ambiente, destello, sombras, alto, colg, P1, col, get momento() { return momento; } };
})();
