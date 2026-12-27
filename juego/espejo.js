// Espejos: la escena se dibuja otra vez desde el lado contrario. Solo uno por fotograma,
// el que más se ve, para no pesar. Miguel está en la capa 1: solo existe en los reflejos.
const Espejo = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), CAPA = 1;
  const crear = (ren, scene, cam, C) => {
    const vc = new THREE.PerspectiveCamera(); vc.layers.enable(CAPA); vc.matrixAutoUpdate = true;
    const lista = []; let rt = null, activo = null, n = 0;
    const VS = 'uniform mat4 mE; varying vec4 q; varying vec3 vw, vn; varying vec2 u; void main(){ u = uv; vec4 w = modelMatrix * vec4(position, 1.); q = mE * w; vw = w.xyz - cameraPosition; vn = normalize(mat3(modelMatrix) * vec3(0., 0., 1.)); gl_Position = projectionMatrix * viewMatrix * w; }';
    // tipo espejo: azogue con canto gastado y vaho. tipo cristal: reflejo débil que se suma, más fuerte de lado
    const FS = `uniform sampler2D tE; uniform float k, fu, esp; varying vec4 q; varying vec3 vw, vn; varying vec2 u;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 c = texture2D(tE, q.xy / q.w).rgb; if (any(isnan(c))) c = vec3(0.); c = min(c, vec3(20.));
        float b = min(min(u.x, 1. - u.x), min(u.y, 1. - u.y)), m = n(u * 7.) * .6 + n(u * 31.) * .4, F = pow(1. - abs(dot(normalize(vw), vn)), 4.);
        if (esp > .5) { c *= vec3(.88, .92, .91) * k; c *= mix(.25, 1., smoothstep(0., .05 * m + .004, b)); c *= 1. - .16 * smoothstep(.62, .85, m); c += .0025 * smoothstep(.5, .9, m); gl_FragColor = vec4(c, 1.); }
        else gl_FragColor = vec4(c * k * (fu + (1. - fu) * F) * smoothstep(0., .01, b), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;
    // plano mirando a +z local dentro de `padre`
    const poner = (padre, x, y, z, w, h, { ry = 0, esp = false, fu = .06, doble = false, id = '' } = {}) => {
      const un = { tE: { value: null }, mE: { value: new THREE.Matrix4() }, k: { value: 0 }, fu: { value: fu }, esp: { value: esp ? 1 : 0 } };
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: FS, side: doble ? 2 : 0, transparent: !esp, depthWrite: esp, blending: esp ? THREE.NoBlending : THREE.AdditiveBlending }));
      m.position.set(x, y, z); m.rotation.y = ry; padre.add(m); const e = { m, un, r: Math.hypot(w, h) / 2, w, h, esp, doble, fu, id, tapado: false }; lista.push(e); return e; };

    poner(scene, 8.574, 1.55, 1.3, .6, .7, { ry: Math.PI / 2, esp: true, id: 'bano' });
    poner(scene, 5.7135, .88, 1.025, 1.1, .6, { ry: -Math.PI / 2, fu: .13, id: 'tele' });
    poner(C.horno, 0, .25, .0262, .7, .4, { fu: .12, id: 'horno' });
    [C.hoja, C.hoja2].forEach(g => poner(g, 0, .625, .325, .55, 1.15, { ry: Math.PI / 2, fu: .1, doble: true, id: 'ventana' }));
    C.cristales.forEach(([g, w, h]) => poner(g, 0, 0, .014, w, h, { fu: .06, id: 'cuadro' }));

    const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), c0 = V(), nn = V(), p = V(), v = V(), t = V(), esf = new THREE.Sphere(), pl = new THREE.Plane(), v4 = new THREE.Vector4(), qq = new THREE.Vector4(), rot = new THREE.Matrix4(), look = V();
    const tapa = b => { const a = c0; for (let i = 1; i < 24; i++) { const k = i / 24, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k; if (Math.hypot(x - b.x, y - b.y, z - b.z) < .3) return false; for (const c of C.cols) if (c.on && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && z > c.z0 && z < c.z1) return true; } return false; };
    const elegir = () => { let b = null, bs = 0; n++; for (let i = 0; i < lista.length; i++) { const e = lista[i]; e.un.k.value = 0; e.m.updateWorldMatrix(true, false); p.setFromMatrixPosition(e.m.matrixWorld); v.copy(c0).sub(p); const d = v.length(); if (d > 7) continue; nn.set(0, 0, 1).transformDirection(e.m.matrixWorld); let f = nn.dot(v); if (e.doble) f = Math.abs(f); if (f < .03) continue; esf.set(p, e.r); if (!fr.intersectsSphere(esf)) continue; if ((n + i) % 6 === 0 || n < 3 || e.d === undefined) e.tapado = tapa(p); e.d = d; if (e.tapado) continue; const s = e.w * e.h / (d * d + .2) * (e.esp ? 6 : 1) * (e === activo ? 1.25 : 1); if (s > bs) { bs = s; b = e; } } return b; };
    const A = { lista, get activo() { return activo && activo.id; }, antes: null, despues: null };
    A.pinta = (q, W, H) => { // q: calidad ('alta','movil','baja'); W, H tamaño interno
      cam.updateMatrixWorld(); c0.setFromMatrixPosition(cam.matrixWorld); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = elegir();
      if (e !== activo) { if (e) e.a = 0; activo = e; } if (!e) return false; e.a = e.esp ? 1 : Math.min(1, (e.a || 0) + .08);
      const f = q === 'alta' ? e.esp ? 1 : .6 : .5, w = Math.max(32, Math.round(W * f)), h = Math.max(32, Math.round(H * f)); if (!rt) rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q === 'alta' ? 4 : 2 }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      p.setFromMatrixPosition(e.m.matrixWorld); nn.set(0, 0, 1).transformDirection(e.m.matrixWorld); if (e.doble && v.copy(c0).sub(p).dot(nn) < 0) nn.negate();
      // cámara reflejada
      v.copy(p).sub(c0).reflect(nn).negate().add(p); rot.extractRotation(cam.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(c0); t.copy(p).sub(look).reflect(nn).negate().add(p);
      vc.position.copy(v); vc.up.set(0, 1, 0).applyMatrix4(rot).reflect(nn); vc.lookAt(t); vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix);
      e.un.mE.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      pl.setFromNormalAndCoplanarPoint(nn, p); pl.applyMatrix4(vc.matrixWorldInverse); v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = vc.projectionMatrix, E = P.elements;
      qq.x = (Math.sign(v4.x) + E[8]) / E[0]; qq.y = (Math.sign(v4.y) + E[9]) / E[5]; qq.z = -1; qq.w = (1 + E[10]) / E[14]; v4.multiplyScalar(2 / v4.dot(qq)); E[2] = v4.x; E[6] = v4.y; E[10] = v4.z + 1 - .003; E[14] = v4.w; vc.projectionMatrixInverse.copy(P).invert();
      lista.forEach(o => { o.vi = o.m.visible; o.m.visible = false; }); if (A.antes) A.antes(e); const at = ren.getRenderTarget(); ren.setRenderTarget(rt); ren.render(scene, vc); ren.setRenderTarget(at); if (A.despues) A.despues(e); lista.forEach(o => { o.m.visible = o.vi; });
      e.un.tE.value = rt.texture; e.un.k.value = e.a; return true; };
    return A;
  };
  return { crear, CAPA };
})();
