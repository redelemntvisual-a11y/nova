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
  // paisaje al óleo: cielo con nubes, sierras que se van apagando con la distancia y brochazos encima. Dado propio, para no mover el resto de la casa
  const oleo = (s0, ci, si, tipo) => tex(512, 384, (g, w, h) => {
    let s = s0 * 7919 + 1; const q = (a = 0, b = 1) => { s = s * 16807 % 2147483647; return a + s / 2147483647 * (b - a); }, br = (x, y, l, a, c, k, al) => { g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, l, k, 0, 0, 7); g.fill(); g.restore(); };
    const f = g.createLinearGradient(0, 0, 0, h * .62); ci.forEach((c, i) => f.addColorStop(i / 2, c)); g.fillStyle = f; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const y = q(0, h * .5); br(q(0, w), y, q(10, 42), q(-.12, .12), ['#ffffff', ci[1], ci[0], '#f6d8b0'][q(0, 4) | 0], q(1.5, 6), q(.04, .16)); }
    for (let k = 0; k < 3; k++) { const x = q(60, 450), y = q(40, 130); for (let i = 0; i < 40; i++) br(x + q(-80, 80), y + q(-14, 12), q(12, 34), q(-.1, .1), i % 3 ? '#efe2cc' : '#8c8a92', q(3, 9), .13); }
    si.forEach((c, k) => { const b = h * (.44 + k * .125), a1 = q(18, 44) * (1 - k * .16), f1 = q(.007, .014), f2 = q(.02, .05), p = q(0, 6), L = x => b - a1 * Math.sin(x * f1 + p) - a1 * .4 * Math.sin(x * f2 + p * 2) - 5 * Math.sin(x * .13 + p); g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, L(x)); g.lineTo(w, h); g.fill();
      for (let i = 0; i < 260 + k * 160; i++) { const x = q(0, w), y = L(x) + q(1, 80); br(x, y, q(4, 15 + k * 4), q(-.7, .3), ['#000000', '#f3cf94', c, '#7f8f58'][q(0, 4) | 0], q(1, 3.4), q(.05, .16)); } });
    if (tipo === 1) { for (let y = h * .72; y < h; y += 1.5) { const t = (y - h * .72) / (h * .28), x = w * (.52 + .16 * Math.sin(t * 4)), r = 6 + t * 120; br(x, y, r, 0, t % .1 < .05 ? '#b9c4bd' : '#8fa5a8', 1.6, .5); } for (let i = 0; i < 60; i++) br(q(w * .4, w * .7), q(h * .75, h), q(6, 30), 0, '#f1e6c8', .8, .35); }
    const arb = (x, y, e) => { g.strokeStyle = '#1b140d'; g.lineWidth = 5 * e; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4 * e, y - 16 * e, x - 2 * e, y - 34 * e); g.stroke(); for (let i = 0; i < 90; i++) { const a = q(0, 6.28), r = Math.sqrt(q()) * 27 * e; br(x + Math.cos(a) * r * 1.25, y - 42 * e + Math.sin(a) * r * .8, q(3, 8) * e, q(0, 3), ['#26331d', '#3c4a28', '#161f12', Math.sin(a) < 0 ? '#8d8a4e' : '#26331d'][i % 4], q(2, 4) * e, .8); } };
    if (tipo !== 1) for (const [x, y, e] of tipo ? [[90, 330, 1.7], [350, 312, 1.1], [440, 350, 2.1], [210, 300, .7]] : [[60, 344, 1.5], [452, 330, 1.2], [392, 316, .8]]) arb(x, y, e); else { arb(40, 330, 1.6); arb(470, 322, 1.3); }
    if (!tipo) { g.fillStyle = '#e4d8c0'; g.fillRect(232, 262, 34, 17); g.fillStyle = '#8a4630'; g.beginPath(); g.moveTo(227, 263); g.lineTo(249, 252); g.lineTo(271, 263); g.fill(); g.fillStyle = '#2b2018'; g.fillRect(246, 268, 6, 11); }
    g.globalAlpha = .05; for (let i = 0; i < h; i += 2) { g.fillStyle = i % 4 ? '#000' : '#fff'; g.fillRect(0, i, w, 1); } g.globalAlpha = 1; const v = g.createRadialGradient(w / 2, h / 2, h * .4, w / 2, h / 2, h * .85); v.addColorStop(0, 'rgba(40,24,8,0)'); v.addColorStop(1, 'rgba(40,24,8,.4)'); g.fillStyle = v; g.fillRect(0, 0, w, h); });
  // charco: la mancha crece bajando el umbral de transparencia sobre este mapa
  const charcoT = s0 => { const t = tex(256, 256, (g, w, h) => { let s = s0 * 7919 + 1; const q = (a, b) => { s = s * 16807 % 2147483647; return a + s / 2147483647 * (b - a); }; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const R1 = g.createRadialGradient(128, 128, 0, 128, 128, 122); for (let i = 0; i <= 10; i++) R1.addColorStop(i / 10, `rgb(${[0, 1, 2].map(() => 235 * (1 - i / 10) | 0)})`); g.fillStyle = R1; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = q(20, 236), y = q(20, 236), r = q(10, 34), d = Math.hypot(x - 128, y - 128), o = g.createRadialGradient(x, y, 0, x, y, r), a = q(.05, .2) * (d < 100 ? 1 : .3); o.addColorStop(0, q(0, 1) > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`); o.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = o; g.fillRect(x - r, y - r, r * 2, r * 2); } const b = g.createRadialGradient(128, 128, 96, 128, 128, 127); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, '#000'); g.fillStyle = b; g.fillRect(0, 0, w, h); }); t.colorSpace = THREE.NoColorSpace; return t; };
  const T = {
    yeso: tex(256, 256, (g, w, h) => { g.fillStyle = '#d9d6cd'; g.fillRect(0, 0, w, h); mota(g, w, h, 1500, .035); }, [.5, .5]),
    madera: tex(256, 512, (g, w, h) => { g.fillStyle = '#8d6a42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(50,28,10,${.05 + R() * .16})`; g.lineWidth = .5 + R() * 2; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R() * 26 - 13, h * .3, x + R() * 26 - 13, h * .7, x, h); g.stroke(); } }, [1, 1]),
    roble: tex(256, 512, (g, w, h) => { g.fillStyle = '#b3956a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { g.strokeStyle = R() > .3 ? `rgba(110,78,44,${.05 + R() * .16})` : `rgba(226,204,164,${.05 + R() * .12})`; g.lineWidth = .6 + R() * 3; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R() * 34 - 17, h * .3, x + R() * 34 - 17, h * .7, x + R() * 10 - 5, h); g.stroke(); } }, [1, .5]),
    tarima: tex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = ['#6d4e34', '#65482f', '#74543a', '#6a4c31'][i]; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * 64, w, 2); g.fillRect((i * 97) % 256, i * 64, 2, 64); } mota(g, w, h, 500, .06); }, [.8, .8]),
    gres: tex(256, 256, (g, w, h) => { g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h); mota(g, w, h, 900, .07); g.strokeStyle = '#5d5952'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); }, [2, 2]),
    azulejo: tex(256, 256, (g, w, h) => { g.fillStyle = '#cfd6d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a4aeb0'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(12, 12, w - 24, 26); }, [2.2, 3.2]),
    listones: tex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#a5793f' : '#99703a'; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(30,14,0,.6)'; g.fillRect(0, i * 64, w, 4); } mota(g, w, h, 300, .08); }, [1, 2]),
    cortina: tex(256, 296, (g, w, h) => { // cubos dorados sobre negro, como en el salón del corto
      g.fillStyle = '#1d1a1e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#86683f'; g.lineWidth = 6; g.lineCap = 'round'; const s = 49.33; // trazo ancho y mate: fino y brillante, de lejos se rompía en chispas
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
    // cemento sin pintar de la fachada: chorretones, parches y arena
    cemento: tex(512, 512, (g, w, h) => { g.fillStyle = '#aba79f'; g.fillRect(0, 0, w, h); const gota = (x, y, a, b, c) => { for (const X of [x - w, x, x + w]) for (const Y of [y - h, y, y + h]) { if (X + a < 0 || X - a > w || Y + b < 0 || Y - b > h) continue; g.save(); g.translate(X, Y); g.scale(a, b); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } }; for (let i = 0; i < 60; i++) gota(R() * w, R() * h, 40 + R() * 90, 30 + R() * 70, R() > .5 ? `rgba(206,202,192,${.08 + R() * .16})` : `rgba(74,70,64,${.05 + R() * .13})`); for (let i = 0; i < 22; i++) gota(R() * w, R() * h, 5 + R() * 13, 70 + R() * 130, `rgba(58,54,48,${.08 + R() * .13})`); mota(g, w, h, 7000, .11); }, [.24, .24]),
    // cuñas de espuma acústica rojas y negras, alternando el sentido
    espuma: tex(512, 512, (g) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const r = (i + j) & 1, x = i * 256, y = j * 256; for (let k = 0; k < 8; k++) { const q = r ? g.createLinearGradient(x + k * 32, 0, x + k * 32 + 32, 0) : g.createLinearGradient(0, y + k * 32, 0, y + k * 32 + 32); const c = r ? ['#4a0c0c', '#c23230', '#5c1111'] : ['#0c0d0f', '#4a4d54', '#121316']; q.addColorStop(0, c[0]); q.addColorStop(.5, c[1]); q.addColorStop(1, c[2]); g.fillStyle = q; r ? g.fillRect(x + k * 32, y, 32, 256) : g.fillRect(x, y + k * 32, 256, 32); } g.strokeStyle = '#050505'; g.lineWidth = 5; g.strokeRect(x, y, 256, 256); } }, [1, 1]),
    tolex: tex(128, 128, (g, w, h) => { g.fillStyle = '#34363b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() > .5 ? '150,152,160' : '0,0,0'},${.15 + R() * .3})`; g.beginPath(); g.arc(R() * w, R() * h, .8 + R() * 1.6, 0, 7); g.fill(); } }, [5, 5]),
    rejilla: tex(128, 128, (g, w, h) => { g.fillStyle = '#8a8274'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i & 1 ? 'rgba(30,26,22,.6)' : 'rgba(215,200,165,.35)'; g.fillRect(i * 8, 0, 4, h); g.fillRect(0, i * 8, w, 4); } }, [5, 5]),
    caucho: tex(256, 256, (g, w, h) => { g.fillStyle = '#3c3e42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = ['rgba(150,156,166,.55)', 'rgba(16,16,18,.7)', 'rgba(96,120,150,.5)'][i % 3]; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); } g.strokeStyle = '#141518'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }, [1, 1]),
    lino: tex(256, 256, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 128; i++) { g.fillStyle = `rgba(120,118,112,${R() * .1})`; g.fillRect(i * 2, 0, 1, h); g.fillRect(0, i * 2, w, 1); } nubes0(g, w, h, 26, .07); }, [2.2, 2.2]),
    persiana: tex(64, 128, (g, w, h) => { for (let i = 0; i < 4; i++) { const q = g.createLinearGradient(0, i * 32, 0, i * 32 + 32); q.addColorStop(0, '#5d5f5c'); q.addColorStop(.35, '#b4b6b0'); q.addColorStop(.85, '#8b8d88'); q.addColorStop(1, '#2c2d2c'); g.fillStyle = q; g.fillRect(0, i * 32, w, 32); } }, [2, 4.5]),
    // vaho en los cristales: más cargado abajo y en las esquinas, con gotas que han corrido
    vaho: tex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(.5, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,.86)'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 50, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(255,255,255,${R() * .2})`); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { let x = R() * w, y = R() * h * .7; const l = 20 + R() * 130; g.strokeStyle = `rgba(0,0,0,${.3 + R() * .5})`; g.lineWidth = 1 + R() * 2.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R() * 4 - 2; y += l / 6; g.lineTo(x, y); } g.stroke(); } g.globalCompositeOperation = 'source-over'; }),
    gotas: tex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const x = R() * w, y = R() * h, r = .8 + R() * R() * 4; g.fillStyle = `rgba(255,255,255,${.25 + R() * .4})`; g.beginPath(); g.ellipse(x, y, r, r * 1.3, 0, 0, 7); g.fill(); } for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(R() * w, R() * h * .6, 1.6, 40 + R() * 110); } }, [1, 2]),
    lomo: tex(256, 64, (g) => { g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, 256, 64); }),
    libro: tex(180, 256, (g) => { g.fillStyle = '#14181d'; g.fillRect(0, 0, 180, 256); g.fillStyle = '#8d1518'; g.fillRect(0, 170, 180, 86); g.fillStyle = '#e8e2d2'; g.textAlign = 'center'; g.font = '600 25px Georgia'; g.fillText('EL PASTOR', 90, 60); g.fillText('DE TREVEJO', 90, 90); g.font = '14px Georgia'; g.fillText('Miguel Buenaventura', 90, 215); g.beginPath(); g.moveTo(60, 170); g.lineTo(90, 110); g.lineTo(120, 170); g.fill(); }),
    foto: tex(256, 192, (g) => { const s = g.createLinearGradient(0, 0, 0, 192); s.addColorStop(0, '#b9a57c'); s.addColorStop(1, '#6b5533'); g.fillStyle = s; g.fillRect(0, 0, 256, 192); [[70, '#2e2820'], [128, '#3a3024'], [188, '#2c3a2a']].forEach(([x, c], i) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, 170, 30, 62, 0, 0, 7); g.fill(); g.fillStyle = '#c69f77'; g.beginPath(); g.arc(x, 92, 15, 0, 7); g.fill(); if (i === 2) { g.fillStyle = '#14160f'; g.fillRect(x - 19, 76, 38, 8); g.fillRect(x - 13, 66, 26, 11); } }); }),
    monte: oleo(5, ['#33506b', '#c98f5c', '#e9c48c'], ['#6c7f8f', '#4d6470', '#32464a', '#1d2c28'], 0), rio: oleo(23, ['#5c7684', '#a9b3a6', '#dcd3b4'], ['#7f8f92', '#55706a', '#37503f', '#20301f'], 1), encinas: oleo(41, ['#3b4a63', '#a8685a', '#e8a868'], ['#7a6a74', '#574e58', '#3d3b38', '#22241c'], 2),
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
  const FIS = { marmol: [.34, 0, 'yeso', .5], yeso: [.92, 0, 'yeso', 1.1], encalado: [.94, 0, 'yeso', 2.2], madera: [.68, 0, 'madera', .9], tarima: [.56, 0, 'tarima', 1.6], gres: [.26, 0, 'gres', 1.6], azulejo: [.16, 0, 'azulejo', 1], listones: [.6, 0, 'listones', 2], viga: [.75, 0, 'madera', 2],
    cortina: [1, 0], blanco: [.55, 0], negro: [.68, 0], roble: [.66, 0, 'madera', .7], puertaE: [.68, 0, 'madera', 1], hierro: [.42, .5], metal: [.34, .55], sofa: [.95, 0, 'trama', .8], cojin: [.95, 0, 'trama', .8], manta: [1, 0, 'trama', .9], alfombra: [1, 0, 'trama', 1.2], mesa: [.62, 0, 'madera', .7], mesab: [.62, 0], teja: [.5, 0, 'yeso', 2], tierra: [.86, 0, 'tierra', 2], camino: [.6, 0, 'tierra', 2.5], piedra: [.5, 0, 'yeso', 3],
    tronco: [.85, 0, 'madera', 4], olivo: [.6, 0, 'tierra', 4], vidrio: [.06, 0], nevera: [.3, 0], pantalla: [.12, 0], tele: [.12, 0], agua: [.05, 0], lona: [.62, 0, 'yeso', .6], bota: [.55, 0], mano: [.85, 0], hormigon: [.7, 0, 'yeso', 1.4], gresA: [.3, 0, 'gres', 1.4], ajedrez: [1, 0, 'listones', 2.5], goma: [.8, 0], sabana: [1, 0, 'trama', .9], colcha: [1, 0, 'trama', 1], telaR: [1, 0, 'trama', .6], cromo: [.18, .8], laton: [.3, .7], persiana: [.6, 0], ladrillo: [.9, 0, 'yeso', 2], carton: [.95, 0], hoja: [.7, 0], hierba: [1, 0, 'tierra', 2], empedrado: [.45, 0, 'yeso', 2], sangre: [.12, 0], agua2: [.03, 0], chapa: [.25, .3], chapaC: [.3, .25], loza: [.14, 0], cemento: [.94, 0, 'yeso', 2.2], espuma: [1, 0], tolex: [.8, 0], rejilla: [.95, 0, 'trama', 1], caucho: [.9, 0], lino: [1, 0, 'trama', .35], esmerilado: [.55, 0], cara: [1, 0], visillo: [1, 0], paves: [.15, 0] };
  let pbr = true; try { pbr = JSON.parse(localStorage.getItem('pastor-trevejo-1')).aj.cal !== 'baja'; } catch (e) { /* sin partida */ }
  const fabrica = (n, o, K = THREE.MeshLambertMaterial) => { if (!pbr || K === THREE.MeshBasicMaterial) return new K(o); const p = FIS[n] || [.75, 0], q = Object.assign({}, o); delete q.specular; delete q.shininess; q.roughness = p[0]; q.metalness = p[1]; if (p[2]) { q.bumpMap = Rl[p[2]]; q.bumpScale = p[3]; } return new THREE.MeshStandardMaterial(q); };
  const M = {}; const mat = (n, o, K) => (M[n] = Fotos.viste(n, fabrica(n, o, K)));
  mat('yeso', { map: T.yeso }); mat('madera', { map: T.madera }); mat('tarima', { map: T.tarima }); mat('gres', { map: T.gres });
  mat('azulejo', { map: T.azulejo }); mat('listones', { map: T.listones }); mat('viga', { color: 0x5a3a20, map: T.veta });
  mat('cortina', { map: T.cortina, side: 2 }); mat('blanco', { color: 0xe2e5e4, map: T.lacado }); mat('negro', { color: 0x1a1c21, map: T.cuero }); mat('metal', { color: 0x8c949a });
  mat('sofa', { color: 0xe2cdb7, map: T.tela }); mat('cojin', { color: 0xb2d8e2, map: T.tela }); mat('manta', { color: 0x5c7096, map: T.lana }); mat('mesa', { color: 0x6e4c36, map: T.veta }); mat('mesab', { color: 0xe4d8ca, map: T.veta }); mat('lataN', { color: 0xc8571c }); mat('lataV', { color: 0x2f6b3c });
  mat('alfombra', { color: 0xb8a8a4, map: T.kilim }); mat('teja', { color: 0x94523a, map: T.roca }); mat('encalado', { color: 0xe6e9ea, map: T.cemento }); mat('papel', { color: 0xe6e1d4 });
  mat('tierra', { color: 0x3a3226 }); mat('camino', { color: 0x61523e }); mat('tronco', { color: 0x6b5542, map: T.corteza }); mat('olivo', { color: 0x4f5f43 }); mat('piedra', { color: 0x8c877c, map: T.roca });
  mat('figura', { color: 0x14171b }); mat('sangre', { color: 0x4a0d10 }); mat('lana', { color: 0xb5aa95 }); mat('cuerno', { color: 0x4a3a28 });
  mat('visillo', { color: 0x9fb8cc, transparent: true, opacity: .5, side: 2, emissive: 0x12325c, emissiveIntensity: .5, depthWrite: false }); mat('vaho', { color: 0x4d5f70, map: T.vaho, transparent: true, opacity: .8, side: 2, depthWrite: false }, THREE.MeshBasicMaterial);
  // las cortinas se mecen: poco con todo cerrado, más si entra aire
  const uT = { value: 0 }, uAire = { value: .35 }; const cortinea = m => { m.onBeforeCompile = s => { s.uniforms.vt = uT; s.uniforms.va = uAire; s.vertexShader = 'uniform float vt, va;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { float b = max(0., .76 - uv.y) * 1.3; b *= b; transformed += objectNormal * b * va * (.055 * sin(vt * 1.3 + uv.x * 5.) + .05 * sin(vt * .53 + uv.x * 1.7) + .02 * sin(vt * 3.1 + uv.x * 11.)); transformed += vec3(0., 0., 1.) * 0.; }`); }; }; cortinea(M.visillo); cortinea(M.cortina);
  T.paves.wrapS = T.paves.wrapT = THREE.RepeatWrapping; T.paves.repeat.set(3.5, 5); mat('marmol', { color: 0xe4e6e3, map: T.lacado }); mat('paves', { map: T.paves, emissiveMap: T.paves, emissive: 0x4f9be0, emissiveIntensity: .035 }); if ('roughness' in M.paves) { M.paves.roughness = 1; M.paves.envMapIntensity = .15; }
  mat('vidrio', { color: 0x6fae90, transparent: true, opacity: .45, shininess: 90 }, THREE.MeshPhongMaterial);
  mat('nevera', { color: 0xdfe8ea, emissive: 0xbfe6ea, emissiveIntensity: 0 });
  mat('bomb', { color: 0xfff0d0, emissive: 0xffc27a, emissiveIntensity: 1 });

  mat('hormigon', { map: T.hormigon }); mat('gresA', { map: T.gres, color: 0xb9ab9a }); mat('esmerilado', { color: 0x46555b, map: T.lacado, transparent: true, opacity: .9, side: 2 }); mat('persiana', { color: 0x9a9c96, map: T.persiana }); mat('loza', { color: 0xeceeec }); mat('cemento', { map: T.cemento }); mat('espuma', { map: T.espuma }); mat('tolex', { map: T.tolex }); mat('rejilla', { map: T.rejilla }); mat('caucho', { map: T.caucho }); mat('lino', { map: T.lino }); mat('mesaC', { color: 0xb98d62, map: T.veta }); mat('piloto1', { color: 0x1a0a04, emissive: 0xff8a3a, emissiveIntensity: .55 }); mat('mimbre', { color: 0xc8a56a, map: T.rejilla, side: 2 }); mat('telaR', { map: T.cuadros, side: 2 }); cortinea(M.telaR);
  mat('fruta', { color: 0xb5651d }); mat('brasa', { color: 0x120603, emissive: 0xff5a1c, emissiveIntensity: .5, emissiveMap: T.brasa }); mat('ajedrez', { map: T.ajedrez }); mat('goma', { color: 0x191b1d }); mat('carton', { color: 0x8a6a45, map: T.carton }); mat('sabana', { color: 0xd6d3ca, map: T.tela }); mat('rojo', { color: 0x8c1f1c }); mat('verde', { color: 0x3d5a40 }); mat('laton', { color: 0xa8894a }); mat('macetas', { color: 0xa85c3a, map: T.roca }); mat('cromo', { color: 0xb8bec2 }); mat('colcha', { map: T.colcha }); mat('ladrillo', { map: T.ladrillo });

  // ---------- ayudas de construcción ----------
  // Todo cuelga de cuatro grupos: planta baja, planta alta, escalera y exterior.
  const pisos = { b: new THREE.Group(), a: new THREE.Group(), e: new THREE.Group(), x: new THREE.Group() }; for (const k in pisos) scene.add(pisos[k]);
  let Z = pisos.b, OX = 0, OZ = 0;
  // construye dentro de un grupo y, si hace falta, desplazado
  const en = (z, f, ox = 0, oz = 0) => { const a = [Z, OX, OZ]; Z = pisos[z] || Z; OX = ox; OZ = oz; f(); [Z, OX, OZ] = a; };
  const din = o => { o.userData.din = true; return o; }; // se mueve o cambia: no se funde con el resto
  const cuelga = (o, p) => { if (o.isMesh) Fotos.pisa(o); if (p) p.add(o); else { o.position.x += OX; o.position.z += OZ; Z.add(o); } return o; };
  const uvBox = (g, w, h, d, no) => { if (no) return g; const u = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const k = s[i >> 2]; u.setXY(i, u.getX(i) * k[0], u.getY(i) * k[1]); } return g; };
  const col = (x0, x1, y0, y1, z0, z1) => { const c = { x0: x0 + OX, x1: x1 + OX, y0, y1, z0: z0 + OZ, z1: z1 + OZ, on: true }; cols.push(c); return c; };
  // paredes y suelos: la textura sigue de un trozo a otro, sin costura
  const CORRIDOS = new Set(['yeso', 'azulejo', 'gres', 'gresA', 'tarima', 'encalado', 'hormigon', 'cemento'].map(k => M[k]).filter(Boolean));
  const box = (x0, x1, y0, y1, z0, z1, m, { c = true, uv = true, sh = true, p } = {}) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0; let g = new THREE.BoxGeometry(w, h, d); if (uv) { uvBox(g, w, h, d); if (CORRIDOS.has(m)) { const u = g.attributes.uv, s = [[-z1, y0], [z0, y0], [x0, -z1], [x0, z0], [x0, y0], [-x1, y0]]; for (let i = 0; i < 24; i++) u.setXY(i, u.getX(i) + s[i >> 2][0], u.getY(i) + s[i >> 2][1]); } }
    const o = new THREE.Mesh(g, m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = sh; cuelga(o, p); if (c) col(x0, x1, y0, y1, z0, z1); return o;
  };
  const dec = (x0, x1, y0, y1, z0, z1, m, p) => box(x0, x1, y0, y1, z0, z1, m, { c: false, p });
  const cil = (x, y, z, r0, r1, h, m, p, n = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return cuelga(o, p); };
  const bola = (x, y, z, r, m, p, e = [1, 1, 1]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); o.scale.set(...e); o.castShadow = o.receiveShadow = true; return cuelga(o, p); };
  const grupo = (x, y, z, ry = 0, p) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return cuelga(g, p); };
  const pl = (w, h, m, x, y, z, ry = 0, rx = 0, p) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.receiveShadow = true; return cuelga(o, p); };
  // cojín, colchón o cualquier cosa mullida: caja de cantos redondos e hinchada por el centro
  const blando = (x0, x1, y0, y1, z0, z1, m, { r = .06, hin = .03, p, seg = 9, c = false } = {}) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = uvBox(new THREE.BoxGeometry(w, h, d, seg, Math.max(3, seg - 3), seg), w, h, d, (seg + 1)), q = g.attributes.position, u = g.attributes.uv, n0 = g.attributes.normal; r = Math.min(r, w / 2.02, h / 2.02, d / 2.02); const a = new THREE.Vector3(), b = new THREE.Vector3(), nn = new Map();
    for (let i = 0; i < q.count; i++) { a.fromBufferAttribute(q, i); const kx = Math.abs(n0.getX(i)) > .5 ? h * 0 + d : w, ky = Math.abs(n0.getY(i)) > .5 ? d : h; u.setXY(i, u.getX(i) * kx, u.getY(i) * ky); const s = (v, l) => { const t = v / l; return Math.sign(t) * (1 - Math.pow(Math.max(0, 1 - Math.abs(t)), 1.6)) * l; }; a.set(s(a.x, w / 2), s(a.y, h / 2), s(a.z, d / 2)); b.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, a.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, a.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, a.z))); const v = a.clone().sub(b); if (v.lengthSq() > 1e-9) v.normalize(); a.copy(b).addScaledVector(v, r); const X = 1 - (2 * a.x / w) ** 2, Y = 1 - (2 * a.y / h) ** 2, Z = 1 - (2 * a.z / d) ** 2; a.x += Math.sign(a.x) * hin * Math.max(0, Y * Z) * Math.abs(2 * a.x / w) * .6; a.z += Math.sign(a.z) * hin * Math.max(0, X * Y) * Math.abs(2 * a.z / d) * .6; a.y += Math.sign(a.y) * hin * Math.max(0, X * Z) * Math.abs(2 * a.y / h); q.setXYZ(i, a.x, a.y, a.z); }
    g.computeVertexNormals(); const cl = i => Math.round(q.getX(i) * 2e3) + ',' + Math.round(q.getY(i) * 2e3) + ',' + Math.round(q.getZ(i) * 2e3); for (let i = 0; i < q.count; i++) { const k = cl(i); if (!nn.has(k)) nn.set(k, new THREE.Vector3()); nn.get(k).add(b.fromBufferAttribute(n0, i)); } for (let i = 0; i < q.count; i++) { b.copy(nn.get(cl(i))).normalize(); n0.setXYZ(i, b.x, b.y, b.z); }
    const o = new THREE.Mesh(g, m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; cuelga(o, p); if (c) col(x0, x1, y0, y1, z0, z1); return o; };
  // cuenco ovalado con su borde: bañera, lavabos. a, b: medio largo y medio ancho; n: cuánto se acerca a un rectángulo
  const cuenco = (x, y, z, a, b, h, m, { g = .06, n = 5, fondo = .1, pie = .9, p } = {}) => { const an = [[a * pie, b * pie, 0], [a * .97, b * .97, h * .45], [a - .012, b - .012, h - .04], [a, b, h - .025], [a, b, h - .008], [a - .012, b - .012, h], [a - g + .012, b - g + .012, h], [a - g, b - g, h - .014], [a - g - .02, b - g - .02, h * .6], [a - g - .07, b - g - .05, fondo + .05], [a - g - .14, b - g - .1, fondo], [.01, .01, fondo - .006]], K = 44, P = [], U = [], I = []; an.forEach(([A, B, Y], i) => { for (let k = 0; k <= K; k++) { const t = k / K * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); P.push(Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * A, Y, Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * B); U.push(k / K, i / 11); if (i && k < K) { const q = i * (K + 1) + k; I.push(q - K - 1, q, q - K, q - K, q, q + 1); } } }); const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G2.setIndex(I); G2.computeVertexNormals(); const o = new THREE.Mesh(G2, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return cuelga(o, p); };
  // une las piezas quietas de un grupo que se mueve entero, una malla por material
  const unir = g => { g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), cu = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), w = new THREE.Matrix4(); const ve = o => { if (o !== g && (o.userData.din || !o.visible)) return; if (o.isMesh && !o.material.transparent && o.geometry.index) { if (!cu.has(o.material)) cu.set(o.material, []); cu.get(o.material).push(o); Fotos.pisa(o); } o.children.forEach(ve); }; ve(g); cu.forEach((l, m) => { if (l.length < 2) return; const P = [], N = [], Q = [], I = []; l.forEach(o => { const q = o.geometry, b = P.length / 3; w.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(w); for (let i = 0; i < q.attributes.position.count; i++) { v.fromBufferAttribute(q.attributes.position, i).applyMatrix4(w); P.push(v.x, v.y, v.z); v.fromBufferAttribute(q.attributes.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); Q.push(q.attributes.uv ? q.attributes.uv.getX(i) : 0, q.attributes.uv ? q.attributes.uv.getY(i) : 0); } for (let i = 0; i < q.index.count; i++) I.push(q.index.getX(i) + b); }); l.forEach(o => { if (!o.children.length) o.removeFromParent(); else { o.geometry = new THREE.BufferGeometry(); o.geometry.setIndex([]); o.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); } }); const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G2.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); G2.setIndex(I); const o = new THREE.Mesh(G2, m); o.castShadow = o.receiveShadow = true; g.add(o); }); return g; };
  // barra entre dos puntos
  const barra = (a, b, r, m, p, n = 8) => { const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), n), m); o.position.copy(u).add(v).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = o.receiveShadow = true; return cuelga(o, p); };
  // pared con huecos: eje 'x' (z fijo) o 'z' (x fijo). hueco = [a, b, abajo, arriba]
  const G = .1;
  // los trozos de encima y debajo de un hueco van sin cantos y medio milímetro por delante: así no asoma una raya en la unión
  const sinCanto = (o, eje) => { const g = o.geometry, x = [...g.index.array]; g.setIndex(eje === 'x' ? x.slice(12) : x.slice(0, 24)); return o; };
  const trozos = (a, b, y0, y1, huecos, p) => { const q = (u0, u1, v0, v1, d = 0) => { if (u1 - u0 > .005 && v1 - v0 > .005) p(u0 - (d ? .002 : 0), u1 + (d ? .002 : 0), v0, v1, d); }; let u = a; [...huecos].filter(h => h[1] > a && h[0] < b).sort((p, q) => p[0] - q[0]).forEach(h => { q(u, h[0], y0, y1); q(h[0], h[1], y0, h[2], 1); q(h[0], h[1], h[3], y1, 1); u = h[1]; }); q(u, b, y0, y1); };
  const pared = (eje, k, a, b, y0, y1, huecos = [], m = M.yeso) => trozos(a, b, y0, y1, huecos, (u0, u1, v0, v1, d) => { const e = G / 2 + d * .0005, o = eje === 'x' ? box(u0, u1, v0, v1, k - e, k + e, m) : box(k - e, k + e, v0, v1, u0, u1, m); if (d) sinCanto(o, eje); });
  // chapa fina sobre una cara de la pared: azulejo por dentro, cal por fuera
  const forro = (eje, k, lado, a, b, y0, y1, huecos, m, g = .014) => { const c = k + lado * (G / 2 + g / 2); trozos(a, b, y0, y1, huecos, (u0, u1, v0, v1, d) => { const e = g / 2 + d * .0005, o = eje === 'x' ? dec(u0, u1, v0, v1, c - e, c + e, m) : dec(c - e, c + e, v0, v1, u0, u1, m); if (d) sinCanto(o, eje); }); };
  const tela = (w, h, m, ondas, amp, p) => { const g = new THREE.PlaneGeometry(w, h, 40, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin((q.getX(i) / w + .5) * Math.PI * 2 * ondas) * amp); g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h / 3); const o = new THREE.Mesh(g, m); (p || Z).add(o); return o; };
  const cristales = [], espejos = [];
  const cuadro = (x, y, z, ry, w, h, t) => { const g = grupo(x, y, z, ry); dec(-w / 2 - .03, w / 2 + .03, -h / 2 - .03, h / 2 + .03, -.012, .008, M.negro, g); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); p.position.z = .01; g.add(p); cristales.push([g, w, h]); return g; };

  // ---------- el plano de la casa ----------
  // Medidas en metros, sacadas del plano dibujado: x a la derecha, z hacia abajo.
  const X0 = 0, X1 = 11, Z0 = -3.75, Z1 = 17, TE = 5.5;
  const V1 = [P1 + .9, P1 + 2.1], PU = [0, 2.05], PA = [P1, P1 + 2.05];
  const HU = { // huecos de cada pared
    b0: [[6, 7, ...PU], [9.6, 11, 1.25, 2.1], [12.85, 15.85, 0, 2.3]], b11: [[-2.2, -.25, .9, 2.2], [.35, 1.25, ...PU], [4.5, 6.1, 1.1, 2.2]], bn: [[2.3, 3.9, .95, 2.2], [6.7, 8.4, .95, 2.2]],
    a0: [[-2.6, -1.4, ...V1], [-.2, 1, ...V1], [3.2, 4.4, ...V1], [6.6, 7.6, ...V1], [8.8, 9.8, ...V1], [14.4, 15.7, ...V1]], a11: [[-2.9, -1.7, ...V1], [-.4, .8, ...V1], [3, 4.2, ...V1], [5.1, 6.3, ...V1]], as: [[7.4, 8.6, ...V1]], a9: [[11.9, 13.2, ...V1], [13.7, 14.7, ...PA], [15.1, 16.4, ...V1]], pav: [[8.55, 10.45, 2.4, 5.1]],
  };
  en('b', () => {
    pared('z', 0, Z0, Z1, 0, H, HU.b0); pared('z', 11, Z0, 7.5, 0, H, HU.b11); pared('z', 11, 11.5, Z1, 0, H); pared('x', Z0, 0, 11, 0, H, HU.bn); pared('x', Z1, 0, 11, 0, H);
    pared('x', 2, 0, 11, 0, H, [[4.7, 6.2, 0, 2.15]]); pared('z', 4, 2, 11.5, 0, H, [[5.8, 7.2, 0, 2.2], [8.7, 9.6, ...PU]]); pared('z', 7, 2, 11.5, 0, H, [[5.2, 6.05, ...PU], [7.6, 9.4, 0, 2.3]]);
    pared('x', 5, 0, 4, 0, H, [[1.15, 2.05, ...PU]]); pared('x', 8, 0, 4, 0, H); pared('x', 11.5, 0, 7, 0, H, [[5.15, 6.05, ...PU]]); pared('z', 8.6, 13.6, Z1, 0, H, [[14.6, 15.4, ...PU]]); pared('x', 13.6, 8.6, 11, 0, H);
    // azulejo de cocina y baño
    const az = (...a) => forro(...a, M.azulejo); az('z', 7, 1, 2, 7.5, 0, H, [[5.2, 6.05, ...PU]]); az('z', 11, -1, 2, 7.5, 0, H, HU.b11); az('x', 2, 1, 7, 11, 0, H, []); az('x', 7.5, -1, 7, 11, 0, H, []);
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
  const viga0 = (...a) => { dec(...a, M.viga).castShadow = false; }; // tan pegadas a la pared, su sombra salía en dientes de sierra
  const suelo = (x0, x1, z0, z1, y, m) => dec(x0, x1, y - .1, y, z0, z1, m);
  en('b', () => { suelo(0, 11, Z0, 2, 0, M.tarima); suelo(4, 7, 2, 11.5, 0, M.gres); suelo(0, 4, 2, 11.5, 0, M.gres); suelo(7, 11, 2, 7.5, 0, M.gres); suelo(7, 11, 7.5, 11.5, 0, M.gres); suelo(0, 11, 11.5, Z1, 0, M.hormigon);
    [[0, 11, Z0, 7.5], [0, 7, 7.5, 11.5], [0, 11, 11.5, Z1]].forEach(([a, b, c, d]) => { dec(a, b, H, P1 - .1, c, d, M.yeso); const s = col(a, b, H, P1 - .02, c, d); s.losa = true; });
    for (let x = .7; x < 11; x += 1.25) viga0(x, x + .13, H - .14, H, Z0, 2); for (let x = 1; x < 11; x += 1.6) viga0(x, x + .14, H - .16, H, 11.55, Z1); });
  en('a', () => { suelo(0, 7, Z0, Z1, P1, M.tarima); suelo(7, 11, Z0, 7.5, P1, M.tarima); suelo(7, 9, 11.5, Z1, P1, M.tarima); dec(4.55, 6.95, P1, P1 + .012, 15.05, 16.95, M.gresA); dec(0, 11, TE, TE + .12, Z0, 7.5, M.listones); dec(0, 7, TE, TE + .12, 7.5, 11.5, M.listones); dec(0, 9, TE, TE + .12, 11.5, Z1, M.listones); const s = col(0, 9, TE, TE + .2, Z0, Z1); s.losa = true;
    for (let z = -3.2; z < 14.9; z += 1.05) viga0(4.55, 6.95, TE - .16, TE, z, z + .12); for (const [a, b, c, d] of [[0, 4.45, -3.3, 1.9], [7.05, 11, -3.3, 7.4], [0, 4.45, 2.6, 5.7], [0, 4.45, 6.4, 10.7], [0, 4.45, 11.3, 16.9]]) for (let z = c; z < d; z += 1.25) viga0(a, b, TE - .15, TE, z, z + .12); });
  en('x', () => suelo(9, 11.05, 11.5, Z1 + .05, P1, M.gresA));
  // zócalos: siguen cada pared y saltan las puertas
  { const zo = (eje, k, lado, a, b, y, h) => forro(eje, k, lado, a, b, y, y + .08, h.map(q => [q[0] - .07, q[1] + .07, y, y + .08]), M.madera, .016);
    en('b', () => { zo('z', 0, 1, Z0, 2, 0, []); zo('z', 11, -1, Z0, 2, 0, [[.35, 1.25]]); zo('x', Z0, 1, 0, 11, 0, []); zo('x', 2, -1, 0, 11, 0, [[4.7, 6.2]]); zo('z', 4, 1, 2, 11.5, 0, [[5.8, 7.2], [8.7, 9.6]]); zo('z', 7, -1, 2, 11.5, 0, [[5.2, 6.05], [7.6, 9.4]]); zo('x', 11.5, -1, 4, 7, 0, [[5.15, 6.05]]); zo('x', 5, 1, 0, 4, 0, [[1.15, 2.05]]); zo('x', 8, -1, 0, 4, 0, []); });
    en('a', () => { zo('z', 4.5, 1, Z0, 15, P1, [[-1, -.1], [3.4, 4.3], [8, 8.9], [13.5, 14.4]]); zo('z', 7, -1, Z0, 15, P1, [[-1, -.1], [4.2, 5.1], [9.6, 11.3], [12, 12.9]]); zo('x', Z0, 1, 0, 11, P1, []); zo('z', 0, 1, Z0, Z1, P1, []); zo('z', 4.5, -1, Z0, Z1, P1, [[-1, -.1], [3.4, 4.3], [8, 8.9], [13.5, 14.4], [15.4, 16.3]]); zo('x', 15, -1, 4.5, 7, P1, []); zo('x', 13, 1, 0, 4.5, P1, [[1.4, 3.1]]); zo('x', 17, -1, 0, 4.5, P1, []); }); }

  // ---------- ventanas ----------
  // cristal con marco; las cortinas y persianas dependen del cuarto
  const ventanas = [];
  const ventana = (z, eje, k, lado, [a, b, y0, y1], { vis = .5, pers = 0, cor, cristal = true } = {}) => en(z, () => { // lado: hacia fuera
    const w = b - a, h = y1 - y0, g = eje === 'x' ? grupo((a + b) / 2, y0, k, lado > 0 ? Math.PI : 0) : grupo(k, y0, (a + b) / 2, lado > 0 ? -Math.PI / 2 : Math.PI / 2), B = M.blanco; // +z local mira al cuarto
    [[-w / 2, -w / 2 + .05, 0, h], [w / 2 - .05, w / 2, 0, h], [-w / 2, w / 2, 0, .05], [-w / 2, w / 2, h - .05, h], [-.025, .025, 0, h]].forEach(q => dec(q[0], q[1], q[2], q[3], -.045, -.005, B, g)); dec(-w / 2 - .05, w / 2 + .05, -.035, 0, -.02, .12, B, g); dec(-w / 2 - .04, w / 2 + .04, -.05, -.01, -.13, -.05, M.piedra, g);
    if (cristal) { const v = pl(w - .08, h - .08, M.vaho, 0, h / 2, -.032, 0, 0, g); v.castShadow = v.receiveShadow = false; }
    if (cristal) espejos.push({ padre: g, x: 0, y: h / 2, z: -.028, w: w - .1, h: h - .1, fu: .07, doble: true, id: 'cristal' });
    if (pers) { for (let y = h; y > h * (1 - pers); y -= .055) dec(-w / 2, w / 2, y - .052, y, -.088, -.075, M.persiana, g); if (pers > .9) col(...(eje === 'x' ? [a, b, y0, y1, k - .05, k + .05] : [k - .05, k + .05, y0, y1, a, b])); }
    if (vis) [-1, 1].forEach(s => { const t = tela(w * vis, h + .25, M.visillo, 7, .03, g); t.position.set(s * (w / 2 - w * vis / 2 + .06), h / 2 - .06, .12); t.receiveShadow = false; });
    if (cor) [-1, 1].forEach(s => { const t = tela(cor.w || .5, cor.h || 2.25, cor.m || M.cortina, 6, .045, g); t.position.set(s * (w / 2 + .18), (cor.y || 1.22) - (y0 >= P1 ? y0 - P1 : y0), .15); t.castShadow = true; t.receiveShadow = false; });
    if (vis || cor) { const y = (cor ? 2.4 : h + .1 + (y0 >= P1 ? y0 - P1 : y0)) - (y0 >= P1 ? y0 - P1 : y0); const c = barra([-w / 2 - .4, y, .13], [w / 2 + .4, y, .13], .013, M.negro, g); void c; }
    ventanas.push({ x: g.position.x, z: g.position.z, y: y0 + h / 2, nx: eje === 'x' ? 0 : -lado, nz: eje === 'x' ? -lado : 0, a: y0 >= P1 });
  });
  HU.bn.forEach(h => ventana('b', 'x', Z0, -1, h, { vis: .3, cor: {} })); ventana('b', 'z', 11, 1, HU.b11[0], { vis: .3, cor: {} }); ventana('b', 'z', 11, 1, HU.b11[2], { vis: .42 }); ventana('b', 'z', 0, -1, HU.b0[1], { vis: .5 });
  HU.a0.forEach((h, i) => { if (i !== 5) ventana('a', 'z', 0, -1, h, { vis: [.4, .4, .4, .4, .4][i], pers: i === 2 ? .45 : 0, cor: i === 3 || i === 4 ? { m: M.telaR, w: .32, h: 1.6, y: 1.5 } : 0 }); });
  HU.a11.forEach((h, i) => ventana('a', 'z', 11, 1, h, { vis: i < 2 ? .42 : 0, pers: i > 1 ? 1 : 0 })); ventana('a', 'x', Z1, 1, HU.as[0], { vis: .3 }); [0, 2].forEach(i => ventana('a', 'z', 9, 1, HU.a9[i], { vis: .25 }));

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
    // ventanal de pavés sobre el rellano, a la vista desde las dos plantas; adornos en la repisa
    pl(1.9, 2.7, M.paves, 11.02, 3.75, 9.5, -Math.PI / 2); dec(10.78, 11.02, 2.36, 2.4, 8.5, 10.5, M.marmol);
    const y = 2.4, X = 10.88; dec(X - .03, X + .03, y, y + .03, 8.66, 8.74, M.negro); cil(X, y + .07, 8.7, .02, .035, .1, M.negro); bola(X, y + .14, 8.7, .028, M.negro);
    dec(X - .05, X + .05, y, y + .04, 8.9, 9.02, M.negro); cil(X, y + .14, 8.96, .025, .045, .2, M.negro); bola(X, y + .28, 8.98, .045, M.negro); barra([X, y + .2, 8.96], [X, y + .34, 9.08], .014, M.negro); barra([X, y + .18, 8.95], [X, y + .3, 8.85], .014, M.negro); // figurilla
    cil(X, y + .12, 9.42, .13, .1, .24, M.vidrio, undefined, 24); cil(X, y + .27, 9.42, .15, .12, .06, M.vidrio, undefined, 24); // frutero de cristal
    [[9.86, .3], [10.12, .4]].forEach(([z, t]) => { cil(X, y + .015, z, .05, .055, .03, M.metal); cil(X, y + t / 2, z, .012, .018, t, M.metal); cil(X, y + t, z, .05, .02, .05, M.metal); cil(X, y + t + .08, z, .018, .018, .12, M.blanco); }); // candeleros
    [-.07, 0, .06].forEach((q, i) => { barra([X, y, 10.32], [X + q * .3, y + .32 + i * .05, 10.32 + q], .006, M.negro); bola(X + q * .3, y + .34 + i * .05, 10.32 + q, .035, M.sangre); });
    // el hueco de debajo, cerrado con obra y una trampilla de madera
    perfil([[7, 0], [9.62, 0], [9.62, 1.3], [7.3, 2.6], [7, 2.6]], 9.5, 9.54, M.yeso); { const y = .28; dec(8.0, 8.62, y, y + .95, 9.485, 9.5, M.madera); [[7.96, 8.0], [8.62, 8.66]].forEach(([a, b]) => dec(a, b, y - .04, y + .99, 9.48, 9.5, M.mesa)); dec(8.0, 8.62, y + .95, y + .99, 9.48, 9.5, M.mesa); } col(7, 9.65, 0, 1.68, 9.5, 11.5);
  });
  const colg = din(new THREE.Group()); pisos.e.add(colg); colg.position.set(10.3, TE + .1, 9.5); en('e', () => dec(7, 11, TE, TE + .12, 7.5, 11.5, M.listones)); cil(0, -.45, 0, .008, .008, .9, M.negro, colg); cil(0, -.97, 0, .05, .19, .14, M.negro, colg); mat('bombE', { color: 0xfff0d0, emissive: 0xffc27a, emissiveIntensity: 1 }); bola(0, -1.06, 0, .065, M.bombE, colg);

  // ---------- puertas ----------
  const puertas = {}; mat('puertaE', { color: 0x8a5a3a, map: T.madera }); mat('roble', { map: T.roble }); mat('hierro', { color: 0x23211f }); mat('puertaG', { color: 0x5b6468 });
  // eje de la pared, k su posición, a..b el hueco. lado: hacia dónde abre (+1 o -1). bis: bisagras en a (1) o en b (-1)
  const puerta = (id, piso, eje, k, x0, x1, lado, bis, { m = M.roble, y = 0, cristal } = {}) => en(piso, () => {
    if (eje === 'z') lado = -lado; const E = M.roble, a = (q, w) => [Math.min(q, w), Math.max(q, w)], F = eje === 'x' ? grupo(0, y, k) : grupo(k, y, 0, -Math.PI / 2), D = (...q) => dec(...q, F);
    [[x0 - .07, x0, 0, 2.12], [x1, x1 + .07, 0, 2.12], [x0, x1, 2.05, 2.12]].forEach(q => D(q[0], q[1], q[2], q[3], -.075, .075, E));
    D(x0, x0 + .02, 0, 2.05, -.073, .073, E); D(x1 - .02, x1, 0, 2.05, -.073, .073, E); D(x0 + .02, x1 - .02, 2.03, 2.05, -.073, .073, E);
    const t = a(-lado * .022, lado * .008); D(x0 + .02, x0 + .034, 0, 2.03, ...t, E); D(x1 - .034, x1 - .02, 0, 2.03, ...t, E); D(x0 + .034, x1 - .034, 2.016, 2.03, ...t, E);
    const g = din(new THREE.Group()), w = x1 - x0 - .046; g.position.set(bis > 0 ? x0 + .023 : x1 - .023, 0, lado * .05); F.add(g); const n = a(-lado * .04, 0);
    if (cristal) { const u = a(0, bis * w); dec(u[0], u[0] + .1, .008, 2.026, ...n, m, g); dec(u[1] - .1, u[1], .008, 2.026, ...n, m, g); dec(u[0] + .1, u[1] - .1, .008, .3, ...n, m, g); dec(u[0] + .1, u[1] - .1, 1.92, 2.026, ...n, m, g); dec(u[0] + .095, u[1] - .095, .295, 1.925, -lado * .02 - .005, -lado * .02 + .005, M.esmerilado, g).castShadow = false; dec(u[0] + .1, u[1] - .1, 1.0, 1.07, ...n, m, g); } else dec(...a(0, bis * w), .008, 2.026, ...n, m, g);
    [.25, 1.05, 1.8].forEach(q => cil(-bis * .001, q, lado * .006, .007, .007, .09, M.hierro, g));
    if (id === 'entrada') { const X = bis * w / 2; [-1, 1].forEach(q => { const z = -lado * .02 + q * .024; cil(X, 1.5, z, .021, .021, .01, M.laton, g, 20).rotation.x = Math.PI / 2; cil(X, 1.5, z + q * .004, .011, .011, .008, M.negro, g, 16).rotation.x = Math.PI / 2; cil(X, 1.5, z + q * .009, .0045, .0045, .003, M.piloto1, g, 10).rotation.x = Math.PI / 2; }); [[.18, .92], [1.16, 1.42], [1.58, 1.88]].forEach(([a, b]) => [-1, 1].forEach(q => { const z = -lado * .02 + q * .021; dec(Math.min(bis * .1, bis * (w - .1)), Math.max(bis * .1, bis * (w - .1)), a, b, z - .004, z + .004, m, g); })); }
    const man = new THREE.Group(); man.position.set(bis * (w - .065), 1.03, -lado * .02); g.add(man);
    [-1, 1].forEach(q => { dec(bis * (w - .065) - .02, bis * (w - .065) + .02, .93, 1.12, ...a(-lado * .02 + q * .0195, -lado * .02 + q * .025), M.hierro, g);
      const c = new THREE.CatmullRomCurve3([[0, 0, .02], [0, 0, .052], [-bis * .02, .004, .064], [-bis * .065, .008, .062], [-bis * .105, -.004, .058], [-bis * .125, -.014, .05]].map(v => new THREE.Vector3(v[0], v[1], v[2] * q))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 14, .0085, 7), M.hierro); o.castShadow = true; man.add(o); });
    const z = eje === 'z', s0 = k - (lado > 0 ? .04 : .06), s1 = k + (lado > 0 ? .06 : .04), e0 = z ? k - (lado > 0 ? .06 : .04) : 0, e1 = z ? k + (lado > 0 ? .04 : .06) : 0, m0 = (x0 + x1) / 2;
    puertas[id] = { g, man, w, bis, eje, hx: z ? k - lado * .05 : g.position.x, hz: z ? g.position.x : k + lado * .05, giro: lado * bis * 1.6, a: 0, obj: 0, ult: 0, mt: 0, c: z ? col(e0, e1, y, y + 2.05, x0, x1) : col(x0, x1, y, y + 2.05, s0, s1), x: z ? k : m0, y: y + 1.05, y0: y, z: z ? m0 : k,
      dir: v => { const u = bis * Math.cos(v), w = bis * Math.sin(v); return z ? [-w, u] : [u, w]; }, tan: v => { const u = -bis * Math.sin(v), w = bis * Math.cos(v); return z ? [-w, u] : [u, w]; } };
  });
  puerta('entrada', 'b', 'z', 0, 6, 7, 1, 1, { m: M.puertaE }); puerta('cocina', 'b', 'z', 7, 5.2, 6.05, 1, -1); puerta('bano', 'b', 'z', 4, 8.7, 9.6, -1, 1); puerta('trastero', 'b', 'x', 5, 1.15, 2.05, -1, -1); puerta('garaje', 'b', 'x', 11.5, 5.15, 6.05, 1, -1, { m: M.puertaG }); puerta('jardin', 'b', 'z', 11, .35, 1.25, 1, 1, { m: M.blanco, cristal: true }); puerta('calderas', 'b', 'z', 8.6, 14.6, 15.4, -1, 1, { m: M.puertaG });
  const A = { y: P1 }; puerta('dorm', 'a', 'z', 4.5, 13.5, 14.4, -1, 1, A); puerta('banoA', 'a', 'z', 4.5, 15.4, 16.3, 1, 1, A); puerta('sala', 'a', 'z', 7, 12, 12.9, 1, 1, A); puerta('balcon', 'a', 'z', 9, 13.7, 14.7, -1, -1, { y: P1, m: M.blanco, cristal: true }); puerta('gimnasio', 'a', 'z', 4.5, -1, -.1, -1, 1, A); puerta('estudio', 'a', 'z', 4.5, 3.4, 4.3, -1, 1, A); puerta('invitados2', 'a', 'z', 4.5, 8, 8.9, -1, 1, A); puerta('invitados1', 'a', 'z', 7, -1, -.1, 1, 1, A); puerta('trastos', 'a', 'z', 7, 4.2, 5.1, 1, 1, A);
  // correderas: a va de 0 (cerrada) a 1 (abierta)
  const corre = (id, piezas, o) => { puertas[id] = Object.assign({ corre: true, piezas, giro: 1, a: 0, obj: 0, ult: 0, y0: 0, w: 0 }, o); };
  en('b', () => {
    [[4.63, 4.7, 0, 2.22], [6.2, 6.27, 0, 2.22], [4.7, 6.2, 2.15, 2.22]].forEach(q => dec(q[0], q[1], q[2], q[3], 1.94, 2.075, M.madera)); dec(3.85, 7.05, 2.2, 2.25, 1.86, 1.93, M.hierro);
    const hoja = s => { const g = din(grupo(5.45 + s * .395, 0, 1.895)), w = .395; [[-w, -w + .1, .02, 2.2], [w - .1, w, .02, 2.2], [-w + .1, w - .1, .02, .3], [-w + .1, w - .1, 2.05, 2.2], [-w + .1, w - .1, 1.05, 1.13]].forEach(q => dec(q[0], q[1], q[2], q[3], -.02, .02, M.madera, g)); [[.675, .75], [1.59, .92]].forEach(([y, h]) => { const v = dec(-w + .09, w - .09, y - h / 2 - .01, y + h / 2 + .01, -.005, .005, M.esmerilado, g); v.castShadow = false; }); dec(-s * (w - .05) - .012, -s * (w - .05) + .012, .95, 1.2, -.04, .04, M.hierro, g); return { g, x: g.position.x, s }; };
    const hs = [hoja(-1), hoja(1)]; corre('salon', hs.map(h => a => { h.g.position.x = h.x + h.s * a * .76; }), { hojas: hs, c: col(4.7, 6.2, 0, 2.15, 1.86, 1.94), x: 5.45, y: 1.05, z: 1.92, dentro: (x, z) => x > 4.45 && x < 6.45 && Math.abs(z - 1.9) < .32 });
    // portón del garaje
    const P = [M.puertaG], pan = []; for (let i = 0; i < 4; i++) { const g = din(grupo(-.02, i * .575, 14.35)); dec(-.025, .025, .004, .571, -1.5, 1.5, P[0], g); [-.98, 0, .98].forEach(z => dec(.026, .032, .1, .47, z - .42, z + .42, P[0], g)); pan.push(g); }
    // cada lama sigue el riel: sube recta, dobla en un codo y se queda tumbada bajo el techo
    const riel = s => { const R = .3, Y = 2.12, L = R * Math.PI / 2; if (s < Y) return [-.02, s]; if (s < Y + L) { const a = (s - Y) / R; return [-.02 + R * (1 - Math.cos(a)), Y + R * Math.sin(a)]; } return [-.02 + R + s - Y - L, Y + R]; };
    corre('cochera', [a => pan.forEach((g, i) => { const s = i * .575 + a * 2.3, p = riel(s), q = riel(s + .575); g.position.set(p[0], p[1], 14.35); g.rotation.z = -Math.atan2(q[0] - p[0], q[1] - p[1]); })], { c: col(-.06, .04, 0, 2.3, 12.85, 15.85), x: 0, y: 1.1, z: 14.35, dentro: (x, z) => z > 12.6 && z < 16.1 && Math.abs(x) < .35 });
    [[12.78, 12.85, 0, 2.37], [15.85, 15.92, 0, 2.37]].forEach(q => dec(-.08, .08, q[2], q[3], q[0], q[1], M.puertaG)); dec(-.08, .08, 2.3, 2.37, 12.85, 15.85, M.puertaG);
    [[5.73, 5.8], [7.2, 7.27]].forEach(q => dec(3.92, 4.08, 0, 2.27, q[0], q[1], M.madera)); dec(3.92, 4.08, 2.2, 2.27, 5.8, 7.2, M.madera);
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
  // sofá de verdad: patas, base, asientos y respaldos hinchados, brazos redondos. Mira a +z local
  const sofa = (x, z, ry, w, n, m, o = {}) => { const g = grupo(x, o.y || 0, z, ry), d = o.d || .92, b = .17, u = (w - b * 2) / n; dec(-w / 2 + .05, w / 2 - .05, .09, .26, -d / 2 + .04, d / 2 - .05, m, g); [[-w / 2 + .1, -d / 2 + .1], [w / 2 - .1, -d / 2 + .1], [-w / 2 + .1, d / 2 - .12], [w / 2 - .1, d / 2 - .12]].forEach(([a, c]) => cil(a, .05, c, .024, .018, .1, M.mesa, g, 10)); blando(-w / 2 + .04, w / 2 - .04, .14, .84, -d / 2, -d / 2 + .2, m, { r: .08, hin: .015, p: g });
    [-1, 1].forEach(s => blando(s > 0 ? w / 2 - b : -w / 2, s > 0 ? w / 2 : -w / 2 + b, .12, .6, -d / 2 + .02, d / 2, m, { r: .075, hin: .02, p: g })); for (let i = 0; i < n; i++) { const a = -w / 2 + b + i * u; blando(a + .006, a + u - .006, .24, .45, -d / 2 + .16, d / 2 + .015, m, { r: .065, hin: .045, p: g }); const r = blando(a + .012, a + u - .012, .42, .93, -d / 2 + .13, -d / 2 + .34, m, { r: .085, hin: .055, p: g }); r.rotation.x = -.13; } return g; };
  const cojin = (x, y, z, t, m, e, p) => { const o = blando(-t, t, -t, t, -.07, .07, m, { r: .066, hin: .05, p }); o.position.set(x + (p ? 0 : OX), y, z + (p ? 0 : OZ)); o.rotation.set(...e); return o; };
  const fuegoU = { t: { value: 0 }, k: { value: 1 } };
  en('b', () => { // el sofá donde se queda dormido, entre las dos ventanas; delante la mesa baja, a la derecha el sofá pequeño y bajo la ventana el mueble de las fotos
    sofa(5.3, -3.16, 0, 2.64, 2, M.sofa); col(3.98, 6.62, 0, .6, -3.62, -2.7); col(4, 6.6, .3, .85, -3.72, -3.42); cojin(4.33, .64, -3.14, .21, M.cojin, [-.2, .7, .3]); cojin(6.14, .64, -3.2, .22, M.manta, [-.3, -.35, -.15]);
    blando(5.3, 6.15, .45, .49, -3.2, -2.66, M.manta, { r: .018, hin: .02 }); blando(5.3, 6.15, .16, .49, -2.7, -2.655, M.manta, { r: .02, hin: .008 });
    dec(3.5, 7.7, 0, .012, -2.6, -.35, M.alfombra);
    // sofá pequeño, a la derecha de la mesa y mirando a ella
    sofa(7.72, -2.2, -Math.PI / 2, 1.56, 2, M.sofa); col(7.28, 8.2, 0, .6, -3, -1.42); cojin(7.8, .63, -2.72, .19, M.cojin, [-.2, -1.9, .1]); blando(7.3, 7.95, .59, .625, -1.62, -1.38, M.manta, { r: .016, hin: .015 });
    // el mueble con las fotos, pegado a la pared bajo la ventana
    box(2.42, 3.82, .06, .8, -3.69, -3.37, M.mesa); dec(2.38, 3.86, .8, .84, -3.69, -3.34, M.mesa); [2.46, 2.92, 3.38].forEach(x => { dec(x, x + .42, .13, .75, -3.37, -3.35, M.madera); bola(x + .36, .46, -3.335, .014, M.laton); });
    const marco = (x, w, h, t, m, g = .12) => { const q = grupo(x, .84, -3.52, g); const o = new THREE.Group(); o.rotation.x = -.16; q.add(o); dec(-w / 2 - .02, w / 2 + .02, 0, h + .04, -.012, 0, m, o); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); f.position.set(0, h / 2 + .02, .002); o.add(f); };
    marco(2.6, .22, .165, T.foto, M.laton, .2); marco(2.98, .3, .22, T.monte, M.negro, .05); marco(3.7, .2, .15, T.foto, M.madera, -.25);
    cil(3.38, .92, -3.52, .05, .035, .16, M.macetas); C0.follaje.push({ x: 3.38, y: 1.1, z: -3.52, r: .13, ry: .13, n: 22, t: .12, c: 1, piso: 'b' });
    // mesa baja, larga, de madera clara
    { const g = grupo(5.3, 0, -1.65); blando(-.95, .95, .39, .45, -.34, .34, M.mesaC, { r: .025, hin: 0, p: g }); [[-.86, -.28], [.86, -.28], [-.86, .28], [.86, .28]].forEach(([a, b]) => cil(a, .2, b, .032, .022, .4, M.mesaC, g, 12)); dec(-.82, .82, .15, .17, -.26, .26, M.mesaC, g); col(4.35, 6.25, 0, .45, -1.99, -1.31); } dec(5.1, 5.42, .17, .22, -1.8, -1.5, M.sangre); dec(5.5, 5.7, .17, .2, -1.75, -1.47, M.papel); dec(5.95, 6.13, .45, .468, -1.8, -1.55, M.papel); cil(4.5, .458, -1.5, .09, .08, .014, M.loza, undefined, 22);
    [[5.5, -1.72, 0], [5.62, -1.63, 1], [5.46, -1.58, 1], [5.75, -1.78, 0]].forEach(([x, z, t]) => { cil(x, .51, z, .033, .033, .118, t ? M.lataV : M.lataN, undefined, 18); [.452, .569].forEach(y => cil(x, y, z, .029, .031, .006, M.metal, undefined, 18)); });
    { const l = cil(5.28, .484, -1.5, .033, .033, .118, M.lataV, undefined, 18); l.rotation.set(Math.PI / 2, 0, .5); const o = cil(4.2, .046, -1.2, .033, .033, .118, M.lataN, undefined, 18); o.rotation.set(Math.PI / 2, 0, -.9); }
    movil = din(grupo(4.98, .451, -1.68, .35)); dec(-.038, .038, 0, .009, -.078, .078, M.negro, movil); dec(-.034, .034, .009, .0105, -.073, .073, M.mpan, movil);
    // lámpara de pie de dos cabezas
    cil(6.92, .02, -3.4, .14, .14, .03, M.negro); cil(6.92, .88, -3.4, .012, .012, 1.7, M.negro); pantalla2 = cil(6.92, 1.76, -3.4, .19, .06, .13, M.bomb); pantalla2.castShadow = false; barra([6.92, 1.2, -3.4], [6.78, 1.48, -3.3], .008, M.negro); cil(6.77, 1.5, -3.29, .06, .03, .08, M.blanco); col(6.82, 7.02, 0, 1.7, -3.5, -3.3);
  });
  en('b', () => { // un costurero en la esquina del sofá pequeño
    box(7.45, 8, 0, .5, -3.66, -3.21, M.mesa); dec(7.52, 7.8, .5, .53, -3.55, -3.35, M.sangre); dec(7.54, 7.78, .53, .55, -3.53, -3.36, M.papel); cil(7.88, .56, -3.35, .045, .035, .1, M.blanco);
  });
  en('b', () => { // entre la corredera y la puerta de la calle: la tele, frente al sofá, y el armario de libros. La hoja de la corredera pasa por detrás
    box(6.95, 8.45, 0, .5, 1.42, 1.82, M.mesab); [7.1, 7.8].forEach(x => dec(x, x + .55, .1, .4, 1.405, 1.42, M.madera)); dec(7.12, 8.28, .56, 1.2, 1.6, 1.64, M.negro); dec(7.57, 7.83, .5, .56, 1.53, 1.68, M.negro);
    box(8.62, 10.02, 0, 2.1, 1.5, 1.82, M.mesa); dec(8.58, 10.06, 2.1, 2.15, 1.47, 1.84, M.mesa); for (let r = 0; r < 4; r++) { dec(8.68, 9.96, .12 + r * .49, .54 + r * .49, 1.48, 1.505, M.negro); dec(8.62, 10.02, .08 + r * .49, .12 + r * .49, 1.4, 1.5, M.mesa); let x = 8.71; while (x < 9.88) { const w = .025 + R() * .035, h = .2 + R() * .13; if (R() > .12) dec(x, x + w, .12 + r * .49, .12 + r * .49 + h, 1.42, 1.49, [M.sangre, M.manta, M.papel, M.olivo, M.mesa, M.metal][R() * 6 | 0]); x += w + .004; } }
    cil(.5, .17, 1.5, .19, .14, .34, M.macetas, undefined, 20); for (let i = 0; i < 5; i++) barra([.5, .3, 1.5], [.5 + Math.cos(i * 1.3) * .2, 1 + i * .12, 1.5 + Math.sin(i * 1.3) * .2], .01, M.tronco); C0.follaje.push({ x: .5, y: 1.25, z: 1.5, r: .36, ry: .5, n: 60, t: .24, c: 1, piso: 'b' }); col(.3, .7, 0, 1.4, 1.3, 1.7); // planta grande en el rincón
    // estufa de leña: caja de hierro abierta por delante, con el fuego dentro
    const e = grupo(10.4, 0, -3.15, -Math.PI / 4), B = M.hierro; dec(-.33, .33, .22, .36, -.25, .25, B, e); dec(-.33, .33, .82, .95, -.25, .25, B, e); dec(-.33, -.25, .36, .82, -.25, .25, B, e); dec(.25, .33, .36, .82, -.25, .25, B, e); dec(-.25, .25, .36, .82, -.25, -.22, B, e); dec(-.38, .38, .95, .98, -.3, .3, B, e); [[-.28, -.2], [.24, -.2], [-.28, .16], [.24, .16]].forEach(([a, b]) => dec(a, a + .04, 0, .22, b, b + .04, B, e));
    [[-.28, -.24, .34, .84], [.24, .28, .34, .84], [-.24, .24, .34, .38], [-.24, .24, .8, .84]].forEach(([a, b, c, d]) => dec(a, b, c, d, .25, .275, B, e)); cil(.27, .6, .3, .012, .012, .09, M.laton, e); cil(0, 1.6, -.05, .07, .07, 1.3, B, e); { const t = barra([0, 2.2, -.05], [0, 2.34, -.52], .07, B, e, 14); void t; } dec(-.6, .6, 0, .02, -.45, .6, M.piedra, e); col(10.05, 10.95, 0, 1.2, -3.7, -2.8);
    [[-.2, .41, .02, .2, .45, .1], [-.18, .44, -.08, .19, .41, -.02], [-.12, .5, .03, .14, .47, -.09]].forEach(([a, b, c, d, f, g]) => barra([a, b, c], [d, f, g], .042, M.tronco, e, 9));
    const fv = 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', ru = 'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }', fin = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
    const llama = new THREE.ShaderMaterial({ uniforms: fuegoU, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: fv, fragmentShader: `uniform float t, k; varying vec2 u; ${ru} void main(){ vec2 p = vec2((u.x - .5) * 2., u.y); float d = n(vec2(p.x * 3., p.y * 2.6 - t * 2.3)) * .65 + n(vec2(p.x * 7. + 9., p.y * 5. - t * 3.9)) * .35; float len = .34 + .5 * n(vec2(p.x * 2.6 + 4., t * 1.15)); float f = smoothstep(0., .5, d + .42 - p.y / len) * smoothstep(1., .55, abs(p.x) + p.y * .35) * smoothstep(0., .07, p.y); vec3 c = mix(vec3(1.5, .16, .02), vec3(2.6, 1.15, .2), smoothstep(.35, .95, f)); c = mix(c, vec3(3., 2.2, 1.), smoothstep(.92, 1., f) * smoothstep(.45, .05, p.y)); gl_FragColor = vec4(c * f * k, 1.);${fin}` });
    [.0, .07, .13].forEach((z, i) => { const o = din(new THREE.Mesh(new THREE.PlaneGeometry(.47 - i * .04, .42 - i * .07), llama)); o.position.set(i * .02 - .02, .57 - i * .03, .02 + z); o.scale.x = i & 1 ? -1 : 1; e.add(o); });
    const lecho = new THREE.ShaderMaterial({ uniforms: fuegoU, vertexShader: fv, fragmentShader: `uniform float t, k; varying vec2 u; ${ru} void main(){ float a = n(u * vec2(13., 9.)), b = n(u * vec2(30., 21.) + 5.), g = smoothstep(.35, .85, a * .7 + b * .3 + .16 * sin(t * .9 + a * 12.) + .1 * sin(t * 2.7 + b * 20.)); gl_FragColor = vec4(mix(vec3(.02, .012, .01), vec3(2.2, .42, .05), g) * (.25 + .75 * k), 1.);${fin}` });
    { const o = din(new THREE.Mesh(new THREE.PlaneGeometry(.5, .44, 1, 1), lecho)); o.rotation.x = -Math.PI / 2 + .12; o.position.set(0, .385, .02); e.add(o); }
    for (let i = 0; i < 11; i++) cil(10.62, .07 + (i / 4 | 0) * .12, -2.55 + (i % 4) * .125 + (i / 4 | 0) * .06, .058, .058, .42, M.tronco).rotation.z = Math.PI / 2; col(10.35, 10.95, 0, .4, -2.65, -2.05);
  });
  cuadro(1.9, 1.6, 1.94, Math.PI, .9, .6, T.monte); cuadro(.06, 1.65, -1.05, Math.PI / 2, .6, .42, T.rio);

  // ---------- nevera, cabeza y nota ----------
  const nev = { a: 0, obj: 0 }; mat('nevext', { color: 0xaeb6ba }); let cab, nota;
  en('b', () => {
    box(9.35, 9.4, 0, 1.95, 3.27, 3.9, M.nevext, { c: false }); box(9.99, 10.04, 0, 1.95, 3.27, 3.9, M.nevext, { c: false }); dec(9.4, 9.99, 1.9, 1.95, 3.27, 3.9, M.nevext); dec(9.4, 9.99, 0, .5, 3.27, 3.88, M.nevext); dec(9.4, 9.99, .5, 1.9, 3.27, 3.3, M.nevera); dec(9.4, 9.42, .5, 1.9, 3.3, 3.88, M.nevera); dec(9.97, 9.99, .5, 1.9, 3.3, 3.88, M.nevera); col(9.35, 10.04, 0, 1.95, 3.27, 3.9);
    [.52, .92, 1.55].forEach(y => dec(9.42, 9.97, y, y + .012, 3.3, 3.8, M.nevera));
    nev.g = din(grupo(10.04, 0, 3.92)); dec(-.69, 0, .02, 1.94, -.02, .04, M.nevext, nev.g); dec(-.66, -.64, .8, 1.4, .05, .08, M.metal, nev.g); [.6, 1, 1.4].forEach(y => dec(-.6, -.08, y, y + .09, -.13, -.02, M.nevera, nev.g)); cil(-.4, .78, -.075, .04, .04, .26, M.vidrio, nev.g); cil(-.28, .78, -.075, .036, .036, .28, M.negro, nev.g); dec(-.56, -.47, .69, .87, -.12, -.04, M.olivo, nev.g);
    cil(9.55, 1.62, 3.5, .04, .04, .12, M.sangre); cil(9.68, 1.62, 3.45, .04, .04, .1, M.papel); dec(9.5, 9.75, .54, .66, 3.4, 3.65, M.olivo);
    cab = din(grupo(9.695, .935, 3.6)); cil(0, .004, 0, .235, .215, .012, M.acero, cab, 40).scale.z = .8; { const o = new THREE.Mesh(new THREE.TorusGeometry(.232, .008, 8, 44), M.acero); o.rotation.x = Math.PI / 2; o.scale.y = .8; o.position.y = .012; o.castShadow = true; cab.add(o); } // la cabeza la pone fauna.js; la sangre, muebles.js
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
    THREE.ShaderChunk.lights_fragment_begin = s.replace(k, `{ float caja = 1.; if (pointLight.decay > 10.) { float al = step(1e6, pointLight.decay); pointLight.decay -= al * 1e6; float hx = floor(pointLight.decay / 1000.) * .1, hz = mod(pointLight.decay, 1000.) * .1; pointLight.decay = 1.8; vec3 rl = (vec4(geometryPosition - pointLight.position, 0.) * viewMatrix).xyz; float fu = max(max(abs(rl.x) - hx, abs(rl.z) - hz), max(rl.y - .6 - al * 2., -2.75 - al * 1.8 - rl.y)); caja = fu < .04 ? 1. : .3 * (1. - smoothstep(.04, 1.3, fu)); } ${k} directLight.color *= caja; }`); THREE.ShaderChunk.lights_physical_pars_fragment = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += irradiance * .42 *'); /* brillos contenidos: nada de destellos en muebles y botellas */ if (!s.includes(k)) console.error('luces: el sombreador ha cambiado'); }
  const L = {}; const mov = matchMedia('(pointer:coarse)').matches;
  L.amb = new THREE.HemisphereLight(0x3f78b4, 0x0a1220, .5); scene.add(L.amb);
  L.luna = new THREE.DirectionalLight(0x5fa8e8, .9); L.luna.position.set(-13, 13, 4); L.luna.target.position.set(5.5, 1.5, 6.6); scene.add(L.luna, L.luna.target); L.luna.castShadow = true; L.luna.shadow.mapSize.set(mov ? 1024 : 2048, mov ? 1024 : 2048); Object.assign(L.luna.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 50 }); L.luna.shadow.bias = -.0008; L.luna.shadow.normalBias = .03;
  const punto = (c, i, d, x, y, z, s) => { const p = new THREE.PointLight(c, i, d, 1.8); p.position.set(x, y, z); if (s) { p.castShadow = true; p.shadow.mapSize.set(512, 512); p.shadow.bias = -.004; p.shadow.camera.near = .05; } scene.add(p); return p; };
  L.lamp = punto(0xffa65e, 11, 12, 6.92, 1.95, -3.3, true); if (!mov) L.lamp.shadow.mapSize.set(1024, 1024); L.flexo = punto(0xffb877, 1.4, 2.6, 1.56, 1.12, -1.75); L.pas = punto(0xffb070, 0, 8, 5.5, 2.3, 6.75); L.esc = punto(0xffb070, 0, 6, 10.3, 4.4, 9.5);
  L.pav = punto(0x4f9be6, 3.2, 7.5, 10.35, 3.6, 9.5); L.pav.decay = 1e6 + 33021; L.coc = punto(0x3f8fe0, 1.1, 5, 10.3, 1.8, 5.3); L.nev = punto(0xcff4ff, 0, 5, 7.75, 1.4, 2.55, true); L.port = punto(0xcfe4f4, .5, 1.8, 1.85, 1.05, -1.15);
  L.lin = new THREE.SpotLight(0xeaf4ff, 0, 16, .62, 1, 1.15); L.lin.castShadow = true; L.lin.shadow.mapSize.set(mov ? 512 : 1024, mov ? 512 : 1024); L.lin.shadow.camera.near = .12; L.lin.shadow.bias = -.002; scene.add(L.lin, L.lin.target);
  let sucias = 2; [L.lamp, L.nev, L.luna].forEach(l => { l.shadow.autoUpdate = false; }); const sombras = n => { sucias = Math.max(sucias, n || 2); }; // 2: todas; 1: solo la del cielo
  const NOCHE = new THREE.Vector3(-13, 13, 4), rayoP = new THREE.Vector3(-14, 5, 8), azulF = new THREE.Color(0x3f78b4), tibia = new THREE.Color(0x7c7678); let enRayo = false;
  // de dónde viene el próximo relámpago: (dx, dz) es hacia dónde está. Bajo, para que las sombras salgan largas
  const rayoDe = (dx, dz, y = 6) => { const t = L.luna.target.position, d = Math.hypot(dx, dz) || 1; rayoP.set(t.x + dx / d * 18, y, t.z + dz / d * 18); };

  // momento: 'noche' (con luz), 'apagon', 'alba'
  let momento = 'noche'; const alCambiar = []; // el exterior se apunta aquí para cambiar de color
  const ambiente = m => {
    momento = m; const al = m === 'alba';
    L.amb.color.set(al ? 0xffd2b0 : 0x3f78b4); L.amb.groundColor.set(al ? 0x6b4a3a : 0x0a1220); L.luna.color.set(al ? 0xffb06a : 0x5fa8e8);
    L.pav.color.set(al ? 0xffd9b0 : 0x4f9be6); L.coc.color.set(al ? 0xffd9b0 : 0x3f8fe0); M.paves.emissive.set(al ? 0xffdcb8 : 0x4f9be0); M.visillo.emissive.set(al ? 0x7a4a28 : 0x12325c); M.visillo.color.set(al ? 0xd8c4ac : 0x9fb8cc); M.visillo.opacity = al ? .42 : .55; M.vaho.opacity = al ? .1 : .82; M.vaho.color.set(al ? 0xf2d9bc : 0x16222e);
    scene.background.set(al ? 0xf0b98c : 0x050d1a); scene.fog.color.set(al ? 0xf0b98c : 0x050d1a); scene.fog.near = al ? 30 : 6; scene.fog.far = al ? 420 : 190;
    alCambiar.forEach(f => f(m)); destello(0); sombras();
  };
  let des = 0, aire = 0, calma = 0; const ponCalma = v => { calma = v; destello(0); }; // noche despejada, sin tormenta: manda la luna
  const alAire = v => { if (Math.abs(v - aire) < .002) return; aire = L.fuera = v; destello(des); }; // 1 = a la intemperie: noche cerrada, solo luna, faroles y relámpagos
  const destello = k => { // k 0..1, relámpago
    des = k; const al = momento === 'alba'; const fu = aire; { const r = !al && k > .05; if (r !== enRayo) { enRayo = r; if (!al) L.luna.position.copy(r ? rayoP : NOCHE); sombras(1); } if (!al) L.amb.color.copy(azulF).lerp(tibia, momento === 'noche' ? .85 * (1 - fu) * (1 - Math.min(1, k * 2)) : 0); } L.amb.intensity = al ? 1.12 + .58 * fu : .86 - .64 * fu + k * 1.2 + (al ? 0 : calma * .5); L.luna.intensity = al ? 3.4 - .7 * fu : .9 - .58 * fu + k * 13 + calma * 1.7; L.pav.intensity = al ? 4 : .22 + k * 11; L.coc.intensity = (al ? 3 : .5 + k * 8) * (L.coc.userData.k ?? 1); M.paves.emissiveIntensity = al ? .8 : .035 + k * .75; M.visillo.emissiveIntensity = al ? .22 : .5 + k * 3; if (!al) M.vaho.color.setRGB(.008 + k * .16, .016 + k * .24, .028 + k * .36);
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
  const verPisos = (J, todo) => { const f = todo || sucias || !dentro(J.x, J.z, J.y) || enEscalera(J.x, J.z); if (sucias) { (sucias > 1 ? [L.lamp, L.nev, L.luna] : [L.luna]).forEach(l => { l.shadow.needsUpdate = true; }); sucias = 0; } pisos.b.visible = f || J.y < 1.45; pisos.a.visible = f || J.y >= 1.45; };

  return { ponCalma, hora: '', oleo, charcoT, rayoDe, rayoP, uT, uAire, fuegoU, follaje: C0.follaje, alAire, cristales, espejos, ventanas, fabrica, mat, T, R, tex, rel, h: { sofa, cojin, blando, cuenco, unir, dec, box, cil, bola, tex, col, en, din, grupo, pl, barra, tela, cuadro, pared, suelo }, pisos, dentro, enEscalera, verPisos, fundir, pantalla2, scene, cols, L, M, puertas, nev, cab, nota, marcoF, hoja, hoja2, venta, visD, cap1, pen, movil, pantalla, ambiente, destello, alCambiar, sombras, alto, colg, P1, H, TE, X0, X1, Z0, Z1, col, get momento() { return momento; }, get des() { return des; } };
})();
