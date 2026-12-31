// DERIVA · luz: lo que se calcula trazando rayos por la imagen y por el aire.
//  · aire: niebla recorrida paso a paso, con la sombra del sol dentro (rayos entre las hojas) y el resplandor de cada lumbre
//  · contacto: rincones oscurecidos y sombra fina donde una cosa toca a otra
//  · reflejos: cada rayo rebota y busca en la imagen anterior qué hay detrás (agua, madera y piedra mojadas)
(() => {
  const D = window.DERIVA, U = D.U, L = D.Luz = {};
  // cuánta niebla con cuerpo hay a cada hora: densidad por metro, luz del astro, luz de las lumbres
  L.AIRE = { tarde: [.0028, .5, 1], ocaso: [.0034, .55, 1], noche: [.013, 1.3, 1.1], amanecer: [.006, .7, 1], dia: [.004, .3, .6], selva: [.0095, 1.05, .8], crepusculo: [.012, .8, 1], tormenta: [.02, 1, 1.2], asedio: [.016, 1.2, 1.1], final: [.0042, .55, 1], templo: [.03, 0, 1.3] };
  const nada = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); nada.needsUpdate = true;
  L.prev = { uPrev: { value: nada }, uPrevVP: { value: new THREE.Matrix4() }, uHayPrev: { value: 0 } };
  const NR = D.segun(20, 11, 0);
  // P y R en el mundo. Devuelve color y confianza (0 = no ha encontrado nada)
  L.GLSL = D.baja ? 'float ruidoP_(vec2 p){ return .5; } vec4 traza_(vec3 P, vec3 R, float j){ return vec4(0.); }' : `uniform sampler2D uPrev; uniform mat4 uPrevVP; uniform float uHayPrev;
   vec4 traza_(vec3 P, vec3 R, float j){ if(uHayPrev < .5) return vec4(0.); float t = .12 + .1 * j, an = 0.;
    for(int i = 0; i < ${NR}; i++){ vec4 c = uPrevVP * vec4(P + R * t, 1.); if(c.w < .08) break; vec2 s = c.xy / c.w * .5 + .5; if(s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) break;
     float dz = c.w - textureLod(uPrev, s, 0.).a; if(dz > 0. && dz < (t - an) * 1.3 + .12){ float a = an, b = t; for(int k = 0; k < 4; k++){ float m = (a + b) * .5; vec4 e = uPrevVP * vec4(P + R * m, 1.); if(e.w - textureLod(uPrev, e.xy / e.w * .5 + .5, 0.).a > 0.) b = m; else a = m; }
       vec4 e = uPrevVP * vec4(P + R * b, 1.); s = e.xy / e.w * .5 + .5; vec2 o = smoothstep(vec2(0.), vec2(.12), s) * smoothstep(vec2(0.), vec2(.12), 1. - s); return vec4(min(textureLod(uPrev, s, 0.).rgb, vec3(9.)), o.x * o.y * smoothstep(${D.alta ? '75., 30.' : '45., 18.'}, t)); }
     an = t; t *= ${D.alta ? '1.36' : '1.62'}; } return vec4(0.); }
   float ruidoP_(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

  L.crea = (ren, A, mat, pasa, rt) => {
    const px = () => ({ value: new THREE.Vector2() }), v = x => ({ value: x }), G = 'uniform sampler2D dep; uniform vec4 pr; float zl(float d){ return pr.z * pr.w / (pr.w - d * (pr.w - pr.z)); } vec3 vista(vec2 q){ vec2 tz_ = vec2(textureSize(dep, 0)); q = (floor(q * tz_) + .5) / tz_; /* la profundidad es la de ese punto exacto, no la del vecino: si no, salen rayas verticales tenues en lo cercano */ float z = zl(textureLod(dep, q, 0.).r); return vec3((q * 2. - 1.) / pr.xy * z, -z); } float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }\n';
    const pr = new THREE.Vector4(); // escalas de la proyección, plano cercano y lejano
    const copia = mat(G + 'uniform sampler2D a; void main(){ float z = zl(textureLod(dep, u, 0.).r); gl_FragColor = vec4(min(texture2D(a, u).rgb, vec3(30.)), z > 4500. ? 9999. : z); }', { a: v(null), dep: v(null), pr: v(new THREE.Vector4()) });
    const ao = mat(G + `uniform vec3 sol; uniform float ks; void main(){ float d0 = textureLod(dep, u, 0.).r; float z = zl(d0); if(z > 90.){ gl_FragColor = vec4(1., 1., 0., z); return; }
      vec3 P = vista(u); vec2 e = vec2(1. / float(textureSize(dep, 0).x), 1. / float(textureSize(dep, 0).y)) * 1.5; vec3 a1 = vista(u + vec2(e.x, 0.)) - P, a2 = P - vista(u - vec2(e.x, 0.)), b1 = vista(u + vec2(0., e.y)) - P, b2 = P - vista(u - vec2(0., e.y)); vec3 N = normalize(cross(abs(a1.z) < abs(a2.z) ? a1 : a2, abs(b1.z) < abs(b2.z) ? b1 : b2));
      float g = ign(gl_FragCoord.xy) * 6.283, s = 0.; float R = clamp(z * .06, .35, 1.6), rp = min(R * pr.y / z * .5, .22);
      for(int i = 0; i < ${D.segun(12, 7, 0)}; i++){ float f = (float(i) + .5) / ${D.segun('12.', '7.', '1.')}, a = g + float(i) * 2.399; vec2 q = u + vec2(cos(a) * pr.x / pr.y, sin(a)) * rp * (.08 + f * .92) * sqrt(f); vec3 w = vista(q) - P; float l2 = dot(w, w); s += max(dot(w, N) - .012 * z * .2 - .008, 0.) / (l2 + .02) * smoothstep(R * R * 1.6, R * R * .3, l2) * sqrt(l2 + .02); }
      float o = clamp(1. - s * 1.9 / ${D.segun('12.', '7.', '1.')}, 0., 1.); o = mix(o, 1., smoothstep(45., 90., z));
      float c = 1.; ${D.alta ? 'if(ks > .01 && z < 26. && dot(N, sol) > .05){ float l = .1 + z * .035, j = ign(gl_FragCoord.xy + 17.); for(int i = 0; i < 9; i++){ vec3 q = P + N * .006 * z * .3 + sol * l * (float(i) + j) / 9.; vec2 s2 = q.xy * pr.xy / -q.z * .5 + .5; float dd = -q.z - zl(textureLod(dep, s2, 0.).r); if(dd > .004 + z * .0016 && dd < l * .5){ c = 1. - (1. - float(i) / 11.) * ks; break; } } c = mix(c, 1., smoothstep(14., 26., z)); }' : ''}
      // aristas: donde la superficie dobla hacia fuera, el canto coge luz (madera gastada, piedra roma)
      float ar = 0.; if(z < 16.){ float la = length(a1), lb = length(a2), lc = length(b1), ld = length(b2); ar = -(dot(a1 - a2, N) / (la + lb + 1e-5) * step(max(la, lb), 2.2 * min(la, lb)) + dot(b1 - b2, N) / (lc + ld + 1e-5) * step(max(lc, ld), 2.2 * min(lc, ld))); ar = clamp(ar * 1.7 - .2, 0., 1.) * smoothstep(16., 8., z); }
      gl_FragColor = vec4(o, c, ar, z); }`, { dep: v(null), pr: v(new THREE.Vector4()), sol: v(D.v3()), ks: v(0) });
    const lima = n => mat(`uniform sampler2D a, g; uniform vec2 p; void main(){ float z = texture2D(g, u).a; vec4 s = vec4(0.); float w = 0.; for(int i = -${n}; i <= ${n}; i++) for(int j = -${n}; j <= ${n}; j++){ vec2 q = u + vec2(float(i), float(j)) * p; float k = exp(-abs(texture2D(g, q).a - z) / (.04 * min(z, 60.) + .03)) * exp(-float(i * i + j * j) * ${n > 1 ? '.22' : '.4'}); s += texture2D(a, q) * k; w += k; } gl_FragColor = s / max(w, 1e-4); }`, { a: v(null), g: v(null), p: px() });
    const limaA = lima(2), limaV = lima(D.alta ? 2 : 1), NL = D.segun(5, 3, 1), PA = D.segun(26, 13, 1);
    const aire = mat(`uniform sampler2D g, som; uniform mat4 cam, smM; uniform vec4 pr, lp[${NL}]; uniform vec3 lc[${NL}], sol, solC, amb, des; uniform float smOn, dens, kl, lim, t, ks, lejos;
      ${D.GLSL} float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      float des_(vec4 v){ return dot(v, vec4(1. / 16777216., 1. / 65536., 1. / 256., 1.) * (255. / 256.)); }
      float luzEn(vec3 p){ if(smOn < .5) return 1.; vec4 q = smM * vec4(p, 1.); vec3 s = q.xyz / q.w; vec2 b = abs(s.xy - .5); float f = max(b.x, b.y); if(f > .5) return 1.; return mix(step(s.z - .002, des_(textureLod(som, s.xy, 0.))), 1., smoothstep(.42, .5, f)); }
      void main(){ float z = texture2D(g, u).a; vec3 rv = vec3((u * 2. - 1.) / pr.xy, -1.); float lar = length(rv); vec3 r = mat3(cam) * rv / lar, o = cam[3].xyz; float fin = min(z * lar, lejos), j = ign(gl_FragCoord.xy + fract(t * 7.) * 0.);
       float m = dot(r, sol), hg = .55 * (1. - .5) / pow(1.25 - m, 1.5) + .16; vec3 S = vec3(0.); float T = 1., an = 0.;
       for(int i = 0; i < ${PA}; i++){ float f = (float(i) + j) / ${PA}., d = fin * f * f, dt = d - an; an = d; vec3 p = o + r * d; float n = ru2((p.xz + des.xz) * .16 + vec2(t * .09, p.y * .3 - t * .03)) * .65 + ru2((p.xz + des.xz) * .47 + vec2(-t * .13, p.y * .6)) * .35; float de = dens * (.25 + 1.5 * n * n * 1.6) * exp(-max(p.y - lim, 0.) * .11);
        vec3 l = amb; if(ks > .001) l += solC * hg * luzEn(p) * ks; for(int k = 0; k < ${NL}; k++){ vec3 w = lp[k].xyz - p; float q = dot(w, w); float at = 1. - q / (lp[k].w * lp[k].w); if(at > 0.) l += lc[k] * at * at / (q + .7); }
        float e = de * dt; S += T * l * e; T *= exp(-e * .75); }
       gl_FragColor = vec4(S, T); }`, { g: v(null), som: v(nada), cam: v(null), smM: v(new THREE.Matrix4()), pr: v(new THREE.Vector4()), lp: v(Array.from({ length: NL }, () => new THREE.Vector4())), lc: v(Array.from({ length: NL }, () => D.v3())), sol: U.solDir, solC: v(D.v3()), amb: v(D.v3()), des: { value: D.mar.des }, smOn: v(0), dens: v(.01), kl: v(1), lim: v(3), t: U.t, ks: v(0), lejos: v(70) });

    const P = rt(), O1 = rt(), O2 = rt(), V1 = rt(), V2 = rt(); for (const x of [O1, O2]) x.texture.minFilter = x.texture.magFilter = THREE.LinearFilter; P.texture.minFilter = P.texture.magFilter = THREE.LinearFilter;
    // el aire y los rincones se posan sobre la imagen sin pasarse de los bordes de cada cosa
    const mezcla = mat(G + `uniform sampler2D ao, vol, g; uniform vec2 p; uniform float ka, ke; void main(){ float z = zl(textureLod(dep, u, 0.).r); if(z > 4500.) z = 9999.; vec4 v = vec4(0.); float o = 0., w = 0.; for(int i = 0; i < 4; i++){ vec2 q = u + p * vec2(i < 2 ? -.5 : .5, i == 1 || i == 3 ? .5 : -.5); float k = 1. / (.02 + abs(texture2D(g, q).a - z) / min(z, 200.)); v += texture2D(vol, q) * k; vec3 a = texture2D(ao, q).rgb; o += (a.x * a.y + a.z * ke) * k; w += k; } v /= w; o /= w; gl_FragColor = vec4(v.rgb, v.a * mix(1., o, ka)); }`, { dep: v(null), pr: v(pr), ao: v(null), vol: v(null), g: v(null), p: px(), ka: v(.85), ke: v(.7) });
    Object.assign(mezcla, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    let act = [.006, .5, 1], hora = '';
    L.tam = (w, h) => { const k = 2, q = D.alta ? 2 : 4; P.setSize(w / k | 0, h / k | 0); O1.setSize(w / k | 0, h / k | 0); O2.setSize(w / k | 0, h / k | 0); V1.setSize(w / q | 0, h / q | 0); V2.setSize(w / q | 0, h / q | 0); L.prev.uHayPrev.value = 0; };
    L.pinta = (cam, m, luces) => {
      const e = cam.projectionMatrix.elements, c = D.cielo.act; pr.set(e[0], e[5], cam.near, cam.far); const dep = A.depthTexture;
      const kSol = Math.min(1, m.sol.intensity * .4) * (1 - D.cielo.dentro);
      ao.uniforms.dep.value = dep; ao.uniforms.pr.value.copy(pr); ao.uniforms.sol.value.copy(U.solVista.value); ao.uniforms.ks.value = .5 * kSol; pasa(ao, O1); limaA.uniforms.a.value = limaA.uniforms.g.value = O1.texture; limaA.uniforms.p.value.set(1 / O1.width, 1 / O1.height); pasa(limaA, O2);
      const q = L.AIRE[D.cielo.hora] || act; if (!hora || D.prueba) act = q.slice(); else for (let i = 0; i < 3; i++) act[i] += (q[i] - act[i]) * .012; hora = D.cielo.hora;
      const u = aire.uniforms, s = m.sol.shadow; u.g.value = O1.texture; u.cam.value = cam.matrixWorld; u.pr.value.copy(pr); u.smOn.value = m.sol.castShadow && s.map ? 1 : 0; if (s.map) { u.som.value = s.map.texture; u.smM.value.copy(s.matrix); }
      const ll = D.cielo.lluvia; u.dens.value = D.cielo.bajo ? 0 : act[0] * (1 + ll * .5) * (L.k ?? 1); /* bajo el agua la bruma la pone el mar */ u.ks.value = act[1] * (1 - D.cielo.dentro); u.solC.value.set(m.sol.color.r, m.sol.color.g, m.sol.color.b).multiplyScalar(m.sol.intensity); const f = m.scene.fog.color; u.amb.value.set(f.r, f.g, f.b).multiplyScalar(D.cielo.dentro ? .5 : .8); u.lim.value = Math.max(1.5, U.camPos.value.y - 1); u.lejos.value = D.cielo.dentro ? 34 : 75;
      for (let i = 0; i < NL; i++) { const l = luces && luces.focos[i]; if (l && l.intensity > .01) { u.lp.value[i].set(l.position.x, l.position.y, l.position.z, Math.max(3, l.distance)); u.lc.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(Math.min(l.intensity, 90) * .075 * act[2]); } else u.lc.value[i].set(0, 0, 0); }
      pasa(aire, V1); limaV.uniforms.a.value = V1.texture; limaV.uniforms.g.value = O1.texture; limaV.uniforms.p.value.set(1 / V1.width, 1 / V1.height); pasa(limaV, V2);
      { const x = mezcla.uniforms; x.dep.value = dep; x.ao.value = O2.texture; x.vol.value = V2.texture; x.g.value = O1.texture; x.p.value.set(1 / O1.width, 1 / O1.height); pasa(mezcla, A); }
      copia.uniforms.a.value = A.texture; copia.uniforms.dep.value = dep; copia.uniforms.pr.value.copy(pr); pasa(copia, P);
      L.prev.uPrev.value = P.texture; L.prev.uPrevVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); L.prev.uHayPrev.value = L.ahorro ? 0 : 1;
    };
  };
})();
