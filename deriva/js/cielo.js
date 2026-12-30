// DERIVA · cielo: horas con su paleta, sol, luna, estrellas, nubes, lluvia y relámpagos.
// Las paletas salen del moodboard: ocaso naranja quemado sobre agua casi negra, día claro y turquesa,
// noche azul cobalto (nunca negra) y templo de piedra azulada.
(() => {
  const D = window.DERIVA, U = D.U;
  // el/az: altura y rumbo del astro. k: fuerza de la luz. cen/med/hor: cielo arriba, a media altura y en el horizonte.
  // nie/fd: color y densidad de niebla. nSol: niebla encendida hacia el astro. prof/som/ref: agua honda, somera y reflejo.
  const HORAS = {
    tarde: { el: 13, az: 196, luna: 0, sol: 0xffb469, k: 3.1, hc: 0xc8c6d4, hs: 0x9c8c78, kh: 3.1, cen: 0x6f86b0, med: 0xd2ae98, hor: 0xffcc8a, nie: 0xe6b88c, fd: .0021, nSol: [.5, .24, .07], halo: 1, estr: 0, nub: .5, nL: 0xffc58a, nS: 0x8a7480, prof: 0x0b3f55, som: 0x37a49e, ref: .62, expo: 1, contra: .5, sat: 1.05, tinte: 0xfff0dd, bloom: .5, rayos: .55 },
    ocaso: { el: 3.6, az: 196, luna: 0, sol: 0xffa050, k: 2.5, hc: 0xa89cb0, hs: 0x7c6456, kh: 2.7, cen: 0x443f5c, med: 0xb0705a, hor: 0xffa04a, nie: 0xb87c58, fd: .0024, nSol: [.85, .34, .07], halo: 1.5, estr: .12, nub: .56, nL: 0xff8a3c, nS: 0x4a3444, prof: 0x0a2c40, som: 0x2c767c, ref: .5, expo: 1.02, contra: .6, sat: 1.08, tinte: 0xffe6cc, bloom: .6, rayos: .75 },
    noche: { el: 42, az: 150, luna: 1, sol: 0x9fc0ff, k: 1.05, hc: 0x3a5ca8, hs: 0x1c3048, kh: 2.8, cen: 0x081338, med: 0x14306c, hor: 0x31597f, nie: 0x173763, fd: .0052, nSol: [.03, .055, .11], halo: .5, estr: 1, nub: .3, nL: 0x5277b8, nS: 0x0c1d48, prof: 0x03101f, som: 0x0f3c55, ref: .8, expo: 1.18, contra: .12, sat: 1.0, tinte: 0xe2ecff, bloom: .85, rayos: 0 },
    amanecer: { el: 7, az: 118, luna: 0, sol: 0xffc48a, k: 2.7, hc: 0xb5b2c0, hs: 0x74604c, kh: 1.25, cen: 0x5e86b4, med: 0xc9b3a4, hor: 0xffc890, nie: 0xe8bf98, fd: .0044, nSol: [.45, .24, .09], halo: 1.1, estr: .05, nub: .45, nL: 0xffd9b0, nS: 0x8b7f92, prof: 0x0c2f5c, som: 0x46b4ac, ref: .66, expo: 1, contra: .55, sat: 1.06, tinte: 0xfff2e4, bloom: .5, rayos: .7 },
    dia: { el: 54, az: 150, luna: 0, sol: 0xfff4e2, k: 3.5, hc: 0xc4dcf6, hs: 0x9a946a, kh: 2.2, cen: 0x3f86cf, med: 0x93bfea, hor: 0xdfeaf6, nie: 0xc6def0, fd: .0024, nSol: [.1, .09, .06], halo: .6, estr: 0, nub: .4, nL: 0xffffff, nS: 0xaebfd4, prof: 0x07397c, som: 0x35d3c6, ref: .55, expo: 1, contra: .42, sat: 1.12, tinte: 0xffffff, bloom: .28, rayos: .35 },
    selva: { el: 38, az: 214, luna: 0, sol: 0xffdf9e, k: 3.7, hc: 0xc0dccc, hs: 0x7c8648, kh: 2.7, cen: 0x4c8cc4, med: 0xa6c6d4, hor: 0xefe6c4, nie: 0xc2cfa4, fd: .0046, nSol: [.42, .32, .12], halo: .9, estr: 0, nub: .42, nL: 0xfff2d6, nS: 0xa3aebb, prof: 0x083c78, som: 0x33cbb8, ref: .55, expo: 1.18, contra: .6, sat: 1.12, tinte: 0xfff8e8, bloom: .4, rayos: .8 },
    crepusculo: { el: 1.5, az: 236, luna: 0, sol: 0xff7440, k: 1.2, hc: 0x6878ae, hs: 0x4a4654, kh: 3.0, cen: 0x16265e, med: 0x4a4a86, hor: 0xe07848, nie: 0x50527e, fd: .0062, nSol: [.4, .15, .07], halo: 1, estr: .45, nub: .42, nL: 0xf08a62, nS: 0x2a2a50, prof: 0x08182c, som: 0x1d4c62, ref: .7, expo: 1.15, contra: .35, sat: 1.1, tinte: 0xffeef0, bloom: .7, rayos: .3 },
    tormenta: { el: 48, az: 170, luna: 1, sol: 0x9ee0c4, k: .5, hc: 0x4c8c86, hs: 0x1e3c40, kh: 2.5, cen: 0x0a2224, med: 0x3c6e68, hor: 0x1c3c42, nie: 0x142e34, fd: .0075, nSol: [0, .03, .025], halo: 0, estr: 0, nub: .88, nL: 0x4a7a72, nS: 0x030a10, prof: 0x041418, som: 0x1c5f5c, ref: .7, expo: 1.18, contra: .08, sat: 1.1, tinte: 0xe2fff4, bloom: 1, rayos: 0 },
    asedio: { el: 40, az: 160, luna: 1, sol: 0x9ab8ea, k: .72, hc: 0x3e5c92, hs: 0x24384e, kh: 3.2, cen: 0x060e28, med: 0x102650, hor: 0x2c4a6e, nie: 0x1a304c, fd: .0056, nSol: [.02, .03, .06], halo: .2, estr: .1, nub: .86, nL: 0x40587e, nS: 0x0a1428, prof: 0x030d1a, som: 0x10384c, ref: .75, expo: 1.18, contra: .1, sat: 1.1, tinte: 0xe6ecff, bloom: .95, rayos: 0 },
    final: { el: 5.5, az: 172, luna: 0, sol: 0xffb060, k: 2.9, hc: 0xc0a8a4, hs: 0x7a5c44, kh: 1.9, cen: 0x587aa8, med: 0xe0ae88, hor: 0xffbe72, nie: 0xf0b684, fd: .003, nSol: [.6, .29, .09], halo: 1.4, estr: .06, nub: .46, nL: 0xffd09a, nS: 0x9a7c88, prof: 0x10365a, som: 0x58aaa0, ref: .72, expo: 1, contra: .6, sat: 1.06, tinte: 0xfff0dc, bloom: .55, rayos: .8 },
    templo: { el: 74, az: 160, luna: 1, sol: 0xaccaff, k: 0, hc: 0x6c86b0, hs: 0x46586a, kh: 2.0, cen: 0x0a1428, med: 0x101c30, hor: 0x18263a, nie: 0x141f30, fd: .021, nSol: [0, 0, 0], halo: 0, estr: 0, nub: 0, nL: 0, nS: 0, prof: 0x04121c, som: 0x14404c, ref: .6, expo: 1.2, contra: 0, sat: 1.05, tinte: 0xecf2ff, bloom: .85, rayos: 0 },
  };
  const COL = ['sol', 'hc', 'hs', 'cen', 'med', 'hor', 'nie', 'nL', 'nS', 'prof', 'som', 'tinte'], NUM = ['el', 'az', 'luna', 'k', 'kh', 'fd', 'halo', 'estr', 'nub', 'ref', 'expo', 'contra', 'sat', 'bloom', 'rayos'];
  const lee = n => { const h = HORAS[n], o = {}; NUM.forEach(k => o[k] = h[k]); COL.forEach(k => o[k] = D.col(h[k])); o.nSol = D.v3(...h.nSol); return o; };
  const C = D.cielo = { hora: 'tarde', act: lee('tarde'), rayo: 0, lluvia: 0, dentro: 0, HORAS };
  let de = null, a = null, tt = 0, dur = 0;
  // cambia de hora: de golpe (s = 0) o poco a poco
  C.pon = (n, s = 0) => { C.hora = n; a = lee(n); if (!s) { C.act = a; a = null; return; } de = { ...C.act }; COL.forEach(k => de[k] = C.act[k].clone()); de.nSol = C.act.nSol.clone(); tt = 0; dur = s; };
  const mezcla = k => { const o = {}; NUM.forEach(n => o[n] = D.mez(de[n], a[n], k)); COL.forEach(n => o[n] = de[n].clone().lerp(a[n], k)); o.nSol = de.nSol.clone().lerp(a.nSol, k); return o; };

  const cu = { cen: { value: D.col(0) }, med: { value: D.col(0) }, hor: { value: D.col(0) }, astro: { value: D.col(0) }, dir: U.solDir, halo: { value: 1 }, estr: { value: 0 }, nub: { value: 0 }, nL: { value: D.col(0) }, nS: { value: D.col(0) }, luna: { value: 0 }, t: U.t, rayo: { value: 0 }, rayoDir: { value: D.v3(0, .3, -1) } };
  C.unif = cu;
  // el mismo cielo se pinta en la cúpula y se refleja en el agua
  C.GLSL = `uniform vec3 cen, med, hor, astro, dir; uniform float halo, luna, rayo; uniform vec3 rayoDir;
   vec3 cieloBase(vec3 d){ float h = max(d.y, 0.); vec3 c = mix(hor, med, smoothstep(0., .2, h)); c = mix(c, cen, smoothstep(.12, .75, h));
    float m = max(dot(d, dir), 0.); c += astro * halo * (pow(m, 5.) * .1 + pow(m, 22.) * .28 + pow(m, 160.) * .6); c += vec3(.5, .62, .9) * rayo * (.12 + .5 * pow(max(dot(d, normalize(rayoDir)), 0.), 6.)); return c; }`;
  C.cupula = () => { const o = new THREE.Mesh(new THREE.SphereGeometry(3800, 48, 24), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: cu,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p; }',
    fragmentShader: `varying vec3 d; uniform float estr, nub, t; uniform vec3 nL, nS; ${D.GLSL} ${C.GLSL}
     float den(vec2 p){ return fb2(p) * .8 + ru2(p * 7.3) * .07 + ru2(p * 15.) * .035; }
     void main(){ vec3 n = normalize(d); vec3 c = cieloBase(n); float m = max(dot(n, dir), 0.);
      // estrellas: tres tamaños, con parpadeo y una franja más poblada
      if(estr > .01){ vec3 q = n * 190.; vec3 f = floor(q); float r = h21(f.xy + f.z * 7.1); vec3 o = fract(q) - .5; float via = smoothstep(.35, .0, abs(dot(n, normalize(vec3(.6, .5, -.55)))) - .06); float e = step(1. - .004 - via * .006, r) * smoothstep(.42, .05, length(o)); e *= .55 + .45 * sin(t * (2. + r * 5.) + r * 600.); c += estr * e * vec3(.85, .92, 1.1) * (.4 + 2.2 * fract(r * 911.)) * smoothstep(.02, .3, n.y); c += estr * via * vec3(.05, .07, .13) * fb2(n.xz * 6.) * smoothstep(0., .4, n.y); }
      // disco del sol o de la luna
      float disco = mix(smoothstep(.99955, .99985, m) * 26., smoothstep(.99965, .9998, m) * 5., luna); if(luna > .5) disco *= .62 + .5 * ru2(n.xy * 160.); 
      // nubes: densidad en un plano alto; la diferencia hacia el astro da el borde encendido
      float al = max(n.y, 0.); vec2 p = n.xz / (al + .16) * 1.5 + vec2(t * .0035, t * .0018); float e0 = den(p * vec2(1., 1.7)), cob = 1. - nub; float dn = smoothstep(cob * .62 + .13, cob * .62 + .42, e0) * smoothstep(.0, .055, n.y);
      vec2 haciaSol = normalize(dir.xz + .0001) * .16; float e1 = den((p + haciaSol) * vec2(1., 1.7)); float luz = clamp(.45 + (e0 - e1) * 3.2, 0., 1.); luz = mix(luz * .75, 1., pow(m, 12.) * (1. - dn * .8));
      vec3 cn = mix(nS, nL, luz) + astro * pow(m, 30.) * (1. - dn) * 1.2; cn += vec3(.55, .68, 1.) * rayo * (.35 + 2. * pow(max(dot(n, normalize(rayoDir)), 0.), 8.)) * e0;
      c += astro * disco * (1. - dn * .93); c = mix(c, cn, dn * .92);
      gl_FragColor = vec4(c, 1.); }` })); o.renderOrder = -10; o.frustumCulled = false; return o; };

  // cada mundo tiene su luz principal, su relleno y su cúpula
  C.monta = (scene, { cupula = true } = {}) => {
    const sol = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(sol, sol.target, hemi); scene.fog = new THREE.FogExp2(0, .003);
    if (!D.baja) { sol.castShadow = true; const s = sol.shadow, r = D.segun(34, 26, 20); s.mapSize.setScalar(D.segun(2048, 1024, 512)); Object.assign(s.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 190 }); s.bias = -.0005; s.normalBias = .025; s.radius = 2; sol.userData.r = r; }
    const cu = cupula ? C.cupula() : null; if (cu) scene.add(cu); const ray = rayoMalla(); scene.add(ray); return { ray, sol, hemi, cupula: cu, scene };
  };
  // ---------- el rayo: un quebrado que se parte por la mitad una y otra vez, con ramas, desde la nube hasta donde cae ----------
  const uRay = { k: { value: 0 }, esc: U.esc }, NRA = 330; let gRay; const rayoMalla = () => { if (!gRay) { gRay = new THREE.BufferGeometry(); const f = (n, m) => new THREE.BufferAttribute(new Float32Array(NRA * 4 * n), n); gRay.setAttribute('position', f(3)); gRay.setAttribute('otro', f(3)); gRay.setAttribute('lado', f(2)); const I = []; for (let i = 0; i < NRA; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); gRay.setIndex(I); }
    const o = new THREE.Mesh(gRay, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: uRay, vertexShader: 'attribute vec3 otro; attribute vec2 lado; uniform float esc; varying float u, g; void main(){ vec4 a = viewMatrix * vec4(position, 1.), b = viewMatrix * vec4(otro, 1.); vec2 d = normalize((b.xy / -b.z - a.xy / -a.z) * (lado.x > 0. ? 1. : -1.) + 1e-6); g = lado.y; u = lado.x > 0. ? 1. : 0.; float w = (1.2 + 3.2 * g) * -a.z / esc * 2.; float s = abs(lado.x) > 1.5 ? 1. : -1.; a.xy += vec2(-d.y, d.x) * w * s; u = s; gl_Position = projectionMatrix * a; }', fragmentShader: 'varying float u, g; uniform float k; void main(){ float f = pow(1. - abs(u), 2.) * .35 + smoothstep(.45, .1, abs(u)); gl_FragColor = vec4(vec3(.62, .78, 1.) * f * k * (2. + 26. * g), 1.); }' })); o.frustumCulled = false; o.renderOrder = -4; o.visible = false; return o; };
  C.traza = cam => { const g = Math.atan2(cu.rayoDir.value.z, cu.rayoDir.value.x), r = 150 + Math.random() * 240, x = cam.x + Math.cos(g) * r, z = cam.z + Math.sin(g) * r, S = [], az = k => (Math.random() - .5) * k;
    const parte = (a, b, dv, n, gr) => { let L = [a, b]; for (let i = 0; i < n; i++, dv *= .54) { const M = [L[0]]; for (let j = 1; j < L.length; j++) M.push(L[j - 1].clone().lerp(L[j], .5).add(D.v3(az(dv), az(dv * .5), az(dv))), L[j]); L = M; } for (let j = 1; j < L.length; j++) S.push([L[j - 1], L[j], gr * (gr < .9 ? 1 - j / L.length * .8 : 1)]); return L; };
    const T = parte(D.v3(x + az(90), 230, z + az(90)), D.v3(x, -2, z), 62, 6, 1); for (let i = 0; i < 7; i++) { const p = T[6 + Math.random() * 44 | 0], l = 30 + Math.random() * 60; parte(p, D.v3(p.x + az(2) * l, p.y - l * (.4 + Math.random() * .7), p.z + az(2) * l), l * .34, 5, .3 + Math.random() * .2); }
    const P = gRay.attributes.position, O = gRay.attributes.otro, W = gRay.attributes.lado; for (let i = 0; i < NRA; i++) { const s = S[i]; for (let j = 0; j < 4; j++) { const k = i * 4 + j; if (!s) { P.setXYZ(k, 0, -999, 0); O.setXYZ(k, 0, -999, 1); continue; } const [a, b, q] = s, u = j < 2 ? a : b, w = j < 2 ? b : a; P.setXYZ(k, u.x, u.y, u.z); O.setXYZ(k, w.x, w.y, w.z); W.setXY(k, (j < 2 ? 1 : -1) * (j % 2 ? 2 : 1), q); } } P.needsUpdate = O.needsUpdate = W.needsUpdate = true; };
  let sigRayo = 3; C.tormenta = false; C.alRayo = () => {};
  C.relampago = (k = 1) => { C.rayo = k; const g = Math.random() * 6.28; cu.rayoDir.value.set(Math.cos(g), .25 + Math.random() * .3, Math.sin(g)); C.alRayo(k); C.traza(U.camPos.value); if (D.jugador) D.jugador.temblor = Math.max(D.jugador.temblor, .22 * k); };
  const dv = D.v3();
  C.paso = (dt, m, cam) => {
    if (a) { tt += dt; const k = Math.min(1, tt / dur); C.act = mezcla(k * k * (3 - 2 * k)); if (k >= 1) { C.act = a; a = null; } }
    if (C.tormenta && (sigRayo -= dt) < 0) { sigRayo = 3 + Math.random() * 6; C.relampago(.6 + Math.random() * .6); }
    C.rayo *= Math.exp(-dt * 4.2); const des = C.rayo * (Math.random() > .25 ? 1 : .3); uRay.k.value = des * 1.4 * (1 - C.dentro); if (m.ray) m.ray.visible = C.rayo > .03; U.viento.value = D.hacia(U.viento.value, 1 + 2.4 * C.lluvia, .8, dt);
    const q = C.act, e = q.el / 57.3, z = q.az / 57.3; dv.set(Math.sin(z) * Math.cos(e), Math.sin(e), -Math.cos(z) * Math.cos(e)); U.solDir.value.copy(dv); // az: 0 norte (−z), 180 sur (+z)
    if (C.giro) U.solDir.value.applyAxisAngle(D.v3(0, 1, 0), C.giro);
    const kl = Math.abs(q.luna * 2 - 1); // al pasar de sol a luna la luz se apaga y vuelve
    cu.cen.value.copy(q.cen); cu.med.value.copy(q.med); cu.hor.value.copy(q.hor); cu.astro.value.copy(q.sol).multiplyScalar(kl); cu.halo.value = q.halo; cu.estr.value = q.estr; cu.nub.value = q.nub; cu.nL.value.copy(q.nL); cu.nS.value.copy(q.nS); cu.luna.value = q.luna > .5 ? 1 : 0; cu.rayo.value = des;
    U.solCol.value.copy(q.sol).multiplyScalar(kl * Math.min(1.2, q.k * .4) * (1 - C.dentro)); U.contra.value = q.contra; U.nieblaSol.value.copy(D.col(0)).setRGB(q.nSol.x, q.nSol.y, q.nSol.z).multiplyScalar(1 - C.dentro);
    m.sol.color.copy(q.sol); m.sol.intensity = q.k * kl + des * 1.6; m.hemi.color.copy(q.hc); m.hemi.groundColor.copy(q.hs); m.hemi.intensity = (q.kh + des * 2.6) * (1 - C.dentro * .82);
    m.scene.fog.color.copy(q.nie).multiplyScalar(1 - C.dentro * .75); m.scene.fog.color.r += des * .05; m.scene.fog.color.g += des * .07; m.scene.fog.color.b += des * .1; m.scene.fog.density = q.fd * (C.fd || 1);
    U.lluvia.value = C.lluvia; { const f = 1 - C.dentro * .8; U.cieloA.value.copy(q.hor).lerp(q.med, .4).multiplyScalar(f); U.cieloB.value.copy(q.cen).lerp(q.med, .35).multiplyScalar(f); } U.humedad.value = D.hacia(U.humedad.value, C.lluvia > .1 ? 1 : 0, C.lluvia > .1 ? .3 : .05, dt); if (m.cupula) m.cupula.position.copy(cam);
    // la sombra sigue al jugador a saltos de un punto de su mapa: si no, los bordes hormiguean
    const s = m.sol, r = s.userData.r || 30, pz = r * 2 / (s.shadow.mapSize.x || 1024) * 4; s.target.position.set(Math.round(cam.x / pz) * pz, Math.round(cam.y / pz) * pz, Math.round(cam.z / pz) * pz); s.position.copy(s.target.position).addScaledVector(U.solDir.value, 90); s.target.updateMatrixWorld();
  };

  // ---------- lluvia: trazos que se reciclan alrededor de la cámara ----------
  C.lluviaMalla = () => { const n = D.segun(26000, 9000, 1500), R = D.azar(9), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = R.en(-14, 14), y = R.en(0, 16), z = R.en(-14, 14); p.set([x, y, z, x, y, z], i * 6); e[i * 2] = 0; e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('ex', new THREE.BufferAttribute(e, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, c: U.camPos, k: { value: 0 }, luz: { value: D.col(0) }, lp: { value: Array.from({ length: 3 }, () => D.v3()) }, lc: { value: Array.from({ length: 3 }, () => D.v3()) } }, vertexShader: 'attribute float ex; uniform float t; uniform vec3 c, lp[3], lc[3]; varying float a; varying vec3 lu; void main(){ vec3 p = position; vec3 v = vec3(2.6, -17., 1.2); p += v * t; p = mod(p - c + vec3(14., 8., 14.), vec3(28., 16., 28.)) - vec3(14., 8., 14.) + c; p += v * ex * .028; a = ex * smoothstep(14., 4., length(p.xz - c.xz)); lu = vec3(0.); for(int i = 0; i < 3; i++){ vec3 w = lp[i] - p; lu += lc[i] / (1. + dot(w, w)); } gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', fragmentShader: 'varying float a; varying vec3 lu; uniform float k; uniform vec3 luz; void main(){ gl_FragColor = vec4(luz + lu, a * k * ' + D.segun('.26', '.34', '.5') + '); }' });
    const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 20; o.onBeforeRender = () => { m.uniforms.k.value = C.lluvia; m.uniforms.luz.value.copy(C.act.hc).multiplyScalar(1.6 + C.rayo * 6); const L = D.mundo && D.mundo.luces; if (L) for (let i = 0; i < 3; i++) { const l = L.focos[i]; m.uniforms.lp.value[i].copy(l.position); m.uniforms.lc.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * .5); } }; o.paso = () => { o.visible = C.lluvia > .02; }; return o; };
})();
