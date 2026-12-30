// DERIVA · base: utilidades, calidad, texturas, materiales y taller de geometría.
// Todo el juego cuelga de un único objeto global, DERIVA. Cada archivo añade una pieza.
(() => {
  const D = window.DERIVA, V3 = THREE.Vector3;

  // ---------- utilidades ----------
  D.v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);
  D.col = c => new THREE.Color(c);
  D.lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  D.mez = (a, b, t) => a + (b - a) * t;
  D.suave = (a, b, x) => { const t = D.lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  D.hacia = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)); // acercamiento que no depende de los fotogramas
  D.difAng = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  // azar con semilla: cada decorado lleva la suya, así añadir una cosa no mueve las demás
  D.azar = s => { const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); r(); r.en = (a, b) => a + r() * (b - a); r.de = l => l[r() * l.length | 0]; return r; };
  const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  D.ruido = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = D.suave(0, 1, x - i), g = D.suave(0, 1, z - j); return D.mez(D.mez(h2(i, j), h2(i + 1, j), f), D.mez(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
  D.fbm = (x, z, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * D.ruido(x, z); x = x * 2.03 + 17.1; z = z * 2.03 + 9.2; a *= .5; } return s; };

  // ---------- ajustes y partida ----------
  const CLAVE = 'deriva-1';
  D.partida = { et: 0, ajustes: {}, diario: [] };
  try { Object.assign(D.partida, JSON.parse(localStorage.getItem(CLAVE)) || {}); } catch (e) { /* sin almacenamiento: se juega igual */ }
  D.guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(D.partida)); } catch (e) { /* nada */ } };
  D.tactil = matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches;
  D.prueba = /[?&]prueba/.test(location.search);
  const aj = D.ajustes = Object.assign({ calidad: D.tactil ? 'media' : 'alta', volumen: .8, sensibilidad: 1, voz: false }, D.partida.ajustes); D.partida.ajustes = aj;
  D.alta = aj.calidad === 'alta'; D.baja = aj.calidad === 'baja';
  D.segun = (a, m, b) => D.alta ? a : D.baja ? b : m;

  // ---------- valores compartidos por todos los sombreadores ----------
  D.U = {
    t: { value: 0 }, viento: { value: 1 }, humedad: { value: 0 },
    solDir: { value: D.v3(0, 1, 0) }, solVista: { value: D.v3(0, 1, 0) }, solCol: { value: D.col(0) }, contra: { value: .3 },
    nieblaSol: { value: D.col(0) }, esc: { value: 600 }, camPos: { value: D.v3() },
  };

  // Niebla propia: exponencial, por distancia real, y encendida hacia el sol (o la luna)
  const K = THREE.ShaderChunk;
  // las lumbres no queman lo que tienen pegado: la luz deja de crecer a menos de un metro y pico
  K.lights_pars_begin = K.lights_pars_begin.replace('max( pow( lightDistance, decayExponent ), 0.01 )', '( pow( lightDistance, decayExponent ) + 2.6 )');
  K.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vNie;\n#endif';
  K.fog_vertex = '#ifdef USE_FOG\n vNie = mvPosition.xyz;\n#endif';
  K.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vNie; uniform float fogDensity; uniform vec3 uNieSol, uNieDir;\n#endif';
  K.fog_fragment = `#ifdef USE_FOG
   { float nd = length(vNie); float nf = 1. - exp(-fogDensity * fogDensity * nd * nd); float ns = pow(max(dot(vNie / nd, uNieDir), 0.), 7.);
     #ifdef NIEBLA_A_NEGRO
       gl_FragColor.rgb *= 1. - nf;
     #else
       gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + uNieSol * ns, nf);
     #endif
   }
  #endif`;
  D.conNiebla = s => { s.uniforms.uNieSol = D.U.nieblaSol; s.uniforms.uNieDir = D.U.solVista; };

  D.GLSL = `
   float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
   float ru2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
   float fb2(vec2 p){ float s = 0., a = .5; for(int i=0;i<4;i++){ s += a*ru2(p); p = p*2.03 + 17.1; a *= .5; } return s; }`;

  // ---------- texturas ----------
  const esperas = []; D.espera = p => { esperas.push(p); return p; }; D.todoListo = () => Promise.all(esperas);
  const guardadas = new Map();
  D.imagen = (src, { srgb = true, rep = true, volteada = true } = {}) => {
    const k = src.slice(0, 90) + src.length + srgb + rep; if (guardadas.has(k)) return guardadas.get(k);
    const t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = volteada; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = D.segun(8, 4, 1);
    D.espera(new Promise(r => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; r(); }; i.onerror = r; i.src = src; })); guardadas.set(k, t); return t;
  };
  D.tex = n => D.imagen(D.DATOS.tex[n], { srgb: !/_n$/.test(n), rep: n !== 'hojas' && n !== 'mata' });
  D.lienzo = (w, h, pinta, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = o.lineal ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (o.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = D.segun(8, 4, 1); return t; };

  // ---------- materiales ----------
  // color medio de cada foto en luz lineal: permite pedir un tono y que la foto solo ponga el dibujo
  const MEDIA = { tablas: [.42, .339, .294], tarima: [.419, .288, .18], nogal: [.42, .269, .185], piedra: [.419, .325, .253], tierra: [.42, .284, .189], hierba: [.42, .311, .097], corteza: [.414, .356, .25], lino: [.42, .42, .42] };
  // añadidos de sombreador que se combinan por nombre
  const MOD = {
    // relieve y foto por proyección: para rocas y muros sin coordenadas
    roca: { ini: 'uniform sampler2D tRoca; uniform float eRoca, musgo; varying vec3 vRp, vRn;\n vec3 ftri(vec3 p, vec3 n){ vec3 w = pow(abs(n), vec3(5.)); w /= w.x + w.y + w.z; return texture2D(tRoca, p.zy).rgb * w.x + texture2D(tRoca, p.xz).rgb * w.y + texture2D(tRoca, p.xy).rgb * w.z; }',
      vIni: 'varying vec3 vRp, vRn;', v: '#ifdef USE_INSTANCING\n vRp = (instanceMatrix * vec4(transformed, 1.)).xyz; vRn = mat3(instanceMatrix) * objectNormal;\n#else\n vRp = (modelMatrix * vec4(transformed, 1.)).xyz; vRn = mat3(modelMatrix) * objectNormal;\n#endif',
      color: 'vec3 rn_ = normalize(vRn); vec3 rk_ = ftri(vRp * eRoca, rn_); rk_ = mix(rk_, ftri(vRp * eRoca * .23, rn_), .45); float ra_ = dot(rk_, vec3(.4, .4, .2)); diffuseColor.rgb *= rk_ / .33; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .12, .032) * (.5 + ra_ * 2.), musgo * smoothstep(.45, .85, rn_.y + ra_ - .3));',
      normal: 'normal = relieve_(normal, ra_ * .04, -vViewPosition);' },
    // hojas: dejan pasar la luz a contraluz y se mecen
    hoja: { ini: 'uniform vec3 uSolV, uSolC; uniform float uContra;', luz: 'totalEmissiveRadiance += diffuseColor.rgb * uSolC * uContra * (.35 + .65 * pow(max(dot(normalize(-vViewPosition), uSolV), 0.), 3.));' },
    mece: { vIni: 'uniform float uT, uVi;', v: ` { vec3 b_ = vec3(0.);
      #ifdef USE_INSTANCING
       b_ = instanceMatrix[3].xyz;
      #endif
      float f_ = uT * 1.3 + b_.x * .35 + b_.z * .27, a_ = position.y * .012 * uVi; transformed.xz += vec2(sin(f_) + .4 * sin(f_ * 2.7 + position.x * 2.), cos(f_ * .83) + .3 * cos(f_ * 3.1 + position.z * 2.)) * a_ * (1. + length(position.xz) * .5); }` },
    // superficie mojada por la lluvia o el agua
    moja: { ini: 'uniform float uHum;', color: 'diffuseColor.rgb *= 1. - .38 * uHum;', rug: 'roughnessFactor = mix(roughnessFactor, roughnessFactor * .42, uHum);' },
  };
  const RELIEVE = 'vec3 relieve_(vec3 n, float h, vec3 v){ vec3 sx = dFdx(v), sy = dFdy(v), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g); }';
  D.MOD = MOD;
  D.modifica = (m, mods, unif = {}, extra) => {
    const L = mods.map(n => MOD[n]); if (extra) L.push(extra);
    const j = k => L.map(x => x[k] || '').join('\n');
    m.onBeforeCompile = s => {
      D.conNiebla(s); Object.assign(s.uniforms, { uT: D.U.t, uVi: D.U.viento, uHum: D.U.humedad, uSolV: D.U.solVista, uSolC: D.U.solCol, uContra: D.U.contra }, unif);
      s.vertexShader = j('vIni') + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${j('v')}`);
      s.fragmentShader = RELIEVE + '\n' + j('ini') + '\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + j('color')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + j('rug'))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (D.baja ? '' : j('normal'))).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + j('luz'));
      // a dos caras three voltea la normal y la mitad de las hojas sale negra
      if (mods.includes('hoja')) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    };
    m.customProgramCacheKey = () => 'D' + mods.join() + (extra ? extra.id : ''); return m;
  };
  const hechos = {};
  // D.mat('nombre', { tex, color, metros, relieve, rug, metal, mods, ... }): se crea una vez y se reutiliza
  D.mat = (nombre, o = {}) => {
    if (hechos[nombre]) return hechos[nombre];
    const { tex, color = 0xffffff, metros = 1, relieve = 1, rug = .85, metal = 0, mods = [], unif, extra, alma = .35, giro = 0, metrosRoca = 2.4, musgo = 0, ...resto } = o;
    const m = new THREE.MeshStandardMaterial({ color, roughness: rug, metalness: metal, ...resto }); m.name = nombre;
    if (tex) {
      const pon = n => { const t = D.tex(n).clone(); D.todoCopia(t, n); t.repeat.set(1 / metros, 1 / metros); t.rotation = giro; return t; };
      const q = MEDIA[tex]; m.map = pon(tex + '_c'); m.color.setRGB(m.color.r / D.mez(q[0], .32, alma), m.color.g / D.mez(q[1], .32, alma), m.color.b / D.mez(q[2], .32, alma));
      if (D.DATOS.tex[tex + '_n'] && !D.baja) { m.normalMap = pon(tex + '_n'); m.normalScale.set(relieve, relieve); }
    }
    let u = unif; if (mods.includes('roca')) u = { tRoca: { value: D.tex('piedra_c') }, eRoca: { value: 1 / metrosRoca }, musgo: { value: musgo }, ...unif };
    // el relieve viene en rojo y verde (el azul es rugosidad): se reconstruye la z
    const nz = m.normalMap ? { id: 'nz', normal: '' } : null;
    D.modifica(m, mods, u, extra || nz); if (nz) { const a = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', K.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = vec3( texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0, 0. ); mapN.z = sqrt( max( .05, 1. - dot( mapN.xy, mapN.xy ) ) );') + '\n#include <fin_normal>'); a(s, r); s.fragmentShader = s.fragmentShader.replace('#include <fin_normal>', D.baja ? '' : mods.map(x => MOD[x].normal || '').join('\n') + (extra && extra.normal || '')); }; const c = m.customProgramCacheKey; m.customProgramCacheKey = () => 'nz' + c(); }
    return hechos[nombre] = m;
  };
  // las copias de una textura comparten la foto: cuando llega, se avisa a todas
  D.todoCopia = (t, n) => { const o = D.tex(n); const mira = () => { if (o.image) { t.image = o.image; t.needsUpdate = true; return true; } }; if (!mira()) D.espera(new Promise(r => { const f = () => mira() ? r() : setTimeout(f, 30); f(); })); };

  // ---------- taller: junta piezas quietas del mismo material en una sola malla ----------
  const nm = new THREE.Matrix3(), v = new V3(), w = new V3(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler();
  D.matriz = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  D.junta = L => { // [[geometría, matriz, color?]] → una geometría
    let n = 0; L = L.map(([g, m, c]) => { const h = g.index ? g.toNonIndexed() : g; n += h.attributes.position.count; return [h, m, c]; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), C = L.some(l => l[2] || l[0].attributes.color) ? new Float32Array(n * 3).fill(1) : null; let k = 0; const cc = new THREE.Color();
    for (const [g, m, c] of L) { const p = g.attributes.position, nn = g.attributes.normal, t = g.attributes.uv, gc = g.attributes.color; if (m) nm.getNormalMatrix(m); if (c) cc.set(c);
      for (let i = 0; i < p.count; i++, k++) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(nn, i); if (m) { v.applyMatrix4(m); w.applyMatrix3(nm).normalize(); } v.toArray(P, k * 3); w.toArray(N, k * 3); if (t) { T[k * 2] = t.getX(i); T[k * 2 + 1] = t.getY(i); } if (C) { const a = gc ? gc.getX(i) : 1, b = gc ? gc.getY(i) : 1, d = gc ? gc.getZ(i) : 1; C[k * 3] = a * (c ? cc.r : 1); C[k * 3 + 1] = b * (c ? cc.g : 1); C[k * 3 + 2] = d * (c ? cc.b : 1); } } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(T, 2)); if (C) G.setAttribute('color', new THREE.BufferAttribute(C, 3)); return G;
  };
  // caja con las coordenadas de la foto en metros y la veta a lo largo de la pieza
  D.caja = (a, b, c) => { const g = new THREE.BoxGeometry(a, b, c), u = g.attributes.uv, n = g.attributes.normal, D3 = [a, b, c]; const des = (a * 7.3 + b * 3.1 + c * 5.7) % 1;
    for (let i = 0; i < u.count; i++) { const X = Math.abs(n.getX(i)) > .5, Y = Math.abs(n.getY(i)) > .5, du = X ? D3[2] : D3[0], dv = Y ? D3[2] : D3[1]; let s = u.getX(i) * du, t = u.getY(i) * dv; if (dv > du) [s, t] = [t, s]; u.setXY(i, s + des, t + des * 1.7); } return g; };
  D.cil = (r1, r2, h, n = 12, abierto = false) => { const g = new THREE.CylinderGeometry(r1, r2, h, n, 1, abierto), u = g.attributes.uv, m = n * 2 + 2; for (let i = 0; i < u.count; i++) if (i < m) { const s = u.getX(i) * (r1 + r2) * Math.PI, t = u.getY(i) * h; u.setXY(i, t, s); } else u.setXY(i, u.getX(i) * r1 * 2, u.getY(i) * r1 * 2); return g; };
  D.torno = (pts, n = 16) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n); return g; };
  // tubo de radio variable por una lista de puntos
  D.tubo = (pts, radios, n = 7, uvm = 1) => {
    const c = new THREE.CatmullRomCurve3(pts), S = Math.max(2, (pts.length - 1) * 3), fr = c.computeFrenetFrames(S, false), P = [], N = [], T = [], I = [], L = c.getLength();
    for (let i = 0; i <= S; i++) { const t = i / S, p = c.getPointAt(t), a = fr.normals[i], b = fr.binormals[i], x = t * (radios.length - 1), j = Math.min(radios.length - 2, x | 0), r = radios.length > 1 ? D.mez(radios[j], radios[j + 1], x - j) : radios[0];
      for (let k = 0; k <= n; k++) { const h = k / n * Math.PI * 2, cx = Math.cos(h), sx = Math.sin(h), nx = a.x * cx + b.x * sx, ny = a.y * cx + b.y * sx, nz = a.z * cx + b.z * sx; P.push(p.x + nx * r, p.y + ny * r, p.z + nz * r); N.push(nx, ny, nz); T.push(k / n * Math.PI * 2 * r * uvm, t * L * uvm); if (i < S && k < n) { const o = i * (n + 1) + k; I.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g; };
  // piedra: esfera de triángulos deformada, con caras planas en parte
  D.roca = (semilla, det = 2, aplasta = .75) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, R = D.azar(semilla), ejes = Array.from({ length: 9 }, () => [new V3(R() - .5, R() - .5, R() - .5).normalize(), R.en(.62, .95)]);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let k = 1; for (const [e, d] of ejes) { const s = v.dot(e); if (s * k > d) k = d / s; } k *= 1 + (D.fbm(v.x * 2.2 + semilla, v.z * 2.2 + v.y * 1.7, 3) - .45) * .28; p.setXYZ(i, v.x * k, v.y * k * aplasta, v.z * k); } return D.alisa(g); };
  // normales suaves en geometría sin índices (junta los vértices que coinciden)
  D.alisa = g => { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, d = new Map(), k = i => (p.getX(i) * 500 | 0) + ',' + (p.getY(i) * 500 | 0) + ',' + (p.getZ(i) * 500 | 0); for (let i = 0; i < p.count; i++) { const c = k(i), a = d.get(c) || d.set(c, [0, 0, 0]).get(c); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); } for (let i = 0; i < p.count; i++) { const a = d.get(k(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g; };

  D.Taller = class {
    constructor() { this.L = new Map(); this.cols = []; this.filtro = null; }
    mete(mat, g, m, color) { if (this.filtro) { const e = m ? m.elements : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; if (!this.filtro(e[12], e[13], e[14])) return this; } if (!this.L.has(mat)) this.L.set(mat, []); this.L.get(mat).push([g, m, color]); return this; }
    // caja por límites, con choque opcional
    caja(mat, x0, x1, y0, y1, z0, z1, choca = true, color) { this.mete(mat, D.caja(x1 - x0, y1 - y0, z1 - z0), D.matriz((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color); if (choca) this.cols.push({ x0, x1, y0, y1, z0, z1, on: true }); return this; }
    viga(mat, a, b, gr, color) { const d = new V3().subVectors(b, a), l = d.length(), m = new THREE.Matrix4().compose(new V3().addVectors(a, b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)); return this.mete(mat, typeof gr === 'number' ? D.cil(gr, gr, l, 6, true) : D.cil(gr[1], gr[0], l, gr[2] || 10), m, color); }
    monta(padre, { sombra = true, recibe = true } = {}) { const r = []; for (const [mat, L] of this.L) { const o = new THREE.Mesh(D.junta(L), mat); if (o.geometry.attributes.color && !mat.vertexColors) { mat.vertexColors = true; mat.needsUpdate = true; } o.castShadow = sombra && !mat.transparent; o.receiveShadow = recibe; padre.add(o); r.push(o); } this.L.clear(); return r; }
  };

  // ---------- reloj de la historia ----------
  // las esperas van con el reloj del juego: la pausa las detiene, y al cambiar de capítulo las viejas se olvidan
  const R = D.reloj = { t: 0, turno: 0, L: [],
    paso(dt) { this.t += dt; for (let i = this.L.length - 1; i >= 0; i--) { const e = this.L[i]; if (!e) continue; if (e.turno !== this.turno) { this.L.splice(i, 1); continue; } if (e.f ? e.f(dt) : this.t >= e.t) { const k = this.L.indexOf(e); if (k >= 0) this.L.splice(k, 1); e.r(); } } },
    corta() { this.turno++; this.L.length = 0; } };
  D.dormir = s => new Promise(r => R.L.push({ t: R.t + s, r, turno: R.turno }));
  D.hasta = f => new Promise(r => R.L.push({ f, r, turno: R.turno }));
  D.anima = (s, f) => { let t = 0; return D.hasta(dt => { t += dt; const k = Math.min(1, t / s); f(k * k * (3 - 2 * k), k); return k >= 1; }); };
})();
