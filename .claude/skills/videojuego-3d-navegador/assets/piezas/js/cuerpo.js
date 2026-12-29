// el protagonista, el protagonista: solo se ve en los reflejos. Personaje inventado para el juego
// (moreno, barba cerrada, jersey gris de punto), sobre el esqueleto de gente.js.
{
  const C = Casa, v3 = (x, y, z) => new THREE.Vector3(x, y, z), az = (a, b) => a + Math.random() * (b - a);
  const TODO = new THREE.Group(); C.scene.add(TODO); TODO.visible = false;
  const sm = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; p.add(o); return o; }, gr = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const ropa = Gente.ropero(C, 'prota', { tono: 0xe6cdbb, arruga: .6, vaquero: 0x6b7280, barba1: 0x140d09, barba2: 0x5a3d2a, largo: .0135, pelo: 0x6e5c50, ceja: 0x8a7a70, zapato: 0xffffff }); Gente.relleno(ropa.vaquero); Gente.relleno(ropa.zapato); ropa.jersey = Gente.tela(C.fabrica('gente', { color: 0x3d413f, side: 2 }), 'jersey'); if ('roughness' in ropa.jersey) ropa.jersey.roughness = .96;
  const Y = Gente.crea('prota', ropa, o => { o.layers.set(Espejo.CAPA); o.layers.enable(0); o.castShadow = false; }), H = Y.H; TODO.add(Y.g); const M = { negro: C.M.negro, luz: new THREE.MeshBasicMaterial({ color: 0xffffff }) };
  const brazo = s => ({ h: H['h' + s], c: H['c' + s], m: H['m' + s] }), pierna = s => ({ h: H['l' + s], c: H['k' + s] }), B = { d: brazo('D'), i: brazo('I'), pd: pierna('D'), pi: pierna('I') }; // d = su derecha
  const movil = gr(B.d.m, .012, -.07, .012); sm(new THREE.BoxGeometry(.009, .15, .073), new THREE.MeshStandardMaterial({ color: 0x2b2e34, roughness: .35, metalness: .4 }), movil); { const t = C.h.tex(128, 256, (q, w, h) => { const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#1c2a3a'); s.addColorStop(1, '#0a0f16'); q.fillStyle = s; q.fillRect(0, 0, w, h); q.fillStyle = '#c9d6e2'; q.textAlign = 'center'; q.font = '34px sans-serif'; q.fillText('02:47', 64, 70); q.font = '11px sans-serif'; q.fillText('Sin servicio', 64, 92); q.beginPath(); q.arc(64, 210, 15, 0, 7); q.fill(); }), o = sm(new THREE.PlaneGeometry(.067, .142), new THREE.MeshBasicMaterial({ map: t, color: 0x8a8a8a }), movil, -.0051, 0, 0); o.rotation.y = -Math.PI / 2; } const led = sm(new THREE.CircleGeometry(.006, 18), M.luz, movil, .0052, -.058, .022); led.rotation.y = Math.PI / 2; const hal = sm(new THREE.CircleGeometry(.05, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv - .5; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); c.xy += position.xy * 3.; c.z += .03; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 u; uniform float k; void main(){ float r = length(u) * 2.; gl_FragColor = vec4(vec3(.85, .93, 1.) * k * (pow(max(0., 1. - r), 3.) * 1.6 + .02 / (r * r + .006) * max(0., 1. - r)), 1.); }' }), movil, .008, -.058, .022); hal.frustumCulled = false;

  TODO.traverse(o => { o.layers.set(Espejo.CAPA); o.layers.enable(0); });
  // el cuerpo en primera persona
  const yo = { on: false, co: 0, p: v3(0, 0, 0), a: [0, 0, 0, 0, 0] }; let pose = () => { }, enMi = () => { };
  let pes = 2, par = 0, bra = 0; const fw = v3(0, 0, 0);
  // coloca a el protagonista bajo la cámara con la postura del jugador
  C.prota = { g: TODO, partes: B, // ver(true): entero, para el espejo. ver(null): vuelve a como lo ves tú, sin cabeza y con los brazos por delante
    ver: v => { Gente.uYo.value = v === null ? yo.k || .1 : 0; if (v === null) { if (yo.on) enMi(); else TODO.visible = !!yo.al; return; } TODO.visible = v; H.cab.scale.setScalar(1); H.tor.scale.z = 1; H.tD.rotation.x = H.tI.rotation.x = 0; H.tor.rotation.x = 0; hal.visible = led.visible; if (v && yo.on) { TODO.position.copy(yo.p); pose(...yo.a); } },
    // al volante, visto desde fuera del coche
    conduce: (on, K) => { yo.al = on; if (!on) return; const r = K.g.rotation.y, p = K.g.localToWorld(v3(.24, 1.12, .34)); TODO.visible = true; Gente.uYo.value = .05; H.cab.scale.setScalar(1); H.tor.rotation.x = 0; hal.visible = led.visible = movil.visible = false; pose(true, 0, 0, 0, 0); TODO.position.set(p.x, p.y - (Y.alto || 1.66), p.z); TODO.rotation.y = Math.atan2(-Math.cos(r), Math.sin(r)); H.cab.rotation.set(0, K.gi * .6, 0); H.cue.rotation.x = 0; for (const [b, l] of [[B.d, 1], [B.i, -1]]) { b.h.rotation.set(-.95 + l * K.gi * .25, 0, 0); b.c.rotation.set(-.55, 0, l * .22); b.m.rotation.set(0, 0, 0); } Y.dedos('D', .7); Y.dedos('I', .7); },
    yo: (on, coge, dt) => { yo.on = on; yo.p.copy(TODO.position); yo.co += ((coge ? 1 : 0) - yo.co) * Math.min(1, dt * 8); yo.k = yo.J && yo.J.lin ? .34 : .1; Gente.uYo.value = on ? yo.k : 0; if (on) enMi(); else TODO.visible = false; }, pon: (cam, J, dt, tm) => {
    const sx = Math.sin(J.yaw), cz = Math.cos(J.yaw), sen = !!J.asiento, pit = J.pit; TODO.rotation.y = J.yaw + Math.PI; const ade = .1;
    TODO.position.set(cam.position.x + sx * ade, cam.position.y - (Y.alto || 1.66), cam.position.z + cz * ade);
    pes -= dt; if (pes < 0) { par = 1; pes = az(2.2, 5.5); } par = Math.max(0, par - dt * 7); const ci = Math.sin(par * Math.PI); Y.parpado(ci * .55 - pit * .12); if (Math.random() < dt * .5) Y.mira(az(-.03, .05), az(-.09, .09));
    H.cue.rotation.x = -pit * .35; H.cab.rotation.set(-pit * .4, 0, Math.sin(tm * .4) * .01); const res = Math.sin(tm * 1.5); H.tor.scale.z = 1 + res * .008;
    const an = J.fase, k = J.bob * (sen ? 0 : 1), s = Math.sin(an) * k; yo.J = J; yo.cam = cam; yo.a = [sen, s, an, k, pit]; bra += ((J.lin ? 1 : 0) - bra) * Math.min(1, dt * 7); led.visible = hal.visible = J.lin; movil.visible = J.tieneLin;
    pose(sen, s, an, k, pit); } };
  pose = (sen, s, an, k, pit) => {
    B.pd.h.rotation.x = sen ? -1.5 : s * .4; B.pi.h.rotation.x = sen ? -1.5 : -s * .4; B.pd.c.rotation.x = sen ? 1.5 : Math.max(0, -Math.cos(an)) * k * .5; B.pi.c.rotation.x = sen ? 1.5 : Math.max(0, Math.cos(an)) * k * .5;
    B.i.h.rotation.set(.04 + s * .3 + (sen ? -.5 : 0), 0, .1); B.i.c.rotation.set(-.2 - (sen ? .8 : 0), 0, 0);
    // el brazo derecho sube el móvil cuando alumbra
    B.d.h.rotation.set((.04 - s * .3 + (sen ? -.5 : 0)) * (1 - bra) - (.62 + pit * .5) * bra, 0, -.1 - .06 * bra); B.d.c.rotation.set((-.2 - (sen ? .8 : 0)) * (1 - bra) - 1.25 * bra, 0, .25 * bra); B.d.m.rotation.set(0, .5 * (1 - bra) - 1.35 * bra, 0); B.i.m.rotation.set(0, -.5, 0);
    // manos sueltas: los dedos apenas doblados, el meñique más que el índice
    Y.dedos('D', .13 + bra * .79, .2 + bra * .6); Y.dedos('I', .15, .2); };
  enMi = () => { const J = yo.J, cam = yo.cam; if (!J) return; const [sen, s, an, k, pit] = yo.a, sx = Math.sin(J.yaw), cz = Math.cos(J.yaw); TODO.visible = true; pose(sen, s, an, k, pit); H.cab.scale.setScalar(.001); H.cab.rotation.x = 0; H.cue.rotation.x = 0; hal.visible = false;
    const dn = Math.min(1, Math.max(0, (-pit - .35) / .7)), at = .13 + .12 * dn; H.tor.rotation.x = -.2 * dn; H.tor.scale.z *= 1 - .16 * dn; B.pd.h.rotation.x -= .4 * dn; B.pi.h.rotation.x -= .39 * dn; B.pd.c.rotation.x += .12 * dn; B.pi.c.rotation.x += .1 * dn; H.tD.rotation.x = H.tI.rotation.x = -.06 * dn; if (!sen) { B.i.h.rotation.x += .08 * dn; B.d.h.rotation.x += .08 * dn * (1 - bra); } TODO.position.set(cam.position.x + sx * at, cam.position.y - (Y.alto || 1.66) - .03, cam.position.z + cz * at); const c = yo.co, b = bra * (1 - c);
    // derecha: el móvil por delante, a la altura del pecho; las dos, si llevas algo. Siguen un poco a la mirada
    const g = Math.max(b, c); if (g > .01) { B.d.h.rotation.set(-(.72 * b + 1.05 * c + pit * .75 - .15 * dn) * g, 0, (-.1 + .02 * b) * (1 - c) - .02 * c); B.d.c.rotation.set(-(1.12 * b + .8 * c), 0, .12 * b + .2 * c); B.d.m.rotation.set(0, .5 * (1 - g) - 1.35 * b, 0); }
    // comer y beber: la mano derecha lleva la comida a la boca
    if (J.come) { const e = J.come, o = J.boca || 0; B.d.h.rotation.set(-(.95 + .2 * o + pit * .8) * e, 0, (-.02 + .1 * o) * e); B.d.c.rotation.set(-(1.25 + .3 * o) * e, 0, (.3 + .25 * o) * e); B.d.m.rotation.set(0, -.9 * e, 0); Y.dedos('D', .55, .5); }
    if (c > .01) { B.i.h.rotation.set(-(1.05 + pit * .75 - .15 * dn) * c, 0, .02 * c); B.i.c.rotation.set(-.8 * c, 0, -.2 * c); } movil.visible = J.tieneLin && c < .5 && !J.come; };
}
