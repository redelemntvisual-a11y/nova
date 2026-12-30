// DERIVA · mar: oleaje con la misma fórmula en la tarjeta gráfica y en el juego (para que el barco flote de verdad).
(() => {
  const D = window.DERIVA, U = D.U, g = 9.8;
  // dirección, largo de onda (m), altura (m)
  const OLAS = [[.92, .39, 41, .42], [.6, -.8, 27, .27], [-.35, .94, 16, .15], [.98, -.2, 9.2, .085], [.2, .98, 5.1, .045], [.8, .6, 13, .16, 1], [.98, .17, 7.4, .085, 1]].map(([x, z, l, a, br = 0]) => ({ x, z, br, k: 2 * Math.PI / l, w: Math.sqrt(g * 2 * Math.PI / l) * .82, a }));
  const M = D.mar = { ola: 1, des: D.v3(), bio: 0 };
  // altura del mar en un punto del mundo; muro: la gran ola del naufragio
  const brava = () => D.suave(1.4, 2.6, M.ola), pico = (s, b) => s + b * .42 * (s * s - .5); // la cresta se afila y el valle se ensancha
  M.altura = (x, z) => { let y = 0; const b = brava(); for (const o of OLAS) { const s = Math.sin((o.x * (x + M.des.x) + o.z * (z + M.des.z)) * o.k - o.w * U.t.value); y += pico(s, b) * o.a * (o.br ? b : 1); } return y * M.ola + M.muroEn(x, z); };
  M.muro = { value: new THREE.Vector4(0, 0, 0, 0) }; // dirección x, z · distancia · altura
  M.muroEn = (x, z) => { const m = M.muro.value; if (!m.w) return 0; const d = x * m.x + z * m.y - m.z; return m.w * Math.exp(-(d * d) / 340); };
  const glOlas = OLAS.map(o => `y += onda(vec2(${o.x.toFixed(3)}, ${o.z.toFixed(3)}), ${o.k.toFixed(5)}, ${o.w.toFixed(5)}, ${o.a.toFixed(4)}${o.br ? ' * bra' : ''} * at(${(2 * Math.PI / o.k).toFixed(1)}), p);`).join('\n');

  const relieve = () => { const n = 256, h = new Float32Array(n * n), R = D.azar(5), F = Array.from({ length: 46 }, () => { const f = 2 + (R() * R() * 26 | 0), a = R() * 6.283; return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), R() * 6.283, 1 / (f + 2)]; }); // suma de senos enteros: se repite sin costura
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (const [a, b, c, k] of F) s += Math.sin((i * a + j * b) / n * 6.283 + c) * k; h[j * n + i] = s; }
    const d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = h[j * n + i], x = h[j * n + (i + 1) % n] - a, z = h[((j + 1) % n) * n + i] - a, k = (j * n + i) * 4; d[k] = D.lim(128 + x * 340, 0, 255); d[k + 1] = D.lim(128 + z * 340, 0, 255); d[k + 2] = D.lim(128 + a * 60, 0, 255); d[k + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = D.segun(8, 4, 2); t.needsUpdate = true; return t; };
  let tRel; M.relieve = () => tRel || (tRel = relieve());
  const nada = () => { const t = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(-60)]), 1, 1, THREE.RedFormat, THREE.HalfFloatType); t.needsUpdate = true; return t; };

  // fondo: { tex, lado } mapa de alturas de la isla; casco: hueco para el barco { lar, anc }
  M.crea = ({ fondo, casco } = {}) => {
    const an = D.segun(190, 120, 72), ra = D.segun(150, 110, 80), P = [], I = []; let r = .5; const cr = Math.pow(3600 / .5, 1 / ra);
    for (let i = 0; i <= ra; i++) { for (let j = 0; j < an; j++) { const a = j / an * Math.PI * 2 + (i % 2) * Math.PI / an; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (i < ra) { const b = (j + 1) % an, o = i * an, q = o + an; if (i % 2) I.push(o + j, q + b, q + j, o + j, o + b, q + b); else I.push(o + j, o + b, q + j, o + b, q + b, q + j); } } r *= cr; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
    const u = { ...D.cielo.unif, uT: U.t, ola: { value: 1 }, des: { value: M.des }, muro: M.muro, prof: { value: D.col(0) }, som: { value: D.col(0) }, ref: { value: .6 }, bio: { value: 0 }, tRel: { value: M.relieve() }, tFon: { value: fondo ? fondo.tex : nada() }, lado: { value: fondo ? fondo.lado : 1 }, hayFon: { value: fondo ? 1 : 0 }, fogColor: { value: D.col(0) }, fogDensity: { value: 0 }, uNieSol: U.nieblaSol, solC: U.solCol, barco: { value: new THREE.Matrix4() }, casco: { value: new THREE.Vector4(casco ? casco.lar : 0, casco ? casco.anc : 0, 0, 0) }, luzP: { value: Array.from({ length: 4 }, () => D.v3()) }, luzC: { value: Array.from({ length: 4 }, () => D.col(0)) } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: !!fondo, side: 2,
      vertexShader: `uniform float uT, ola, lado, hayFon; uniform vec3 des; uniform vec4 muro; uniform sampler2D tFon; varying vec3 vW; varying float vCr, vHon; varying vec2 vGr;
       float dist; vec2 gr = vec2(0.); float bra = 0.;
       float at(float l){ return exp(-pow(dist / (l * 24.), 2.)); }
       float onda(vec2 d, float k, float w, float a, vec2 p){ float f = dot(d, p) * k - w * uT; a *= ola; float s = sin(f); gr += d * k * a * cos(f) * (1. + bra * .84 * s); return a * (s + bra * .42 * (s * s - .5)); }
       void main(){ vec4 w = modelMatrix * vec4(position, 1.); dist = length(position.xz); bra = smoothstep(1.4, 2.6, ola); vec2 p = w.xz + des.xz; float y = 0.;
        ${glOlas}
        vHon = 60.; if(hayFon > .5){ vec2 q = w.xz / lado + .5; float s = (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) ? -14. : texture2D(tFon, q).r; vHon = -s; float ka = smoothstep(.0, 6.5, vHon) * .92 + .08; y *= ka; gr *= ka; }
        if(muro.w != 0.){ float d = dot(w.xz, muro.xy) - muro.z, h = muro.w * exp(-(d*d) / 340.); y += h; gr += muro.xy * h * (-2. * d / 340.); }
        vCr = y; vGr = gr; w.y += y; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uT, ola, ref, bio, fogDensity, hayFon, lado; uniform vec3 prof, som, fogColor, uNieSol, solC, des, luzP[4], luzC[4]; uniform sampler2D tRel, tFon; uniform mat4 barco; uniform vec4 casco; varying vec3 vW; varying float vCr, vHon; varying vec2 vGr;
       ${D.GLSL} ${D.cielo.GLSL}
       void main(){
        float cerca = 99.; if(casco.x > 0.){ vec3 b = (barco * vec4(vW, 1.)).xyz; float zz = b.z / casco.x; float an = casco.y * (zz < -.2 ? sqrt(max(0., 1. - pow((-.2 - zz) / .8, 2.))) : 1. - .16 * zz * zz); cerca = max(abs(b.x) - an, abs(b.z) - casco.x); if(cerca < -.35) discard; }
        vec3 V = cameraPosition - vW; float d = length(V); V /= d; vec2 p = vW.xz + des.xz;
        vec2 r1 = texture2D(tRel, p * .043 + uT * vec2(.011, .007)).rg, r2 = texture2D(tRel, p * .117 - uT * vec2(.017, .012)).rg, r3 = texture2D(tRel, p * .013 + uT * vec2(.003, -.002)).rg; vec2 rr = (r1 + r2 + r3 - 1.5); float fuerza = mix(.5, .9, smoothstep(.6, 3., ola)) / (1. + d * .004);
        float honr = vHon; if(hayFon > .5){ vec2 q = vW.xz / lado + .5; honr = (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) ? 14. : vW.y - texture2D(tFon, q).r; }
        vec3 N = normalize(vec3(-vGr.x - rr.x * fuerza, 1., -vGr.y - rr.y * fuerza)); if(!gl_FrontFacing) N = -N; float nv = max(dot(N, V), 0.); float F = .025 + .975 * pow(1. - nv, 5.);
        vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 cielo = cieloBase(R);
        float bra = smoothstep(1.4, 2.6, ola); float hv = honr * (1. + .5 * (1. - nv)); vec3 agua = mix(som * vec3(1.12, 1.1, 1.02), mix(som, prof, .55) * vec3(.62, .95, 1.12), smoothstep(.8, 5., hv)); agua = mix(agua, prof, smoothstep(4., 11., hv)); agua *= .35 + .65 * clamp(cen.b * 1.6 + med.g * .8, .1, 1.);
        float cr = clamp(vCr / (1.15 * max(ola, .4)) , 0., 1.); agua += som * cr * .28 * (med.g + .12); agua += solC * som * pow(max(dot(-V, dir), 0.), 4.) * (.15 + cr) * .5;
        vec3 c = mix(agua, cielo, F * ref * 1.25 + .035);
        // reguero de luz del sol o de la luna
        vec3 H = normalize(V + dir); float gl = pow(max(dot(N, H), 0.), 260.); c += astro * gl * 2.6 * smoothstep(-.02, .06, dir.y) * (.6 + luna * .5);
        // lumbres cercanas reflejadas
        for(int i=0;i<4;i++){ vec3 L = luzP[i] - vW; float dl = length(L); L /= dl; float s = pow(max(dot(N, normalize(L + V)), 0.), 90.); c += luzC[i] * (s * 1.4 + .05 * max(dot(N, L), 0.)) / (1. + dl * dl * .03); }
        // espuma: crestas, casco y orilla
        float es = texture2D(tRel, p * .21 + rr * .1).b, es2 = texture2D(tRel, p * .07 - uT * .01).b; float esp = smoothstep(.62, 1.05, cr * .75 + es * .5) * smoothstep(1.2, 3.2, ola) * .8; esp += smoothstep(1.1, 0., cerca) * step(cerca, 90.) * smoothstep(.35, .7, es) * .7;
        if(hayFon > .5){ float ol = honr + (es2 - .5) * .7; float ba = sin(ol * 4.2 + uT * .85 + (es - .5) * 1.6); esp += smoothstep(1.5, .1, ol) * smoothstep(.35, .95, ba) * smoothstep(.32, .62, es) * .8; esp += smoothstep(.22, .02, honr) * .75 * smoothstep(.25, .55, es); }
        // mar gruesa: rompientes blancas en las crestas y vetas de espuma arrastradas por el viento
        if(bra > .01){ vec2 vi = vec2(p.x * .92 + p.y * .39, p.y * .92 - p.x * .39); float ve = ru2(vi * vec2(.16, .55) + rr * .8) * .6 + ru2(vi * vec2(.5, 2.1) + 7.) * .4; float al = vCr / max(ola, 1.) + (ve - .5) * .5; float ro = smoothstep(.34, .72, al) * smoothstep(.3, .62, es * .55 + ve * .5); float en = texture2D(tRel, p * .47 + rr * .2).b * .6 + texture2D(tRel, p * 1.13).b * .4; ro *= mix(smoothstep(.36, .62, en), 1., smoothstep(.62, 1.0, al) * .55) * (.8 + .4 * en); float ga = smoothstep(.57, .72, ve) * smoothstep(.42, .7, es) * .42 * (1. - smoothstep(60., 220., d)); esp += bra * (ro * 1.1 + ga); }
        esp = clamp(esp, 0., 1.); vec3 ce = (hor * mix(.45, 1.15, bra) + med * .4 + vec3(.05)) * 1.05 + solC * .28; c = mix(c, ce, esp);
        // bioluminiscencia: la espuma y cada roce del agua encienden azul eléctrico
        if(bio > .001){ float v = fb2(p * .35 + rr * 1.4 + uT * .08); float ve = smoothstep(.46, .75, v) * smoothstep(.35, .8, es); float bi = esp * 1.3 + ve * (.35 + cr * 1.2) + smoothstep(3.5, 0., cerca) * step(cerca, 90.) * .9 * es; bi += step(.985, h21(floor(p * 9.))) * step(.6, es) * 1.6 * exp(-d * .04); c += vec3(.015, .34, 1.25) * bi * bio * 1.9 + vec3(.15, .9, 1.) * pow(min(bi, 1.3), 3.) * bio * .12; }
        if(cameraPosition.y < vW.y - .05){ float k = max(dot(-V, vec3(0., 1., 0.)), 0.), br = pow(max(dot(normalize(-V + vec3(rr.x, 0., rr.y) * .5), normalize(dir + vec3(0., 1.2, 0.))), 0.), 9.); c = mix(prof * 1.6, som * 1.1 + med * .5, smoothstep(.25, .95, k + rr.x * .5)) + (hor * .8 + solC * .8 + vec3(.35, .6, .6)) * br * 1.6; c += som * smoothstep(.62, .9, es) * k * .7; }
        float a = 1.; if(hayFon > .5){ a = 1. - exp(-hv * .5); a = max(a, .1); a = max(a, F); a = max(a, esp); a *= smoothstep(-.03, .05, honr); a = mix(a, 1., smoothstep(4.5, 9., honr)); a = max(a, step(13., honr)); }
        float nf = 1. - exp(-fogDensity * fogDensity * d * d); vec3 vd = -V; vec3 fc = mix(fogColor + uNieSol * pow(max(dot(vd, dir), 0.), 7.), cieloBase(normalize(vec3(vd.x, .012, vd.z))), smoothstep(700., 2600., d)); c = mix(c, fc, max(nf, smoothstep(900., 3300., d)));
        gl_FragColor = vec4(c, a); }` });
    const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 5;
    o.paso = (cam, scene, luces) => { o.position.set(cam.x, 0, cam.z); u.ola.value = M.ola; u.bio.value = M.bio; const q = D.cielo.act; u.prof.value.copy(q.prof); u.som.value.copy(q.som); u.ref.value = q.ref; u.fogColor.value.copy(scene.fog.color); u.fogDensity.value = scene.fog.density; if (luces) for (let i = 0; i < 4; i++) { const l = luces.focos[i]; if (l) { u.luzP.value[i].copy(l.position); u.luzC.value[i].copy(l.color).multiplyScalar(l.intensity * .12); } } };
    return o;
  };

  // agua quieta: laguna y templo. Material estándar pulido, así recoge el brillo de cada antorcha
  M.charca = (geo, { color = 0x1d6f74, opaca = .8, rizo = 1 } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .09, metalness: 0, transparent: true, opacity: opaca });
    D.modifica(m, [], { ...D.cielo.unif, tRel: { value: M.relieve() }, rizo: { value: rizo } }, { id: 'charca' + opaca, vIni: 'varying vec3 vPw;', v: 'vPw = (modelMatrix * vec4(transformed, 1.)).xyz;', ini: 'uniform sampler2D tRel; uniform float uT, rizo; varying vec3 vPw; vec3 qN;' + D.cielo.GLSL, color: 'qN = vec3(0., 1., 0.);',
      normal: 'vec2 q1 = texture2D(tRel, vPw.xz * .16 + uT * vec2(.018, .012)).rg + texture2D(tRel, vPw.xz * .41 - uT * vec2(.03, .021)).rg - 1.; qN = normalize(vec3(-q1.x * .55 * rizo, 1., -q1.y * .55 * rizo)); normal = normalize((viewMatrix * vec4(qN, 0.)).xyz);',
      luz: 'vec3 vv = normalize(cameraPosition - vPw); float fr = pow(1. - max(dot(qN, vv), 0.), 5.); totalEmissiveRadiance += cieloBase(reflect(-vv, qN)) * (.03 + .8 * fr); diffuseColor.a = mix(diffuseColor.a, 1., fr);' });
    const o = new THREE.Mesh(geo, m); o.receiveShadow = false; o.renderOrder = 5; return o;
  };
})();
