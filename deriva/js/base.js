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
  const aj = D.ajustes = Object.assign({ calidad: D.tactil ? 'media' : 'alta', volumen: .8, musica: .8, ambiente: .8, efectos: .8, pantalla: !D.tactil, sensibilidad: 1, voz: false }, D.partida.ajustes); D.partida.ajustes = aj;
  D.alta = aj.calidad === 'alta'; D.baja = aj.calidad === 'baja';
  D.segun = (a, m, b) => D.alta ? a : D.baja ? b : m;

  // ---------- valores compartidos por todos los sombreadores ----------
  D.U = { bodega: { value: 0 }, interior: { value: 0 },
    t: { value: 0 }, viento: { value: 1 }, humedad: { value: 0 },
    bajo: { value: 0 }, solDir: { value: D.v3(0, 1, 0) }, solVista: { value: D.v3(0, 1, 0) }, solCol: { value: D.col(0) }, contra: { value: .3 },
    nieblaSol: { value: D.col(0) }, lluvia: { value: 0 }, cieloA: { value: D.col(0) }, cieloB: { value: D.col(0) }, esc: { value: 600 }, camPos: { value: D.v3() },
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

  // agua sobre las cosas: lo comparten la madera, la piedra y el suelo
  Object.defineProperty(D, 'MOJADO', { get: () => `uniform float uHum, uT, uLlu; uniform vec3 uCieA, uCieB; float charco_ = 0.; ${D.Luz.GLSL}
   float h21m(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ru2m(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21m(i), h21m(i+vec2(1,0)), f.x), mix(h21m(i+vec2(0,1)), h21m(i+vec2(1,1)), f.x), f.y); }
   ${D.ONDAS}
   vec3 mojaN_(vec3 n, vec2 p){ if(charco_ < .01) return n; vec3 a = mat3(viewMatrix) * vec3(0., 1., 0.); n = normalize(mix(n, a, charco_ * .85)); if(uLlu > .01){ vec2 o = ondas_(p); n = normalize(n + mat3(viewMatrix) * vec3(o.x, 0., o.y) * charco_ * uLlu * .55); } return n; }
   vec3 espejo_(vec3 P, vec3 n, float k){ if(k < .02) return vec3(0.); vec3 V = normalize(P - cameraPosition), N = (vec4(n, 0.) * viewMatrix).xyz; float F = .05 + .95 * pow(1. - max(dot(-V, N), 0.), 4.); F *= k; if(F < .012) return vec3(0.); vec3 R = reflect(V, N); R.y = abs(R.y); vec3 c = mix(uCieA, uCieB, smoothstep(0., .5, R.y)); vec4 s = traza_(P, R, ruidoP_(gl_FragCoord.xy)); return mix(c, s.rgb, s.a) * F; }` });
  // una onda por cada gota: cada casilla recibe la suya, en otro sitio cada vez
  D.ONDAS = `vec2 ondas_(vec2 p){ vec2 s = vec2(0.); for(int k = 0; k < 3; k++){ vec2 q = p * (1.7 + float(k) * 1.15) + float(k) * 7.3, i = floor(q), f = fract(q); float h = h21m(i + float(k) * 31.), a = uT * (1.1 + h * .5) + h * 9., t = fract(a), g = h21m(i + floor(a) * 1.37 + 5.); vec2 d = f - (.3 + .4 * vec2(g, fract(g * 57.3))); float l = length(d) + 1e-3, w = l - t * .42; s += d / l * sin(w * 62.) * smoothstep(.09, 0., abs(w)) * (1. - t) * smoothstep(0., .08, t); } return s; }`;

  // ---------- texturas ----------
  const esperas = []; D.espera = p => { esperas.push(p); return p; }; D.todoListo = () => Promise.all(esperas);
  const guardadas = new Map();
  D.imagen = (src, { srgb = true, rep = true, volteada = true } = {}) => {
    const k = src.slice(0, 90) + src.length + srgb + rep; if (guardadas.has(k)) return guardadas.get(k);
    const t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = volteada; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = D.segun(8, 4, 1);
    D.espera(new Promise(r => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; r(); }; i.onerror = r; i.src = src; })); guardadas.set(k, t); return t;
  };
  D.tex = n => D.imagen(D.DATOS.tex[n], { srgb: !/_n$|^uso$/.test(n), rep: n !== 'hojas' && n !== 'mata' });
  D.lienzo = (w, h, pinta, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = o.lineal ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (o.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = D.segun(8, 4, 1); return t; };

  // ---------- materiales ----------
  // color medio de cada foto en luz lineal: permite pedir un tono y que la foto solo ponga el dibujo
  const MEDIA = { tablas: [.42, .339, .294], tarima: [.419, .288, .18], nogal: [.42, .269, .185], piedra: [.419, .325, .253], tierra: [.42, .284, .189], hierba: [.42, .311, .097], corteza: [.414, .356, .25], lino: [.42, .42, .42], cuero: [.33, .33, .33], ...D.DATOS.medias };
  // añadidos de sombreador que se combinan por nombre
  const MOD = {
    // piedra por proyección, para rocas y muros sin coordenadas: tres lecturas de color, una mancha ancha que la lluvia estira pared abajo y tres de relieve
    roca: { ini: 'uniform sampler2D tRoca, tRocaN; uniform float eRoca, musgo; uniform vec3 mRoca; varying vec3 vRp, vRn; vec3 rw_, rq_; float ra_, rm_, mu_;',
      vIni: 'varying vec3 vRp, vRn;', v: '#ifdef USE_INSTANCING\n vRp = (instanceMatrix * vec4(transformed, 1.)).xyz; vRn = mat3(instanceMatrix) * objectNormal;\n#else\n vRp = (modelMatrix * vec4(transformed, 1.)).xyz; vRn = mat3(modelMatrix) * objectNormal;\n#endif',
      color: `vec3 rn_ = normalize(vRn); rw_ = pow(abs(rn_), vec3(5.)); rw_ /= rw_.x + rw_.y + rw_.z; rq_ = vRp * eRoca; vec3 rk_ = (texture2D(tRoca, rq_.zy).rgb * rw_.x + texture2D(tRoca, rq_.xz + .5).rgb * rw_.y + texture2D(tRoca, rq_.xy + .25).rgb * rw_.z) / mRoca;
       rm_ = texture2D(tRoca, rq_.xz * .17 + rq_.y * vec2(.041, .023) + .37).g / mRoca.g; { float lj_ = smoothstep(16., 70., distance(cameraPosition, vRp)) * smoothstep(.2, .4, eRoca * 1.2 + .001); if(lj_ > 0.){ /* de lejos la foto se repetiría: manda una versión mucho más grande y vetas de estrato torcidas */ vec2 g_ = vec2(vRp.x + vRp.z * .6, vRp.y * .55 + rm_ * 1.3) * .031; vec3 rl_ = (texture2D(tRoca, g_).rgb * .6 + texture2D(tRoca, g_.yx * 2.7 + .4).rgb * .4) / mRoca; float es_ = sin(vRp.y * .62 + rl_.g * 2.6 + vRp.x * .07) * .5 + .5; rk_ = mix(rk_, rl_ * mix(vec3(.74, .72, .74), vec3(1.2, 1.08, .94), es_) * mix(vec3(1.), rk_, .22), lj_ * .9); } } ra_ = rk_.g; float rc_ = smoothstep(10., 46., length(fwidth(rn_)) / max(length(fwidth(vRp)), 1e-5));
       diffuseColor.rgb *= rk_ * mix(.9, 1.15, smoothstep(.5, 1.45, rm_)) * (.9 + .2 * smoothstep(-.4, .7, rn_.y)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + .03, rc_ * .55);
       mu_ = musgo * smoothstep(.46, .9, rn_.y * .75 + rm_ * .42 - ra_ * .34 + .1) * (1. - rc_ * .6); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.065, .115, .026), vec3(.2, .24, .05), smoothstep(.5, 1.3, ra_ * rm_)) * (.6 + .55 * ra_), mu_);`,
      normal: `{ vec3 a_ = texture2D(tRocaN, rq_.zy).xyz, b_ = texture2D(tRocaN, rq_.xz + .5).xyz, c_ = texture2D(tRocaN, rq_.xy + .25).xyz; a_.xy = a_.xy * 2. - 1.; b_.xy = b_.xy * 2. - 1.; c_.xy = c_.xy * 2. - 1.;
       normal = normalize(normal + mat3(viewMatrix) * (vec3(0., a_.y, a_.x) * rw_.x + vec3(b_.x, 0., b_.y) * rw_.y + vec3(c_.x, c_.y, 0.) * rw_.z) * (1.15 - .7 * mu_)); roughnessFactor = clamp(roughnessFactor + (dot(vec3(a_.z, b_.z, c_.z), rw_) - .5) * .7, .04, 1.); }` },
    // desgaste: ninguna superficie es de un solo color. Mugre en manchas grandes, grano fino y rozaduras
    uso: { ini: 'uniform sampler2D tUso; uniform vec4 uso; uniform float uCanto; varying vec3 vUp, vUn; vec3 utri(vec3 p, vec3 n){ vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(tUso, p.zy).rgb * w.x + texture2D(tUso, p.xz).rgb * w.y + texture2D(tUso, p.xy).rgb * w.z; }\n float ug_, uf_, uc_;',
      vIni: 'varying vec3 vUp, vUn;', v: '#ifdef USE_INSTANCING\n vUp = (instanceMatrix * vec4(transformed, 1.)).xyz; vUn = mat3(instanceMatrix) * objectNormal;\n#else\n vUp = transformed; vUn = objectNormal;\n#endif',
      // el canto se gasta: donde la normal gira deprisa (un bisel, una arista redondeada) asoma el material limpio
      color: 'vec3 un_ = normalize(vUn + 1e-4), ut_ = utri(vUp * uso.x, un_); ug_ = ut_.r; uf_ = ut_.g * 2.; uc_ = smoothstep(16., 64., length(fwidth(un_)) / max(length(fwidth(vUp)), 1e-5)) * smoothstep(.15, .6, ut_.b + ut_.g - .35) * uCanto; diffuseColor.rgb *= mix(1., 1.2 - .58 * ug_, min(uso.y * 2., 1.)) * mix(1., uf_, uso.z); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.55 + .02, uc_);',
      rug: 'roughnessFactor = clamp(roughnessFactor + (1. - uf_) * .4 * uso.z + (ug_ - .4) * .5 * uso.y - uc_ * .25, .04, 1.);', normal: 'normal = relieve_(normal, uf_ * uso.w, -vViewPosition);' },
    // brillo: el cielo (o la lumbre, bajo cubierta) reflejado en lo pulido. Sin él el metal sale negro y el barniz, mate
    brillo: { ini: 'uniform vec3 uBriA, uBriB; uniform float uBriD;', luz: '{ vec3 bv_ = normalize(vViewPosition), br_ = (vec4(reflect(-bv_, normal), 0.) * viewMatrix).xyz; float bg_ = roughnessFactor * roughnessFactor; vec3 be_ = mix(uBriA * vec3(.4, .33, .26), mix(uBriA, uBriB, smoothstep(0., .7, br_.y)), smoothstep(-.2 - bg_, .1 + bg_, br_.y)) + vec3(.34, .19, .08) * uBriD * (.6 + .4 * br_.y); be_ = mix(be_, vec3(dot(be_, vec3(.3, .5, .2))) * vec3(1.06, .98, .86), min(1., .45 + 1.5 * metalnessFactor)); vec3 bs_ = mix(vec3(.04), diffuseColor.rgb, metalnessFactor); totalEmissiveRadiance += be_ * (bs_ + (max(vec3(1. - roughnessFactor), bs_) - bs_) * .5 * pow(1. - clamp(abs(dot(normalize(vNormal), bv_)), 0., 1.), 5.)) * (1. - .45 * roughnessFactor); }' },
    // hojas: dejan pasar la luz a contraluz y se mecen
    hoja: { ini: 'uniform vec3 uSolV, uSolC; uniform float uContra; varying vec3 vHt;', vIni: 'varying vec3 vHt;',
      // cada planta, un verde algo distinto: más amarillo, más azulado, más oscuro
      v: '#ifdef USE_INSTANCING\n { vec2 o_ = instanceMatrix[3].xz; float a_ = fract(sin(dot(o_, vec2(12.9898, 78.233))) * 43758.5453), b_ = fract(a_ * 57.31); vHt = mix(vec3(.8, .96, 1.06), vec3(1.24, 1.07, .68), a_ * a_ * (3. - 2. * a_)) * (.76 + .4 * b_); }\n#else\n vHt = vec3(1.);\n#endif',
      color: 'diffuseColor.rgb *= vHt;',
      luz: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.35, 1.12, .45) * uSolC * uContra * (.3 + .9 * pow(max(dot(normalize(-vViewPosition), uSolV), 0.), 3.));' },
    mece: { vIni: 'uniform float uT, uVi;', v: ` { vec3 b_ = vec3(0.);
      #ifdef USE_INSTANCING
       b_ = instanceMatrix[3].xyz;
      #endif
      float f_ = uT * 1.3 + b_.x * .35 + b_.z * .27, a_ = position.y * .012 * uVi; transformed.xz += vec2(sin(f_) + .4 * sin(f_ * 2.7 + position.x * 2.), cos(f_ * .83) + .3 * cos(f_ * 3.1 + position.z * 2.)) * a_ * (1. + length(position.xz) * .5);
      // con temporal todo se dobla a favor del viento
      float do_ = max(uVi - 1., 0.) * position.y * position.y * .0022 * (1. + .35 * sin(f_ * .7) + .2 * sin(f_ * 2.3)); vec2 wv_ = vec2(.92, .39);
      #ifdef USE_INSTANCING
       wv_ = normalize(vec2(dot(instanceMatrix[0].xyz, vec3(.92, 0., .39)), dot(instanceMatrix[2].xyz, vec3(.92, 0., .39))) + 1e-5);
      #endif
      transformed.xz += wv_ * min(do_, position.y * .3); }` },
    // superficie mojada: oscurece, brilla, hace charcos en lo llano, una onda por cada gota y refleja lo que hay delante
    get moja() { return { vIni: 'varying vec3 vMp, vMl;', v: '#ifdef USE_INSTANCING\n vMl = (instanceMatrix * vec4(transformed, 1.)).xyz;\n#else\n vMl = transformed;\n#endif\n vMp = (modelMatrix * vec4(vMl, 1.)).xyz;',
      ini: `varying vec3 vMp, vMl; ${D.MOJADO}`,
      color: 'vec3 mn_ = (vec4(normalize(vNormal), 0.) * viewMatrix).xyz * (gl_FrontFacing ? 1. : -1.); charco_ = uHum * smoothstep(.80, .97, mn_.y) * smoothstep(.50, .60, ru2m(vMl.xz * .85) * .6 + ru2m(vMl.xz * 2.7 + 4.) * .4); diffuseColor.rgb *= 1. - .42 * uHum - .22 * charco_;',
      rug: 'roughnessFactor = mix(roughnessFactor, roughnessFactor * .42, uHum); roughnessFactor = mix(roughnessFactor, .06, charco_);',
      normal: 'normal = mojaN_(normal, vMl.xz);', luz: 'totalEmissiveRadiance += espejo_(vMp, normal, mix(uHum * .55, 1., charco_) * smoothstep(-.1, .5, mn_.y));' }; },
  };
  const RELIEVE = 'vec3 relieve_(vec3 n, float h, vec3 v){ vec3 sx = dFdx(v), sy = dFdy(v), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g); }';
  D.MOD = MOD;
  D.modifica = (m, mods, unif = {}, extra) => {
    const L = mods.map(n => MOD[n]); if (extra) L.push(extra);
    const j = k => L.map(x => x[k] || '').join('\n');
    m.onBeforeCompile = s => {
      D.conNiebla(s); Object.assign(s.uniforms, { uT: D.U.t, uVi: D.U.viento, uHum: D.U.humedad, uSolV: D.U.solVista, uSolC: D.U.solCol, uContra: D.U.contra, uLlu: D.U.lluvia, uCieA: D.U.cieloA, uCieB: D.U.cieloB, uBriA: D.U.cieloA, uBriB: D.U.cieloB, uBriD: D.U.interior }, mods.includes('moja') || extra && extra.moja ? D.Luz.prev : {}, unif);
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
  // recetas: lo que se repite por todo el juego se define aquí una vez, lo pida quien lo pida
  const PAJA = { id: 'paja', vIni: 'varying vec3 vPj;', v: 'vPj = position;', ini: 'varying vec3 vPj;' + D.GLSL, color: '{ float h_ = ru2(vec2(vPj.x * 70., vPj.z * 3. + vPj.y * 3.)), g_ = ru2(vec2(vPj.x * 19., vPj.z * 1.3)), f_ = fract((vPj.z + vPj.y * 1.3) * 3.4 + g_ * .16 + h_ * .3); diffuseColor.rgb *= (.55 + .5 * h_ + .3 * g_) * mix(.66, 1.08, smoothstep(0., .6, f_)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.7, .95, .45), smoothstep(.4, .8, fb2(vPj.xz * .9)) * .6); }' };
  const RECETA = { lonaV: { tex: 'lino', metros: .3, color: 0xc2b08a, rug: 1, side: 2, uso: [.45, .3, .06, 0] }, pajaR: { color: 0x7d7458, rug: 1, side: 2, uso: 0, extra: PAJA }, hojaP: { color: 0x6f6e48, rug: .9, side: 2, uso: 0, extra: PAJA }, huesoB: { color: 0xe6dcc2, rug: .55, uso: [1.1, .32, .12, .001] }, cabo: { tex: 'cabo', color: 0x58472f, metros: .11, rug: .95, relieve: 1.4, uso: [1.3, .3, .1, 0] }, cuerdaP: { tex: 'cabo', color: 0x9a7a4a, metros: .11, rug: .95, relieve: 1.4, uso: [1.3, .3, .1, 0] }, cordel: { tex: 'cabo', color: 0x8a6a3a, metros: .03, rug: .95, uso: 0 },
    hierro: { color: 0x3b3937, rug: .5, metal: .5, uso: [1.3, .5, .28, .002], canto: .7 }, hierroI: { color: 0x45454a, rug: .5, metal: .5, uso: [1.3, .5, .28, .002], canto: .7 }, hierroT: { uso: [1.3, .5, .28, .002] },
    laton: { rug: .3, metal: .62, uso: [1.6, .4, .16, .0005] }, latonL: { rug: .28, metal: .6, uso: [1.6, .4, .16, .0005] }, oro: { rug: .3, metal: .68, uso: [1.5, .36, .16, .0005] }, bronce: { rug: .34, metal: .62, uso: [1.6, .45, .2, .0015] }, bronceE: { metal: .55, uso: [1.6, .45, .2, .0015] }, acero: { metal: .6, uso: [2.4, .3, .4, .002] } };
  // D.mat('nombre', { tex, color, metros, relieve, rug, metal, mods, ... }): se crea una vez y se reutiliza
  D.mat = (nombre, o = {}) => {
    if (hechos[nombre]) return hechos[nombre];
    const rc = RECETA[nombre] || RECETA[nombre.replace(/[CR]$/, '')]; if (rc) o = { ...o, ...rc };
    const { tex, color = 0xffffff, metros = 1, relieve = 1, rug = .85, metal = 0, mods: _, unif, extra, alma = .35, giro = 0, metrosRoca = 2.4, musgo = 0, texRoca = 'roca', tinte = [1.2, 1, .8], uso, canto = 1, ...resto } = o; let mods = o.mods || [];
    if (!D.baja && uso !== 0 && !mods.includes('roca') && !resto.map) mods = [...mods, 'uso'];
    if (!mods.includes('roca') && !resto.transparent && (D.baja ? metal > .2 : metal > 0 || rug < .9)) mods = [...mods, 'brillo'];
    const m = new THREE.MeshStandardMaterial({ color, roughness: rug, metalness: metal, ...resto }); m.name = nombre;
    if (tex) {
      const pon = n => { const t = D.tex(n).clone(); D.todoCopia(t, n); t.repeat.set(1 / metros, 1 / metros); t.rotation = giro; return t; };
      const q = MEDIA[tex]; m.map = pon(tex + '_c'); m.color.setRGB(m.color.r / D.mez(q[0], .32, alma), m.color.g / D.mez(q[1], .32, alma), m.color.b / D.mez(q[2], .32, alma));
      if (D.DATOS.tex[tex + '_n'] && !D.baja) { m.normalMap = pon(tex + '_n'); m.normalScale.set(relieve, relieve); }
    }
    let u = unif; if (mods.includes('roca')) u = { tRoca: { value: D.tex(texRoca + '_c') }, tRocaN: { value: D.tex(texRoca + '_n') }, mRoca: { value: D.v3(...MEDIA[texRoca].map((m, i) => m / tinte[i])) }, eRoca: { value: 1 / metrosRoca }, musgo: { value: musgo }, ...unif };
    // uso: [grano por metro, manchas, grano, relieve]
    if (mods.includes('uso')) u = { tUso: { value: D.tex('uso') }, uCanto: { value: canto }, uso: { value: new THREE.Vector4(...(uso || (/tabl|tari|nog|cort/.test(tex) ? [.8, .3, .1, 0] : tex ? [1.3, .35, .14, .001] : metal > .2 ? [1.5, .36, .3, .0015] : [1.9, .4, .34, .003]))) }, ...u };
    // el relieve viene en rojo y verde (el azul es rugosidad): se reconstruye la z
    const nz = m.normalMap ? { id: 'nz', normal: '' } : null;
    D.modifica(m, mods, u, extra || nz); if (nz) { const a = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', K.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec4 nm_ = texture2D( normalMap, vNormalMapUv ); vec3 mapN = vec3( nm_.xy * 2.0 - 1.0, 0. ); mapN.z = sqrt( max( .05, 1. - dot( mapN.xy, mapN.xy ) ) ); roughnessFactor = clamp( roughnessFactor + ( nm_.z - .5 ) * .8, .04, 1. );') + '\n#include <fin_normal>'); a(s, r); s.fragmentShader = s.fragmentShader.replace('#include <fin_normal>', D.baja ? '' : mods.map(x => MOD[x].normal || '').join('\n') + (extra && extra.normal || '')); }; const c = m.customProgramCacheKey; m.customProgramCacheKey = () => 'nz' + c(); }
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
  // finura: cuántos lados pide una curva para que la cuerda no se separe del círculo más de un pelo. Lo muy fino y lo de cuatro lados se respeta
  const ERR = D.segun(.0015, .0028, 0), TOPE = D.segun(48, 28, 0); D.lados = (r, n) => !ERR || n < 5 || r < .014 || !(r > 0) ? n : Math.max(n, Math.min(D.vegetal ? 12 : TOPE, Math.ceil(Math.PI / Math.acos(Math.max(.2, 1 - (ERR / r + .006))))));
  if (ERR) { // las piezas sueltas de three.js pasan por la misma regla; r = 1 es que se escala después
    const mas = D.segun(1.7, 1.3, 1), li = (r, n) => r === 1 ? (n < 24 ? Math.round(n * mas) : n) : D.lados(r, n), T = { s: THREE.SphereGeometry, t: THREE.TorusGeometry, c: THREE.ConeGeometry, l: THREE.LatheGeometry, e: THREE.ExtrudeGeometry, d: THREE.CircleGeometry };
    THREE.SphereGeometry = class extends T.s { constructor(r = 1, w = 32, h = 16, ...a) { const n = li(r, w); super(r, n, Math.max(h, Math.round(h * Math.min(2, n / w))), ...a); } };
    THREE.TorusGeometry = class extends T.t { constructor(r = 1, t = .4, a = 12, n = 48, ...x) { super(r, t, n < 5 ? a : Math.max(a, Math.min(D.segun(12, 8, a), D.lados(t, a) + 1)), li(r, n), ...x); } };
    THREE.ConeGeometry = class extends T.c { constructor(r = 1, h = 1, n = 32, ...x) { super(r, h, li(r, n), ...x); } };
    THREE.CircleGeometry = class extends T.d { constructor(r = 1, n = 32, ...x) { super(r, li(r, n), ...x); } };
    THREE.ExtrudeGeometry = class extends T.e { constructor(s, o = {}) { super(s, o.bevelEnabled === false ? o : { ...o, bevelSegments: Math.max(o.bevelSegments || 1, D.segun(3, 2, 1)) }); } };
  }
  // caja con el canto matado: seis caras planas, doce chaflanes que doblan la luz y ocho esquinas
  const CX = [[1, 2], [2, 0], [0, 1]], cajaFina = (d, r) => { const P = [], N = [], h = d.map(x => x / 2), pon = (p, n) => { P.push(...p); N.push(...n); }, eje = (e, s) => { const n = [0, 0, 0]; n[e] = s; return n; }, pun = (e, s) => { const p = s.map((x, i) => x * (i === e ? h[i] : h[i] - r)); return p; };
    const tri = (A, dir) => { const [a, b, c] = A.map(q => q[0]), x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); (x * dir[0] + y * dir[1] + z * dir[2] > 0 ? A : [A[0], A[2], A[1]]).forEach(q => pon(...q)); }, cua = (a, b, c, e, dir) => { tri([a, b, c], dir); tri([a, c, e], dir); };
    for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const [u, w] = CX[e], n = eje(e, s), q = (x, y) => { const t = [0, 0, 0]; t[e] = s; t[u] = x; t[w] = y; return [pun(e, t), n]; }; cua(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), n); }
    for (let e = 0; e < 3; e++) { const [u, w] = CX[e]; for (const x of [-1, 1]) for (const y of [-1, 1]) { const q = (l, k) => { const t = [0, 0, 0]; t[e] = l; t[u] = x; t[w] = y; return [pun(k, t), eje(k, k === u ? x : y)]; }, dir = [0, 0, 0]; dir[u] = x; dir[w] = y; cua(q(-1, u), q(1, u), q(1, w), q(-1, w), dir); } }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const t = [x, y, z]; tri([0, 1, 2].map(k => [pun(k, t), eje(k, t[k])]), t); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const U = []; for (let i = 0; i < P.length; i += 9) { const s = [0, 1, 2].map(k => Math.abs(N[i + k] + N[i + 3 + k] + N[i + 6 + k])), e = s.indexOf(Math.max(...s)); for (let j = 0; j < 9; j += 3) { const p = [0, 1, 2].map(k => P[i + j + k] / d[k] + .5); U.push(e === 0 ? p[2] : p[0], e === 1 ? p[2] : p[1]); } } g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.cara = i => { const o = i - i % 3, s = [0, 1, 2].map(k => Math.abs(N[o * 3 + k] + N[o * 3 + 3 + k] + N[o * 3 + 6 + k])); return s.indexOf(Math.max(...s)); }; return g; };
  // caja con las coordenadas de la foto en metros y la veta a lo largo de la pieza
  D.caja = (a, b, c) => { const mi = Math.min(a, b, c), fina = mi > D.segun(.012, .045, 9), g = fina ? cajaFina([a, b, c], Math.min(.011, mi * .16)) : new THREE.BoxGeometry(a, b, c), u = g.attributes.uv, n = g.attributes.normal, D3 = [a, b, c]; const des = (a * 7.3 + b * 3.1 + c * 5.7) % 1;
    for (let i = 0; i < u.count; i++) { const X = fina ? g.cara(i) === 0 : Math.abs(n.getX(i)) > .5, Y = fina ? g.cara(i) === 1 : Math.abs(n.getY(i)) > .5, du = X ? D3[2] : D3[0], dv = Y ? D3[2] : D3[1]; let s = u.getX(i) * du, t = u.getY(i) * dv; if (dv > du) [s, t] = [t, s]; u.setXY(i, s + des, t + des * 1.7); } return g; };
  // blando: almohada, colchón o fardo. Caja muy redondeada y algo hinchada, con arrugas si se piden
  D.blando = (a, b, c, r = .05, arr = 0, sem = 1) => { const n = D.segun(12, 8, 4), g = new THREE.BoxGeometry(a, b, c, n, Math.max(4, n >> 1), n), p = g.attributes.position, h = [a / 2, b / 2, c / 2]; r = Math.min(r, ...h.map(x => x * .98)); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const u = v.x / h[0], t = v.z / h[2]; w.set(D.lim(v.x, r - h[0], h[0] - r), D.lim(v.y, r - h[1], h[1] - r), D.lim(v.z, r - h[2], h[2] - r)); v.sub(w); if (v.lengthSq() > 1e-9) v.setLength(r); v.add(w); if (arr) v.y += arr * ((1 - u * u) * (1 - t * t) * .9 + (D.fbm(v.x * 9 + sem, v.z * 9 + sem * 3, 3) - .45) * .9) * (v.y > 0 ? 1 : .25); p.setXYZ(i, v.x, v.y, v.z); } const U = g.attributes.uv, N = g.attributes.normal; for (let i = 0; i < p.count; i++) { const X = Math.abs(N.getX(i)) > .5, Y = Math.abs(N.getY(i)) > .5; U.setXY(i, X ? p.getZ(i) : p.getX(i), Y ? p.getZ(i) : p.getY(i)); } return D.alisa(g); };
  D.cil = (r1, r2, h, n = 12, abierto = false) => { n = D.lados(Math.max(r1, r2), n); const g = new THREE.CylinderGeometry(r1, r2, h, n, 1, abierto), u = g.attributes.uv, m = n * 2 + 2; for (let i = 0; i < u.count; i++) if (i < m) { const s = u.getX(i) * (r1 + r2) * Math.PI, t = u.getY(i) * h; u.setXY(i, t, s); } else u.setXY(i, u.getX(i) * r1 * 2, u.getY(i) * r1 * 2); return g; };
  // torno: donde el perfil dobla suave se redondea; donde quiebra de golpe, el canto se queda vivo
  const perfil = q => { if (q.length < 4) return q; const o = [q[0]], qu = q.map((p, i) => { const a = q[i - 1], b = q[i + 1]; if (!a || !b) return true; const x = p[0] - a[0], y = p[1] - a[1], z = b[0] - p[0], w = b[1] - p[1], l = Math.hypot(x, y) * Math.hypot(z, w); return !l || (x * z + y * w) / l < .62; }); for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ta = qu[i - 1] ? null : [(b[0] - q[i - 2][0]) / 2, (b[1] - q[i - 2][1]) / 2], tb = qu[i] ? null : [(q[i + 1][0] - a[0]) / 2, (q[i + 1][1] - a[1]) / 2]; if (l > .004 && (ta || tb)) { const lim = t => { if (!t) return [b[0] - a[0], b[1] - a[1]]; const m = Math.hypot(...t) || 1, k = l / m; return [t[0] * k, t[1] * k]; }, A = lim(ta), B = lim(tb), M = D.segun(3, 2, 1); for (let j = 1; j < M; j++) { const t = j / M, t2 = t * t, t3 = t2 * t, h = c => (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * A[c] + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * B[c]; o.push([Math.max(0, h(0)), h(1)]); } } o.push(b); } return o; };
  D.torno = (pts, n = 16) => { if (ERR) { n = D.lados(Math.max(...pts.map(p => p[0])), n); pts = perfil(pts); } const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n); return g; };
  // tubo de radio variable por una lista de puntos
  D.tubo = (pts, radios, n = 7, uvm = 1) => {
    n = Math.max(n, Math.min(D.vegetal ? D.segun(9, 7, 0) : 16, D.lados(Math.max(...radios), n))); const c = new THREE.CatmullRomCurve3(pts), S = Math.max(2, (pts.length - 1) * (!D.vegetal && Math.max(...radios) > .025 ? D.segun(5, 4, 3) : 3)), fr = c.computeFrenetFrames(S, false), P = [], N = [], T = [], I = [], L = c.getLength();
    for (let i = 0; i <= S; i++) { const t = i / S, p = c.getPointAt(t), a = fr.normals[i], b = fr.binormals[i], x = t * (radios.length - 1), j = Math.min(radios.length - 2, x | 0), r = radios.length > 1 ? D.mez(radios[j], radios[j + 1], x - j) : radios[0];
      for (let k = 0; k <= n; k++) { const h = k / n * Math.PI * 2, cx = Math.cos(h), sx = Math.sin(h), nx = a.x * cx + b.x * sx, ny = a.y * cx + b.y * sx, nz = a.z * cx + b.z * sx; P.push(p.x + nx * r, p.y + ny * r, p.z + nz * r); N.push(nx, ny, nz); T.push(k / n * Math.PI * 2 * r * uvm, t * L * uvm); if (i < S && k < n) { const o = i * (n + 1) + k; I.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g; };
  // piedra: esfera de triángulos deformada, con caras planas en parte
  // disco en anillos: con un abanico de triángulos de catorce metros, si la cámara cae justo en su borde salen puntos rotos
  D.disco = (r, n) => new THREE.RingGeometry(0, r, n, Math.max(4, Math.round(r / 1.3)));
  // y si aun así un punto sale roto, se queda en ese punto: sin esto el resplandor lo extendía como una mancha
  THREE.ShaderChunk.dithering_fragment += '\n if(!(dot(abs(gl_FragColor.rgb), vec3(1.)) < 4000.)) gl_FragColor.rgb = vec3(0.);\n';
  D.roca = (semilla, det = 2, aplasta = .75) => { const g = new THREE.IcosahedronGeometry(1, det + (D.vegetal && det < 2 ? 0 : D.segun(2, 1, 0))), p = g.attributes.position, R = D.azar(semilla), ejes = Array.from({ length: 9 }, () => [new V3(R() - .5, R() - .5, R() - .5).normalize(), R.en(.62, .95)]);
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
