// DERIVA · mar: oleaje con la misma fórmula en la tarjeta gráfica y en el juego (para que el barco flote de verdad).
(() => {
  const D = window.DERIVA, U = D.U, g = 9.8;
  // dirección, largo de onda (m), altura (m)
  const OLAS = [[.92, .39, 41, .42], [.6, -.8, 27, .27], [-.35, .94, 16, .15], [.98, -.2, 9.2, .085], [.2, .98, 5.1, .045], [.8, .6, 13, .16, 1], [.98, .17, 7.4, .085, 1]].map(([x, z, l, a, br = 0]) => ({ x, z, br, k: 2 * Math.PI / l, w: Math.sqrt(g * 2 * Math.PI / l) * .82, a }));
  const M = D.mar = { ola: 1, des: D.v3(), bio: 0 };
  // altura del mar en un punto del mundo; muro: la gran ola del naufragio
  const brava = () => D.suave(1.4, 2.6, M.ola), pico = (s, b) => s + b * .42 * (s * s - .5); // la cresta se afila y el valle se ensancha
  // olas de Gerstner: el agua no solo sube, también avanza hacia la cresta, y por eso la cresta se afila
  const SK = OLAS.reduce((s, o) => s + o.k * o.a, 0); M.empuje = () => Math.min(1.35, .78 / (SK * Math.max(M.ola, .3)));
  M.altura = (x0, z0) => { let x = x0, z = z0; { const q = M.empuje() * M.ola, b = brava(); for (let i = 0; i < 2; i++) { let dx = 0, dz = 0; for (const o of OLAS) { const c = Math.cos((o.x * (x + M.des.x) + o.z * (z + M.des.z)) * o.k - o.w * U.t.value) * q * o.a * (o.br ? b : 1); dx += o.x * c; dz += o.z * c; } x = x0 - dx; z = z0 - dz; } } return alt(x, z) + M.muroEn(x0, z0); };
  const alt = (x, z) => { let y = 0; const b = brava(); for (const o of OLAS) { const s = Math.sin((o.x * (x + M.des.x) + o.z * (z + M.des.z)) * o.k - o.w * U.t.value); y += pico(s, b) * o.a * (o.br ? b : 1); } return y * M.ola; };
  M.muro = { value: new THREE.Vector4(0, 0, 0, 0) }; // dirección x, z · distancia · altura
  M.muroEn = (x, z) => { const m = M.muro.value; if (!m.w) return 0; const d = x * m.x + z * m.y - m.z; return m.w * Math.exp(-(d * d) / 340); };
  const glOlas = OLAS.map(o => `y += onda(vec2(${o.x.toFixed(3)}, ${o.z.toFixed(3)}), ${o.k.toFixed(5)}, ${o.w.toFixed(5)}, ${o.a.toFixed(4)}${o.br ? ' * bra' : ''} * at(${(2 * Math.PI / o.k).toFixed(1)}), p);`).join('\n');

  const relieve = () => { const n = 256, h = new Float32Array(n * n), R = D.azar(5), F = Array.from({ length: 46 }, () => { const f = 2 + (R() * R() * 26 | 0), a = R() * 6.283; return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), R() * 6.283, 1 / (f + 2)]; }); // suma de senos enteros: se repite sin costura
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (const [a, b, c, k] of F) s += Math.sin((i * a + j * b) / n * 6.283 + c) * k; h[j * n + i] = s; }
    const d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = h[j * n + i], x = h[j * n + (i + 1) % n] - a, z = h[((j + 1) % n) * n + i] - a, k = (j * n + i) * 4; d[k] = D.lim(128 + x * 340, 0, 255); d[k + 1] = D.lim(128 + z * 340, 0, 255); d[k + 2] = D.lim(128 + a * 60, 0, 255); d[k + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = D.segun(8, 4, 2); t.needsUpdate = true; return t; };
  // encaje de espuma: burbujas de dos tamaños que se tocan (R grandes, G finas), sin costura
  const encaje = () => { const n = 256, d = new Uint8Array(n * n * 4), capa = (m, sem) => { const R = D.azar(sem), C = Array.from({ length: m * m }, () => [R(), R()]); return (x, y) => { const u = x / n * m, v = y / n * m, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = C[((j + q + m) % m) * m + (i + p + m) % m], e = Math.hypot(i + p + c[0] - u, j + q + c[1] - v); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return D.lim(1 - (b - a) * 1.9); }; }, g = capa(11, 3), f = capa(29, 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k] = g(x, y) * 255; d[k + 1] = f(x, y) * 255; d[k + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = D.segun(8, 4, 2); t.needsUpdate = true; return t; };
  let tRel, tEsp; M.encaje = () => tEsp || (tEsp = encaje()); M.relieve = () => tRel || (tRel = relieve());
  const nada = () => { const t = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(-60)]), 1, 1, THREE.RedFormat, THREE.HalfFloatType); t.needsUpdate = true; return t; };

  // medio ancho del casco para cada eslora (u) y altura (v); fuera de él, negativo
  const huella = F => { const n = 256, m = 96, d = new Uint16Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const z = ((i + .5) / n) * 31 - 15.5, y = ((j + .5) / m) * 9.2 - 5.2; let q = z; for (let k = 0; k < 6; k++) q = z + F.lanza(y, q); let r; if (q < -F.LAR) r = q + F.LAR; else if (z > F.LAR) r = F.LAR - z; else r = y < F.quilla(q) ? -.2 : F.costado(y, q); d[j * n + i] = THREE.DataUtils.toHalfFloat(r); } const t = new THREE.DataTexture(d, n, m, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };

  // fondo: { tex, lado } mapa de alturas de la isla; casco: hueco para el barco { lar, anc }
  M.crea = ({ fondo, casco } = {}) => {
    const an = D.segun(190, 120, 72), ra = D.segun(150, 110, 80), P = [], I = []; let r = .5; const cr = Math.pow(3600 / .5, 1 / ra);
    for (let i = 0; i <= ra; i++) { for (let j = 0; j < an; j++) { const a = j / an * Math.PI * 2 + (i % 2) * Math.PI / an; const rr = i ? r : .01; /* sin agujero bajo la cámara */ P.push(Math.cos(a) * rr, 0, Math.sin(a) * rr); if (i < ra) { const b = (j + 1) % an, o = i * an, q = o + an; if (i % 2) I.push(o + j, q + b, q + j, o + j, o + b, q + b); else I.push(o + j, o + b, q + j, o + b, q + b, q + j); } } r *= cr; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
    const u = { ...D.cielo.unif, uT: U.t, ola: { value: 1 }, des: { value: M.des }, muro: M.muro, prof: { value: D.col(0) }, som: { value: D.col(0) }, ref: { value: .6 }, bio: { value: 0 }, emp: { value: 1 }, vel: { value: 0 }, tEsp: { value: M.encaje() }, uLlu: U.lluvia, ...D.Luz.prev, tRel: { value: M.relieve() }, tFon: { value: fondo ? fondo.tex : nada() }, lado: { value: fondo ? fondo.lado : 1 }, hayFon: { value: fondo ? 1 : 0 }, fogColor: { value: D.col(0) }, fogDensity: { value: 0 }, uNieSol: U.nieblaSol, solC: U.solCol, barco: { value: new THREE.Matrix4() }, casco: { value: new THREE.Vector4(casco ? casco.lar : 0, casco ? casco.anc : 0, 0, 0) }, tCas: { value: casco && casco.forma ? huella(casco.forma) : nada() }, luzP: { value: Array.from({ length: 4 }, () => D.v3()) }, luzC: { value: Array.from({ length: 4 }, () => D.col(0)) } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: !!fondo, side: 2,
      vertexShader: `uniform float uT, ola, lado, hayFon, emp; uniform vec3 des; uniform vec4 muro; uniform sampler2D tFon; varying vec3 vW; varying float vCr, vHon; varying vec2 vGr; varying float vPl;
       float dist, pl = 0.; vec2 gr = vec2(0.), av = vec2(0.); float bra = 0.;
       float at(float l){ return exp(-pow(dist / (l * 24.), 2.)); }
       float onda(vec2 d, float k, float w, float a, vec2 p){ float f = dot(d, p) * k - w * uT; a *= ola; float s = sin(f); av += d * emp * a * cos(f); pl += emp * a * k * s; gr += d * k * a * cos(f) * (1. + bra * .84 * s); return a * (s + bra * .42 * (s * s - .5)); }
       void main(){ vec4 w = modelMatrix * vec4(position, 1.); dist = length(position.xz); bra = smoothstep(1.4, 2.6, ola); vec2 p = w.xz + des.xz; float y = 0.;
        ${glOlas}
        vHon = 60.; if(hayFon > .5){ vec2 q = w.xz / lado + .5; float s = (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) ? -14. : texture2D(tFon, q).r; vHon = -s; float ka = smoothstep(.0, 6.5, vHon) * .92 + .08; y *= ka; gr *= ka; av *= ka; pl *= ka; }
        if(muro.w != 0.){ float d = dot(w.xz, muro.xy) - muro.z, h = muro.w * exp(-(d*d) / 340.); y += h; gr += muro.xy * h * (-2. * d / 340.); }
        gr /= max(1. - max(pl, 0.), .28); vPl = pl; w.xz += av; vCr = y; vGr = gr; w.y += y; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float vel, uLlu, uT, ola, ref, bio, fogDensity, hayFon, lado; uniform vec3 prof, som, fogColor, uNieSol, solC, des, luzP[4], luzC[4]; uniform sampler2D tRel, tFon, tEsp, tCas; uniform mat4 barco; uniform vec4 casco; varying vec3 vW; varying float vCr, vHon, vPl; varying vec2 vGr;
       ${D.GLSL} ${D.cielo.GLSL} ${D.Luz.GLSL}
       #define h21m h21
       ${D.ONDAS}
       void main(){
        float cerca = 99., este = 0.; if(casco.x > 0.){ vec3 b = (barco * vec4(vW, 1.)).xyz; { float at = b.z - casco.x * .75, an2 = casco.y * .8 + max(at, 0.) * .16; float bo = abs(b.x) - an2; este = smoothstep(0., 3., at) * (exp(-bo * bo * .5) * exp(-at * .022) + .75 * smoothstep(.4, -1.5, bo) * exp(-at * .055)); float de = -b.z - casco.x * -.2; este += exp(-pow((abs(b.x) - casco.y * 1.04 - max(b.z + casco.x, 0.) * .10) * .9, 2.)) * smoothstep(-casco.x - 1., -casco.x + 2., b.z) * smoothstep(casco.x * 1.2, -casco.x * .6, b.z) * 1.1; este *= clamp(vel * .3, 0., 1.2); } /* el agua acaba justo en la tabla: el ancho del casco a cada altura viene dibujado en tCas */ float an = texture2D(tCas, vec2((b.z + 15.5) / 31., (b.y + 5.2) / 9.2)).r; cerca = abs(b.x) - an + max(abs(b.z) - 15.5, 0.); if(cerca < 0. && b.y > -5.2) discard; }
        vec3 V = cameraPosition - vW; float d = length(V); V /= d; vec2 p = vW.xz + des.xz;
        vec2 r1 = texture2D(tRel, p * .043 + uT * vec2(.011, .007)).rg, r2 = texture2D(tRel, p * .117 - uT * vec2(.017, .012)).rg, r3 = texture2D(tRel, p * .013 + uT * vec2(.003, -.002)).rg; vec2 rr = (r1 + r2 + r3 - 1.5); { float ce = smoothstep(55., 4., d); if(ce > 0.) rr += (texture2D(tRel, p * .37 + uT * vec2(.03, -.024)).rg - .5) * .85 * ce + (texture2D(tRel, p * .93 - uT * vec2(.05, .037)).rg - .5) * .5 * ce * ce; if(uLlu > .01 && d < 24.) rr += ondas_(p) * uLlu * .5 * smoothstep(24., 6., d); } float fuerza = mix(.5, .9, smoothstep(.6, 3., ola)) / (1. + d * .004);
        float honr = vHon; if(hayFon > .5){ vec2 q = vW.xz / lado + .5; honr = (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) ? 14. : vW.y - texture2D(tFon, q).r; }
        vec3 N = normalize(vec3(-vGr.x - rr.x * fuerza, 1., -vGr.y - rr.y * fuerza)); if(!gl_FrontFacing) N = -N; float nv = max(dot(N, V), 0.); float F = .025 + .975 * pow(1. - nv, 5.);
        vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 cielo = cieloBase(R); if(F > .05 && d < 70.){ vec3 R2 = normalize(mix(R, reflect(-V, vec3(0., 1., 0.)), .45)); vec4 es_ = traza_(vW + vec3(0., .05 + d * .004, 0.), R2, .5); cielo = mix(cielo, es_.rgb, es_.a * .7 * smoothstep(70., 35., d)); }
        float bra = smoothstep(1.4, 2.6, ola); float hv = honr * (1. + .5 * (1. - nv)); vec3 agua = mix(som * vec3(1.12, 1.1, 1.02), mix(som, prof, .55) * vec3(.62, .95, 1.12), smoothstep(.8, 5., hv)); agua = mix(agua, prof, smoothstep(4., 11., hv)); agua *= .35 + .65 * clamp(cen.b * 1.6 + med.g * .8, .1, 1.);
        float cr = clamp(vCr / (1.15 * max(ola, .4)) , 0., 1.); agua += som * cr * .28 * (med.g + .12); // la ola se enciende por dentro: el sol la atraviesa y la cresta sale verde esmeralda
        float fino = smoothstep(.0, .95, cr + max(vPl, 0.) * .5) , tras = pow(max(dot(-V, normalize(dir - N * .45)), 0.), 3.), alz = smoothstep(.02, .38, 1. - N.y); vec3 esm = mix(som, vec3(.02, .62, .40), .62); agua += solC * esm * (tras * (.10 + 1.5 * fino) + .22 * fino * alz) * smoothstep(-.02, .08, dir.y) * mix(1., .45, luna); agua += esm * (med.g + .05) * fino * alz * .35;
        vec3 c = mix(agua, cielo, F * ref * 1.25 + .035);
        // reguero de luz del sol o de la luna
        vec3 H = normalize(V + dir); float gl = pow(max(dot(N, H), 0.), 260.); c += astro * gl * 2.6 * smoothstep(-.02, .06, dir.y) * (.6 + luna * .5); { vec2 ch = texture2D(tRel, p * 1.7 + uT * vec2(.06, .04)).rg + texture2D(tRel, p * 2.9 - uT * vec2(.05, .07)).rg - 1.; float g2_ = pow(max(dot(normalize(N + vec3(ch.x, 0., ch.y) * .55), H), 0.), 700.); c += astro * g2_ * 9. * smoothstep(70., 6., d) * smoothstep(-.02, .06, dir.y); }
        // lumbres cercanas reflejadas
        for(int i=0;i<4;i++){ vec3 L = luzP[i] - vW; float dl = length(L); L /= dl; float s = pow(max(dot(N, normalize(L + V)), 0.), 90.); c += luzC[i] * (s * 1.4 + .05 * max(dot(N, L), 0.)) / (1. + dl * dl * .03); }
        // espuma: crestas, casco y orilla
        float es = texture2D(tRel, p * .21 + rr * .1).b, es2 = texture2D(tRel, p * .07 - uT * .01).b; float esp = smoothstep(.62, 1.05, cr * .75 + es * .5) * smoothstep(1.2, 3.2, ola) * .8; esp += smoothstep(1.1, 0., cerca) * step(cerca, 90.) * smoothstep(.35, .7, es) * .7;
        if(hayFon > .5){ float ol = honr + (es2 - .5) * .7; float ba = sin(ol * 4.2 + uT * .85 + (es - .5) * 1.6); esp += smoothstep(1.5, .1, ol) * smoothstep(.35, .95, ba) * smoothstep(.32, .62, es) * .8; esp += smoothstep(.22, .02, honr) * .75 * smoothstep(.25, .55, es); }
        // mar gruesa: rompientes blancas en las crestas y vetas de espuma arrastradas por el viento
        if(bra > .01){ vec2 vi = vec2(p.x * .92 + p.y * .39, p.y * .92 - p.x * .39); float ve = ru2(vi * vec2(.16, .55) + rr * .8) * .6 + ru2(vi * vec2(.5, 2.1) + 7.) * .4; float al = vCr / max(ola, 1.) + (ve - .5) * .5; float ro = smoothstep(.34, .72, al) * smoothstep(.3, .62, es * .55 + ve * .5); float en = texture2D(tRel, p * .47 + rr * .2).b * .6 + texture2D(tRel, p * 1.13).b * .4; ro *= mix(smoothstep(.36, .62, en), 1., smoothstep(.62, 1.0, al) * .55) * (.8 + .4 * en); float ga = smoothstep(.57, .72, ve) * smoothstep(.42, .7, es) * .42 * (1. - smoothstep(60., 220., d)); esp += bra * (ro * 1.1 + ga); }
        // la espuma no es una mancha: se abre en encaje de burbujas al deshacerse
        esp += este * (.55 + .6 * es) + smoothstep(.42, .75, vPl) * smoothstep(.9, 1.6, ola) * .8 + smoothstep(.36, .60, vPl) * .35 * smoothstep(.4, .7, es);
        { vec2 pw = p + vec2(ru2(p * .55), ru2(p * .55 + 9.)) * 1.9 + rr * .5; float e1 = texture2D(tEsp, pw * .23).r, e2 = texture2D(tEsp, pw * .47 + uT * .01).g, e3 = texture2D(tEsp, pw.yx * 1.13).g, le = mix(e1 * .34 + e2 * .36 + e3 * .30, .55, smoothstep(30., 130., d)) * (.72 + .56 * ru2(p * 1.3 + 3.)); esp = clamp(esp, 0., 1.35); esp = smoothstep(.94 - esp, 1.42 - esp * .72, le + .14) * smoothstep(.02, .25, esp); }
        esp = clamp(esp, 0., 1.); vec3 ce = (hor * mix(.45, 1.15, bra) + med * .4 + vec3(.05)) * 1.05 + solC * .28; c = mix(c, ce, esp);
        // bioluminiscencia: la espuma y cada roce del agua encienden azul eléctrico
        if(bio > .001){ float v = fb2(p * .35 + rr * 1.4 + uT * .08); float ve = smoothstep(.46, .75, v) * smoothstep(.35, .8, es); float bi = esp * 1.3 + ve * (.35 + cr * 1.2) + smoothstep(3.5, 0., cerca) * step(cerca, 90.) * .9 * es; bi += step(.985, h21(floor(p * 9.))) * step(.6, es) * 1.6 * exp(-d * .04); c += vec3(.015, .34, 1.25) * bi * bio * 1.9 + vec3(.15, .9, 1.) * pow(min(bi, 1.3), 3.) * bio * .12; }
        if(cameraPosition.y < vW.y - .05){ float k = max(dot(-V, vec3(0., 1., 0.)), 0.), br = pow(max(dot(normalize(-V + vec3(rr.x, 0., rr.y) * .5), normalize(dir + vec3(0., 1.2, 0.))), 0.), 9.); c = mix(prof * 1.6, som * 1.1 + med * .5, smoothstep(.25, .95, k + rr.x * .5)) + (hor * .8 + solC * .8 + vec3(.35, .6, .6)) * br * 1.6; c += som * smoothstep(.62, .9, es) * k * .7; }
        float a = 1.; if(hayFon > .5){ a = 1. - exp(-hv * .5); a = max(a, .1); a = max(a, F); a = max(a, esp); a *= smoothstep(-.03, .05, honr); a = mix(a, 1., smoothstep(4.5, 9., honr)); a = max(a, step(13., honr)); }
        float nf = 1. - exp(-fogDensity * fogDensity * d * d); vec3 vd = -V; vec3 fc = mix(fogColor + uNieSol * pow(max(dot(vd, dir), 0.), 7.), cieloBase(normalize(vec3(vd.x, .012, vd.z))), smoothstep(700., 2600., d)); c = mix(c, fc, max(nf, smoothstep(900., 3300., d)));
        if(cameraPosition.y < vW.y) c = mix(c, fogColor, 1. - exp(-fogDensity * fogDensity * d * d * .35)); /* a lo lejos, el agua se cierra */
        gl_FragColor = vec4(c, a); }` });
    const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 5;
    o.paso = (cam, scene, luces) => { o.position.set(cam.x, 0, cam.z); u.ola.value = M.ola; u.emp.value = M.empuje(); u.vel.value = M.vel || 0; u.bio.value = M.bio; const q = D.cielo.act; u.prof.value.copy(q.prof).multiplyScalar(1 - .88 * (M.tinta || 0)); u.som.value.copy(q.som).multiplyScalar(1 - .82 * (M.tinta || 0)); u.ref.value = q.ref; u.fogColor.value.copy(scene.fog.color); u.fogDensity.value = scene.fog.density; if (luces) for (let i = 0; i < 4; i++) { const l = luces.focos[i]; if (l) { u.luzP.value[i].copy(l.position); const lu = luces.asig[i]; u.luzC.value[i].copy(l.color).multiplyScalar(lu && lu.dentro ? 0 : l.intensity * .12 * (q.luna > .5 ? 1 : D.suave(14, 0, q.el) * .5)); } } };
    return o;
  };

  // agua quieta: laguna y templo. Material estándar pulido, así recoge el brillo de cada antorcha
  M.charca = (geo, { color = 0x1d6f74, opaca = .8, rizo = 1 } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .09, metalness: 0, transparent: true, opacity: opaca });
    D.modifica(m, [], { ...D.cielo.unif, ...D.Luz.prev, tRel: { value: M.relieve() }, rizo: { value: rizo } }, { id: 'charca' + opaca, vIni: 'varying vec3 vPw;', v: 'vPw = (modelMatrix * vec4(transformed, 1.)).xyz;', ini: 'uniform sampler2D tRel; uniform float uT, rizo; varying vec3 vPw; vec3 qN; uniform float uLlu;' + D.GLSL + '\n#define h21m h21\n' + D.ONDAS + D.Luz.GLSL + D.cielo.GLSL, color: 'qN = vec3(0., 1., 0.);',
      normal: 'vec2 q1 = texture2D(tRel, vPw.xz * .16 + uT * vec2(.018, .012)).rg + texture2D(tRel, vPw.xz * .41 - uT * vec2(.03, .021)).rg - 1.; if(uLlu > .01) q1 += ondas_(vPw.xz) * uLlu * .5; qN = normalize(vec3(-q1.x * .55 * rizo, 1., -q1.y * .55 * rizo)); normal = normalize((viewMatrix * vec4(qN, 0.)).xyz);',
      luz: 'vec3 vv = normalize(cameraPosition - vPw); float fr = pow(1. - max(dot(qN, vv), 0.), 5.); vec3 rq = reflect(-vv, normalize(qN + vec3(0., 1.2, 0.))); vec4 tz = traza_(vPw, rq, ruidoP_(gl_FragCoord.xy)); totalEmissiveRadiance += mix(cieloBase(reflect(-vv, qN)), tz.rgb, tz.a) * (.05 + .85 * fr); diffuseColor.a = mix(diffuseColor.a, 1., fr);' });
    const o = new THREE.Mesh(geo, m); o.receiveShadow = false; o.renderOrder = 5; return o;
  };
})();
