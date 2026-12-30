// DERIVA · imagen: del dibujo en alto rango a la pantalla. Resplandor, rayos de sol, color de cine, grano y viñeta.
(() => {
  const D = window.DERIVA;
  const I = D.imagenFinal = { fundido: 1, color: D.col(0), golpe: 0, agua: 0, lente: 0, sueno: 0, frio: 0, mojada: 0 };
  I.crea = ren => {
    const HF = THREE.HalfFloatType, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
    const A = rt({ depthBuffer: true, samples: D.segun(4, 2, 0), ...(D.baja ? {} : { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }) }), n = D.baja ? 4 : 5, B = Array.from({ length: n }, () => rt()), S = Array.from({ length: n }, () => rt()), G = rt();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const q = new THREE.Mesh(tri), esc = new THREE.Scene(); q.frustumCulled = false; esc.add(q);
    const V = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', mat = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f, uniforms: un, depthTest: false, depthWrite: false });
    const t = () => ({ value: null }), px = () => ({ value: new THREE.Vector2() });
    const claro = mat('uniform sampler2D a; uniform vec2 p; uniform float lim; void main(){ vec3 c = vec3(0.); for(int i=0;i<4;i++){ vec3 k = texture2D(a, u + p * vec2(i<2?-1.:1., i==1||i==3?1.:-1.)).rgb; k = min(k, vec3(24.)); c += k / (1. + max(k.r, max(k.g, k.b)) * .25); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(lim, lim + 1.1, l), 1.); }', { a: t(), p: px(), lim: { value: .85 } });
    const baja = mat('uniform sampler2D a; uniform vec2 p; void main(){ vec3 c = texture2D(a, u).rgb * 4.; c += texture2D(a, u + p * vec2(1.5, 1.5)).rgb + texture2D(a, u + p * vec2(-1.5, 1.5)).rgb + texture2D(a, u + p * vec2(1.5, -1.5)).rgb + texture2D(a, u - p * 1.5).rgb; gl_FragColor = vec4(c / 8., 1.); }', { a: t(), p: px() });
    const sube = mat('uniform sampler2D a, b; uniform vec2 p; uniform float k; void main(){ vec3 c = vec3(0.); c += texture2D(a, u + p * vec2(1., 0.)).rgb * 2. + texture2D(a, u - p * vec2(1., 0.)).rgb * 2. + texture2D(a, u + p * vec2(0., 1.)).rgb * 2. + texture2D(a, u - p * vec2(0., 1.)).rgb * 2.; c += texture2D(a, u + p).rgb + texture2D(a, u - p).rgb + texture2D(a, u + p * vec2(1., -1.)).rgb + texture2D(a, u + p * vec2(-1., 1.)).rgb; gl_FragColor = vec4(c / 12. * k + texture2D(b, u).rgb, 1.); }', { a: t(), b: t(), p: px(), k: { value: 1 } });
    const rayos = mat('uniform sampler2D a; uniform vec2 sol; uniform float k, asp; void main(){ vec3 c = vec3(0.); vec2 d = (sol - u) / 26. * .9, q = u; float w = 1.; for(int i=0;i<26;i++){ q += d; vec2 e = (q - sol) * vec2(asp, 1.); c += texture2D(a, clamp(q, 0., 1.)).rgb * w * smoothstep(.55, .0, length(e)); w *= .955; } gl_FragColor = vec4(c / 26. * k, 1.); }', { a: t(), sol: px(), k: { value: 0 }, asp: { value: 1 } });
    // destello de lente de cine: las luces fuertes se estiran en horizontal
    const ana = mat('uniform sampler2D a; uniform float p; void main(){ vec3 c = vec3(0.); for(int i = -14; i <= 14; i++){ float f = float(i); vec3 k = texture2D(a, u + vec2(f * abs(f) * p, 0.)).rgb; c += max(k - .9, 0.) * exp(-abs(f) * .2); } gl_FragColor = vec4(c * .09 * vec3(.55, .8, 1.25), 1.); }', { a: t(), p: { value: 0 } }), Z = rt();
    const fin = mat(`uniform sampler2D a, b, g, z; uniform float ana, mojada; uniform float t, bloom, expo, sat, fund, golpe, agua, lente, asp, grano, sueno, frio; uniform vec3 tinte, fcol;
     float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
     vec3 aces(vec3 x){ mat3 m1 = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), m2 = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); vec3 v = m1 * x, r = v * (v + .0245786) - .000090537, d = v * (.983729 * v + .4329510) + .238081; return clamp(m2 * (r / d), 0., 1.); }
     // gotas en la cámara: cada una es una lupa pequeña que da la vuelta a lo que tiene detrás
     vec3 gotas(vec2 p, float n, float vt){ p.y += vt * t * .35; vec2 g = p * n; float col = floor(g.x); g.y += h(vec2(col, 3.)) * 7. + t * vt * n * .5 * h(vec2(col, 9.)); vec2 i = floor(g), f = fract(g) - .5; float r = h(i), k = fract(r * 7.1 + t * (.05 + .08 * r)); vec2 o = (vec2(r, fract(r * 91.7)) - .5) * .55; f -= o; f.y *= vt > .0 ? .62 : .85; float R = (.05 + .15 * fract(r * 33.3) * fract(r * 33.3)) * smoothstep(0., .08, k) * (1. - smoothstep(.5, 1., k)) * step(.62, fract(r * 13.7)); float l = length(f), m = R < .012 ? 0. : 1. - smoothstep(R * .55, R, l); return vec3(f / max(R, .012) * m, m); }
     void main(){ vec2 q = u, c = (u - .5) * vec2(asp, 1.); float r = length(c);
      if(agua > .001) q += vec2(sin(u.y * 22. + t * 2.1), cos(u.x * 18. + t * 1.7)) * .006 * agua;
      float mg = 0., bg = 0.; if(mojada > .01){ vec2 pg = u * vec2(asp, 1.); vec3 g1 = gotas(pg, 7., 0.), g2 = gotas(pg + 3.7, 15., 0.), g3 = gotas(pg + 1.3, 5., .28); vec2 n = g1.xy * g1.z + g2.xy * g2.z * .6 + g3.xy * g3.z; mg = clamp(g1.z + g2.z + g3.z, 0., 1.) * mojada; q -= n * .055 * mojada; bg = dot(n, vec2(-.3, .6)) * mg; }
      float bl = 0.; if(lente > .001){ q = .5 + (u - .5) * (1. - .12 * lente * smoothstep(.42, .1, r)); bl = smoothstep(.435, .455, r) * lente; }
      vec2 ab = (q - .5) * dot(q - .5, q - .5) * (.004 + .02 * lente + .03 * golpe); vec3 x = vec3(texture2D(a, q + ab).r, texture2D(a, q).g, texture2D(a, q - ab).b);
      vec3 bb = texture2D(b, q).rgb; x += bb * bloom * (1. + sueno) + texture2D(g, q).rgb + texture2D(z, q).rgb * ana; x *= 1. + bg * .4; x = mix(x, bb * .9 + x * .35, sueno * .6);
      x *= expo * 1.12; x = aces(x); x *= tinte; float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(vec3(l), x, sat - frio * .35);
      // sombras hacia el frío y luces hacia el cálido, como en revelado de cine
      x += (1. - smoothstep(0., .38, l)) * vec3(-.004, .001, .011) + smoothstep(.45, 1., l) * vec3(.012, .004, -.012); x = mix(x, x * x * (3. - 2. * x), .08); x = mix(x, x * vec3(.8, .95, 1.12), frio);
      x *= 1. - smoothstep(.42, 1.12, r) * .48; x = mix(x, x * vec3(.9, .22, .14), golpe * smoothstep(.1, .8, r)); x *= 1. - bl; x += lente * (1. - bl) * smoothstep(.40, .435, r) * vec3(.02, .015, .008);
      x = mix(fcol, x, fund); x = pow(max(x, 0.), vec3(1. / 2.2)); x += (h(u * 731. + fract(t) * 17.) - .5) * grano; gl_FragColor = vec4(x, 1.); }`,
      { a: t(), b: t(), g: t(), z: t(), ana: { value: 0 }, mojada: { value: 0 }, t: D.U.t, bloom: { value: .5 }, expo: { value: 1 }, sat: { value: 1 }, fund: { value: 1 }, golpe: { value: 0 }, agua: { value: 0 }, lente: { value: 0 }, sueno: { value: 0 }, frio: { value: 0 }, asp: { value: 1 }, grano: { value: .028 }, tinte: { value: D.col(0xffffff) }, fcol: { value: I.color } });
    const pasa = (m, dst) => { q.material = m; ren.setRenderTarget(dst); ren.render(esc, cam); };
    const luz = !D.baja; if (luz) D.Luz.crea(ren, A, mat, pasa, rt);
    const sv = D.v3(); let W = 0, H = 0;
    I.tam = (w, h) => { if (w === W && h === H) return; W = w; H = h; A.setSize(w, h); let a = w, b = h; for (let i = 0; i < n; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); B[i].setSize(a, b); S[i].setSize(a, b); } G.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); Z.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); if (luz) D.Luz.tam(w, h); };
    I.objetivo = A;
    I.pinta = (scene, camara, mano) => {
      ren.setRenderTarget(A); ren.clear(); ren.render(scene, camara); I.info = { tri: ren.info.render.triangles, lla: ren.info.render.calls }; if (luz) D.Luz.pinta(camara, D.mundo.m, D.mundo.luces); if (mano) { ren.setRenderTarget(A); ren.clearDepth(); ren.render(mano.scene, mano.cam); }
      const c = D.cielo.act; claro.uniforms.a.value = A.texture; claro.uniforms.p.value.set(.5 / W, .5 / H); pasa(claro, B[0]);
      for (let i = 1; i < n; i++) { baja.uniforms.a.value = B[i - 1].texture; baja.uniforms.p.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); pasa(baja, B[i]); }
      let ult = B[n - 1]; for (let i = n - 2; i >= 0; i--) { sube.uniforms.a.value = ult.texture; sube.uniforms.b.value = B[i].texture; sube.uniforms.p.value.set(1 / ult.width, 1 / ult.height); sube.uniforms.k.value = 1.05; pasa(sube, S[i]); ult = S[i]; }
      let kr = 0; if (!D.baja) { sv.copy(D.U.solDir.value).multiplyScalar(1000).add(camara.getWorldPosition(D.v3())).project(camara); const fuera = Math.max(Math.abs(sv.x), Math.abs(sv.y)); const del = D.U.solVista.value.z < 0; kr = del ? c.rayos * D.suave(1.7, .8, fuera) * (1 - D.cielo.dentro * .6) : 0; rayos.uniforms.sol.value.set(sv.x * .5 + .5, sv.y * .5 + .5); }
      rayos.uniforms.k.value = kr * 1.1; rayos.uniforms.asp.value = W / H; rayos.uniforms.a.value = B[1].texture; pasa(rayos, G);
      if (!D.baja) { ana.uniforms.a.value = B[2].texture; ana.uniforms.p.value = .0016; pasa(ana, Z); }
      const f = fin.uniforms; f.z.value = Z.texture; f.ana.value = D.baja ? 0 : (c.luna > .5 ? .55 : .22); f.mojada.value = I.mojada; f.a.value = A.texture; f.b.value = ult.texture; f.g.value = G.texture; f.bloom.value = c.bloom * .5; f.expo.value = c.expo; f.sat.value = c.sat; f.tinte.value.copy(c.tinte); f.fund.value = I.fundido; f.golpe.value = I.golpe; f.agua.value = I.agua; f.lente.value = I.lente; f.sueno.value = I.sueno; f.frio.value = I.frio; f.asp.value = W / H; pasa(fin, null);
    };
    ren.info.autoReset = true;
  };
})();
