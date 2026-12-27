// La casa: geometría, materiales y luces. Medidas en metros, sacadas del plano de la casa.
// x a la derecha, z hacia abajo en el plano, y hacia arriba. Baja en y = 0, arriba en y = 2.9.
// muebles.js, cuartos.js y exterior.js construyen encima con las mismas herramientas (Casa.h).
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
  const nubes0 = (g, w, h, n = 24, a = .05) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, q = 14 + R() * 46, s = g.createRadialGradient(x, y, 0, x, y, q), c = R() > .5 ? '255,255,255' : '60,50,40'; s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x - q, y - q, q * 2, q * 2); } };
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
    paves: tex(512, 512, (g, w, h) => { // cuatro bloques: junta clara, bisel y cristal rizado
      g.fillStyle = '#a9c6ff'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 256 + 16, y = j * 256 + 16, q = 224; g.fillStyle = '#6d92e6'; g.fillRect(x, y, q, q); const gr = g.createLinearGradient(x, y, x + q, y + q); gr.addColorStop(0, '#1b2f73'); gr.addColorStop(.5, '#3a58b4'); gr.addColorStop(1, '#16255e'); g.fillStyle = gr; g.fillRect(x + 16, y + 16, q - 32, q - 32); g.save(); g.beginPath(); g.rect(x + 18, y + 18, q - 36, q - 36); g.clip(); for (let k = 0; k < 46; k++) { const a = x + R() * q, b = y + R() * q; g.strokeStyle = `rgba(${150 + R() * 90 | 0},${180 + R() * 60 | 0},255,${.12 + R() * .4})`; g.lineWidth = 2 + R() * 7; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + R() * 60 - 30, b + 20 + R() * 20, a + R() * 70 - 35, b + 30 + R() * 50); g.stroke(); } g.restore(); g.strokeStyle = 'rgba(225,238,255,.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 14, y + q - 14); g.lineTo(x + 14, y + 14); g.lineTo(x + q - 14, y + 14); g.stroke(); }
    }),
    // en claro, para teñir con el color de cada mueble
    tela: tex(256, 256, (g, w, h) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const v = 176 + ((i + j) & 1) * 30 + R() * 48 | 0; g.fillStyle = `rgb(${v},${v},${v - 3})`; g.fillRect(i * 4, j * 4, (i + j) & 1 ? 4 : 3, (i + j) & 1 ? 3 : 4); } for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, q = 20 + R() * 50, s = g.createRadialGradient(x, y, 0, x, y, q); s.addColorStop(0, `rgba(${R() > .5 ? '255,250,240' : '60,50,44'},.045)`); s.addColorStop(1, 'rgba(120,120,120,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); } }, [2.6, 2.6]),
    veta: tex(512, 512, (g, w, h) => { g.fillStyle = '#d2c6b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,240,215' : '70,44,24'},${.05 + R() * .1})`; g.fillRect(i * 57, 0, 57, h); } for (let i = 0; i < 260; i++) { const x = R() * w, a = R() * 24 - 12, b = R() * 24 - 12; g.strokeStyle = R() > .25 ? `rgba(58,34,16,${.06 + R() * .3})` : `rgba(255,236,205,${R() * .22})`; g.lineWidth = .6 + R() * 2.4; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + a, h * .33, x + b, h * .66, x, h); g.stroke(); } for (let i = 0; i < 4; i++) { const x = 40 + R() * 430, y = 40 + R() * 430; for (let k = 7; k > 0; k--) { g.strokeStyle = `rgba(50,26,10,${.5 - k * .05})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, k * 2.4, k * 5.2, 0, 0, 7); g.stroke(); } } mota(g, w, h, 500, .05); }, [1.3, 1.3]),
    lacado: tex(256, 256, (g, w, h) => { g.fillStyle = '#f0efec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(90,80,64,${R() * .12})`; g.lineWidth = .5 + R() * 1.4; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + R() * 8 - 4, h); g.stroke(); } nubes0(g, w, h); }, [1.4, 1.4]),
    cuero: tex(256, 256, (g, w, h) => { g.fillStyle = '#c4c4c6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = 130 + R() * 125 | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1; g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * 5, R() * 6, R() * 6 + 3); g.stroke(); } }, [3, 3]),
    roca: tex(256, 256, (g, w, h) => { g.fillStyle = '#cfcac0'; g.fillRect(0, 0, w, h); nubes0(g, w, h, 60, .16); mota(g, w, h, 2600, .16); }, [1.5, 1.5]),
    corteza: tex(256, 256, (g, w, h) => { g.fillStyle = '#b4a48e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const x = R() * w, y = R() * h; g.strokeStyle = R() > .4 ? `rgba(24,16,10,${.2 + R() * .5})` : `rgba(235,220,195,${R() * .3})`; g.lineWidth = 1 + R() * 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R() * 14 - 7, y + 20, x + R() * 12 - 6, y + 30 + R() * 50); g.stroke(); } }, [2, 1.6]),
    kilim: tex(512, 512, (g, w, h) => { g.fillStyle = '#7d3f38'; g.fillRect(0, 0, w, h); const c = ['#c9b189', '#2f4654', '#a8573c', '#d8c8a4']; for (let j = 0; j < 8; j++) { const y = j * 64; g.fillStyle = j % 2 ? '#3a2a2c' : '#8b4a3e'; g.fillRect(0, y, w, 64); for (let i = 0; i < 8; i++) { const x = i * 64 + 32; [[30, c[(j + i) % 4]], [20, '#40211f'], [11, c[(j + 2) % 4]]].forEach(([q, k]) => { g.fillStyle = k; g.beginPath(); g.moveTo(x, y + 32 - q); g.lineTo(x + q, y + 32); g.lineTo(x, y + 32 + q); g.lineTo(x - q, y + 32); g.fill(); }); } g.fillStyle = '#d0bd94'; g.fillRect(0, y - 2, w, 4); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,240,220' : '10,5,5'},${R() * .16})`; g.fillRect(R() * w, R() * h, 5, 2); } }, [.62, .62]),
    lana: tex(256, 256, (g, w, h) => { for (let j = 0; j < 8; j++) { g.fillStyle = ['#c8ccd6', '#8e98ac', '#e4e0d4', '#a8b0c0'][j % 4]; g.fillRect(0, j * 32, w, 32); } for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '20,20,30'},${R() * .2})`; g.fillRect(R() * w, R() * h, 2, 5); } }, [2, 2]),
    hormigon: tex(512, 512, (g, w, h) => { g.fillStyle = '#77756f'; g.fillRect(0, 0, w, h); mota(g, w, h, 5000, .05); for (let i = 0; i < 14; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 70, s = g.createRadialGradient(x, y, 2, x, y, r); s.addColorStop(0, `rgba(20,18,15,${.1 + R() * .25})`); s.addColorStop(1, 'rgba(20,18,15,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); } g.strokeStyle = 'rgba(30,28,25,.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 120); for (let x = 0; x <= w; x += 32) g.lineTo(x, 120 + Math.sin(x * .02) * 40 + R() * 14); g.stroke(); }, [.3, .3]),
    cuadros: tex(128, 128, (g, w, h) => { g.fillStyle = '#b9b2a2'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(140,40,34,.55)'; g.fillRect(0, 0, 64, h); g.fillRect(0, 0, w, 64); }, [6, 18]),
    brasa: tex(128, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const x = R() * w, y = 80 + R() * 48, s = g.createRadialGradient(x, y, 1, x, y, 14); s.addColorStop(0, '#ffd08a'); s.addColorStop(.4, '#c24a10'); s.addColorStop(1, 'rgba(60,8,0,0)'); g.fillStyle = s; g.fillRect(x - 14, y - 14, 28, 28); } }),
    ajedrez: tex(256, 256, (g, w, h) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) & 1 ? '#8d1b1b' : '#17181a'; g.fillRect(i * 128, j * 128, 128, 128); for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * 128 + k * 16, j * 128, 7, 128); } } }, [1, 1]),
    carton: tex(128, 128, (g, w, h) => { g.fillStyle = '#e8dcc8'; g.fillRect(0, 0, w, h); mota(g, w, h, 500, .06); g.fillStyle = 'rgba(190,160,110,.8)'; g.fillRect(52, 0, 24, h); }, [2, 2]),
    colcha: tex(256, 256, (g, w, h) => { const c = ['#7a2f2b', '#355a4c', '#b08a3e', '#3a4a6b', '#c9bfa8', '#6b4a6a']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = c[(i * 5 + j * 3) % 6]; g.fillRect(i * 64, j * 64, 64, 64); g.fillStyle = c[(i * 2 + j + 2) % 6]; g.beginPath(); g.moveTo(i * 64 + 32, j * 64 + 6); g.lineTo(i * 64 + 58, j * 64 + 32); g.lineTo(i * 64 + 32, j * 64 + 58); g.lineTo(i * 64 + 6, j * 64 + 32); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.strokeRect(i * 64, j * 64, 64, 64); } }, [1, 1]),
    ladrillo: tex(256, 256, (g, w, h) => { g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { g.fillStyle = `rgb(${130 + R() * 40 | 0},${62 + R() * 24 | 0},${40 + R() * 16 | 0})`; g.fillRect(i * 64 + (j & 1) * 32 + 2, j * 32 + 2, 60, 28); } }, [1, 1]),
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
  const FIS = { marmol: [.22, 0, 'yeso', .5], yeso: [.92, 0, 'yeso', 1.1], encalado: [.9, 0, 'yeso', 2.4], madera: [.5, 0, 'madera', .9], tarima: [.42, 0, 'tarima', 1.6], gres: [.26, 0, 'gres', 1.6], azulejo: [.16, 0, 'azulejo', 1], listones: [.6, 0, 'listones', 2], viga: [.75, 0, 'madera', 2],
    cortina: [.95, 0, 'trama', .5], blanco: [.32, 0], negro: [.35, 0], roble: [.45, 0, 'madera', .7], puertaE: [.5, 0, 'madera', 1], hierro: [.42, .5], metal: [.34, .55], sofa: [.95, 0, 'trama', .8], cojin: [.95, 0, 'trama', .8], manta: [1, 0, 'trama', .9], alfombra: [1, 0, 'trama', 1.2], mesa: [.38, 0, 'madera', .7], mesab: [.4, 0], teja: [.5, 0, 'yeso', 2], tierra: [.86, 0, 'tierra', 2], camino: [.6, 0, 'tierra', 2.5], piedra: [.5, 0, 'yeso', 3],
    tronco: [.85, 0, 'madera', 4], olivo: [.6, 0, 'tierra', 4], vidrio: [.06, 0], nevera: [.3, 0], pantalla: [.12, 0], tele: [.12, 0], agua: [.05, 0], lona: [.62, 0, 'yeso', .6], bota: [.3, 0], mano: [.85, 0], hormigon: [.7, 0, 'yeso', 1.4], gresA: [.3, 0, 'gres', 1.4], ajedrez: [1, 0, 'listones', 2.5], goma: [.8, 0], sabana: [1, 0, 'trama', .9], colcha: [1, 0, 'trama', 1], telaR: [1, 0, 'trama', .6], cromo: [.18, .8], laton: [.3, .7], persiana: [.6, 0], ladrillo: [.9, 0, 'yeso', 2], carton: [.95, 0], hoja: [.7, 0], hierba: [1, 0, 'tierra', 2], empedrado: [.45, 0, 'yeso', 2], chapa: [.25, .3], cara: [1, 0], visillo: [1, 0], paves: [.15, 0] };
  let pbr = true; try { pbr = JSON.parse(localStorage.getItem('pastor-trevejo-1')).aj.cal !== 'baja'; } catch (e) { /* sin partida */ }
  const fabrica = (n, o, K = THREE.MeshLambertMaterial) => { if (!pbr || K === THREE.MeshBasicMaterial) return new K(o); const p = FIS[n] || [.75, 0], q = Object.assign({}, o); delete q.specular; delete q.shininess; q.roughness = p[0]; q.metalness = p[1]; if (p[2]) { q.bumpMap = Rl[p[2]]; q.bumpScale = p[3]; } return new THREE.MeshStandardMaterial(q); };
  const M = {}; const mat = (n, o, K) => (M[n] = fabrica(n, o, K));
  mat('yeso', { map: T.yeso }); mat('madera', { map: T.madera }); mat('tarima', { map: T.tarima }); mat('gres', { map: T.gres });
  mat('azulejo', { map: T.azulejo }); mat('listones', { map: T.listones }); mat('viga', { color: 0x5a3a20, map: T.veta });
  mat('cortina', { map: T.cortina, side: 2 }); mat('blanco', { color: 0xe2e5e4, map: T.lacado }); mat('negro', { color: 0x1a1c21, map: T.cuero }); mat('metal', { color: 0x8c949a });
  mat('sofa', { color: 0xe2cdb7, map: T.tela }); mat('cojin', { color: 0xb2d8e2, map: T.tela }); mat('manta', { color: 0x5c7096, map: T.lana }); mat('mesa', { color: 0x6e4c36, map: T.veta }); mat('mesab', { color: 0xe4d8ca, map: T.veta }); mat('lataN', { color: 0xc8571c }); mat('lataV', { color: 0x2f6b3c });
  mat('alfombra', { color: 0xb8a8a4, map: T.kilim }); mat('teja', { color: 0x94523a, map: T.roca }); mat('encalado', { color: 0xb9b5aa }); mat('papel', { color: 0xe6e1d4 });
  mat('tierra', { color: 0x3a3226 }); mat('camino', { color: 0x61523e }); mat('tronco', { color: 0x6b5542, map: T.corteza }); mat('olivo', { color: 0x4f5f43 }); mat('piedra', { color: 0x8c877c, map: T.roca });
  mat('figura', { color: 0x14171b }); mat('sangre', { color: 0x4a0d10 }); mat('lana', { color: 0xb5aa95 }); mat('cuerno', { color: 0x4a3a28 });
  mat('visillo', { color: 0x9fb8cc, transparent: true, opacity: .5, side: 2, emissive: 0x12325c, emissiveIntensity: .5, depthWrite: false });
  T.paves.wrapS = T.paves.wrapT = THREE.RepeatWrapping; T.paves.repeat.set(3.5, 5); mat('marmol', { color: 0xe4e6e3, map: T.lacado }); mat('paves', { map: T.paves, emissiveMap: T.paves, emissive: 0x4f9be0, emissiveIntensity: .35 });
  mat('vidrio', { color: 0x6fae90, transparent: true, opacity: .45, shininess: 90 }, THREE.MeshPhongMaterial);
  mat('nevera', { color: 0xdfe8ea, emissive: 0xbfe6ea, emissiveIntensity: 0 });
  mat('bomb', { color: 0xfff0d0, emissive: 0xffc27a, emissiveIntensity: 1 });

  mat('hormigon', { map: T.hormigon }); mat('gresA', { map: T.gres, color: 0xb9ab9a }); mat('esmerilado', { color: 0x9db4bd, transparent: true, opacity: .34, side: 2, depthWrite: false }); mat('persiana', { color: 0x7c7f7a }); mat('telaR', { map: T.cuadros, side: 2 });
  mat('fruta', { color: 0xb5651d }); mat('brasa', { color: 0x120603, emissive: 0xff5a1c, emissiveIntensity: .5, emissiveMap: T.brasa }); mat('ajedrez', { map: T.ajedrez }); mat('goma', { color: 0x191b1d }); mat('carton', { color: 0x8a6a45, map: T.carton }); mat('sabana', { color: 0xd6d3ca, map: T.tela }); mat('rojo', { color: 0x8c1f1c }); mat('verde', { color: 0x3d5a40 }); mat('laton', { color: 0xa8894a }); mat('macetas', { color: 0xa85c3a, map: T.roca }); mat('cromo', { color: 0xb8bec2 }); mat('colcha', { map: T.colcha }); mat('ladrillo', { map: T.ladrillo });

  // ---------- ayudas de construcción ----------
  // Todo cuelga de cuatro grupos: planta baja, planta alta, escalera y exterior.
  const pisos = { b: new THREE.Group(), a: new THREE.Group(), e: new THREE.Group(), x: new THREE.Group() }; for (const k in pisos) scene.add(pisos[k]);
  let Z = pisos.b, OX = 0, OZ = 0;
  // construye dentro de un grupo y, si hace falta, desplazado
  const en = (z, f, ox = 0, oz = 0) => { const a = [Z, OX, OZ]; Z = pisos[z] || Z; OX = ox; OZ = oz; f(); [Z, OX, OZ] = a; };
  const din = o => { o.userData.din = true; return o; }; // se mueve o cambia: no se funde con el resto
  const cuelga = (o, p) => { if (p) p.add(o); else { o.position.x += OX; o.position.z += OZ; Z.add(o); } return o; };
  const uvBox = (g, w, h, d) => { const u = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const k = s[i >> 2]; u.setXY(i, u.getX(i) * k[0], u.getY(i) * k[1]); } return g; };
  const col = (x0, x1, y0, y1, z0, z1) => { const c = { x0: x0 + OX, x1: x1 + OX, y0, y1, z0: z0 + OZ, z1: z1 + OZ, on: true }; cols.push(c); return c; };
  const box = (x0, x1, y0, y1, z0, z1, m, { c = true, uv = true, sh = true, p } = {}) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0; let g = new THREE.BoxGeometry(w, h, d); if (uv) uvBox(g, w, h, d);
    const o = new THREE.Mesh(g, m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = sh; cuelga(o, p); if (c) col(x0, x1, y0, y1, z0, z1); return o;
  };
  const dec = (x0, x1, y0, y1, z0, z1, m, p) => box(x0, x1, y0, y1, z0, z1, m, { c: false, p });
  const cil = (x, y, z, r0, r1, h, m, p, n = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return cuelga(o, p); };
  const bola = (x, y, z, r, m, p, e = [1, 1, 1]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); o.scale.set(...e); o.castShadow = o.receiveShadow = true; return cuelga(o, p); };
  const grupo = (x, y, z, ry = 0, p) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return cuelga(g, p); };
  const pl = (w, h, m, x, y, z, ry = 0, rx = 0, p) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.receiveShadow = true; return cuelga(o, p); };
  // barra entre dos puntos
  const barra = (a, b, r, m, p, n = 8) => { const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), n), m); o.position.copy(u).add(v).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = o.receiveShadow = true; return cuelga(o, p); };
  // pared con huecos: eje 'x' (z fijo) o 'z' (x fijo). hueco = [a, b, abajo, arriba]
  const G = .1;
  const trozos = (a, b, y0, y1, huecos, p) => { const q = (u0, u1, v0, v1) => { if (u1 - u0 > .005 && v1 - v0 > .005) p(u0, u1, v0, v1); }; let u = a; [...huecos].filter(h => h[1] > a && h[0] < b).sort((p, q) => p[0] - q[0]).forEach(h => { q(u, h[0], y0, y1); q(h[0], h[1], y0, h[2]); q(h[0], h[1], h[3], y1); u = h[1]; }); q(u, b, y0, y1); };
  const pared = (eje, k, a, b, y0, y1, huecos = [], m = M.yeso) => trozos(a, b, y0, y1, huecos, (u0, u1, v0, v1) => eje === 'x' ? box(u0, u1, v0, v1, k - G / 2, k + G / 2, m) : box(k - G / 2, k + G / 2, v0, v1, u0, u1, m));
  // chapa fina sobre una cara de la pared: azulejo por dentro, cal por fuera
  const forro = (eje, k, lado, a, b, y0, y1, huecos, m, g = .014) => { const c = k + lado * (G / 2 + g / 2); trozos(a, b, y0, y1, huecos, (u0, u1, v0, v1) => eje === 'x' ? dec(u0, u1, v0, v1, c - g / 2, c + g / 2, m) : dec(c - g / 2, c + g / 2, v0, v1, u0, u1, m)); };
  const tela = (w, h, m, ondas, amp, p) => { const g = new THREE.PlaneGeometry(w, h, 40, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin((q.getX(i) / w + .5) * Math.PI * 2 * ondas) * amp); g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h / 3); const o = new THREE.Mesh(g, m); (p || Z).add(o); return o; };
  const cristales = [], espejos = [];
  const cuadro = (x, y, z, ry, w, h, t) => { const g = grupo(x, y, z, ry); dec(-w / 2 - .03, w / 2 + .03, -h / 2 - .03, h / 2 + .03, -.012, .008, M.negro, g); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); p.position.z = .01; g.add(p); cristales.push([g, w, h]); return g; };

  // ---------- el plano de la casa ----------
  // Medidas en metros, sacadas del plano dibujado: x a la derecha, z hacia abajo.
  const X0 = 0, X1 = 11, Z0 = -3.75, Z1 = 17, TE = 5.5;
  const V1 = [P1 + .9, P1 + 2.1], PU = [0, 2.05], PA = [P1, P1 + 2.05];
  const HU = { // huecos de cada pared
    b0: [[6, 7, ...PU], [9.6, 11, 1.25, 2.1], [12.3, 16.3, 0, 2.3]], b11: [[-2.2, -.25, .9, 2.2], [.2, 1.6, ...PU], [4.5, 6.1, 1.1, 2.2]], bn: [[2.3, 3.9, .95, 2.2], [6.7, 8.4, .95, 2.2]],
    a0: [[-2.6, -1.4, ...V1], [-.2, 1, ...V1], [3.2, 4.4, ...V1], [6.6, 7.6, ...V1], [8.8, 9.8, ...V1], [14.4, 15.7, ...V1]], a11: [[-2.9, -1.7, ...V1], [-.4, .8, ...V1], [3, 4.2, ...V1], [5.1, 6.3, ...V1]], as: [[7.4, 8.6, ...V1]], a9: [[11.9, 13.2, ...V1], [13.7, 14.7, ...PA], [15.1, 16.4, ...V1]], pav: [[8.55, 10.45, 2.4, 5.1]],
  };
  en('b', () => {
    pared('z', 0, Z0, Z1, 0, H, HU.b0); pared('z', 11, Z0, 7.5, 0, H, HU.b11); pared('z', 11, 11.5, Z1, 0, H); pared('x', Z0, 0, 11, 0, H, HU.bn); pared('x', Z1, 0, 11, 0, H);
    pared('x', 2, 0, 11, 0, H, [[4.2, 6.7, 0, 2.15]]); pared('z', 4, 2, 11.5, 0, H, [[5.2, 7.8, 0, 2.2], [8.7, 9.6, ...PU]]); pared('z', 7, 2, 11.5, 0, H, [[5.1, 6.2, ...PU], [7.6, 9.4, 0, 2.3]]);
    pared('x', 5, 0, 4, 0, H, [[1.15, 2.05, ...PU]]); pared('x', 8, 0, 4, 0, H); pared('x', 11.5, 0, 7, 0, H, [[4.9, 6.3, ...PU]]); pared('z', 8.6, 13.6, Z1, 0, H, [[14.6, 15.4, ...PU]]); pared('x', 13.6, 8.6, 11, 0, H);
    // azulejo de cocina y baño
    const az = (...a) => forro(...a, M.azulejo); az('z', 7, 1, 2, 7.5, 0, H, [[5.1, 6.2, ...PU]]); az('z', 11, -1, 2, 7.5, 0, H, HU.b11); az('x', 2, 1, 7, 11, 0, H, []); az('x', 7.5, -1, 7, 11, 0, H, []);
    az('z', 0, 1, 8, 11.5, 0, 2.1, HU.b0); az('z', 4, -1, 8, 11.5, 0, 2.1, [[8.7, 9.6, ...PU]]); az('x', 8, 1, 0, 4, 0, 2.1, []); az('x', 11.5, -1, 0, 4, 0, 2.1, []);
  });
  en('e', () => { // caja de la escalera, de abajo arriba
    pared('x', 7.5, 7, 11, 0, TE); pared('x', 11.5, 7, 11, 0, TE); pared('z', 11, 7.5, 11.5, 0, TE, HU.pav); dec(6.95, 7.05, H, P1 - .1, 7.5, 11.5, M.yeso);
    pared('z', 7, 7.5, 11.5, P1, TE, [[9.6, 11.3, P1, P1 + 2.2]]);
  });
  en('a', () => {
    pared('z', 0, Z0, Z1, P1, TE, HU.a0); pared('z', 11, Z0, 7.5, P1, TE, HU.a11); pared('x', Z0, 0, 11, P1, TE); pared('x', Z1, 0, 9, P1, TE, HU.as); pared('z', 9, 11.5, Z1, P1, TE, HU.a9);
    pared('z', 4.5, Z0, Z1, P1, TE, [[-1, -.1, ...PA], [3.4, 4.3, ...PA], [8, 8.9, ...PA], [13.5, 14.4, ...PA], [15.4, 16.3, ...PA]]);
    pared('z', 7, Z0, 7.5, P1, TE, [[-1, -.1, ...PA], [4.2, 5.1, ...PA]]); pared('z', 7, 11.5, Z1, P1, TE, [[12, 12.9, ...PA]]);
    pared('x', 2, 0, 4.5, P1, TE); pared('x', 2, 7, 11, P1, TE); pared('x', 5.75, 0, 4.5, P1, TE); pared('x', 10.75, 0, 4.5, P1, TE); pared('x', 13, 0, 4.5, P1, TE, [[1.4, 3.1, P1, P1 + 2.2]]); pared('x', 15, 4.5, 7, P1, TE);
    const az = (...a) => forro(...a, M.azulejo), t = P1 + 2.2; az('z', 4.5, 1, 15, Z1, P1, t, [[15.4, 16.3, ...PA]]); az('z', 7, -1, 15, Z1, P1, t, []); az('x', 15, 1, 4.5, 7, P1, t, []); az('x', Z1, -1, 4.5, 7, P1, t, []);
  });
  en('x', () => { // cal por fuera
    const E = M.encalado, b = -.14, t = TE + .25; forro('z', 0, -1, Z0 - .06, Z1 + .06, b, P1, HU.b0, E); forro('z', 0, -1, Z0 - .06, Z1 + .06, P1, t, HU.a0, E); forro('z', 11, 1, Z0 - .06, 7.5, b, P1, HU.b11, E); forro('z', 11, 1, Z0 - .06, 7.5, P1, t, HU.a11, E); forro('z', 11, 1, 7.5, 11.5, b, t, HU.pav, E); forro('z', 11, 1, 11.5, Z1 + .06, b, P1, [], E);
    forro('x', Z0, -1, 0, 11, b, P1, HU.bn, E); forro('x', Z0, -1, 0, 11, P1, t, [], E); forro('x', Z1, 1, 0, 11, b, P1, [], E); forro('x', Z1, 1, 0, 9.06, P1, t, HU.as, E); forro('z', 9, 1, 11.5, Z1, P1, t, HU.a9, E); forro('x', 11.5, 1, 9, 11.06, P1, t, [], E);
  });
  // suelos y techos
  const suelo = (x0, x1, z0, z1, y, m) => dec(x0, x1, y - .1, y, z0, z1, m);
  en('b', () => { suelo(0, 11, Z0, 2, 0, M.tarima); suelo(4, 7, 2, 11.5, 0, M.gres); suelo(0, 4, 2, 11.5, 0, M.gres); suelo(7, 11, 2, 7.5, 0, M.gres); suelo(7, 11, 7.5, 11.5, 0, M.gres); suelo(0, 11, 11.5, Z1, 0, M.hormigon);
    [[0, 11, Z0, 7.5], [0, 7, 7.5, 11.5], [0, 11, 11.5, Z1]].forEach(([a, b, c, d]) => { dec(a, b, H, P1 - .1, c, d, M.yeso); const s = col(a, b, H, P1 - .02, c, d); s.losa = true; });
    for (let x = .7; x < 11; x += 1.25) dec(x, x + .13, H - .14, H, Z0, 2, M.viga); for (let x = 1; x < 11; x += 1.6) dec(x, x + .14, H - .16, H, 11.55, Z1, M.viga); });
  en('a', () => { suelo(0, 7, Z0, Z1, P1, M.tarima); suelo(7, 11, Z0, 7.5, P1, M.tarima); suelo(7, 9, 11.5, Z1, P1, M.tarima); dec(4.55, 6.95, P1, P1 + .012, 15.05, 16.95, M.gresA); dec(0, 11, TE, TE + .12, Z0, 7.5, M.listones); dec(0, 7, TE, TE + .12, 7.5, 11.5, M.listones); dec(0, 9, TE, TE + .12, 11.5, Z1, M.listones); const s = col(0, 9, TE, TE + .2, Z0, Z1); s.losa = true;
    for (let z = -3.2; z < 14.9; z += 1.05) dec(4.55, 6.95, TE - .16, TE, z, z + .12, M.viga); for (const [a, b, c, d] of [[0, 4.45, -3.3, 1.9], [7.05, 11, -3.3, 7.4], [0, 4.45, 2.6, 5.7], [0, 4.45, 6.4, 10.7], [0, 4.45, 11.3, 16.9]]) for (let z = c; z < d; z += 1.25) dec(a, b, TE - .15, TE, z, z + .12, M.viga); });
  en('x', () => suelo(9, 11.05, 11.5, Z1 + .05, P1, M.gresA));
  // zócalos: siguen cada pared y saltan las puertas
  { const zo = (eje, k, lado, a, b, y, h) => forro(eje, k, lado, a, b, y, y + .08, h.map(q => [q[0] - .07, q[1] + .07, y, y + .08]), M.madera, .016);
    en('b', () => { zo('z', 0, 1, Z0, 2, 0, []); zo('z', 11, -1, Z0, 2, 0, [[.2, 1.6]]); zo('x', Z0, 1, 0, 11, 0, []); zo('x', 2, -1, 0, 11, 0, [[4.2, 6.7]]); zo('z', 4, 1, 2, 11.5, 0, [[5.2, 7.8], [8.7, 9.6]]); zo('z', 7, -1, 2, 11.5, 0, [[5.1, 6.2], [7.6, 9.4]]); zo('x', 11.5, -1, 4, 7, 0, [[4.9, 6.3]]); zo('x', 5, 1, 0, 4, 0, [[1.15, 2.05]]); zo('x', 8, -1, 0, 4, 0, []); });
    en('a', () => { zo('z', 4.5, 1, Z0, 15, P1, [[-1, -.1], [3.4, 4.3], [8, 8.9], [13.5, 14.4]]); zo('z', 7, -1, Z0, 15, P1, [[-1, -.1], [4.2, 5.1], [9.6, 11.3], [12, 12.9]]); zo('x', Z0, 1, 0, 11, P1, []); zo('z', 0, 1, Z0, Z1, P1, []); zo('z', 4.5, -1, Z0, Z1, P1, [[-1, -.1], [3.4, 4.3], [8, 8.9], [13.5, 14.4], [15.4, 16.3]]); zo('x', 15, -1, 4.5, 7, P1, []); zo('x', 13, 1, 0, 4.5, P1, [[1.4, 3.1]]); zo('x', 17, -1, 0, 4.5, P1, []); }); }

  // ---------- ventanas ----------
  // cristal con marco; las cortinas y persianas dependen del cuarto
  const ventanas = [];
  const ventana = (z, eje, k, lado, [a, b, y0, y1], { vis = .5, pers = 0, cor, cristal = true } = {}) => en(z, () => { // lado: hacia fuera
    const w = b - a, h = y1 - y0, g = eje === 'x' ? grupo((a + b) / 2, y0, k, lado > 0 ? Math.PI : 0) : grupo(k, y0, (a + b) / 2, lado > 0 ? -Math.PI / 2 : Math.PI / 2), B = M.blanco; // +z local mira al cuarto
    [[-w / 2, -w / 2 + .05, 0, h], [w / 2 - .05, w / 2, 0, h], [-w / 2, w / 2, 0, .05], [-w / 2, w / 2, h - .05, h], [-.025, .025, 0, h]].forEach(q => dec(q[0], q[1], q[2], q[3], -.045, -.005, B, g)); dec(-w / 2 - .05, w / 2 + .05, -.035, 0, -.02, .12, B, g); dec(-w / 2 - .04, w / 2 + .04, -.05, -.01, -.13, -.05, M.piedra, g);
    if (cristal) espejos.push({ padre: g, x: 0, y: h / 2, z: -.028, w: w - .1, h: h - .1, fu: .07, doble: true, id: 'cristal' });
    if (pers) { for (let y = h; y > h * (1 - pers); y -= .055) dec(-w / 2, w / 2, y - .052, y, -.088, -.075, M.persiana, g); if (pers > .9) col(...(eje === 'x' ? [a, b, y0, y1, k - .05, k + .05] : [k - .05, k + .05, y0, y1, a, b])); }
    if (vis) [-1, 1].forEach(s => { const t = tela(w * vis, h + .25, M.visillo, 6, .025, g); t.position.set(s * (w / 2 - w * vis / 2 + .06), h / 2 - .06, .1); });
    if (cor) [-1, 1].forEach(s => { const t = tela(cor.w || .5, cor.h || 2.25, cor.m || M.cortina, 5, .035, g); t.position.set(s * (w / 2 + .18), (cor.y || 1.22) - (y0 >= P1 ? y0 - P1 : y0), .15); t.castShadow = true; });
    if (vis || cor) { const y = (cor ? 2.4 : h + .1 + (y0 >= P1 ? y0 - P1 : y0)) - (y0 >= P1 ? y0 - P1 : y0); const c = barra([-w / 2 - .4, y, .13], [w / 2 + .4, y, .13], .013, M.negro, g); void c; }
    ventanas.push({ x: g.position.x, z: g.position.z, y: y0 + h / 2, nx: eje === 'x' ? 0 : -lado, nz: eje === 'x' ? -lado : 0, a: y0 >= P1 });
  });
  HU.bn.forEach(h => ventana('b', 'x', Z0, -1, h, { vis: .3, cor: {} })); ventana('b', 'z', 11, 1, HU.b11[0], { vis: .3, cor: {} }); ventana('b', 'z', 11, 1, HU.b11[2], { vis: .2 }); ventana('b', 'z', 0, -1, HU.b0[1], { vis: .5 });
  HU.a0.forEach((h, i) => { if (i !== 5) ventana('a', 'z', 0, -1, h, { vis: [0, 0, 0, .35, .35][i], pers: i === 2 ? .45 : 0, cor: i === 3 || i === 4 ? { m: M.telaR, w: .32, h: 1.6, y: 1.5 } : 0 }); });
  HU.a11.forEach((h, i) => ventana('a', 'z', 11, 1, h, { vis: i < 2 ? .35 : 0, pers: i > 1 ? 1 : 0 })); ventana('a', 'x', Z1, 1, HU.as[0], { vis: .3 }); [0, 2].forEach(i => ventana('a', 'z', 9, 1, HU.a9[i], { vis: .25 }));

  // ---------- escalera ----------
  // sube hacia la derecha, da la vuelta en el rellano y llega al pasillo de arriba
  // Como en el corto: entre un tramo y otro no hay ni pared ni barandilla, solo el canto de los peldaños en zigzag.
  const perfil = (pts, z0, z1, m) => { const f = new THREE.Shape(); pts.forEach((p, i) => i ? f.lineTo(p[0], p[1]) : f.moveTo(p[0], p[1])); const g = new THREE.ExtrudeGeometry(f, { depth: z1 - z0, bevelEnabled: false, curveSegments: 1 }), o = new THREE.Mesh(g, m); o.position.z = z0; o.castShadow = o.receiveShadow = true; pisos.e.add(o); return o; };
  en('e', () => {
    const w = .3, h = 1.45 / 8, x = 7.2;
    for (let i = 0; i < 8; i++) {
      dec(x + i * w, x + (i + 1) * w, 0, (i + 1) * h - .035, 7.55, 9.47, M.yeso); dec(x + i * w - .025, x + (i + 1) * w, (i + 1) * h - .035, (i + 1) * h, 7.55, 9.5, M.marmol);
      dec(9.6 - (i + 1) * w, 9.6 - i * w + .025, 1.45 + (i + 1) * h - .035, 1.45 + (i + 1) * h, 9.5, 11.45, M.marmol);
    }
    { const q = [[9.62, 1.2], [9.62, 1.41]]; for (let i = 0; i < 8; i++) q.push([9.6 - i * w, 1.41 + i * h], [9.6 - i * w, 1.415 + (i + 1) * h]); q.push([7.2, 2.865], [7, 2.865], [7, 2.58], [7.3, 2.58]); perfil(q, 9.53, 11.5, M.yeso); } // canto en zigzag y losa lisa por debajo
    dec(9.6, 11, 1.41, 1.45, 7.5, 11.5, M.marmol); dec(9.62, 11, 1.24, 1.41, 7.5, 11.5, M.yeso); dec(9.62, 11, 0, 1.24, 9.38, 9.5, M.yeso); dec(7, 7.2, P1 - .035, P1, 9.5, 11.5, M.marmol);
    [[10.9, 10.95, 7.55, 11.45], [9.6, 10.95, 7.55, 7.57], [9.6, 10.95, 11.43, 11.45]].forEach(([a, b, c, d]) => dec(a, b, 1.45, 1.53, c, d, M.marmol));
    col(7.05, 9.62, 0, 5.4, 9.45, 9.55); // no se ve: evita caerse por el hueco
    [[P1, TE, 11.36], [P1, TE, 9.53], [0, 2.3, 9.62], [0, 2.3, 7.56]].forEach(([a, b, z]) => cil(7, (a + b) / 2, z, .11, .11, b - a, M.yeso, undefined, 20)); // esquinas de cal, redondas
    // ventanal de pavés sobre el rellano, a la vista desde las dos plantas; adornos en la repisa y la tira de luz debajo
    pl(1.9, 2.7, M.paves, 11.02, 3.75, 9.5, -Math.PI / 2); dec(10.78, 11.02, 2.36, 2.4, 8.5, 10.5, M.marmol); mat('tira', { color: 0x4a63c8, emissive: 0x3f63ff, emissiveIntensity: .8 }); dec(10.925, 10.94, 2.0, 2.08, 9.1, 10.0, M.tira);
    const y = 2.4, X = 10.88; dec(X - .03, X + .03, y, y + .03, 8.66, 8.74, M.negro); cil(X, y + .07, 8.7, .02, .035, .1, M.negro); bola(X, y + .14, 8.7, .028, M.negro);
    dec(X - .05, X + .05, y, y + .04, 8.9, 9.02, M.negro); cil(X, y + .14, 8.96, .025, .045, .2, M.negro); bola(X, y + .28, 8.98, .045, M.negro); barra([X, y + .2, 8.96], [X, y + .34, 9.08], .014, M.negro); barra([X, y + .18, 8.95], [X, y + .3, 8.85], .014, M.negro); // figurilla
    cil(X, y + .12, 9.42, .13, .1, .24, M.vidrio, undefined, 24); cil(X, y + .27, 9.42, .15, .12, .06, M.vidrio, undefined, 24); // frutero de cristal
    [[9.86, .3], [10.12, .4]].forEach(([z, t]) => { cil(X, y + .015, z, .05, .055, .03, M.metal); cil(X, y + t / 2, z, .012, .018, t, M.metal); cil(X, y + t, z, .05, .02, .05, M.metal); cil(X, y + t + .08, z, .018, .018, .12, M.blanco); }); // candeleros
    [-.07, 0, .06].forEach((q, i) => { barra([X, y, 10.32], [X + q * .3, y + .32 + i * .05, 10.32 + q], .006, M.negro); bola(X + q * .3, y + .34 + i * .05, 10.32 + q, .035, M.sangre); });
    // en el hueco de abajo: una tinaja y unas botas
    cil(9.2, .28, 10.6, .24, .16, .56, M.piedra, undefined, 24); cil(9.2, .6, 10.6, .15, .22, .1, M.piedra, undefined, 24); [[8.3, 10.9], [8.52, 10.95]].forEach(([a, b]) => { dec(a, a + .1, 0, .28, b, b + .11, M.negro); dec(a, a + .1, 0, .09, b - .16, b, M.negro); });
  });
  const colg = din(new THREE.Group()); pisos.e.add(colg); colg.position.set(10.3, TE + .1, 9.5); en('e', () => dec(7, 11, TE, TE + .12, 7.5, 11.5, M.listones)); cil(0, -.45, 0, .008, .008, .9, M.negro, colg); cil(0, -.97, 0, .05, .19, .14, M.negro, colg); mat('bombE', { color: 0xfff0d0, emissive: 0xffc27a, emissiveIntensity: 1 }); bola(0, -1.06, 0, .065, M.bombE, colg);

  // ---------- puertas ----------
  const puertas = {}; mat('puertaE', { color: 0x4a2c1b, map: T.madera }); mat('roble', { map: T.roble }); mat('hierro', { color: 0x23211f }); mat('puertaG', { color: 0x5b6468 });
  // eje de la pared, k su posición, a..b el hueco. lado: hacia dónde abre (+1 o -1). bis: bisagras en a (1) o en b (-1)
  const puerta = (id, piso, eje, k, x0, x1, lado, bis, { m = M.roble, y = 0, cristal } = {}) => en(piso, () => {
    if (eje === 'z') lado = -lado; const E = M.roble, a = (q, w) => [Math.min(q, w), Math.max(q, w)], F = eje === 'x' ? grupo(0, y, k) : grupo(k, y, 0, -Math.PI / 2), D = (...q) => dec(...q, F);
    [[x0 - .07, x0, 0, 2.12], [x1, x1 + .07, 0, 2.12], [x0, x1, 2.05, 2.12]].forEach(q => D(q[0], q[1], q[2], q[3], -.075, .075, E));
    D(x0, x0 + .02, 0, 2.05, -.073, .073, E); D(x1 - .02, x1, 0, 2.05, -.073, .073, E); D(x0 + .02, x1 - .02, 2.03, 2.05, -.073, .073, E);
    const t = a(-lado * .022, lado * .008); D(x0 + .02, x0 + .034, 0, 2.03, ...t, E); D(x1 - .034, x1 - .02, 0, 2.03, ...t, E); D(x0 + .034, x1 - .034, 2.016, 2.03, ...t, E);
    const g = din(new THREE.Group()), w = x1 - x0 - .046; g.position.set(bis > 0 ? x0 + .023 : x1 - .023, 0, lado * .05); F.add(g); const n = a(-lado * .04, 0);
    if (cristal) { const u = a(0, bis * w); dec(u[0], u[0] + .1, .008, 2.026, ...n, m, g); dec(u[1] - .1, u[1], .008, 2.026, ...n, m, g); dec(u[0] + .1, u[1] - .1, .008, .3, ...n, m, g); dec(u[0] + .1, u[1] - .1, 1.92, 2.026, ...n, m, g); espejos.push({ padre: g, x: (u[0] + u[1]) / 2, y: 1.11, z: -lado * .02, w: w - .2, h: 1.62, fu: .08, doble: true, id: 'cristal' }); } else dec(...a(0, bis * w), .008, 2.026, ...n, m, g);
    [.25, 1.05, 1.8].forEach(q => cil(-bis * .001, q, lado * .006, .007, .007, .09, M.hierro, g));
    const man = new THREE.Group(); man.position.set(bis * (w - .065), 1.03, -lado * .02); g.add(man);
    [-1, 1].forEach(q => { dec(bis * (w - .065) - .02, bis * (w - .065) + .02, .93, 1.12, ...a(-lado * .02 + q * .0195, -lado * .02 + q * .025), M.hierro, g);
      const c = new THREE.CatmullRomCurve3([[0, 0, .02], [0, 0, .052], [-bis * .02, .004, .064], [-bis * .065, .008, .062], [-bis * .105, -.004, .058], [-bis * .125, -.014, .05]].map(v => new THREE.Vector3(v[0], v[1], v[2] * q))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 14, .0085, 7), M.hierro); o.castShadow = true; man.add(o); });
    const z = eje === 'z', s0 = k - (lado > 0 ? .04 : .06), s1 = k + (lado > 0 ? .06 : .04), e0 = z ? k - (lado > 0 ? .06 : .04) : 0, e1 = z ? k + (lado > 0 ? .04 : .06) : 0, m0 = (x0 + x1) / 2;
    puertas[id] = { g, man, w, bis, eje, hx: z ? k - lado * .05 : g.position.x, hz: z ? g.position.x : k + lado * .05, giro: lado * bis * 1.6, a: 0, obj: 0, ult: 0, mt: 0, c: z ? col(e0, e1, y, y + 2.05, x0, x1) : col(x0, x1, y, y + 2.05, s0, s1), x: z ? k : m0, y: y + 1.05, y0: y, z: z ? m0 : k,
      dir: v => { const u = bis * Math.cos(v), w = bis * Math.sin(v); return z ? [-w, u] : [u, w]; }, tan: v => { const u = -bis * Math.sin(v), w = bis * Math.cos(v); return z ? [-w, u] : [u, w]; } };
  });
  puerta('entrada', 'b', 'z', 0, 6, 7, 1, 1, { m: M.puertaE }); puerta('cocina', 'b', 'z', 7, 5.1, 6.2, 1, -1); puerta('bano', 'b', 'z', 4, 8.7, 9.6, -1, 1); puerta('trastero', 'b', 'x', 5, 1.15, 2.05, -1, -1); puerta('garaje', 'b', 'x', 11.5, 4.9, 6.3, 1, -1, { m: M.puertaG }); puerta('jardin', 'b', 'z', 11, .2, 1.6, 1, 1, { m: M.blanco, cristal: true }); puerta('calderas', 'b', 'z', 8.6, 14.6, 15.4, -1, 1, { m: M.puertaG });
  const A = { y: P1 }; puerta('dorm', 'a', 'z', 4.5, 13.5, 14.4, -1, 1, A); puerta('banoA', 'a', 'z', 4.5, 15.4, 16.3, 1, 1, A); puerta('sala', 'a', 'z', 7, 12, 12.9, 1, 1, A); puerta('balcon', 'a', 'z', 9, 13.7, 14.7, -1, -1, { y: P1, m: M.blanco, cristal: true }); puerta('gimnasio', 'a', 'z', 4.5, -1, -.1, -1, 1, A); puerta('estudio', 'a', 'z', 4.5, 3.4, 4.3, -1, 1, A); puerta('invitados2', 'a', 'z', 4.5, 8, 8.9, -1, 1, A); puerta('invitados1', 'a', 'z', 7, -1, -.1, 1, 1, A); puerta('trastos', 'a', 'z', 7, 4.2, 5.1, 1, 1, A);
  // correderas: a va de 0 (cerrada) a 1 (abierta)
  const corre = (id, piezas, o) => { puertas[id] = Object.assign({ corre: true, piezas, giro: 1, a: 0, obj: 0, ult: 0, y0: 0, w: 0 }, o); };
  en('b', () => {
    [[4.13, 4.2, 0, 2.22], [6.7, 6.77, 0, 2.22], [4.2, 6.7, 2.15, 2.22]].forEach(q => dec(q[0], q[1], q[2], q[3], 1.94, 2.075, M.madera)); dec(2.9, 8, 2.2, 2.25, 1.86, 1.93, M.hierro);
    const hoja = s => { const g = din(grupo(5.45 + s * .64, 0, 1.895)), w = .64; [[-w, -w + .1, .02, 2.2], [w - .1, w, .02, 2.2], [-w + .1, w - .1, .02, .3], [-w + .1, w - .1, 2.05, 2.2], [-w + .1, w - .1, 1.05, 1.13]].forEach(q => dec(q[0], q[1], q[2], q[3], -.02, .02, M.madera, g)); [[.675, .75], [1.59, .92]].forEach(([y, h]) => { const v = pl(w * 2 - .2, h, M.esmerilado, 0, y, 0, 0, 0, g); v.castShadow = false; }); dec(-s * (w - .05) - .012, -s * (w - .05) + .012, .95, 1.2, -.04, .04, M.hierro, g); return { g, x: g.position.x, s }; };
    const hs = [hoja(-1), hoja(1)]; corre('salon', hs.map(h => a => { h.g.position.x = h.x + h.s * a * 1.24; }), { c: col(4.2, 6.7, 0, 2.15, 1.86, 1.94), x: 5.45, y: 1.05, z: 1.92, dentro: (x, z) => x > 3.95 && x < 6.95 && Math.abs(z - 1.9) < .32 });
    // portón del garaje
    const P = [M.puertaG], pan = []; for (let i = 0; i < 4; i++) { const g = din(grupo(-.02, i * .575, 14.3)); dec(-.025, .025, .004, .571, -2, 2, P[0], g); [-1.5, -.5, .5, 1.5].forEach(z => dec(.026, .032, .1, .47, z - .42, z + .42, P[0], g)); pan.push(g); }
    corre('cochera', [a => pan.forEach((g, i) => { const y = i * .575 + a * 2.3, over = Math.max(0, y + .575 - 2.42); if (over > 0) { g.position.set(.06 + over, 2.42, 14.3); g.rotation.z = -Math.PI / 2 * Math.min(1, over / .4); } else { g.position.set(-.02, y, 14.3); g.rotation.z = 0; } })], { c: col(-.06, .04, 0, 2.3, 12.3, 16.3), x: 0, y: 1.1, z: 14.3, dentro: (x, z) => z > 12.1 && z < 16.5 && Math.abs(x) < .35 });
    [[12.23, 12.3, 0, 2.37], [16.3, 16.37, 0, 2.37]].forEach(q => dec(-.08, .08, q[2], q[3], q[0], q[1], M.puertaG)); dec(-.08, .08, 2.3, 2.37, 12.3, 16.3, M.puertaG);
    [[5.13, 5.2], [7.8, 7.87]].forEach(q => dec(3.92, 4.08, 0, 2.27, q[0], q[1], M.madera)); dec(3.92, 4.08, 2.2, 2.27, 5.2, 7.8, M.madera);
  });

  // ---------- salón ----------
  const C0 = { follaje: [] };
  // el rincón de escribir y el del sofá son los del corto
  const cp = document.createElement('canvas'); cp.width = 512; cp.height = 320; const tp = new THREE.CanvasTexture(cp); tp.colorSpace = THREE.SRGBColorSpace;
  mat('pantalla', { color: 0, emissive: 0xffffff, emissiveMap: tp, emissiveIntensity: .8 }); mat('mpan', { color: 0x05070a, emissive: 0x9fd0e8, emissiveIntensity: 0 });
  let port, pen, movil, pantalla2;
  const pantalla = (t1, t2 = '', cur = true) => { const g = cp.getContext('2d'); g.fillStyle = '#eef2f4'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#b9c6ca'; g.fillRect(0, 0, 512, 26); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold 44px Georgia'; g.fillText(t1, 256, 150); g.font = 'bold 24px Georgia'; g.fillText(t2, 256, 200); if (cur) g.fillRect(90, 235, 3, 26); tp.needsUpdate = true; };
  const cola = () => { cols[cols.length - 1].y0 = 0; };
  en('b', () => { // mesa de escribir: x 1.2 a 2, z -2 a -.1
    box(.3, 1.1, .7, .75, 1.2, 3.1, M.mesab); cola(); [[.34, 1.24], [1.02, 1.24], [.34, 3.02], [1.02, 3.02]].forEach(([x, z]) => dec(x, x + .05, 0, .7, z, z + .05, M.mesab));
    port = din(grupo(.68, .75, 2.05)); dec(-.13, .13, 0, .02, -.19, .19, M.metal, port); dec(-.1, .02, .02, .023, -.17, .17, M.negro, port);
    const tapa = new THREE.Group(); tapa.position.set(-.13, .02, 0); tapa.rotation.z = .25; port.add(tapa); dec(-.012, 0, 0, .25, -.19, .19, M.metal, tapa); const pan = new THREE.Mesh(new THREE.PlaneGeometry(.35, .22), M.pantalla); pan.position.set(.002, .13, 0); pan.rotation.y = Math.PI / 2; tapa.add(pan);
    pen = din(dec(.72, .8, .757, .772, 2.245, 2.265, M.blanco)); pen.visible = false;
    [[.95, 1.62, 0]].forEach(([x, z, t], i) => { const o = cil(x, t ? .785 : .81, z, .032, .032, .12, i % 2 ? M.olivo : M.negro); if (t) o.rotation.x = Math.PI / 2; });
    dec(.42, .62, .75, .78, 1.38, 1.66, M.papel); pl(.2, .28, new THREE.MeshLambertMaterial({ map: T.libro }), .52, .782, 1.52, Math.PI / 2, -Math.PI / 2); dec(.55, .85, .75, .752, 2.7, 2.92, M.papel).rotation.y = .3;
    cil(.42, .76, 1.28, .08, .09, .03, M.metal); cil(.42, .98, 1.28, .01, .01, .45, M.metal).rotation.x = -.2; dec(.42, .62, 1.17, 1.22, 1.28, 1.4, M.metal);
    box(1.35, 1.8, .42, .48, 1.85, 2.3, M.negro); cola(); dec(1.76, 1.81, .48, .95, 1.87, 2.28, M.negro); cil(1.58, .21, 2.07, .03, .03, .42, M.metal); cil(1.58, .02, 2.07, .22, .22, .03, M.negro);
  }, .9, -3.2);
  en('b', () => { // el sofá donde se queda dormido, entre las dos ventanas; delante la mesa baja, a la izquierda el sofá pequeño y detrás el mueble de las fotos
    box(4.1, 6.5, 0, .3, -3.6, -2.7, M.sofa); [[4.12, 5.29], [5.31, 6.48]].forEach(([a, b]) => { dec(a, b, .3, .44, -3.4, -2.68, M.sofa); const o = dec(a + .02, b - .02, .42, .9, -3.62, -3.4, M.sofa); o.rotation.x = -.04; }); dec(3.98, 4.12, 0, .56, -3.62, -2.7, M.sofa); dec(6.48, 6.62, 0, .56, -3.62, -2.7, M.sofa); dec(4.1, 6.5, .3, .8, -3.72, -3.6, M.sofa);
    { const a = dec(-.06, .06, -.2, .2, -.24, .24, M.cojin); a.position.set(4.27, .62, -3.08); a.rotation.z = .5; const b = dec(-.22, .22, -.2, .2, -.06, .06, M.sofa); b.position.set(6.1, .64, -3.28); b.rotation.set(-.3, -.25, 0); } dec(5.35, 6.2, .44, .47, -3.3, -2.66, M.manta); dec(5.35, 6.2, .2, .46, -2.67, -2.64, M.manta);
    dec(3.4, 7.1, 0, .012, -2.6, -.4, M.alfombra);
    // sofá pequeño, en ángulo
    box(2.55, 3.36, 0, .3, -3.05, -1.55, M.sofa); dec(2.72, 3.4, .3, .44, -2.93, -1.67, M.sofa); { const o = dec(2.53, 2.74, .42, .88, -2.92, -1.68, M.sofa); o.rotation.z = .05; } [[-3.07, -2.94], [-1.66, -1.53]].forEach(([a, b]) => dec(2.53, 3.38, 0, .56, a, b, M.sofa)); { const a = dec(-.06, .06, -.19, .19, -.2, .2, M.cojin); a.position.set(2.86, .63, -2.7); a.rotation.set(0, .35, .32); } dec(2.6, 3.2, .555, .575, -1.7, -1.5, M.manta);
    // detrás, el mueble con las fotos
    box(2.17, 2.5, .06, .86, -3.1, -1.5, M.mesa); dec(2.14, 2.52, .86, .9, -3.14, -1.46, M.mesa); [-3.02, -2.48, -1.96].forEach(z => { dec(2.15, 2.17, .14, .8, z, z + .44, M.madera); bola(2.14, .5, z + .38, .014, M.laton); });
    const marco = (z, w, h, t, m, g = .12) => { const q = grupo(2.34, .9, z, Math.PI / 2 + g); const o = new THREE.Group(); o.rotation.x = -.16; q.add(o); dec(-w / 2 - .02, w / 2 + .02, 0, h + .04, -.012, 0, m, o); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); f.position.set(0, h / 2 + .02, .002); o.add(f); };
    marco(-2.9, .22, .165, T.foto, M.laton, -.2); marco(-2.55, .3, .22, T.monte, M.negro, .05); marco(-1.68, .2, .15, T.foto, M.madera, .25);
    cil(2.36, .98, -2.2, .05, .035, .16, M.macetas); C0.follaje.push({ x: 2.36, y: 1.16, z: -2.2, r: .13, ry: .13, n: 22, t: .12, c: 1, piso: 'b' }); cil(2.3, .95, -1.95, .025, .03, .1, M.blanco); cil(2.42, .97, -1.9, .02, .02, .14, M.blanco); dec(2.24, 2.44, .9, .93, -2.42, -2.28, M.sangre);
    // mesa baja delante del sofá
    box(4.55, 5.95, .4, .45, -1.98, -1.32, M.mesa); [[4.6, -1.94], [5.83, -1.94], [4.6, -1.43], [5.83, -1.43]].forEach(([x, z]) => dec(x, x + .07, 0, .4, z, z + .07, M.mesa)); dec(4.62, 5.88, .15, .17, -1.92, -1.38, M.mesa); dec(5.1, 5.42, .17, .22, -1.8, -1.5, M.sangre); dec(5.5, 5.7, .17, .2, -1.75, -1.47, M.papel);
    [[5.5, -1.72, 0], [5.62, -1.63, 1], [5.46, -1.58, 1], [5.75, -1.78, 0]].forEach(([x, z, t]) => { cil(x, .51, z, .033, .033, .118, t ? M.lataV : M.lataN, undefined, 18); [.452, .569].forEach(y => cil(x, y, z, .029, .031, .006, M.metal, undefined, 18)); });
    { const l = cil(5.28, .484, -1.5, .033, .033, .118, M.lataV, undefined, 18); l.rotation.set(Math.PI / 2, 0, .5); const o = cil(4.4, .036, -1.3, .033, .033, .118, M.lataN, undefined, 18); o.rotation.set(Math.PI / 2, 0, -.9); }
    movil = din(grupo(4.98, .451, -1.68, .35)); dec(-.038, .038, 0, .009, -.078, .078, M.negro, movil); dec(-.034, .034, .009, .0105, -.073, .073, M.mpan, movil);
    // lámpara de pie de dos cabezas
    cil(6.92, .02, -3.4, .14, .14, .03, M.negro); cil(6.92, .88, -3.4, .012, .012, 1.7, M.negro); pantalla2 = cil(6.92, 1.76, -3.4, .19, .06, .13, M.bomb); pantalla2.castShadow = false; barra([6.92, 1.2, -3.4], [6.78, 1.48, -3.3], .008, M.negro); cil(6.77, 1.5, -3.29, .06, .03, .08, M.blanco); col(6.82, 7.02, 0, 1.7, -3.5, -3.3);
  });
  en('b', () => { // en el sitio que queda bajo la otra ventana: una butaca de leer, un costurero y una planta
    const g = grupo(8.75, 0, -2.75, -.5); dec(-.36, .36, .1, .42, -.34, .4, M.cojin, g); dec(-.36, .36, .4, 1, -.42, -.24, M.cojin, g); [[-.46, -.34], [.34, .46]].forEach(([a, b]) => dec(a, b, .1, .62, -.4, .4, M.cojin, g)); [[-.4, -.34], [.34, -.34], [-.4, .3], [.34, .3]].forEach(([a, b]) => dec(a, a + .06, 0, .1, b, b + .06, M.mesa, g)); dec(-.3, .1, .42, .5, -.05, .3, M.manta, g); col(8.25, 9.25, 0, 1, -3.25, -2.3);
    box(7.45, 8, 0, .5, -3.6, -3.15, M.mesa); dec(7.52, 7.8, .5, .53, -3.5, -3.3, M.sangre); dec(7.54, 7.78, .53, .55, -3.48, -3.31, M.papel); cil(7.88, .56, -3.3, .045, .035, .1, M.blanco);
  });
  en('b', () => { // entre la corredera y la puerta de la calle: la tele, frente al sofá, y el armario de libros. La hoja de la corredera pasa por detrás
    box(6.95, 8.45, 0, .5, 1.42, 1.82, M.mesab); [7.1, 7.8].forEach(x => dec(x, x + .55, .1, .4, 1.405, 1.42, M.madera)); dec(7.12, 8.28, .56, 1.2, 1.6, 1.64, M.negro); dec(7.57, 7.83, .5, .56, 1.53, 1.68, M.negro);
    box(8.62, 10.02, 0, 2.1, 1.5, 1.82, M.mesa); dec(8.58, 10.06, 2.1, 2.15, 1.47, 1.84, M.mesa); for (let r = 0; r < 4; r++) { dec(8.68, 9.96, .12 + r * .49, .54 + r * .49, 1.48, 1.505, M.negro); dec(8.62, 10.02, .08 + r * .49, .12 + r * .49, 1.4, 1.5, M.mesa); let x = 8.71; while (x < 9.88) { const w = .025 + R() * .035, h = .2 + R() * .13; if (R() > .12) dec(x, x + w, .12 + r * .49, .12 + r * .49 + h, 1.42, 1.49, [M.sangre, M.manta, M.papel, M.olivo, M.mesa, M.metal][R() * 6 | 0]); x += w + .004; } }
    cil(.5, .17, 1.5, .19, .14, .34, M.macetas, undefined, 20); for (let i = 0; i < 5; i++) barra([.5, .3, 1.5], [.5 + Math.cos(i * 1.3) * .2, 1 + i * .12, 1.5 + Math.sin(i * 1.3) * .2], .01, M.tronco); C0.follaje.push({ x: .5, y: 1.25, z: 1.5, r: .36, ry: .5, n: 60, t: .24, c: 1, piso: 'b' }); col(.3, .7, 0, 1.4, 1.3, 1.7); // planta grande en el rincón
    // estufa de leña
    const e = grupo(10.4, 0, -3.15, -Math.PI / 4); dec(-.33, .33, .22, .95, -.25, .25, M.hierro, e); dec(-.38, .38, .95, .98, -.3, .3, M.hierro, e); [[-.28, -.2], [.24, -.2], [-.28, .16], [.24, .16]].forEach(([a, b]) => dec(a, a + .04, 0, .22, b, b + .04, M.hierro, e)); dec(-.24, .24, .38, .8, .25, .262, M.brasa, e); dec(-.28, .28, .34, .38, .25, .28, M.hierro, e); dec(-.28, .28, .8, .84, .25, .28, M.hierro, e); cil(0, 1.8, -.05, .07, .07, 1.7, M.hierro, e); dec(-.6, .6, 0, .02, -.45, .6, M.piedra, e); col(10.05, 10.95, 0, 1.2, -3.7, -2.8);
    for (let i = 0; i < 11; i++) cil(10.62, .07 + (i / 4 | 0) * .12, -2.55 + (i % 4) * .125 + (i / 4 | 0) * .06, .058, .058, .42, M.tronco).rotation.z = Math.PI / 2; col(10.35, 10.95, 0, .4, -2.65, -2.05);
  });
  cuadro(1.9, 1.6, 1.94, Math.PI, .9, .6, T.monte); cuadro(.06, 1.65, -1.05, Math.PI / 2, .6, .42, T.monte);

  // ---------- nevera, cabeza y nota ----------
  const nev = { a: 0, obj: 0 }; mat('nevext', { color: 0xaeb6ba }); let cab, nota;
  en('b', () => {
    box(9.35, 9.4, 0, 1.95, 3.27, 3.9, M.nevext, { c: false }); box(9.99, 10.04, 0, 1.95, 3.27, 3.9, M.nevext, { c: false }); dec(9.4, 9.99, 1.9, 1.95, 3.27, 3.9, M.nevext); dec(9.4, 9.99, 0, .5, 3.27, 3.88, M.nevext); dec(9.4, 9.99, .5, 1.9, 3.27, 3.3, M.nevera); dec(9.4, 9.42, .5, 1.9, 3.3, 3.88, M.nevera); dec(9.97, 9.99, .5, 1.9, 3.3, 3.88, M.nevera); col(9.35, 10.04, 0, 1.95, 3.27, 3.9);
    [.52, .92, 1.55].forEach(y => dec(9.42, 9.97, y, y + .012, 3.3, 3.8, M.nevera));
    nev.g = din(grupo(10.04, 0, 3.92)); dec(-.69, 0, .02, 1.94, -.02, .04, M.nevext, nev.g); dec(-.66, -.64, .8, 1.4, .05, .08, M.metal, nev.g); [.6, 1, 1.4].forEach(y => dec(-.6, -.08, y, y + .09, -.13, -.02, M.nevera, nev.g)); cil(-.4, .78, -.075, .04, .04, .26, M.vidrio, nev.g); cil(-.28, .78, -.075, .036, .036, .28, M.negro, nev.g); dec(-.56, -.47, .69, .87, -.12, -.04, M.olivo, nev.g);
    cil(9.55, 1.62, 3.5, .04, .04, .12, M.sangre); cil(9.68, 1.62, 3.45, .04, .04, .1, M.papel); dec(9.5, 9.75, .54, .66, 3.4, 3.65, M.olivo);
    cab = din(grupo(9.695, .935, 3.6)); cil(0, .01, 0, .25, .22, .02, M.metal, cab).scale.z = .8; bola(0, .14, -.02, .12, M.lana, cab, [1, 1, 1.15]); const mo = cil(0, .1, .13, .055, .085, .18, M.lana, cab); mo.rotation.x = Math.PI / 2 + .25; bola(0, .07, .21, .05, M.negro, cab); [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.TorusGeometry(.075, .024, 8, 18, 4.6), M.cuerno); c.position.set(s * .13, .17, -.02); c.rotation.set(0, s * 1.2, s * .5); cab.add(c); bola(s * .075, .15, .09, .016, M.negro, cab); bola(s * .13, .12, .02, .035, M.lana, cab, [1.7, .6, 1]); }); bola(.02, .03, .08, .13, M.sangre, cab, [1.2, .12, 1]); bola(.05, .2, -.06, .06, M.sangre, cab, [1, .7, 1.2]);
  }, -1.95, -1.17);
  en('b', () => { // nota clavada (la del corto), en la pared del fondo de la cocina
    nota = din(grupo(8.25, 1.55, 7.425, Math.PI)); nota.visible = false; const mn = new THREE.MeshLambertMaterial({ color: 0xffffff }); new THREE.TextureLoader().load('nota.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; mn.map = t; mn.color.set(0xd8e2e2); mn.needsUpdate = true; });
    const np = new THREE.Mesh(new THREE.PlaneGeometry(.42, .27), mn); np.position.z = .008; nota.add(np); const cu = cil(.02, .17, .1, .013, .013, .13, M.negro, nota); cu.rotation.x = Math.PI / 2 - .3; dec(.01, .03, .125, .15, 0, .06, M.metal, nota);
  });

  // ---------- dormitorio: la foto y la ventana que golpea ----------
  let marcoF, hoja, hoja2, visD; const venta = { abierta: 0, a: 0 };
  en('a', () => {
    marcoF = din(grupo(1.3, P1 + .02, 14.2)); marcoF.rotation.set(-Math.PI / 2, 0, .5); dec(-.16, .16, -.13, .13, -.01, .01, M.negro, marcoF); const mf = new THREE.Mesh(new THREE.PlaneGeometry(.27, .2), new THREE.MeshLambertMaterial({ map: T.foto })); mf.position.z = .012; marcoF.add(mf); for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.CircleGeometry(.03 + R() * .03, 3), M.vidrio); v.position.set(R() * .7 - .35, R() * .6 - .3, .004); v.rotation.z = R() * 6; marcoF.add(v); }
    hoja = din(grupo(.03, P1 + .9, 14.4)); [[0, .05, 0, 1.2], [.6, .65, 0, 1.2], [0, .65, 0, .05], [0, .65, 1.15, 1.2]].forEach(a => dec(-.015, .015, a[2], a[3], a[0], a[1], M.blanco, hoja)); hoja2 = hoja.clone(); hoja2.position.z = 15.7; hoja2.scale.z = -1; pisos.a.add(hoja2); din(hoja2);
    [[14.33, 14.4], [15.7, 15.77]].forEach(q => dec(-.08, .08, P1 + .83, P1 + 2.17, q[0], q[1], M.blanco)); dec(-.08, .1, P1 + .83, P1 + .9, 14.33, 15.77, M.blanco); dec(-.08, .08, P1 + 2.1, P1 + 2.17, 14.33, 15.77, M.blanco);
    visD = din(tela(1.4, 1.6, M.visillo, 6, .05)); visD.position.set(.2, P1 + 1.45, 15.05); visD.rotation.y = Math.PI / 2;
  });
  // papel bajo la puerta
  let cap1; en('b', () => { cap1 = din(dec(-.14, .14, -.002, .002, -.105, .105, M.papel)); cap1.position.set(.55, .014, 6.45); cap1.rotation.y = 1.3; cap1.visible = false; });

  // ---------- luces ----------
  // Cada lámpara de techo alumbra solo su cuarto: el tamaño del cuarto viaja dentro de `decay`
  // y el sombreador apaga la luz al salir de esa caja. Así no atraviesa paredes ni hacen falta sombras.
  { const k = 'getPointLightInfo( pointLight, geometryPosition, directLight );', s = THREE.ShaderChunk.lights_fragment_begin;
    THREE.ShaderChunk.lights_fragment_begin = s.replace(k, `{ float caja = 1.; if (pointLight.decay > 10.) { float al = step(1e6, pointLight.decay); pointLight.decay -= al * 1e6; float hx = floor(pointLight.decay / 1000.) * .1, hz = mod(pointLight.decay, 1000.) * .1; pointLight.decay = 1.8; vec3 rl = (vec4(geometryPosition - pointLight.position, 0.) * viewMatrix).xyz; float fu = max(max(abs(rl.x) - hx, abs(rl.z) - hz), max(rl.y - .6 - al * 2., -2.75 - al * 1.8 - rl.y)); caja = fu < .04 ? 1. : .3 * (1. - smoothstep(.04, 1.3, fu)); } ${k} directLight.color *= caja; }`); if (!s.includes(k)) console.error('luces: el sombreador ha cambiado'); }
  const L = {}; const mov = matchMedia('(pointer:coarse)').matches;
  L.amb = new THREE.HemisphereLight(0x3f78b4, 0x0a1220, .5); scene.add(L.amb);
  L.luna = new THREE.DirectionalLight(0x5fa8e8, .9); L.luna.position.set(-13, 13, 4); L.luna.target.position.set(5.5, 1.5, 6.6); scene.add(L.luna, L.luna.target); L.luna.castShadow = true; L.luna.shadow.mapSize.set(mov ? 1024 : 2048, mov ? 1024 : 2048); Object.assign(L.luna.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 50 }); L.luna.shadow.bias = -.0008; L.luna.shadow.normalBias = .03;
  const punto = (c, i, d, x, y, z, s) => { const p = new THREE.PointLight(c, i, d, 1.8); p.position.set(x, y, z); if (s) { p.castShadow = true; p.shadow.mapSize.set(512, 512); p.shadow.bias = -.004; p.shadow.camera.near = .05; } scene.add(p); return p; };
  L.lamp = punto(0xffa65e, 11, 12, 6.92, 1.95, -3.3, true); L.flexo = punto(0xffb877, 1.4, 2.6, 1.56, 1.12, -1.75); L.pas = punto(0xffb070, 0, 8, 5.5, 2.3, 6.75); L.esc = punto(0xffb070, 0, 6, 10.3, 4.4, 9.5);
  L.pav = punto(0x4f9be6, 3.2, 7.5, 10.35, 3.6, 9.5); L.pav.decay = 1e6 + 33021; L.coc = punto(0x3f8fe0, 1.1, 5, 10.3, 1.8, 5.3); L.nev = punto(0xcff4ff, 0, 5, 7.75, 1.4, 2.55, true); L.port = punto(0xcfe4f4, .5, 1.8, 1.85, 1.05, -1.15);
  L.lin = new THREE.SpotLight(0xeaf4ff, 0, 16, .62, 1, 1.15); L.lin.castShadow = true; L.lin.shadow.mapSize.set(mov ? 512 : 1024, mov ? 512 : 1024); L.lin.shadow.camera.near = .12; L.lin.shadow.bias = -.002; scene.add(L.lin, L.lin.target);
  let sucias = true; [L.lamp, L.nev, L.luna].forEach(l => { l.shadow.autoUpdate = false; }); const sombras = () => { sucias = true; };

  // momento: 'noche' (con luz), 'apagon', 'alba'
  let momento = 'noche'; const alCambiar = []; // el exterior se apunta aquí para cambiar de color
  const ambiente = m => {
    momento = m; const al = m === 'alba';
    L.amb.color.set(al ? 0xffd2b0 : 0x3f78b4); L.amb.groundColor.set(al ? 0x6b4a3a : 0x0a1220); L.luna.color.set(al ? 0xffb06a : 0x5fa8e8);
    L.pav.color.set(al ? 0xffd9b0 : 0x4f9be6); L.coc.color.set(al ? 0xffd9b0 : 0x3f8fe0); M.paves.emissive.set(al ? 0xffdcb8 : 0x4f9be0); M.visillo.emissive.set(al ? 0xffc48a : 0x12325c); M.visillo.color.set(al ? 0xfff0e0 : 0x9fb8cc); M.visillo.opacity = al ? .82 : .5;
    scene.background.set(al ? 0xf0b98c : 0x050d1a); scene.fog.color.set(al ? 0xf0b98c : 0x050d1a); scene.fog.near = al ? 30 : 6; scene.fog.far = al ? 420 : 190;
    alCambiar.forEach(f => f(m)); destello(0); sombras();
  };
  let des = 0, aire = 0; const alAire = v => { if (Math.abs(v - aire) < .002) return; aire = v; destello(des); }; // 1 = a la intemperie: noche cerrada, solo luna, faroles y relámpagos
  const destello = k => { // k 0..1, relámpago
    des = k; const al = momento === 'alba'; const fu = aire; L.amb.intensity = al ? 2 : .62 - .4 * fu + k * 1.2; L.luna.intensity = al ? 3.2 : .9 - .42 * fu + k * 8; L.pav.intensity = al ? 4 : 3.2 + k * 26; L.coc.intensity = (al ? 3 : 1.1 + k * 8) * (L.coc.userData.k ?? 1); M.paves.emissiveIntensity = al ? .8 : .35 + k; M.visillo.emissiveIntensity = al ? .95 : .5 + k * 3;
    if (!al) { scene.background.setRGB(.004 + k * .07, .012 + k * .14, .03 + k * .28); scene.fog.color.copy(scene.background); }
  };

  // ¿bajo techo? altura del suelo según zona
  const dentro = (x, z, y = 0) => x > 0 && x < 11 && z > Z0 && z < Z1 && !(y > 1.45 && x > 9 && z > 11.5);
  const enEscalera = (x, z) => x > 7 && x < 11 && z > 7.5 && z < 11.5;
  const alto = (x, z, y) => {
    if (enEscalera(x, z)) { if (x >= 9.6) return 1.45; const k = Math.max(0, Math.min(1, (x - 7.2) / 2.4)); return z < 9.5 ? k * 1.45 : 1.45 + (1 - k) * 1.45; }
    return y > 1.45 ? P1 : dentro(x, z) ? 0 : -.1;
  };

  // Une todas las piezas quietas del mismo material: de miles de objetos a unos cientos.
  const fundir = () => {
    scene.updateMatrixWorld(true); const nm = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const k in pisos) { const cubos = new Map(), quita = [];
      const ve = o => { if (o.userData.din || !o.visible) return; if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.isShaderMaterial && !o.material.transparent && o.geometry.index && o.geometry.attributes.uv) { v.setFromMatrixPosition(o.matrixWorld); const c = k === 'x' ? '' : Math.floor(v.x / 4.6) + ',' + Math.floor((v.z + 4) / 5.3), id = o.material.uuid + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + c; if (!cubos.has(id)) cubos.set(id, []); cubos.get(id).push(o); if (!o.children.length) quita.push(o); else return; } o.children.forEach(ve); };
      ve(pisos[k]);
      cubos.forEach(l => { let nv = 0, ni = 0; l.forEach(o => { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }); const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), Q = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
        l.forEach(o => { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, w = o.matrixWorld; nm.getNormalMatrix(w); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(w).toArray(P, (a + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); Q[(a + i) * 2] = u.getX(i); Q[(a + i) * 2 + 1] = u.getY(i); } const ix = g.index; for (let i = 0; i < ix.count; i++) I[b + i] = ix.getX(i) + a; a += p.count; b += ix.count; });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(Q, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); const m = new THREE.Mesh(g, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; m.userData.fundido = l.length; pisos[k].add(m); });
      quita.forEach(o => { o.removeFromParent(); o.geometry.dispose(); }); }
  };
  // Qué plantas se dibujan: la otra no se ve salvo desde la escalera o desde fuera.
  // Las sombras fijas necesitan la casa entera, así que ese fotograma se dibuja todo.
  const verPisos = (J, todo) => { const f = todo || sucias || !dentro(J.x, J.z, J.y) || enEscalera(J.x, J.z); if (sucias) { [L.lamp, L.nev, L.luna].forEach(l => { l.shadow.needsUpdate = true; }); sucias = false; } pisos.b.visible = f || J.y < 1.45; pisos.a.visible = f || J.y >= 1.45; };

  return { follaje: C0.follaje, alAire, cristales, espejos, ventanas, fabrica, mat, T, R, tex, rel, h: { dec, box, cil, bola, tex, col, en, din, grupo, pl, barra, tela, cuadro, pared, suelo }, pisos, dentro, enEscalera, verPisos, fundir, pantalla2, scene, cols, L, M, puertas, nev, cab, nota, marcoF, hoja, hoja2, venta, visD, cap1, pen, movil, pantalla, ambiente, destello, alCambiar, sombras, alto, colg, P1, H, TE, X0, X1, Z0, Z1, col, get momento() { return momento; }, get des() { return des; } };
})();
