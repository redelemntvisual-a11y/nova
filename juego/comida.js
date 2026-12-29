// Comer y beber: comida suelta por la casa, el pueblo y el monte, y agua donde la hay (grifos, fuente, pozo, río).
// Cada bocado sube la vida; el agua, el aguante. Lo que se acaba vuelve a estar al cambiar de hora.
const Comida = {
  crear(g) {
    const { J, C, cosa, pienso, visto, son, cam, pies, dl, inte } = g, X = C.caminos, v3 = (x, y, z) => new THREE.Vector3(x, y, z), lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), V = {}, H = Math.PI / 2;
    const luz = m => { m.onBeforeCompile = q => { q.uniforms.kd = C.uDia; q.fragmentShader = q.fragmentShader.replace('void main() {', 'uniform float kd; void main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * kd * .35;'); }; m.customProgramCacheKey = () => 'comida'; return m; };
    const M = { corteza: luz(lam(0xa8692f)), harina: luz(lam(0xc99a5c)), miga: luz(lam(0xecdcb4)), cera: luz(lam(0xc9933a)), queso: luz(lam(0xf0dda0)), roja: luz(lam(0xa3261c)), verde: luz(lam(0x7f9a35)), rabo: luz(lam(0x4a3218)), hoja: luz(lam(0x4f6b2a, { side: 2 })), bota: luz(lam(0x4a2618)), cuerno: luz(lam(0xd8cbb0)), jamon: luz(lam(0x7d2a22)), cesta: luz(lam(0x9a7440)), barro: luz(lam(0x9a5230)), tela: luz(lam(0xb9493c)) };
    const pon = (geo, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const torno = (l, n = 26) => new THREE.LatheGeometry(l.map(([a, b]) => new THREE.Vector2(a, b)), n);
    const manzana = torno([[.001, .012], [.012, .004], [.024, .003], [.035, .016], [.041, .036], [.038, .058], [.026, .072], [.011, .071], [.001, .061]], 22);
    // formas: cada una nace apoyada en y = 0
    const F = {
      manzana: (p, k) => { pon(manzana, k ? M.verde : M.roja, p); const r = pon(new THREE.CylinderGeometry(.0014, .002, .022, 6), M.rabo, p, .002, .074, 0); r.rotation.z = .3; const h = pon(new THREE.SphereGeometry(.013, 8, 5), M.hoja, p, .014, .079, 0); h.scale.set(1, .12, .5); h.rotation.z = -.3; },
      pan: p => { const o = pon(torno([[.001, 0], [.1, 0], [.132, .014], [.138, .035], [.12, .066], [.075, .087], [.001, .094]], 32), M.corteza, p), a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + .03 * Math.sin(a.getX(i) * 60) * Math.cos(a.getZ(i) * 47); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } o.geometry.computeVertexNormals(); [-.045, 0, .045].forEach(x => { const c = pon(new THREE.CapsuleGeometry(.0065, .12, 3, 8), M.harina, p, x, .09 - Math.abs(x) * .22, 0); c.rotation.x = H; c.scale.y = 1 - Math.abs(x) * 4; }); },
      queso: p => { const a = 5.1, q = new THREE.CylinderGeometry(.095, .098, .075, 34, 1, false, 0, a); pon(q, M.cera, p, 0, .0375, 0); [[0, -1], [a, 1]].forEach(([w, s]) => { const c = pon(new THREE.PlaneGeometry(.095, .073), M.queso, p); c.position.set(Math.sin(w) * .0475, .0375, Math.cos(w) * .0475); c.rotation.y = w - H; c.material = M.quesoD || (M.quesoD = luz(lam(0xf0dda0, { side: 2 }))); void s; }); },
      bota: p => { const o = pon(new THREE.SphereGeometry(.09, 20, 14), M.bota, p, 0, .05, 0); o.scale.set(1.15, .55, .85); const c = pon(new THREE.CylinderGeometry(.014, .034, .07, 14), M.bota, p, .12, .07, 0); c.rotation.z = -1.1; const t = pon(new THREE.CylinderGeometry(.007, .013, .035, 12), M.cuerno, p, .163, .092, 0); t.rotation.z = -1.1; },
      jamon: p => { for (let i = 0; i < 5; i++) { const o = pon(new THREE.CircleGeometry(.036, 14), M.jamon, p, (i - 2) * .034, .012 + i % 2 * .003, (i % 2 - .5) * .03); o.rotation.x = -H; o.scale.x = 1.5; o.rotation.z = i; } pon(torno([[.001, 0], [.09, 0], [.115, .01], [.11, .008], [.001, .006]], 28), M.cuerno, p); },
      jarra: p => { const o = pon(torno([[.001, 0], [.05, 0], [.072, .04], [.07, .09], [.045, .135], [.04, .165], [.048, .18], [.043, .178], [.036, .163], [.04, .134]], 26), M.barro, p); o.material.side = 2; const a = pon(new THREE.TorusGeometry(.038, .008, 8, 18, 3.4), M.barro, p, .066, .115, 0); a.rotation.z = -1.7; },
      cuenco: p => { const o = pon(torno([[.001, 0], [.06, 0], [.075, .008], [.13, .055], [.138, .07], [.13, .068], [.07, .014], [.001, .01]], 32), M.barro, p); o.material.side = 2; },
      cesta: p => { const o = pon(torno([[.001, 0], [.13, 0], [.15, .02], [.165, .1], [.172, .105], [.158, .1], [.13, .012], [.001, .008]], 30), M.cesta, p); o.material.side = 2; const a = pon(new THREE.TorusGeometry(.16, .008, 8, 28, Math.PI), M.cesta, p, 0, .1, 0); a.scale.y = 1.1; } };
    const NOM = { manzana: 'la manzana', pan: 'el pan', queso: 'el queso', jamon: 'el jamón' };

    // ---------- comer: lo que sea viene a la boca, y a bocados ----------
    let com = null; const mano = new THREE.Group(); mano.visible = false; { const m = C.miguel.partes && C.miguel.partes.d.m; (m || C.scene).add(mano); mano.position.set(.05, -.12, -.005); }
    const DICE = { manzana: ['Ácida. Buenísima.', 'Cruje como el hielo.'], pan: ['Pan de pueblo. Con esto se anda un día entero.', 'La corteza, lo mejor.'], queso: ['De cabra. Pica un poco al final.', 'Sabe a monte.'], jamon: ['Ahora sí.', 'Con un vaso de vino ya sería delito.'], bota: ['Vino con agua, como la llevaban los pastores.'], agua: ['Fría. Qué falta me hacía.', 'Sabe a piedra.'] };
    const dice = k => { if (dl()) return; const n = V['n' + k] = (V['n' + k] || 0) + 1, l = DICE[k]; if (l && n <= l.length) pienso(l[n - 1]); };
    const ocupado = () => !!com || J.coche || J.barca || J.asiento && !J.asiento.come;
    const come = (k, vida, agua, forma, var2) => { if (com) return false; mano.clear(); if (forma) { const q = new THREE.Group(); F[forma](q, var2); if (forma === 'pan') q.scale.setScalar(.55); if (forma === 'queso') q.scale.setScalar(.6); mano.add(q); } com = { k, t: 0, n: 0, vida, agua, bebe: !vida || /bota|agua|jarra/.test(k), vis: !!forma }; J.come = 1; return true; };
    V.come = come; V.mano = () => false;
    V.paso = (dt, tm) => { if (fin > 0) fin -= dt; for (const c of L) if (c.g && c.lejos) c.g.visible = c.queda > 0 && Math.hypot(c.p[0] - J.x, c.p[2] - J.z) < 40; if (!com) { J.come = 0; return; } const T = com.bebe ? 1.9 : 2.7, a = com.t / T; com.t += dt; const b = com.t / T, sube = Math.min(1, b * 4) * Math.min(1, (1 - b) * 5), boc = com.bebe ? sube : .5 + .5 * Math.sin(b * Math.PI * 6 - H); mano.visible = com.vis; J.come = Math.max(.01, sube); J.boca = boc * sube;
      const n = Math.floor(b * 3); if (n > Math.floor(a * 3) || !a) { if (com.bebe) son.trago(); else son.muerde(com.k); if (mano.children[0] && !com.bebe) mano.children[0].scale.multiplyScalar(.8); } pies.cura(com.vida * dt / T, com.agua * dt / T); if (b >= 1) { const k = com.k; com = null; J.come = 0; mano.visible = false; dice(k); } };
    let fin = 0;

    // ---------- dónde hay ----------
    const L = []; const hay = (x, y, z, k, veces, vida, agua, o = {}) => { const e = { p: [x, y, z], queda: veces, veces, k, g: null, lejos: o.lejos, y }; if (!o.sin) { const q = e.g = new THREE.Group(); q.userData.din = true; if (k === 'manzana' && veces > 1) { F.cuenco(q); e.piezas = []; for (let i = 0; i < veces; i++) { const m = new THREE.Group(); F.manzana(m, i % 3 === 1); const a = i * 2.4; m.position.set(i < 4 ? Math.cos(a) * .058 : .004, i < 4 ? .03 : .078, i < 4 ? Math.sin(a) * .058 : 0); m.rotation.set(.3 * Math.sin(i * 3), a, .3 * Math.cos(i * 2)); q.add(m); e.piezas.push(m); } } else F[k](q); q.position.set(x, y, z); q.rotation.y = o.r || 0; C.scene.add(q); }
      const c = cosa(x, y + .07, z, o.txt || (/bota|jarra/.test(k) ? 'Beber un trago' : 'Comer ' + NOM[k]), () => { if (!come(k === 'jarra' ? 'agua' : k, vida, agua, k, 0)) return; e.queda--; pinta(e); }, () => e.queda > 0 && !ocupado() && (!o.si || o.si()), o.radio || 1.9); e.c = c; L.push(e); return e; };
    const pinta = e => { if (!e.g) return; if (e.piezas) e.piezas.forEach((m, i) => { m.visible = i < e.queda; }); else { const k = e.queda / e.veces; e.g.visible = e.queda > 0 || /bota|jarra/.test(e.k); if (!/bota|jarra/.test(e.k)) e.g.scale.setScalar(.72 + .28 * k); } };
    V.nueva = () => { L.forEach(e => { e.queda = e.veces; pinta(e); if (e.g && !e.lejos) e.g.visible = true; }); }; V.L = L;
    V.hay = hay; V.F = F; V.M = M; V.pon = pon;
    // agua corriente
    for (const q of C.grifos) if (/fregadero|lavabo|cocina/i.test(q.nom)) cosa(q.p.x, q.p.y - .06, q.p.z, 'Beber del grifo', () => { come('agua', .03, .6); }, () => q.on && !ocupado(), 1.8);
    { const [x, y, z] = X.fuente; cosa(x, y + .3, z, 'Beber de la fuente', () => { son.gotea(); come('agua', .04, 1); }, () => !ocupado(), 2.7); }
    // en la casa
    hay(10.62, .922, 5.32, 'manzana', 5, .22, .1); hay(5.55, .455, -1.62, 'jamon', 3, .3, .05);
    // en la cumbre, la merienda
    { const [x, y, z, r] = X.merienda, c = Math.cos(r), s = Math.sin(r), w = (a, b) => [x + a * c + b * s, y, z - a * s + b * c]; const q = new THREE.Group(), pa = pon(new THREE.PlaneGeometry(.9, .62, 1, 1), M.tela, q, 0, .004, 0); pa.rotation.x = -H; q.position.set(x, y, z); q.rotation.y = r; q.userData.din = true; C.scene.add(q); L.push({ g: q, p: [x, y, z], queda: 1, veces: 1, k: 'bota', lejos: 1 });
      hay(...w(-.25, .05), 'pan', 3, .3, .02, { lejos: 1, r: 1 }); hay(...w(.08, -.1), 'queso', 3, .28, .02, { lejos: 1, r: 2.4 }); hay(...w(.3, .12), 'bota', 6, .05, .7, { lejos: 1, r: .4 }); hay(...w(-.6, -.12), 'manzana', 4, .2, .1, { lejos: 1 }); }
    return V;
  }
};
