// El mundo: terreno, agua, bosque, hierba, cabaña, cielo y luces. Metros; x derecha, y arriba, z hacia el sur.
// Lo demás solo le pregunta tres cosas: Mundo.alto(x,z,y), Mundo.agua(x,z) y Mundo.choca(x,z,y).
const Mundo = (() => {
  const nivel = Fotos.nivel, fina = nivel !== 'baja', LADO = 240, N = fina ? 160 : 96, PASO = LADO / N, YA = -1.2, CAB = { x: 10, z: -8 };
  const scene = new THREE.Scene(), v3 = (x, y, z) => new THREE.Vector3(x, y, z), S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const M = { scene, YA, CAB, uT: { value: 0 }, uContra: { value: 0 }, uSol: { value: v3(0, 1, 0) }, uCielo: { value: new THREE.Color() }, cols: [], sendero: [[0, 14], [3, 6], [8, -1], [10, -3.4]] };

  // ---------- azar fijo ----------
  // cada cosa del decorado lleva el suyo: si compartieran uno, añadir una piedra movería todos los árboles
  const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const ruido = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = S(0, 1, x - i), g = S(0, 1, z - j); return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g; };

  // ---------- forma del terreno ----------
  M.enSenda = (x, z) => { let m = 1e9; for (let i = 1; i < M.sendero.length; i++) { const [a, b] = M.sendero[i - 1], [c, d] = M.sendero[i], p = c - a, q = d - b, t = Math.max(0, Math.min(1, ((x - a) * p + (z - b) * q) / (p * p + q * q))); m = Math.min(m, Math.hypot(x - a - p * t, z - b - q * t)); } return m; };
  const forma = (x, z) => {
    let y = (ruido(x * .018, z * .018) - .35) * 14 + (ruido(x * .06, z * .06) - .5) * 2.6 + (ruido(x * .25, z * .25) - .5) * .25;
    y += S(80, 115, Math.hypot(x, z)) * 22;                                   // montes que cierran el mapa sin muros
    y = y * S(8, 34, Math.hypot(x - 5, z - 2)) + .2;                           // llano donde se empieza
    const l = Math.hypot((x + 34) / 1.5, z - 12); y += (-5 - y) * (1 - S(9, 21, l)); // el lago
    const c = Math.max(Math.abs(x - CAB.x) - 3.6, Math.abs(z - CAB.z) - 3.6, 0); return .2 + (y - .2) * S(0, 4, c); };
  const H = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = forma(i * PASO - LADO / 2, j * PASO - LADO / 2);
  // el suelo que se pisa sale de los mismos triángulos que se dibujan: con la fórmula original los pies flotarían o se hundirían
  M.campo = (x, z) => { const u = Math.max(0, Math.min(N - 1e-4, (x + LADO / 2) / PASO)), v = Math.max(0, Math.min(N - 1e-4, (z + LADO / 2) / PASO)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * (N + 1) + i, a = H[k], d = H[k + 1], b = H[k + N + 1], c = H[k + N + 2]; return f + g <= 1 ? a + (d - a) * f + (b - a) * g : c + (b - c) * (1 - f) + (d - c) * (1 - g); };
  M.agua = (x, z) => Math.max(0, YA - M.campo(x, z));

  // ---------- materiales ----------
  const mats = {}, mat = (n, o = {}, K = fina ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial) => mats[n] || (mats[n] = Fotos.viste(n, new K(K === THREE.MeshStandardMaterial ? { roughness: .9, ...o } : o))); M.mat = mat;
  const mece = m => { m.onBeforeCompile = s => { s.uniforms.vt = M.uT; s.vertexShader = 'uniform float vt;\n' + s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.);
#ifdef USE_INSTANCING
 mvPosition = instanceMatrix * mvPosition;
#endif
 mvPosition.xz += vec2(sin(vt * 1.7 + mvPosition.x * .5), cos(vt * 1.3 + mvPosition.z * .4)) * .09 * position.y * position.y;
 mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; return m; }; // a dos caras three voltea la normal y media hierba sale negra

  // ---------- suelo ----------
  { const g = new THREE.PlaneGeometry(LADO, LADO, N, N).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv, C = new Float32Array(p.count * 3), c = new THREE.Color(), verde = new THREE.Color(0x6d8044), seco = new THREE.Color(0x8a7d4c), barro = new THREE.Color(0x6b5a42);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H[i]); uv.setXY(i, x, z); c.copy(verde).lerp(seco, ruido(x * .05 + 9, z * .05)); c.lerp(barro, Math.max(1 - S(.5, 1.7, M.enSenda(x, z)), 1 - S(YA + .1, YA + .9, H[i]))); c.toArray(C, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); const ma = mat('hierba', { vertexColors: true }), antes = ma.onBeforeCompile; ma.onBeforeCompile = (s, r) => { antes.call(ma, s, r); s.vertexShader = 'varying float vLejos;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vLejos = length(mvPosition.xyz);'); s.fragmentShader = 'varying float vLejos;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * texture2D(map, vMapUv, 8.).rgb, smoothstep(12., 55., vLejos));'); }; ma.customProgramCacheKey = () => 'suelo'; // de lejos, color medio: si no, se ve la baldosa repetida
    const o = new THREE.Mesh(g, ma); o.receiveShadow = true; scene.add(o); }

  // ---------- agua ----------
  { const o = new THREE.Mesh(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2), M.lago = new THREE.MeshPhongMaterial({ color: 0x23403f, transparent: true, opacity: .86, shininess: 90, specular: 0x8899a0 })); o.position.set(-34, YA, 12); scene.add(o);
    M.lago.onBeforeCompile = s => { s.uniforms.vt = M.uT; s.uniforms.ci = M.uCielo; s.vertexShader = 'varying vec2 vA;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vA = position.xz;'); s.fragmentShader = 'uniform float vt; uniform vec3 ci; varying vec2 vA;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += ci * (.03 + .55 * pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 4.)); // sin el reflejo del cielo el agua sale negra').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n { vec2 o = vec2(cos(vA.x * 2.1 + vt * 1.2) + cos(vA.y * 3.3 + vA.x - vt * 1.7), cos(vA.y * 2.4 - vt) + cos(vA.x * 3.1 - vA.y + vt * 1.5)) * .035; normal = normalize(normal + (viewMatrix * vec4(o.x, 0., o.y, 0.)).xyz); }'); }; }

  // ---------- árboles ----------
  M.libre = (x, z, r = 0) => M.agua(x, z) === 0 && M.campo(x, z) > YA + .4 && M.enSenda(x, z) > 1.6 + r && Math.max(Math.abs(x - CAB.x), Math.abs(z - CAB.z)) > 4.6 + r;
  const troncos = new Map(), cl = (i, j) => i * 4096 + j; // por cuadros de 5 m, para mirar solo los de al lado
  { const R = azar(77), hoja = Flora.viste(new THREE.MeshLambertMaterial({ map: Flora.foto('hojas', 1024), alphaTest: .42, side: 2, vertexColors: true }), M), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = v3(0, 1, 0), c = new THREE.Color();
    const pon = (k, n, dist, tonos) => { const vs = Flora.ESP[k], L = vs.map(() => []); for (let i = 0, t = 0; i < n && t < n * 20; t++) { const a = R() * 6.283, d = dist[0] + (dist[1] - dist[0]) * Math.sqrt(R()), x = 5 + Math.cos(a) * d, z = 2 + Math.sin(a) * d; if (!M.libre(x, z, 1.2) || M.tronco(x, z, 1.6)) continue; const e = 1 + R() * .7; L[i++ % vs.length].push([x, M.campo(x, z) - .05, z, e, R() * 6.283, tonos[R() * tonos.length | 0]]); const w = cl(Math.floor(x / 5), Math.floor(z / 5)); if (!troncos.has(w)) troncos.set(w, []); troncos.get(w).push([x, z, .22 * e]); }
      vs.forEach((f, i) => { if (!L[i].length) return; const E = f(); [[E.madera, mat('tronco', { color: 0x86705c })], [E.hojas, hoja]].forEach(([g, mt], h) => { const o = new THREE.InstancedMesh(g, mt, L[i].length); L[i].forEach(([x, y, z, e, a, t], n) => { m.compose(v3(x, y, z), q.setFromAxisAngle(up, a), v3(e, e, e)); o.setMatrixAt(n, m); if (h) o.setColorAt(n, c.set(t).multiplyScalar(k === 'encina' ? 2.4 : 1.15)); }); o.castShadow = nivel === 'alta'; o.receiveShadow = !h; o.computeBoundingSphere(); scene.add(o); }); }); };
    M.tronco = (x, z, r) => { const i = Math.floor(x / 5), j = Math.floor(z / 5); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of troncos.get(cl(i + a, j + b)) || []) if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < (t[2] + r) ** 2) return true; return false; };
    const k = nivel === 'alta' ? 1 : nivel === 'movil' ? .6 : .35; pon('encina', 70 * k | 0, [13, 80], [0xc9d2b4, 0xe2e4bc, 0xb4c4a4]); pon('pino', 140 * k | 0, [22, 105], [0xc4d6c8, 0xe0e8cc, 0xb2cabc]); }

  // ---------- hierba ----------
  // solo existe alrededor de quien mira. El azar de cada mata depende de su casilla, así que al volver está igual
  if (fina) { const RA = nivel === 'alta' ? 24 : 15, CE = nivel === 'alta' ? .5 : .68, n = Math.ceil(Math.PI * RA * RA / CE / CE), g = Flora.matojo(11, nivel === 'alta' ? 16 : 11, 3, 1), o = new THREE.InstancedMesh(g, mece(new THREE.MeshLambertMaterial({ side: 2, vertexColors: true })), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = v3(0, 1, 0), p = v3(0, 0, 0), e = v3(0, 0, 0); o.frustumCulled = false; o.receiveShadow = true; scene.add(o); let ux = 1e9, uz = 1e9;
    M.prado = (x, z) => { if (Math.hypot(x - ux, z - uz) < 2) return; ux = x; uz = z; let k = 0; const c = Math.ceil(RA / CE), a = Math.round(x / CE), b = Math.round(z / CE); for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) { const r = h2(a + i, b + j), px = (a + i + r - .5) * CE, pz = (b + j + h2(b + j, a + i) - .5) * CE, d = Math.hypot(px - x, pz - z); if (d > RA || k >= n || ruido(px * .12, pz * .12) + r * .5 < .3 || !M.libre(px, pz, -1.1)) continue; const s = 1 - S(RA * .7, RA, d), t = .22 + r * .3; m.compose(p.set(px, M.campo(px, pz) - .02, pz), q.setFromAxisAngle(up, r * 40), e.set(t * 1.7 * s + .01, t * s + .01, t * 1.7 * s + .01)); o.setMatrixAt(k++, m); } o.count = k; o.instanceMatrix.needsUpdate = true; }; } else M.prado = () => {};

  // ---------- piezas y choques ----------
  M.caja = (x0, x1, y0, y1, z0, z1, m, choca = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat(m)); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); const uv = o.geometry.attributes.uv, n = o.geometry.attributes.normal, w = [x1 - x0, y1 - y0, z1 - z0]; for (let i = 0; i < uv.count; i++) { const X = Math.abs(n.getX(i)) > .5, Y = Math.abs(n.getY(i)) > .5; uv.setXY(i, uv.getX(i) * (X ? w[2] : w[0]), uv.getY(i) * (Y ? w[2] : w[1])); } o.geometry.userData.pisada = 1; o.castShadow = o.receiveShadow = true; scene.add(o); if (choca) { o.col = { x0, x1, y0, y1, z0, z1, on: true }; M.cols.push(o.col); } return o; };

  // ---------- cabaña (con puerta que se abre de verdad) ----------
  { const { x, z } = CAB, G = .2, b = M.caja; b(x - 3, x + 3, G - .5, G + .12, z - 3, z + 3, 'listones'); const s = G + .12, t = s + 2.6;
    b(x - 3, x + 3, s, t, z - 3, z - 2.8, 'listones'); b(x - 3, x - 2.8, s, t, z - 2.8, z + 2.8, 'listones'); b(x + 2.8, x + 3, s, s + .9, z - 2.8, z + 2.8, 'listones'); b(x + 2.8, x + 3, s + 1.9, t, z - 2.8, z + 2.8, 'listones'); b(x + 2.8, x + 3, s + .9, s + 1.9, z - 2.8, z - .6, 'listones'); b(x + 2.8, x + 3, s + .9, s + 1.9, z + .6, z + 2.8, 'listones');
    b(x - 3, x - .5, s, t, z + 2.8, z + 3, 'listones'); b(x + .5, x + 1.1, s, t, z + 2.8, z + 3, 'listones'); b(x + 2.3, x + 3, s, t, z + 2.8, z + 3, 'listones'); b(x + 1.1, x + 2.3, s, s + .9, z + 2.8, z + 3, 'listones'); b(x + 1.1, x + 2.3, s + 1.9, t, z + 2.8, z + 3, 'listones'); b(x - .5, x + .5, s + 2.1, t, z + 2.8, z + 3, 'listones'); b(x - .7, x + .7, G - .5, G + .06, z + 3, z + 3.6, 'piedra');
    for (const k of [-1, 1]) { const o = b(-1.95, 1.95, -.05, .05, -3.4, 3.4, 'madera', false); o.position.set(x + k * 1.72, t + .72, z); o.rotation.z = -k * .44; } // tejado a dos aguas
    for (const k of [-2.9, 2.9]) { const g = new THREE.Shape([new THREE.Vector2(-3, 0), new THREE.Vector2(3, 0), new THREE.Vector2(0, 1.42)]), o = new THREE.Mesh(new THREE.ShapeGeometry(g), mats.dos || (mats.dos = Fotos.viste('listones', new (fina ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ side: 2 })))); o.position.set(x, t, z + k); scene.add(o); }
    b(x - 2.6, x - 1, s + .7, s + .78, z - 2.6, z - 1.7, 'roble'); for (const [i, j] of [[-2.5, -2.5], [-1.1, -2.5], [-2.5, -1.8], [-1.1, -1.8]]) b(x + i - .04, x + i + .04, s, s + .7, z + j - .04, z + j + .04, 'roble', false);
    b(x + 1.2, x + 2.7, s, s + .45, z - 2.7, z - .4, 'roble'); const cama = b(x + 1.25, x + 2.65, s + .45, s + .58, z - 2.65, z - .45, 'roble', false); cama.material = new (fina ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ color: 0x8c3f36 });
    M.carta = new THREE.Mesh(new THREE.PlaneGeometry(.21, .29).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xe8e2d0 })); M.carta.position.set(x - 1.8, s + .785, z - 2.1); M.carta.rotation.y = .3; scene.add(M.carta);
    const eje = new THREE.Group(), hoja = b(0, 1, 0, 2.1, -.03, .03, 'puertaE', false); eje.position.set(x - .5, s, z + 2.9); eje.add(hoja); hoja.position.set(.5, 1.05, 0); scene.add(eje); const col = { x0: x - .5, x1: x + .5, y0: s, y1: s + 2.1, z0: z + 2.8, z1: z + 3, on: true }; M.cols.push(col);
    M.puerta = { pos: v3(x + .3, s + 1.05, z + 2.9), abierta: false, k: 0, col, paso(dt) { this.k += ((this.abierta ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 6)); eje.rotation.y = this.k * 1.75; col.on = this.k < .5; } };
    const l = M.farol = new THREE.PointLight(0xffb060, 0, 9, 1.6); l.position.set(x, s + 2.1, z - .6); scene.add(l); const bo = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), M.bombilla = new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); bo.position.copy(l.position); scene.add(bo); M.suelo = s; }
  M.enCabana = (x, z) => Math.abs(x - CAB.x) < 3 && Math.abs(z - CAB.z) < 3;

  // ---------- lo que pregunta el jugador ----------
  // en qué se apoya: el terreno, o la tapa de lo que quede hasta la altura de la rodilla
  M.alto = (x, z, y = 99) => { let s = M.campo(x, z); for (const c of M.cols) if (c.on && c.y1 > s && c.y1 <= y + .42 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) s = c.y1; return s; };
  M.choca = (x, z, y) => { if (Math.hypot(x, z) > 112) return true; for (const c of M.cols) if (c.on && y + .42 < c.y1 && y + 1.65 > c.y0 && x > c.x0 - .25 && x < c.x1 + .25 && z > c.z0 - .25 && z < c.z1 + .25) return true; return M.tronco(x, z, .22) || M.campo(x, z) - y > .75; };

  // ---------- cielo y horas ----------
  const HORAS = { amanecer: { a: 7, g: -60, sol: 0xffb27a, k: 1.7, cielo: 0x9fb6cc, suelo: 0x6a5c48, h: 1.9, arr: 0x5b7ea6, aba: 0xf2b890, nie: .011, exp: 1 }, dia: { a: 52, g: 35, sol: 0xfff1da, k: 2.7, cielo: 0xbcd6f2, suelo: 0x6f6a50, h: 1.6, arr: 0x3f7cc0, aba: 0xc4d8e6, nie: .006, exp: 1 }, tarde: { a: 6, g: 118, sol: 0xff8a48, k: 2, cielo: 0x9a94b4, suelo: 0x6a4c3c, h: 1.9, arr: 0x43517f, aba: 0xff9e5e, nie: .009, exp: 1 }, noche: { a: 38, g: 70, sol: 0x9db8e8, k: .55, cielo: 0x33466a, suelo: 0x141a1c, h: 1.5, arr: 0x070d1c, aba: 0x1b2a42, nie: .016, exp: 1.25 } };
  const sol = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); scene.add(sol, sol.target, hemi); scene.fog = new THREE.FogExp2(0, .01); if (fina) { sol.castShadow = true; const s = sol.shadow, r = 26; s.mapSize.setScalar(nivel === 'alta' ? 2048 : 1024); Object.assign(s.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 140 }); s.bias = -.0006; s.normalBias = .05; }
  const uc = { arr: { value: new THREE.Color() }, aba: { value: new THREE.Color() }, so: { value: new THREE.Color() }, ds: M.uSol, es: { value: 0 } }, cupula = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: uc, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; uniform vec3 arr, aba, so, ds; uniform float es; float h(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
   void main(){ vec3 n = normalize(d); float m = max(dot(n, ds), 0.); vec3 c = mix(aba, arr, pow(clamp(n.y, 0., 1.), .5)); c += so * (pow(m, 900.) * 3. + pow(m, 24.) * .3 + pow(m, 5.) * .12); vec3 q = floor(n * 210.); c += es * step(.9975, h(q)) * smoothstep(.55, .1, length(fract(n * 210.) - .5)) * smoothstep(0., .25, n.y); gl_FragColor = vec4(c, 1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }` })); cupula.renderOrder = -1; cupula.frustumCulled = false; scene.add(cupula);
  M.hora = h => { const q = HORAS[h] || HORAS.dia, a = q.a / 57.3, g = q.g / 57.3; M.h = h; M.uSol.value.set(Math.cos(a) * Math.sin(g), Math.sin(a), -Math.cos(a) * Math.cos(g)); sol.color.set(q.sol); sol.intensity = q.k; hemi.color.set(q.cielo); hemi.groundColor.set(q.suelo); hemi.intensity = q.h; scene.fog.color.set(q.aba); M.uCielo.value.set(q.aba); scene.fog.density = q.nie; uc.arr.value.set(q.arr); uc.aba.value.set(q.aba); uc.so.value.set(q.sol); uc.es.value = h === 'noche' ? 1.6 : 0; M.uContra.value = h === 'noche' ? .03 : .3; M.exp = q.exp; const noc = h !== 'dia'; M.farol.intensity = noc ? 9 : 0; M.bombilla.color.set(noc ? 0xffd9a0 : 0x554c40); };
  // la sombra sigue al jugador a saltos de un píxel de su mapa: si se mueve a pelo, los bordes hormiguean
  M.paso = (dt, x, y, z) => { M.uT.value += dt; M.puerta.paso(dt); M.prado(x, z); cupula.position.set(x, y, z); const t = 52 / (sol.shadow.mapSize.x || 1024) * 8; sol.target.position.set(Math.round(x / t) * t, y, Math.round(z / t) * t); sol.position.copy(sol.target.position).addScaledVector(M.uSol.value, 70); };
  M.hora('dia'); return M;
})();
