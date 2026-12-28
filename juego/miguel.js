// Miguel, el protagonista: solo se ve en los reflejos. Personaje inventado para el juego
// (moreno, barba cerrada, jersey gris de punto), sobre el esqueleto de gente.js.
{
  const C = Casa, v3 = (x, y, z) => new THREE.Vector3(x, y, z), az = (a, b) => a + Math.random() * (b - a);
  const TODO = new THREE.Group(); C.scene.add(TODO); TODO.visible = false;
  const sm = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; p.add(o); return o; }, gr = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const ropa = Gente.ropero(C, 'miguel', { tono: 0xe6cdbb, arruga: .6, vaquero: 0x4a505e, barba1: 0x1a120d, barba2: 0x4a3426, largo: .0075, pelo: 0x6e5c50, ceja: 0x8a7a70, zapato: 0xffffff }); ropa.jersey = C.mat('jersey', { color: 0x4b4e54, side: 2 });
  const Y = Gente.crea('miguel', ropa, o => { o.layers.set(Espejo.CAPA); o.castShadow = false; }), H = Y.H; TODO.add(Y.g); const M = { negro: C.M.negro, luz: new THREE.MeshBasicMaterial({ color: 0xffffff }) };
  const brazo = s => ({ h: H['h' + s], c: H['c' + s], m: H['m' + s] }), pierna = s => ({ h: H['l' + s], c: H['k' + s] }), B = { d: brazo('D'), i: brazo('I'), pd: pierna('D'), pi: pierna('I') }; // d = su derecha
  const movil = gr(B.d.m, .012, -.07, .012); sm(new THREE.BoxGeometry(.009, .15, .073), M.negro, movil); const led = sm(new THREE.CircleGeometry(.006, 18), M.luz, movil, .0052, -.058, .022); led.rotation.y = Math.PI / 2; const hal = sm(new THREE.CircleGeometry(.05, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv - .5; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); c.xy += position.xy * 3.; c.z += .03; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 u; uniform float k; void main(){ float r = length(u) * 2.; gl_FragColor = vec4(vec3(.85, .93, 1.) * k * (pow(max(0., 1. - r), 3.) * 1.6 + .02 / (r * r + .006) * max(0., 1. - r)), 1.); }' }), movil, .008, -.058, .022); hal.frustumCulled = false;

  TODO.traverse(o => { o.layers.set(Espejo.CAPA); });
  let pes = 2, par = 0, bra = 0; const fw = v3(0, 0, 0);
  // coloca a Miguel bajo la cámara con la postura del jugador
  C.miguel = { g: TODO, partes: B, ver: v => { TODO.visible = v; }, pon: (cam, J, dt, tm) => {
    const sx = Math.sin(J.yaw), cz = Math.cos(J.yaw), sen = !!J.asiento, pit = J.pit; TODO.rotation.y = J.yaw + Math.PI; const ade = .1;
    TODO.position.set(cam.position.x + sx * ade, cam.position.y - (Y.alto || 1.66), cam.position.z + cz * ade);
    pes -= dt; if (pes < 0) { par = 1; pes = az(2.2, 5.5); } par = Math.max(0, par - dt * 7); const ci = Math.sin(par * Math.PI); Y.parpado(ci * .55 - pit * .12); if (Math.random() < dt * .5) Y.mira(az(-.03, .05), az(-.09, .09));
    H.cue.rotation.x = -pit * .35; H.cab.rotation.set(-pit * .4, 0, Math.sin(tm * .4) * .01); const res = Math.sin(tm * 1.5); H.tor.scale.z = 1 + res * .008;
    const an = J.paso / .78 * Math.PI, k = J.bob * (sen ? 0 : 1), s = Math.sin(an) * k; bra += ((J.lin ? 1 : 0) - bra) * Math.min(1, dt * 7); led.visible = hal.visible = J.lin; movil.visible = J.tieneLin;
    B.pd.h.rotation.x = sen ? -1.5 : s * .4; B.pi.h.rotation.x = sen ? -1.5 : -s * .4; B.pd.c.rotation.x = sen ? 1.5 : Math.max(0, -Math.cos(an)) * k * .5; B.pi.c.rotation.x = sen ? 1.5 : Math.max(0, Math.cos(an)) * k * .5;
    B.i.h.rotation.set(.04 + s * .3 + (sen ? -.5 : 0), 0, .1); B.i.c.rotation.set(-.2 - (sen ? .8 : 0), 0, 0);
    // el brazo derecho sube el móvil cuando alumbra
    B.d.h.rotation.set((.04 - s * .3 + (sen ? -.5 : 0)) * (1 - bra) - (.62 + pit * .5) * bra, 0, -.1 - .06 * bra); B.d.c.rotation.set((-.2 - (sen ? .8 : 0)) * (1 - bra) - 1.25 * bra, 0, .25 * bra); B.d.m.rotation.set(0, -1.35 * bra, 0);
    Y.dedos('D', .3 + bra * .62, .3 + bra * .5); Y.dedos('I', .32); } };
}
