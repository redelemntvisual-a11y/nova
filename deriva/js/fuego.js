// DERIVA · fuego: llamas, pavesas, humo, halos y el reparto de luces cálidas entre los focos disponibles.
(() => {
  const D = window.DERIVA, U = D.U;
  const FN = 'float n3(vec2 p){ return ru2(p) * .6 + ru2(p * 2.1 + 3.) * .3 + ru2(p * 4.3) * .1; }';
  // la llama es un plano que gira hacia la cámara; con instancias sirve para toda una canaleta
  const uLlama = { t: U.t, viento: U.viento };
  const matLlama = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uLlama, side: 2,
    vertexShader: `attribute vec4 dato; varying vec2 u; varying float s, k; uniform float viento; void main(){ u = uv; s = dato.w; k = dato.z; vec4 c = modelMatrix * vec4(0., 0., 0., 1.);
     #ifdef USE_INSTANCING
      c = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
     #endif
     vec3 dr = normalize(cross(vec3(0., 1., 0.), cameraPosition - c.xyz)); vec3 w = c.xyz + dr * position.x * dato.x * k + vec3(0., 1., 0.) * position.y * dato.y * k; w.x += position.y * position.y * .12 * dato.y * viento * k; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `varying vec2 u; varying float s, k; uniform float t; ${D.GLSL} ${FN}
     void main(){ if(k < .01) discard; vec2 p = u; float y = p.y; p.x = (p.x - .5) * 2.; float ti = t * 1.35 + s * 17.; p.x += (n3(vec2(p.x * 1.6 + s * 9., y * 2.2 - ti * 1.6)) - .5) * 1.15 * y; float an = mix(.62, .06, pow(y, .8)); float f = 1. - smoothstep(an * .25, an, abs(p.x)); float n = n3(vec2(p.x * 2.6 + s * 5., y * 2.4 - ti * 2.4)); f *= smoothstep(1., .25, y + (1. - n) * .75); f *= smoothstep(0., .1, y); f = pow(f, 1.25);
     vec3 c = mix(vec3(1.5, .16, .015), vec3(3.2, 1.05, .16), smoothstep(.1, .6, f)); c = mix(c, vec3(4.4, 2.9, 1.1), smoothstep(.6, 1., f)); c += vec3(.05, .12, .5) * smoothstep(.16, .0, y) * f; gl_FragColor = vec4(c * f, 1.); }` });
  const planoL = () => { const g = new THREE.PlaneGeometry(1, 1, 1, 5); g.translate(0, .5, 0); return g; };
  const dato = (n, f) => new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => f(i >> 2)[i & 3]), 4);

  const tHalo = D.lienzo(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.42)'); g.addColorStop(.45, 'rgba(255,255,255,.11)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const tHumo = D.lienzo(128, 128, (c, w) => { const R = D.azar(3); for (let i = 0; i < 26; i++) { const x = w / 2 + R.en(-24, 24), y = w / 2 + R.en(-24, 24), r = R.en(14, 34), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } });
  D.halo = (color, tam, k = 1) => { const m = new THREE.SpriteMaterial({ map: tHalo, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }); m.color.multiplyScalar(k); const s = new THREE.Sprite(m); s.scale.setScalar(tam); s.renderOrder = 8; return s; };

  // ---------- reparto de luces: muchas lumbres, pocos focos ----------
  D.Luces = class {
    constructor(scene, n = D.segun(6, 5, 3)) { this.focos = Array.from({ length: n }, () => { const l = new THREE.PointLight(0xffffff, 0, 20, 1.7); scene.add(l); return l; }); this.L = []; this.asig = this.focos.map(() => null); }
    pon(o) { const l = Object.assign({ pos: D.v3(), color: D.col(0xff9238), k: 10, alc: 14, titila: 1, on: 1, f: Math.random() * 99, niv: 0 }, o); if (!(l.color instanceof THREE.Color)) l.color = D.col(l.color); { const c = l.color; if (c.r > c.g && c.g > c.b) { c.g = Math.min(c.r * .8, c.g * 1.32 + .02); c.b = Math.min(c.g * .7, c.b * 1.7 + .02); } } // el fuego ilumina en ámbar, no en rojo
      this.L.push(l); return l; }
    paso(dt, cam) {
      const t = U.t.value; for (const l of this.L) { l.niv = D.hacia(l.niv, l.on, 5, dt); const p = l.de ? l.de.getWorldPosition(l.pos) : l.pos; l.peso = l.niv * l.k * l.alc / (12 + p.distanceToSquared(cam)) * (l.prio || 1); }
      const top = this.L.filter(l => l.peso > .004).sort((a, b) => b.peso - a.peso).slice(0, this.focos.length);
      // cada foco conserva su lumbre mientras siga entre las elegidas: así no hay saltos
      this.focos.forEach((f, i) => { if (this.asig[i] && !top.includes(this.asig[i])) this.asig[i] = null; }); for (const l of top) if (!this.asig.includes(l)) { const i = this.asig.indexOf(null); if (i >= 0) { this.asig[i] = l; this.focos[i].userData.e = 0; } }
      this.focos.forEach((f, i) => { const l = this.asig[i]; if (!l) { f.intensity = 0; return; } f.userData.e = D.hacia(f.userData.e || 0, 1, 7, dt); const s = t * 9 + l.f * 7, ti = 1 + l.titila * (.11 * Math.sin(s) + .08 * Math.sin(s * 2.37 + 1) + .07 * Math.sin(s * 5.1) + .05 * Math.sin(s * .41)); f.position.copy(l.pos); if (l.titila) { f.position.x += Math.sin(s * 1.3) * .03 * l.titila; f.position.y += Math.sin(s * 1.9) * .03 * l.titila; } f.color.copy(l.color); f.distance = l.alc; f.intensity = 1.35 * l.k * l.niv * ti * f.userData.e; });
    }
  };

  // ---------- partículas sencillas con vida propia (pavesas, humo, espuma, luciérnagas) ----------
  D.Particulas = class {
    constructor(padre, { n = 60, tex = tHalo, suma = true, color = 0xffffff, tam = .1, orden = 9, niebla = true } = {}) {
      this.n = n; this.P = new Float32Array(n * 3).fill(-999); this.D = new Float32Array(n * 4); this.v = new Float32Array(n * 3); this.vida = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.i = 0; this.cfg = new Array(n);
      const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('d', new THREE.BufferAttribute(this.D, 4)); // d: tamaño, opacidad, giro, brillo
      this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: suma ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: tex }, c: { value: D.col(color) }, esc: U.esc }, vertexShader: 'attribute vec4 d; varying vec4 vd; uniform float esc; void main(){ vd = d; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(d.x * esc / max(-p.z, .2), 900.); }', fragmentShader: 'uniform sampler2D map; uniform vec3 c; varying vec4 vd; void main(){ if(vd.y < .003) discard; vec2 q = gl_PointCoord - .5; float a = vd.z; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q + .5; vec4 t = texture2D(map, q); gl_FragColor = vec4(c * vd.w, t.a * vd.y); }' });
      this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = orden; padre.add(this.o);
    }
    suelta(x, y, z, { vx = 0, vy = 0, vz = 0, vida = 1, tam = .1, crece = 1, op = 1, grav = 0, roce = 0, vuela = 0, brillo = 1 } = {}) { const i = this.i; this.i = (i + 1) % this.n; this.P.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.vida[i] = this.max[i] = vida; this.cfg[i] = { tam, crece, op, grav, roce, vuela, brillo, f: Math.random() * 99 }; this.D[i * 4 + 2] = Math.random() * 6.28; }
    paso(dt) { const { P, v, D: d } = this; let vivo = false; for (let i = 0; i < this.n; i++) { if (this.vida[i] <= 0) { d[i * 4 + 1] = 0; continue; } vivo = true; const c = this.cfg[i], k = 1 - (this.vida[i] -= dt) / this.max[i], j = i * 3; v[j + 1] -= c.grav * dt; const r = Math.exp(-c.roce * dt); v[j] *= r; v[j + 1] *= r; v[j + 2] *= r; const w = c.vuela; P[j] += (v[j] + Math.sin(U.t.value * 3 + c.f) * w) * dt; P[j + 1] += v[j + 1] * dt; P[j + 2] += (v[j + 2] + Math.cos(U.t.value * 2.6 + c.f) * w) * dt; d[i * 4] = c.tam * D.mez(1, c.crece, k); d[i * 4 + 1] = c.op * Math.min(1, k * 8) * (1 - k * k); d[i * 4 + 3] = c.brillo; } this.o.visible = vivo; if (vivo) { this.g.attributes.position.needsUpdate = true; this.g.attributes.d.needsUpdate = true; } }
  };
  D.tHumo = tHumo; D.tHalo = tHalo;

  // ---------- una lumbre completa ----------
  // tam 1 = hoguera de un metro. Antorcha .3, farol .1
  D.Fuego = class {
    constructor(padre, luces, { x = 0, y = 0, z = 0, tam = 1, k = 26, alc = 17, humo = true, halo = 1, on = 1, color = 0xff8a34, pavesas = true, prio = 1 } = {}) {
      const g = this.g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); this.tam = tam; this.on = on; this.niv = on; this.k = k; this.escala = 1;
      const n = tam > .5 ? 5 : 2, R = D.azar(7 + (x * 13 + z * 7 | 0) * (x * 13 + z * 7 | 0)), geo = new THREE.InstancedBufferGeometry(); const b = planoL(); geo.index = b.index; geo.attributes.position = b.attributes.position; geo.attributes.uv = b.attributes.uv; this.base = Array.from({ length: n }, (_, i) => [tam * (i ? R.en(.5, .8) : 1), tam * (i ? R.en(.8, 1.25) : 1.55), 1, R()]);
      this.dat = dato(n, i => this.base[i]); geo.setAttribute('dato', this.dat); const M = new THREE.InstancedMesh(geo, matLlama, n); for (let i = 0; i < n; i++) M.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i ? R.en(-.24, .24) * tam : 0, 0, i ? R.en(-.24, .24) * tam : 0)); M.frustumCulled = false; M.renderOrder = 7; g.add(M); this.llama = M;
      if (halo) { this.halo = D.halo(color, tam * 5.2 * halo, .28); this.halo.position.y = tam * .7; this.h0 = this.halo.material.color.clone(); g.add(this.halo); }
      if (luces) this.luz = luces.pon({ pos: D.v3(x, y + tam * .8, z), k, alc, color, on, titila: 1, prio });
      this.nodo = new THREE.Object3D(); this.nodo.position.y = tam * .8; g.add(this.nodo); if (this.luz) this.luz.de = this.nodo;
      if (pavesas && !D.baja && tam > .2) this.pav = new D.Particulas(padre, { n: tam > .5 ? 46 : 16, color: 0xff7a28 }); if (humo && !D.baja) this.hum = new D.Particulas(padre, { n: 26, tex: tHumo, suma: false, color: 0x2a2624, orden: 6 }); this.ac = 0; this.ah = 0;
    }
    paso(dt, lejos = 0) {
      this.niv = D.hacia(this.niv, this.on, 2.5, dt); const v = this.niv * this.escala; this.g.visible = v > .02; if (this.luz) { this.luz.on = this.on; this.luz.k = this.k * (.35 + .65 * this.escala); }
      for (let i = 0; i < this.base.length; i++) this.dat.array[i * 4 + 2] = v; this.dat.needsUpdate = true; if (this.halo) this.halo.material.color.copy(this.h0).multiplyScalar(v * (.9 + .1 * Math.sin(U.t.value * 11)) * (D.cielo.act.estr > .3 || D.cielo.act.luna > .5 ? 1 : .35));
      const w = this.g.getWorldPosition(tmp); if (lejos < 60 && v > .1) { const s = this.tam, r = () => (Math.random() - .5) * s * .6; if (this.pav && (this.ac += dt * 13 * s) > 1) { this.ac = 0; const L = this.pav.o.parent.worldToLocal(w.clone()); this.pav.suelta(L.x + r(), L.y + s * .6, L.z + r(), { vy: 1.2 + Math.random() * 1.4, vx: r() * .6 + .25, vz: r() * .6, vida: 1.2 + Math.random() * 1.8, tam: .035, vuela: .7, brillo: 6 }); } if (this.hum && (this.ah += dt * 3.2) > 1) { this.ah = 0; const L = this.hum.o.parent.worldToLocal(w.clone()); this.hum.suelta(L.x + r() * .5, L.y + s * 1.5, L.z + r() * .5, { vy: .9, vx: .3, vida: 5, tam: s * .8, crece: 4, op: .2 }); } }
      if (this.pav) this.pav.paso(dt); if (this.hum) this.hum.paso(dt);
    }
  };
  const tmp = D.v3();
  // hilera de llamas que se enciende poco a poco (canaleta de aceite). puntos: [{x,y,z,t}] con t = cuándo prende
  D.Reguero = class { constructor(padre, pts, tam = .5) { const n = pts.length, b = planoL(), geo = new THREE.InstancedBufferGeometry(), R = D.azar(31); geo.index = b.index; geo.attributes.position = b.attributes.position; geo.attributes.uv = b.attributes.uv; this.pts = pts; this.dat = dato(n, () => [tam * R.en(.7, 1.2), tam * R.en(.8, 1.5), 0, R()]); geo.setAttribute('dato', this.dat); const M = this.o = new THREE.InstancedMesh(geo, matLlama, n); pts.forEach((p, i) => M.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z))); M.frustumCulled = false; M.renderOrder = 7; padre.add(M); this.t = -1; }
    prende() { if (this.t < 0) this.t = 0; } paso(dt) { if (this.t < 0) return; this.t += dt; if (this.t > 60) return; this.pts.forEach((p, i) => { this.dat.array[i * 4 + 2] = D.suave(p.t, p.t + 1.1, this.t); }); this.dat.needsUpdate = true; } };

  // haz de luz visible: tubo con polvo flotando. radios en metros
  D.haz = (a, b, r1, r2, color, k = 1) => { const l = a.distanceTo(b), g = new THREE.CylinderGeometry(r2, r1, l, 24, 1, true); g.translate(0, l / 2, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: U.t, c: { value: D.col(color) }, k: { value: k }, l: { value: l } }, vertexShader: 'varying vec2 u; varying vec3 n, v, w; void main(){ u = uv; n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); v = -p.xyz; w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec2 u; varying vec3 n, v, w; uniform float t, k, l; uniform vec3 c; ${D.GLSL} void main(){ float f = pow(abs(dot(normalize(n), normalize(v))), 2.2); float p = .55 + .75 * fb2(vec2(w.x * .8 + w.z * .8 + t * .05, w.y * .5 - t * .09)); gl_FragColor = vec4(c * f * p * k * smoothstep(0., .04, u.y) * smoothstep(1., .82, u.y), 1.); }` });
    const o = new THREE.Mesh(g, m); o.position.copy(a); o.quaternion.setFromUnitVectors(D.v3(0, 1, 0), b.clone().sub(a).normalize()); o.renderOrder = 9; o.frustumCulled = false; o.k = m.uniforms.k; o.apunta = (a, b) => { o.position.copy(a); const d = b.clone().sub(a), n = d.length(); o.scale.y = n / l; o.quaternion.setFromUnitVectors(D.v3(0, 1, 0), d.normalize()); }; return o; };
})();
