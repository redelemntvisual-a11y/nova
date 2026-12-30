// DERIVA · gente: Elena, Mateo, los Guardianes de la Marea y los brazos de primera persona.
// Cuerpos con esqueleto (datos/gente.js). Miran a +z y, con todo a cero, tienen los brazos caídos.
(() => {
  const D = window.DERIVA, J = { cuerpos: D.DATOS.gente }, U = D.U;
  const lee = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const geos = new Map();
  const geometria = (cuerpo, pieza, lado = 0) => { // lado: −1 / +1 se queda solo con un brazo
    const id = cuerpo + pieza + lado; if (geos.has(id)) return geos.get(id); const c = J.cuerpos[cuerpo], d = pieza === 'lanza' ? c.lanza : c.piezas[pieza], q = lee(d.p, Int16Array), a = Float32Array.from(q, v => v / 14000), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.BufferAttribute(lee(d.n, Int8Array), 3, true)); g.setAttribute('tinte', new THREE.BufferAttribute(lee(d.c, Uint8Array), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(lee(d.j, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(lee(d.w, Uint8Array), 4, true));
    let I = lee(d.i, Uint16Array); if (lado) { const r = []; for (let i = 0; i < I.length; i += 3) if (a[I[i] * 3] * lado > 0) r.push(I[i], I[i + 1], I[i + 2]); I = Uint16Array.from(r); }
    g.setIndex(new THREE.BufferAttribute(I, 1)); geos.set(id, g); return g; };

  // ---------- material pintado: tonos planos de tres escalones, pincelada, brillo en metales y luz de canto ----------
  const RAMPA = (() => { const n = 64, d = new Uint8Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1); d[i] = 255 * (.10 + .62 * D.suave(.42, .66, x) + .28 * D.suave(.66, .96, x)); } const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const M = {}, nada = new THREE.DataTexture(new Uint8Array(4), 1, 1); nada.needsUpdate = true;
  const pintado = (id, cara, cuerpo) => { if (M[id]) return M[id]; const m = new THREE.MeshToonMaterial({ gradientMap: RAMPA, side: 2 }); m.name = id; const c = cara || { zc: 0, y0: 0, y1: 1 };
    const u = { tCara: { value: cara ? D.imagen(cara.foto, { rep: false }) : nada }, cajaC: { value: D.v3(c.zc, c.y0, c.y1) }, tCuerpo: { value: cuerpo ? D.imagen(cuerpo.foto, { rep: false }) : nada }, cajaB: { value: cuerpo ? D.v3(cuerpo.ancho, cuerpo.alto, 0) : D.v3(1, 1, 0) } };
    return M[id] = D.modifica(m, [], u, { id: 'pintado' + (cara ? 1 : 0) + (cuerpo ? 1 : 0), vIni: 'attribute vec4 tinte; varying vec4 vT; varying vec3 vR, vRn;', v: 'vT = tinte; vR = position; vRn = normal;',
      ini: `varying vec4 vT; varying vec3 vR, vRn; uniform sampler2D tCara, tCuerpo; uniform vec3 cajaC, cajaB, uSolV, uSolC;
       float h31(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
       float n31(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y), mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }`,
      color: `vec3 k_ = pow(vT.rgb, vec3(2.2)); float pi_ = n31(vR * vec3(70., 26., 70.) + n31(vR * 40.) * 2.); k_ *= mix(1., .84 + .3 * smoothstep(.3, .7, pi_), ${cara || cuerpo ? '.05' : '.18'});
       ${cuerpo ? 'vec4 cu_ = texture2D(tCuerpo, vec2((vR.x / cajaB.x + .5) * .5 + (vRn.z < 0. ? .5 : 0.), vR.y / cajaB.y)); k_ = mix(k_, cu_.rgb * (.75 + .4 * pi_), cu_.a);' : ''}
       ${cara ? 'vec2 cq_ = vec2(atan(vR.x, vR.z - cajaC.x) / 5.0265 + .5, (vR.y - cajaC.y) / (cajaC.z - cajaC.y)); vec4 ca_ = textureGrad(tCara, cq_, dFdx(vR.xy) / .55, dFdy(vR.xy) / .55); if(cq_.x > 0. && cq_.x < 1. && cq_.y > 0. && cq_.y < 1.) k_ = mix(k_, ca_.rgb, ca_.a);' : ''} diffuseColor.rgb = mix(vec3(dot(k_, vec3(.3, .59, .11))), k_, ${cara || cuerpo ? '.9' : '.84'});`,
      luz: `vec3 vv_ = normalize(vViewPosition); float ca_l = pow(1. - max(dot(normal, vv_), 0.), 3.); totalEmissiveRadiance += k_ * uSolC * ca_l * .22 * (.3 + .7 * max(dot(normal, uSolV) + .3, 0.)); float es_ = pow(max(dot(normal, normalize(uSolV + vv_)), 0.), 38.); totalEmissiveRadiance += vT.a * (es_ * uSolC * (k_ * 2.2 + .08) + k_ * smoothstep(.2, .9, normal.y) * uSolC * .12);` }); };

  // ---------- figura con esqueleto ----------
  const crea = (cuerpo, lado = 0) => {
    const C = J.cuerpos[cuerpo], g = new THREE.Group(), H = {}, mun = {}, L = []; for (const [n, p, x, y, z] of C.huesos) { const b = new THREE.Bone(); b.name = n; H[n] = b; mun[n] = D.v3(x, y, z); b.position.copy(mun[n]); if (p) b.position.sub(mun[p]); (p ? H[p] : g).add(b); L.push(b); }
    const sk = new THREE.Skeleton(L, L.map(b => new THREE.Matrix4().makeTranslation(-mun[b.name].x, -mun[b.name].y, -mun[b.name].z))), P = { g, H, mun, mallas: {} };
    for (const k in C.piezas) { const o = new THREE.SkinnedMesh(geometria(cuerpo, k, lado), k === 'piel' && (C.cara || C.pintura) ? pintado('piel' + cuerpo, C.cara, C.pintura) : pintado('ropa')); o.bind(sk, new THREE.Matrix4()); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); P.mallas[k] = o; }
    return P; };
  const lanzaDe = cuerpo => { const g = new THREE.Group(), o = new THREE.Mesh(geometria(cuerpo, 'lanza'), pintado('ropa')); o.castShadow = o.receiveShadow = true; g.add(o); return g; };
  // puño: las palmas miran al muslo; los dedos se cierran girando hacia dentro
  // pulgar: tres huesos hacia los que mirar en cada gesto. suelto: caído junto al índice; puño: cruza por encima de los dedos; canto: monta sobre el borde de algo plano
  const PUL0 = [[.031, -.0124, .018], [.0268, -.03, .023], [.0268, -.03, .023]].map(v => D.v3(...v).normalize()), PUL = { suelto: [[.42, -.8, .42], [.2, -.95, .22], [.12, -.98, .1]], puno: [[.72, -.42, .55], [.62, -.72, .3], [.1, -.92, -.38]], canto: [[.62, -.3, .72], [.86, -.5, .06], [.35, -.62, -.7]] }; for (const k in PUL) PUL[k] = PUL[k].map(v => D.v3(...v).normalize());
  const pa_ = D.v3(), pb_ = D.v3(), pq_ = new THREE.Quaternion(), pr_ = new THREE.Quaternion();
  const FLOJO = { index: .72, middle: .95, ring: 1.12, pinky: 1.2 }, ABRE = { index: .06, middle: .015, ring: -.03, pinky: -.08 };
  const dedos = (H, s, k, pulgar = k, canto = 0) => { const q = s === 'r' ? 1 : -1, l = 1 - D.suave(.55, .95, k); for (const f in FLOJO) { const e = k * D.mez(1, FLOJO[f], l); H[`${f}_01_${s}`].rotation.set(-ABRE[f] * l, 0, q * e * 1.15); H[`${f}_02_${s}`].rotation.z = q * e * 1.45; H[`${f}_03_${s}`].rotation.z = q * e * .9; }
    const u = D.suave(.1, .8, pulgar); pr_.identity(); for (let i = 0; i < 3; i++) { pa_.copy(PUL.suelto[i]).lerp(PUL.puno[i], u).lerp(PUL.canto[i], canto).normalize(); pa_.x *= q; pb_.copy(PUL0[i]); pb_.x *= q; pq_.setFromUnitVectors(pb_, pa_); const b = H[`thumb_0${i + 1}_${s}`]; b.quaternion.copy(pr_.invert()).multiply(pq_); pr_.copy(pq_); } };
  D.dedos = dedos;

  // ---------- posturas ----------
  const POSE = {
    quieta: { upperarm_l: [.04, 0, .06], upperarm_r: [.04, 0, -.06], lowerarm_l: [-.22, 0, 0], lowerarm_r: [-.22, 0, 0], thigh_l: [0, .06, .03], thigh_r: [0, -.06, -.03] },
    vara: { upperarm_r: [-.12, 0, -.42], lowerarm_r: [-1.2, 0, 0], upperarm_l: [.05, 0, .07], lowerarm_l: [-.25, 0, 0], thigh_l: [-.06, .1, .03], thigh_r: [.05, -.1, -.05], spine_01: [0, -.06, .02] },
    espada: { upperarm_r: [.12, 0, -.34], lowerarm_r: [-.75, 0, .1], upperarm_l: [.05, 0, .16], lowerarm_l: [-.35, 0, 0], thigh_l: [-.10, .14, .05], thigh_r: [.08, -.14, -.07], spine_01: [0, -.08, .03] },
    sentada: { y: -.62, thigh_l: [-1.95, .1, .08], thigh_r: [-1.9, -.12, -.08], calf_l: [1.95, 0, 0], calf_r: [1.9, 0, 0], foot_l: [-.1, 0, 0], foot_r: [-.1, 0, 0], spine_01: [.3, 0, 0], spine_02: [.12, 0, 0], neck_01: [-.2, 0, 0], upperarm_l: [-.95, 0, -.1], upperarm_r: [-.95, 0, .1], lowerarm_l: [-.75, .6, 0], lowerarm_r: [-.75, -.6, 0] },
    atada: { y: -.52, thigh_l: [-.45, .05, .06], thigh_r: [-.45, -.05, -.06], calf_l: [2.1, 0, 0], calf_r: [2.1, 0, 0], foot_l: [.7, 0, 0], foot_r: [.7, 0, 0], spine_01: [.12, 0, 0], neck_01: [.22, 0, 0], upperarm_l: [.55, 0, -.16], upperarm_r: [.55, 0, .16], lowerarm_l: [-.35, -.5, -.3], lowerarm_r: [-.35, .5, .3] },
    acecho: { y: -.3, spine_01: [.42, 0, 0], spine_02: [.14, 0, 0], neck_01: [-.42, 0, 0], thigh_l: [-1.15, .3, .16], thigh_r: [-.72, -.35, -.16], calf_l: [1.35, 0, 0], calf_r: [1.3, 0, 0], foot_l: [-.2, 0, 0], foot_r: [-.4, 0, 0], upperarm_r: [-.55, 0, -.3], lowerarm_r: [-1.25, 0, .1], upperarm_l: [-.3, 0, .3], lowerarm_l: [-.9, 0, 0] },
    guardia: { upperarm_r: [-.05, 0, -.4], lowerarm_r: [-1.25, 0, 0], upperarm_l: [0, 0, .08], lowerarm_l: [-.15, 0, 0], thigh_l: [0, .12, .05], thigh_r: [0, -.12, -.05] },
    cubre: { y: -.12, spine_01: [-.18, .25, 0], spine_02: [-.1, .12, 0], neck_01: [.3, .3, 0], upperarm_l: [-1.9, 0, -.12], lowerarm_l: [-1.1, 0, -1.4], upperarm_r: [-1.1, 0, .1], lowerarm_r: [-1.3, 0, .3], thigh_l: [-.35, .1, .05], thigh_r: [.25, -.1, -.08], calf_l: [.4, 0, 0], calf_r: [.3, 0, 0] },
    saluda: { upperarm_r: [-2.4, 0, -.35], lowerarm_r: [-.6, 0, 0], upperarm_l: [0, 0, .08], lowerarm_l: [-.15, 0, 0] },
  };
  D.POSE = POSE;
  const ANIMADOS = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'];
  // mancha suave bajo los pies: sin ella parecen flotar
  let gs, ms; const gSombra = () => gs = gs || new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), mSombra = () => ms = ms || new THREE.MeshBasicMaterial({ map: D.tHalo, color: 0x000000, transparent: true, opacity: .62, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  D.Persona = class {
    constructor(tipo, padre) { Object.assign(this, crea(tipo)); this.tipo = tipo; this.pose = 'quieta'; this.fase = Math.random() * 9; this.vel = 0; this.mira = null; this.habla = 0; this.yaw = 0; this.pos = this.g.position; this.y0 = this.H.pelvis.position.y; this.parp = 2; this.base0 = this.g.children[0].position.y; padre.add(this.g); { const b = this.pie = new THREE.Mesh(gSombra(), mSombra()); b.position.y = .035; b.renderOrder = 1; this.g.add(b); } dedos(this.H, 'l', .26, 0); dedos(this.H, 'r', .26, 0); }
    paso(dt) {
      const p = POSE[this.tipo === 'elena' && this.pose === 'vara' ? 'espada' : this.pose] || POSE.quieta, H = this.H, t = U.t.value, q = {}, v = this.vel, an = D.lim(v / 1.2), co = D.suave(2.2, 3.6, v), am = an * D.mez(.42, .85, co); this.fase += dt * D.mez(4.6, 9.5, co) * (an > .05 ? D.mez(.7, 1, an) : 0);
      const s = Math.sin(this.fase), c = Math.cos(this.fase); const re = Math.sin(t * 1.5 + this.yaw) * .012, k = D.mez(6, 13, an);
      const suma = (n, x, y = 0, z = 0) => { const a = q[n] || (q[n] = [0, 0, 0]); a[0] += x; a[1] += y; a[2] += z; }; for (const n of ANIMADOS) { const e = p[n]; q[n] = e ? [...e] : [0, 0, 0]; } if (an > .02) for (const n of ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r']) q[n] = q[n].map(x => x * (1 - an));
      suma('spine_02', re); suma('spine_03', re * .7); suma('neck_01', -re); suma('head', Math.sin(t * .43 + 2) * .03, Math.sin(t * .31) * .05);
      if (an > .02) { suma('thigh_l', -s * am - .08 * an - .2 * co); suma('thigh_r', s * am - .08 * an - .2 * co); suma('calf_l', (Math.max(0, c) * .95 + .1) * an * D.mez(.8, 1.5, co)); suma('calf_r', (Math.max(0, -c) * .95 + .1) * an * D.mez(.8, 1.5, co)); suma('foot_l', Math.max(0, -c) * .2 * an); suma('foot_r', Math.max(0, c) * .2 * an); suma('spine_01', .05 * an + .16 * co, s * .07 * an); suma('spine_03', 0, -s * .12 * an); const br = this.pose === 'vara' || this.pose === 'acecho' || this.pose === 'guardia' ? .25 : 1; suma('upperarm_l', s * am * .8 - .1 * co); suma('upperarm_r', -s * am * .8 * br - .1 * co); suma('lowerarm_l', -.25 * an - .9 * co); suma('lowerarm_r', (-.25 * an - .9 * co) * br); }
      if (this.habla > 0) { this.habla -= dt; suma('head', Math.sin(t * 5.1) * .035, Math.sin(t * 2.3) * .06, Math.sin(t * 3.1) * .025); if (this.pose !== 'atada') { suma('upperarm_l', -.22 - .12 * Math.sin(t * 2.1), 0, .06); suma('lowerarm_l', -.75 - .3 * Math.sin(t * 2.7)); suma('hand_l', 0, 0, .3 * Math.sin(t * 3.3)); } }
      if (this.mira) { const o = this.pos, dy = D.difAng(this.g.rotation.y, Math.atan2(this.mira.x - o.x, this.mira.z - o.z)), y = D.lim(dy, -1.1, 1.1), al = o.y + (this.tipo === 'elena' ? 1.48 : 1.6) + (p.y || 0) * .9, ps = D.lim(-Math.atan2(this.mira.y - al, Math.hypot(this.mira.x - o.x, this.mira.z - o.z)), -.5, .5); if (Math.abs(dy) < 2) { suma('neck_01', ps * .4, y * .4); suma('head', ps * .6, y * .5); suma('spine_03', 0, y * .15); } }
      for (const n in q) { const r = H[n].rotation, a = q[n]; r.x = D.hacia(r.x, a[0], k, dt); r.y = D.hacia(r.y, a[1], k, dt); r.z = D.hacia(r.z, a[2], k, dt); }
      const yb = this.y0 + (p.y || 0) * (1 - an) + an * (Math.abs(c) - .6) * .035 * (1 + co); H.pelvis.position.y = D.hacia(H.pelvis.position.y, yb, k, dt);
      if (an > .05) { let lo = 9; H.pelvis.updateWorldMatrix(true, true); for (const s of 'lr') for (const z of [-.055, .2]) lo = Math.min(lo, pa_.set(0, -this.mun['foot_' + s].y, z).applyMatrix4(H['foot_' + s].matrixWorld).y - this.g.position.y); this.apoyo = D.hacia(this.apoyo || 0, D.lim(-lo + (this.apoyo || 0), -.2, .2), 45, dt); } else this.apoyo = D.hacia(this.apoyo || 0, 0, 10, dt); this.g.children[0].position.y = this.base0 + this.apoyo; // el pie más bajo pisa el suelo
      this.g.rotation.y += D.difAng(this.g.rotation.y, this.yaw) * (1 - Math.exp(-7 * dt));
      if (this.vara) this.vara.visible = this.pose === 'vara' || this.pose === 'guardia' || this.pose === 'acecho' || this.pose === 'cubre'; if (this.extra) this.extra(dt);
    }
    // camina hacia un punto por el suelo del mundo; devuelve la distancia que falta
    ve(x, z, vel, dt, mundo) { const p = this.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .05) { this.vel = D.hacia(this.vel, 0, 8, dt); return d; } const v = Math.min(vel, d * 3); this.vel = D.hacia(this.vel, v, 6, dt); this.yaw = Math.atan2(dx, dz); const f = this.vel * dt / d; let nx = p.x + dx * Math.min(1, f), nz = p.z + dz * Math.min(1, f); if (mundo && mundo.tronco && mundo.tronco(nx, nz, .3)) { const a = this.yaw + 1.2; nx = p.x + Math.sin(a) * this.vel * dt; nz = p.z + Math.cos(a) * this.vel * dt; } p.x = nx; p.z = nz; if (mundo) p.y = D.hacia(p.y, mundo.alto(p.x, p.z, p.y + .6), 14, dt); return d; }
    para(dt) { this.vel = D.hacia(this.vel, 0, 8, dt); }
  };

  // ---------- lo que llevan en la mano ----------
  // lo que se sujeta va colgado del hueso de la mano; el mango sigue la dirección del pulgar
  const enMano = (P, s, o, gx = Math.PI / 2) => { const n = new THREE.Group(); n.position.set(s === 'r' ? .032 : -.032, -.088, .012); n.rotation.set(gx, 0, 0); n.add(o); P.H['hand_' + s].add(n); return n; };

  // la lanza se sostiene de pie aunque la mano gire
  const derecha = (P, inc, l, largo) => { const q = new THREE.Quaternion(), e = new THREE.Quaternion(), u = new THREE.Euler(0, 0, 0, 'YXZ'), w = D.v3(); return () => { if (!P.vara.visible) return; P.H.hand_r.getWorldQuaternion(q).invert(); u.set(inc, P.g.rotation.y, 0); P.vara.quaternion.copy(q).multiply(e.setFromEuler(u)); if (!largo) return; P.vara.getWorldPosition(w); l.position.y = D.hacia(l.position.y, P.pose === 'acecho' ? .1 : largo / 2 + (P.g.position.y - w.y) / P.g.scale.y, 9, 1 / 60); }; };
  const armada = (tipo, padre, largo, inc) => { const P = new D.Persona(tipo, padre), l = lanzaDe(tipo); l.position.y = largo ? -.2 : 0; P.vara = enMano(P, 'r', l, 0); dedos(P.H, 'r', .95, 1); P.extra = derecha(P, inc, l, largo); return P; };
  // Elena lleva la espada en la mano o, si no la usa, en su vaina
  D.creaElena = padre => { const P = armada('elena', padre, 0, 1.95), f = J.cuerpos.elena.funda, o = lanzaDe('elena'), m = f.m, b = P.mun.pelvis; o.matrixAutoUpdate = false; o.matrix.set(m[0][0], m[0][1], m[0][2], f.p[0] - b.x, m[1][0], m[1][1], m[1][2], f.p[1] - b.y, m[2][0], m[2][1], m[2][2], f.p[2] - b.z, 0, 0, 0, 1); P.H.pelvis.add(o);
    { // la lanza a la espalda y, al cinto, una daga de hueso
      const l = lanzaDe('guardian'), c = P.mun.spine_03; l.position.set(-c.x, 1.2 - c.y, -.19 - c.z); l.rotation.set(-.05, .3, .5); l.scale.setScalar(.92); P.H.spine_03.add(l); P.lanza = l;
      const d = new THREE.Group(), hu = new THREE.MeshStandardMaterial({ color: 0xe6d9b8, roughness: .6 }), cu = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: .85 }), q = (g, m, y) => { const k = new THREE.Mesh(g, m); k.position.y = y; k.castShadow = true; d.add(k); }; q(D.cil(.021, .008, .17, 7), cu, -.09); q(D.cil(.03, .03, .014, 8), hu, 0); q(D.cil(.013, .016, .1, 7), hu, .055); q(new THREE.SphereGeometry(.021, 8, 6), hu, .112); d.position.set(-Math.sign(f.p[0]) * .1, .99 - b.y, .135 - b.z); d.rotation.set(-.12, 0, -Math.sign(f.p[0]) * .55); P.H.pelvis.add(d); }
    const e = P.extra; P.extra = dt => { e(dt); o.visible = !P.vara.visible; }; return P; };
  D.creaMateo = padre => new D.Persona('mateo', padre);
  D.creaGuardian = (padre, i = 0) => { const P = armada('guardian', padre, 1.56, .03), R = D.azar(i * 17 + 3); P.g.scale.setScalar(.95 + R() * .1); P.pose = 'guardia'; const m = new THREE.MeshBasicMaterial({ color: 0xffffff }); P.ojos = m; P.noche = 0; const ps = P.paso; P.paso = function (dt) { ps.call(this, dt); const c = D.cielo.act, n = c && c.luna !== undefined ? c.luna : 1; P.noche = D.hacia(P.noche, n, 2, dt); m.color.setScalar(.03 + 1.6 * P.noche); for (const h of P.brillo) { h.visible = P.noche > .05; h.material.opacity = P.noche * (.75 + .25 * Math.sin(D.U.t.value * .9 + i)); } }; P.brillo = []; for (const [x, y, z] of J.cuerpos.guardian.ojos) { const o = new THREE.Mesh(new THREE.CircleGeometry(.0075, 10), m); o.position.set(x, y, z).sub(P.mun.head); P.H.head.add(o); const h = D.halo(0x9fe6ff, .17, 1.5); h.position.copy(o.position); h.position.z += .03; P.H.head.add(h); P.brillo.push(h); } return P; };

  D.creaBrazo = s => { const P = crea('brazo', s === 'r' ? -1 : 1); return P; };
})();
