// Luz de cine: niebla que coge la linterna, resplandor, reflejos en el suelo, oclusión en
// los rincones y grano. No depende de la distribución de la casa salvo por FUERA (límites).
const Luz = (() => {
  const NIVEL = { // pasos de niebla, muestras de oclusión, pasos de reflejo, suavizado de bordes, escala
    alta: { vol: 22, ray: 30, dis: 36, ao: 12, ssr: 26, ms: 4, esc: 1, motas: 500, dof: 20 },
    movil: { vol: 11, ray: 13, dis: 16, ao: 6, ssr: 0, ms: 2, esc: .9, motas: 160, dof: 8 },
  };
  const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const COMUN = `
    varying vec2 u; uniform sampler2D tDepth; uniform mat4 iP, cM; uniform vec2 px; uniform float t;
    vec2 cen(vec2 q){ return (floor(q / px) + .5) * px; } // centro del píxel: si no, salen rayas en las paredes
    float prof(vec2 q){ return texture2D(tDepth, q).x; }
    vec3 vista(vec2 q, float d){ vec4 p = iP * vec4(vec3(q, d) * 2. - 1., 1.); return p.xyz / p.w; }
    float ruido(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    vec3 normalDe(vec2 q, vec3 p){
      vec3 a = vista(q + vec2(px.x, 0.), prof(q + vec2(px.x, 0.))) - p, b = p - vista(q - vec2(px.x, 0.), prof(q - vec2(px.x, 0.)));
      vec3 c = vista(q + vec2(0., px.y), prof(q + vec2(0., px.y))) - p, d = p - vista(q - vec2(0., px.y), prof(q - vec2(0., px.y)));
      return normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)); }`;

  // niebla (rgb) y oclusión (a), a media resolución
  const FS_AIRE = `#include <common>
    #include <packing>
    ${COMUN}
    uniform sampler2D tSom; uniform mat4 mSom; uniform vec3 lP, lD, lC; uniform float cosA, cosB, conS;
    uniform vec4 pL[6]; uniform vec3 pC[6]; uniform vec3 bruma; uniform float escY;
    uniform sampler2D tLun, tCol; uniform mat4 mLun; uniform vec3 sol, dSol, faP, faD, faC; uniform vec4 disco; uniform float faL, conL;
    float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float nub(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float libre(vec3 p){ if (conS < .5) return 1.; vec4 s = mSom * vec4(p, 1.); s.xyz /= s.w; if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) return 1.; return step(s.z - .003, unpackRGBAToDepth(texture2D(tSom, s.xy))); }
    // sombra de la luna o del sol: lo que tapa la luz recorta los haces (persianas, marcos, ramas, barandillas)
    float sombraL(vec3 p){ vec4 s = mLun * vec4(p, 1.); s.xyz /= s.w; if (s.x < .002 || s.x > .998 || s.y < .002 || s.y > .998 || s.z > 1.) return 1.; return step(s.z - .0025, unpackRGBAToDepth(texture2D(tLun, s.xy))); }
    // FUERA: 1 si el punto no está dentro de la casa
    float fuera(vec3 p){ bool d = p.x > -.05 && p.x < 11.05 && p.z > -3.8 && p.z < 17.05 && (p.y < 2.75 || (p.y < 5.6 && (p.x < 9.05 || p.z < 11.5))); return d ? 0. : 1.; }
    void main(){
      vec2 uc = cen(u); float d = prof(uc); vec3 p = vista(uc, d); float ao = 1.; float n0 = ruido(gl_FragCoord.xy);
      if (d < 1. && -p.z < 26.) {
        vec3 n = normalDe(uc, p); float R = .42, s = 0., g = n0 * 6.2831, ru = min(.28, R * escY / -p.z);
        for (int i = 0; i < NAO; i++) { float k = (float(i) + .5) / float(NAO), a = g + float(i) * 2.4; vec2 o = vec2(cos(a), sin(a)) * k * ru; o.x *= px.y / px.x;
          vec2 q = cen(uc + o); vec3 v = vista(q, prof(q)) - p; float vv = dot(v, v); s += max(0., dot(v, n) - .004 + .0016 * p.z) / (vv + .006) * max(0., 1. - vv / (R * R)); }
        ao = clamp(1. - s * .5 / float(NAO), 0., 1.); ao = mix(ao * ao, 1., smoothstep(14., 26., -p.z)); }
      vec3 ro = cM[3].xyz, w = (cM * vec4(p, 1.)).xyz, rd = w - ro; float L = length(rd); rd /= L; if (d >= 1.) L = 60.;
      vec3 luz = vec3(0.); float far = min(L, 18.), ant = 0.;
      for (int i = 0; i < NVOL; i++) { float k = (float(i) + n0) / float(NVOL), z = far * k * k, dz = far * (2. * k + 1. / float(NVOL)) / float(NVOL); vec3 q = ro + rd * z;
        float hu = .55 + .9 * nub(q * vec3(2.2, 3., 2.2) + vec3(t * .11, -t * .05, t * .07));
        if (lC.x > 0. && z < 9.) { vec3 v = q - lP; float dl = length(v); float a = smoothstep(cosA, cosB, dot(v / dl, lD)); if (a > 0.) luz += lC * a * a * pow(max(dl, .6), -1.15) * exp(-dl * .16) * libre(q) * hu * dz * .0055 * smoothstep(.2, 1.4, z); }
        if (fuera(q) > .5) luz += bruma * hu * exp(-max(q.y, 0.) * .45) * dz; }
      // haces: la niebla dispersa más luz cuanto más de cara se mira al astro
      if (conL > .5) { float mu = dot(rd, dSol), hg = .3 + .5 * pow(max(1.5 - mu * 1.12, .06), -1.5) * .36, fr = min(L, 24.), n1 = fract(n0 + .618), T = 1.;
        for (int i = 0; i < NRAY; i++) { float k = (float(i) + n1) / float(NRAY), z = fr * pow(k, 1.45), dz = fr * 1.45 * pow(k, .45) / float(NRAY); vec3 q = ro + rd * z; float v = sombraL(q); if (v < .5) continue;
          float f = fuera(q), hu = f > .5 ? exp(-max(q.y + .1, 0.) * .16) * (.35 + 1.3 * nub(q * vec3(.55, .9, .55) + vec3(t * .05, -t * .02, t * .035))) : .75 + .5 * nub(q * vec3(1.6, 2.2, 1.6) + vec3(t * .04, t * .015, -t * .03));
          luz += sol * hg * hu * (f > .5 ? .6 : 1.75) * dz * smoothstep(.1, .9, z); } }
      // faros del coche: dos conos, cortados por el portón si está cerrado
      if (faC.x > 0.) for (int j = 0; j < 2; j++) { vec3 o = faP + normalize(cross(faD, vec3(0., 1., 0.))) * (j == 0 ? .49 : -.49); for (int i = 0; i < NRAY / 2; i++) { float k = (float(i) + n0) / float(NRAY / 2), z = min(L, 22.) * k; vec3 q = ro + rd * z - o; float x = dot(q, faD); if (x < .02 || x > faL) continue; float rr = length(q - faD * x), an = rr / (.09 + x * .3); luz += faC * exp(-an * an * 2.2) / (.25 + x * x * .32) * (.6 + .8 * nub((q + o) * 1.8 + vec3(t * .15, -t * .3, t * .1))) * min(L, 22.) / float(NRAY / 2); } }
      // resplandor que se deshilacha entre ramas y crestas: arrastra el cielo claro desde el disco
      if (disco.w > 0.) { vec2 dd = disco.xy - u; float s = 0., Wd = 0.; for (int i = 0; i < NDIS; i++) { float k = (float(i) + n0) / float(NDIS); vec2 q = u + dd * k; float w = 1. - k * .35; Wd += w; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue; vec2 e = (q - disco.xy) * vec2(px.y / px.x, 1.); if (prof(q) >= .99999) s += w * exp(-dot(e, e) * 9.) * min(dot(texture2D(tCol, q).rgb, vec3(.34)), 3.); }
        luz += sol * disco.w * s / Wd * exp(-dot(dd, dd) * 1.6); }
      // halo de las bombillas: integral exacta de la luz que se dispersa hasta la pared
      for (int i = 0; i < 6; i++) { if (pL[i].w <= 0.) continue; vec3 v = pL[i].xyz - ro; float b = dot(v, rd), h = sqrt(max(dot(v, v) - b * b, .004)); luz += pC[i] * pL[i].w * (atan((min(L, 30.) - b) / h) + atan(b / h)) / h * .0006; }
      gl_FragColor = vec4(min(luz, vec3(8.)), ao); }`;

  // suelo que refleja: solo las superficies horizontales a la altura del suelo
  const FS_SUELO = `#include <common>
    ${COMUN}
    uniform sampler2D tCol; uniform mat4 P, vM; uniform float mojado;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }
    void main(){
      gl_FragColor = vec4(0.); vec2 uc = cen(u); float d = prof(uc); if (d >= 1.) return; vec3 p = vista(uc, d), w = (cM * vec4(p, 1.)).xyz;
      bool b0 = abs(w.y) < .004, b1 = abs(w.y - 2.9) < .004, ex = w.y < -.01 && w.y > -.13 && (w.x < -.05 || w.x > 11.05 || w.z < -3.8 || w.z > 17.05); if (!b0 && !b1 && !ex || -p.z > 22.) return;
      vec3 n = normalDe(uc, p); if (dot(mat3(cM) * n, vec3(0., 1., 0.)) < .9) return;
      bool gres = b0 && w.z > 2. && w.z < 11.5, taller = b0 && w.z > 11.5;
      float gl = ex ? mojado * smoothstep(.35, .7, n2(w.xz * 1.3)) : gres ? .85 : taller ? .22 : .5; if (gl < .02) return;
      float ro = ex ? .012 : gres ? .012 : .03; vec2 on = vec2(n2(w.xz * 9.) - .5, n2(w.zx * 9. + 7.) - .5) * ro + (vec2(h2(gl_FragCoord.xy + t), h2(gl_FragCoord.yx - t)) - .5) * ro * 1.5;
      vec3 N = normalize(mat3(vM) * normalize(vec3(on.x, 1., on.y))), V = normalize(p), r = reflect(V, N); float F = .1 + .9 * pow(1. - max(dot(-V, N), 0.), 4.);
      float jt = ruido(gl_FragCoord.xy), za = 0.; vec3 q = p; bool ok = false; vec2 s = u;
      for (int i = 0; i < NSSR; i++) { float k = (float(i) + jt + .3) / float(NSSR), z = 7. * k * k + .015; q = p + r * z; if (q.z > -.05) break; vec4 c = P * vec4(q, 1.); s = c.xy / c.w * .5 + .5; if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) break;
        float dz = vista(s, prof(s)).z - q.z; if (dz > 0. && dz < .12 + (z - za) * 1.3) { float a = za, e = z; for (int j = 0; j < 5; j++) { float m = (a + e) * .5; q = p + r * m; c = P * vec4(q, 1.); s = c.xy / c.w * .5 + .5; if (vista(s, prof(s)).z > q.z) e = m; else a = m; } ok = true; break; } za = z; }
      if (!ok) return; vec2 bo = smoothstep(vec2(0.), vec2(.12), s) * smoothstep(vec2(0.), vec2(.12), 1. - s);
      vec3 c = min(texture2D(tCol, s).rgb, vec3(6.)); gl_FragColor = vec4(c * F * gl * bo.x * bo.y, 1.); }`;

  // desenfoque que respeta los bordes
  const FS_LIMPIA = `varying vec2 u; uniform sampler2D tA, tDepth; uniform vec2 dir; uniform mat4 iP;
    float zz(vec2 q){ float d = texture2D(tDepth, q).x * 2. - 1.; return -1. / (iP[2][3] * d + iP[3][3]); }
    void main(){ float z = zz(u), W = 0.; vec4 s = vec4(0.); for (int i = -3; i <= 3; i++) { vec2 q = u + dir * float(i); float w = exp(-float(i * i) * .13) * exp(-abs(zz(q) - z) / (abs(z) * .02 + .01)); s += texture2D(tA, q) * w; W += w; } gl_FragColor = s / max(W, 1e-4); }`;
  const FS_BAJA = `varying vec2 u; uniform sampler2D tA; uniform vec2 px; uniform float corte;
    vec3 m(vec2 o){ vec3 c = min(texture2D(tA, u + o * px).rgb, vec3(14.)); if (any(isnan(c)) || any(isinf(c))) return vec3(0.); if (corte > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(corte * .5, corte * 1.6, l); c /= 1. + l * .12; } return c; }
    void main(){ gl_FragColor = vec4(m(vec2(0.)) * .25 + (m(vec2(1.)) + m(vec2(-1.)) + m(vec2(1., -1.)) + m(vec2(-1., 1.))) * .125 + (m(vec2(2., 0.)) + m(vec2(-2., 0.)) + m(vec2(0., 2.)) + m(vec2(0., -2.))) * .0625, 1.); }`;
  const FS_SUBE = `varying vec2 u; uniform sampler2D tA; uniform vec2 px; uniform float k;
    void main(){ vec3 s = texture2D(tA, u).rgb * 4.; s += (texture2D(tA, u + vec2(px.x, 0.)).rgb + texture2D(tA, u - vec2(px.x, 0.)).rgb + texture2D(tA, u + vec2(0., px.y)).rgb + texture2D(tA, u - vec2(0., px.y)).rgb) * 2.; s += texture2D(tA, u + px).rgb + texture2D(tA, u - px).rgb + texture2D(tA, u + vec2(px.x, -px.y)).rgb + texture2D(tA, u + vec2(-px.x, px.y)).rgb; gl_FragColor = vec4(s / 16. * k, 1.); }`;
  const FS_FIN = `varying vec2 u; uniform sampler2D tCol, tAire, tSuelo, tBri, tDepth; uniform mat4 iP; uniform vec2 pm; uniform float t, conSuelo, oeste, mie, lat;
    float zz(vec2 q){ float d = texture2D(tDepth, q).x * 2. - 1.; return -1. / (iP[2][3] * d + iP[3][3]); }
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main(){ vec2 r = u - .5; float z = zz(u), W = 0.; vec4 a = vec4(0.); vec3 s = vec3(0.);
      for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -.5 : .5, i == 0 || i == 2 ? -.5 : .5) * pm, q = u + o; float w = 1. / (abs(zz(q) - z) / abs(z) * 60. + .05); a += texture2D(tAire, q) * w; if (conSuelo > .5) s += texture2D(tSuelo, q).rgb * w; W += w; } a /= W; s /= W;
      vec2 ca = r * dot(r, r) * (.006 + .05 * mie); vec3 c = vec3(texture2D(tCol, u + ca).r, texture2D(tCol, u).g, texture2D(tCol, u - ca).b); if (any(isnan(c)) || any(isinf(c))) c = vec3(0.); c = clamp(c, 0., 60.); if (any(isnan(a))) a = vec4(0., 0., 0., 1.); if (any(isnan(s))) s = vec3(0.);
      float l = max(c.r, max(c.g, c.b)); c *= mix(a.a, 1., smoothstep(.7, 2.5, l)); c += s + a.rgb + texture2D(tBri, u).rgb * .3;
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // etalonaje de western: luces de miel, sombras verdiazules y negros que no llegan a cerrarse. De día manda; de noche apenas asoma
      { vec3 c = gl_FragColor.rgb; float y = dot(c, vec3(.3, .59, .11)); vec3 q = mix(vec3(y), c, 1.07); q = mix(q, q * vec3(1.13, 1.015, .8) + vec3(.022, .008, 0.), smoothstep(.22, .85, y)); q = mix(q + vec3(-.004, .012, .017), q, smoothstep(0., .42, y)); q = mix(q, q * q * (3. - 2. * q), .22); gl_FragColor.rgb = mix(c, q, oeste); }
      if (mie > .01) { float v = smoothstep(.12, .75, length(r * vec2(1., .9)) * (1. + .22 * lat)); vec3 q = gl_FragColor.rgb; q = mix(q, vec3(dot(q, vec3(.3, .59, .11))) * vec3(1.05, .96, .95), .45 * mie); gl_FragColor.rgb = q * (1. - v * mie * (.72 + .2 * lat)) + vec3(.045, 0., .002) * v * mie * lat; } // el miedo cierra la vista al ritmo del corazón
      float g = h(gl_FragCoord.xy + fract(t * 7.13) * 913.) + h(gl_FragCoord.xy + fract(t * 3.71) * 517.) - 1.; float y = dot(gl_FragColor.rgb, vec3(.3, .59, .11));
      gl_FragColor.rgb += g * (.007 + .022 * sqrt(max(y, 0.)) * (1. - y)); }`;

  // enfoque: distancia de lo que hay en el centro, suavizada en el tiempo (el ojo tarda un poco en acomodar)
  const FS_FOCO = `varying vec2 u; uniform sampler2D tA, tDepth; uniform mat4 iP; uniform float paso;
    float zz(vec2 q){ float d = texture2D(tDepth, q).x * 2. - 1.; return -1. / (iP[2][3] * d + iP[3][3]); }
    void main(){ float s = 0., W = 0.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { vec2 o = vec2(float(i), float(j)); float w = exp(-dot(o, o) * .3); s += w / clamp(abs(zz(.5 + o * vec2(.018, .03))), .2, 300.); W += w; } float n = s / W, a = texture2D(tA, vec2(.5)).x; gl_FragColor = vec4(a > 0. && a < 9. ? mix(a, n, paso) : n, 0., 0., 1.); }`;
  const FS_DOF = `varying vec2 u; uniform sampler2D tCol, tDepth, tFoco; uniform mat4 iP; uniform vec2 px; uniform float esc, mie;
    float zz(vec2 q){ float d = texture2D(tDepth, q).x * 2. - 1.; return abs(-1. / (iP[2][3] * d + iP[3][3])); }
    void main(){ float f = texture2D(tFoco, vec2(.5)).x, z = zz(u), e = 1. / z - f; float c = clamp((abs(e) - .1 - f * .12) * (e > 0. ? .0042 : .0075), 0., .0085) * esc; c = max(c, mie * (.35 + 1.5 * dot(u - .5, u - .5) * 2.) * .0135); vec3 s = min(texture2D(tCol, u).rgb, vec3(20.)); float W = 1.; vec3 b = s;
      if (c > .0006) for (int i = 0; i < NDOF; i++) { float r = sqrt((float(i) + .5) / float(NDOF)), a = float(i) * 2.39996; vec2 q = u + vec2(cos(a) * px.x / px.y, sin(a)) * r * c; float zq = zz(q), k = mie > .05 || abs(1. / zq - f) > .1 || zq > z * .92 ? 1. : 0.; k *= zq < z * .8 ? .25 : 1.; b += min(texture2D(tCol, q).rgb, vec3(20.)) * k; W += k; }
      gl_FragColor = vec4(b / W, 1.); }`;

  const crear = (ren, scene, cam, C) => {
    const L = C.L, gl = ren.getContext(), puede = ren.capabilities.isWebGL2 && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    const esc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; esc.add(quad);
    const V2 = () => new THREE.Vector2(), V = () => new THREE.Vector3(), U = v => ({ value: v });
    const cUn = { tDepth: U(null), iP: U(cam.projectionMatrixInverse), cM: U(cam.matrixWorld), px: U(V2()), t: U(0) };
    const sh = (fs, un, def, x = {}) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: fs, uniforms: un, defines: def || {}, depthTest: false, depthWrite: false, toneMapped: false }, x));
    let q = null, nivel = '', mt = {}, rt = {}, W = 0, H = 0, factor = 1, motas = null; const VAC = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); VAC.needsUpdate = true;
    const uA = Object.assign({ tSom: U(VAC), mSom: U(new THREE.Matrix4()), lP: U(V()), lD: U(V()), lC: U(V()), cosA: U(0), cosB: U(0), conS: U(0), pL: U([0, 0, 0, 0, 0, 0].map(() => new THREE.Vector4())), pC: U([0, 0, 0, 0, 0, 0].map(V)), bruma: U(V()), escY: U(1), tLun: U(VAC), tCol: U(null), mLun: U(new THREE.Matrix4()), sol: U(V()), dSol: U(V()), faP: U(V()), faD: U(V()), faC: U(V()), faL: U(0), disco: U(new THREE.Vector4()), conL: U(0) }, cUn);
    const uS = Object.assign({ tCol: U(null), P: U(cam.projectionMatrix), vM: U(cam.matrixWorldInverse), mojado: U(1) }, cUn);

    // motas de polvo que solo se ven dentro del haz
    const uM = { lP: uA.lP, lD: uA.lD, lC: uA.lC, cosA: uA.cosA, cosB: uA.cosB, t: cUn.t, alto: U(1), cp: U(V()), tLun: uA.tLun, mLun: uA.mLun, sol: uA.sol, conL: uA.conL };
    const hazMotas = n => { if (motas) { scene.remove(motas); motas.geometry.dispose(); motas.material.dispose(); } const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      motas = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: uM, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `#include <common>
#include <packing>
uniform sampler2D tLun; uniform mat4 mLun; uniform float conL; uniform vec3 sol; uniform vec3 lP, lD, lC, cp; uniform float cosA, cosB, t, alto; varying float b; varying vec3 vt; void main(){ vec3 s = position * 3.6 + vec3(sin(t * .13 + position.y * 40.) * .25 + t * .02, -t * .012 + sin(t * .2 + position.x * 50.) * .1, cos(t * .11 + position.x * 30.) * .25); vec3 w = mod(s - cp, 3.6) - 1.8 + cp; vec3 v = w - lP; float d = length(v); b = smoothstep(cosA, cosB, dot(v / d, lD)) * lC.x * pow(max(d, .4), -1.15) * smoothstep(1.8, 1.1, length(w - cp)); vt = vec3(.9, .95, 1.); if (conL > .5) { vec4 s4 = mLun * vec4(w, 1.); s4.xyz /= s4.w; float lu = step(sol.z, sol.x) * min(sol.x * 34., 3.) * smoothstep(1.8, 1.1, length(w - cp)); /* solo el sol: con la luna y los relámpagos eran chispas blancas junto a las cortinas */ if (s4.x > .002 && s4.x < .998 && s4.y > .002 && s4.y < .998 && lu > b && s4.z - .0025 < unpackRGBAToDepth(texture2D(tLun, s4.xy))) { b = lu; vt = sol / max(sol.x, sol.z); } } vec4 m = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(alto * .0045 * (.5 + position.z) / -m.z, 1., 5.); if (b < .001) gl_Position = vec4(2., 2., 2., 1.); }`, fragmentShader: 'varying float b; varying vec3 vt; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(vt * min(b * .035, .5) * smoothstep(.5, .1, r), 1.); }' })); motas.frustumCulled = false; scene.add(motas); };

    const tira = () => { Object.values(rt).forEach(r => { if (Array.isArray(r)) r.forEach(x => x.dispose()); else { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } }); rt = {}; };
    const plano = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
    const talla = () => { if (!q) return; const s = ren.getDrawingBufferSize(V2()), w = Math.max(64, Math.round(s.x * q.esc * factor)), h = Math.max(64, Math.round(s.y * q.esc * factor)); if (w === W && h === H && rt.col) return; tira(); W = w; H = h;
      rt.col = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q.ms }); rt.col.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
      const a = w >> 1, b = h >> 1; rt.dof = plano(w, h); rt.f1 = plano(1, 1); rt.f2 = plano(1, 1); rt.aire = plano(a, b); rt.tmp = plano(a, b); if (q.ssr) rt.suelo = plano(a, b); rt.bri = []; for (let i = 0, x = a, y = b; i < 6 && Math.min(x, y) > 6; i++, x >>= 1, y >>= 1) rt.bri.push(plano(x, y)); };
    const poner = n => { nivel = n; tira(); W = 0; Object.values(mt).forEach(m => m.dispose()); mt = {}; q = puede ? NIVEL[n] : null; if (motas) motas.visible = !!q; if (!q) return;
      mt.aire = sh(FS_AIRE, uA, { NAO: q.ao, NVOL: q.vol, NRAY: q.ray, NDIS: q.dis }); if (q.ssr) mt.suelo = sh(FS_SUELO, uS, { NSSR: q.ssr });
      mt.foco = sh(FS_FOCO, { tA: U(null), tDepth: cUn.tDepth, iP: cUn.iP, paso: U(1) }); mt.dof = sh(FS_DOF, { tCol: U(null), tDepth: cUn.tDepth, tFoco: U(null), iP: cUn.iP, px: cUn.px, esc: U(1), mie: U(0) }, { NDOF: q.dof });
      mt.limpia = sh(FS_LIMPIA, { tA: U(null), tDepth: cUn.tDepth, iP: cUn.iP, dir: U(V2()) }); mt.baja = sh(FS_BAJA, { tA: U(null), px: U(V2()), corte: U(0) }); mt.sube = sh(FS_SUBE, { tA: U(null), px: U(V2()), k: U(1) }, null, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
      mt.fin = sh(FS_FIN, { tCol: U(null), tAire: U(null), tSuelo: U(VAC), tBri: U(null), tDepth: cUn.tDepth, iP: cUn.iP, pm: U(V2()), t: cUn.t, conSuelo: U(0), oeste: U(.3), mie: U(0), lat: U(0) }, null, { toneMapped: true }); hazMotas(q.motas); talla(); };
    const pasa = (m, a) => { quad.material = m; ren.setRenderTarget(a); ren.render(esc, oc); };
    const limpiar = r => { const m = mt.limpia.uniforms; m.tA.value = r.texture; m.dir.value.set(1 / r.width, 0); pasa(mt.limpia, rt.tmp); m.tA.value = rt.tmp.texture; m.dir.value.set(0, 1 / r.height); pasa(mt.limpia, r); };

    // bombillas visibles desde el ojo: el halo se apaga si hay pared por medio
    const NOM = ['lamp', 'flexo', 'pas', 'esc', 'nev', 'hab', 'techo', 'pav'], ve = {}; let nf = 0;
    const tapa = (a, p) => { const d = a.distanceTo(p); for (let i = 1; i < 26; i++) { const k = i / 26; if (d * (1 - k) < .3) return false; const x = a.x + (p.x - a.x) * k, y = a.y + (p.y - a.y) * k, z = a.z + (p.z - a.z) * k; for (const c of C.cols) if (c.on && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && z > c.z0 && z < c.z1) return true; } return false; };
    const lp = V(), dv = V(), luces = () => { nf++; const o = []; NOM.forEach((n, i) => { const l = L[n]; if (!l) return; const e = ve[n] || (ve[n] = { k: 0, o: 0 }); if ((nf + i) % 7 === 0 || nf < 3) e.o = l.intensity > 0 && !tapa(lp, l.position) ? 1 : 0; e.k += (e.o - e.k) * .12; if (e.k * l.intensity > .01) o.push([l, e.k * l.intensity]); }); o.sort((a, b) => b[1] - a[1]); for (let i = 0; i < 6; i++) { const p = uA.pL.value[i]; if (o[i]) { const l = o[i][0]; p.set(l.position.x, l.position.y, l.position.z, Math.min(o[i][1], 14)); uA.pC.value[i].set(l.color.r, l.color.g, l.color.b); } else p.w = 0; } };

    // si el equipo no llega, baja la resolución interna poco a poco (nunca la sube sola)
    let ta = 0, sum = 0, cu = 0; const A = { miedo: 0, lat: 0, auto: true, espejo: null, get nivel() { return q ? nivel : 'baja'; }, get factor() { return factor; }, puede, poner: n => { factor = 1; previo = 0; quieto = false; calienta = 2; poner(n); }, talla };
    let previo = 0, quieto = false, calienta = 2; // se comprueba que cada bajada sirve de algo; si no, se deshace
    const medir = () => { const n = performance.now(), d = n - ta; ta = n; if (!A.auto || quieto || d > 2000 || document.hidden) return; sum += d; if (++cu < 4 || cu < 90 && sum < 3000) return; const m = sum / cu; sum = cu = 0; if (calienta > 0) { calienta--; return; }
      if (previo && m > previo * .94) { factor = Math.min(1, factor / .82); quieto = true; talla(); return; } if (m > 23 && factor > .55) { previo = m; factor *= .82; talla(); } else previo = 0; };
    A.pinta = (tm, solo) => {
      const at = ren.shadowMap; if (A.espejo) { const s = q ? null : ren.getDrawingBufferSize(V2()); at.autoUpdate = !A.espejo.pinta(q ? nivel : 'baja', q ? W : s.x, q ? H : s.y); } // el reflejo ya ha puesto al día las sombras
      if (!q) { ren.setRenderTarget(null); ren.render(scene, cam); at.autoUpdate = true; return; } if (!solo) medir();
      cUn.t.value = tm % 1000; cam.updateMatrixWorld(); lp.setFromMatrixPosition(cam.matrixWorld); uM.cp.value.copy(lp); uM.alto.value = H;
      const f = L.lin; uA.lP.value.copy(f.position); uA.lD.value.copy(f.target.position).sub(f.position).normalize(); uA.lC.value.set(f.color.r, f.color.g, f.color.b).multiplyScalar(f.intensity); uA.cosA.value = Math.cos(f.angle); uA.cosB.value = Math.cos(f.angle * (1 - f.penumbra)); 
      { const l = L.luna, al = C.momento === 'alba', m = l.shadow.map, lejos = lp.x > 60 || C.sumergido ? 0 : 1, polvo = 1 + (al ? 1.9 : 1) * (1 - (L.fuera || 0)); uA.conL.value = m && lejos ? 1 : 0; if (m) { uA.tLun.value = m.texture; uA.mLun.value = l.shadow.matrix; } const suave = C.hora === 'calma' ? .16 : C.hora === 'dia' ? .22 : 1; uA.dSol.value.copy(l.position).sub(l.target.position).normalize(); uA.sol.value.set(l.color.r, l.color.g, l.color.b).multiplyScalar((al ? l.intensity * .03 : Math.min(l.intensity, 1 + l.intensity * .16) * .07) * polvo * lejos * suave);
        const a = C.astro || uA.dSol.value; dv.copy(a).multiplyScalar(500).add(lp); const de = dv.clone().applyMatrix4(cam.matrixWorldInverse).z; dv.project(cam); uA.disco.value.set(dv.x * .5 + .5, dv.y * .5 + .5, 0, de < 0 && lejos && al ? 26 / polvo : 0);
        const F = C.faros && C.faros(); if (F) { uA.faP.value.copy(F.p); uA.faD.value.copy(F.d); uA.faL.value = F.l; uA.faC.value.set(1, .86, .62).multiplyScalar(F.i); } else uA.faC.value.set(0, 0, 0); }
      motas.visible = !C.sumergido && (f.intensity > 0 || uA.conL.value > 0);
      ren.setRenderTarget(rt.col); ren.render(scene, cam); at.autoUpdate = true;
      cUn.tDepth.value = rt.col.depthTexture; uA.tCol.value = rt.col.texture; cUn.px.value.set(1 / W, 1 / H); uA.escY.value = cam.projectionMatrix.elements[5] * .5;
      const so = f.shadow.map; uA.conS.value = so && f.intensity > 0 ? 1 : 0; if (so) { uA.tSom.value = so.texture; uA.mSom.value = f.shadow.matrix; } luces();
      const l = L.luna, alba = C.momento === 'alba'; uA.bruma.value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(lp.x > 60 || C.sumergido ? 0 : l.intensity * (C.hora ? .0008 : alba ? .0035 : .006)); uS.mojado.value = C.hora ? 0 : alba ? .7 : 1;
      pasa(mt.aire, rt.aire); limpiar(rt.aire); if (q.ssr) { uS.tCol.value = rt.col.texture; pasa(mt.suelo, rt.suelo); limpiar(rt.suelo); }
      let s = rt.col; const b = mt.baja.uniforms; rt.bri.forEach((r, i) => { b.tA.value = s.texture; b.px.value.set(1 / s.width, 1 / s.height); b.corte.value = i ? 0 : 1.1; pasa(mt.baja, r); s = r; });
      const e = mt.sube.uniforms, ac = ren.autoClear; ren.autoClear = false; for (let i = rt.bri.length - 1; i > 0; i--) { const r = rt.bri[i]; e.tA.value = r.texture; e.px.value.set(1 / r.width, 1 / r.height); e.k.value = .8; pasa(mt.sube, rt.bri[i - 1]); } ren.autoClear = ac;
      { const f = mt.foco.uniforms, d = mt.dof.uniforms, t = performance.now(); f.tA.value = rt.f1.texture; f.paso.value = Math.min(1, (t - (A.tf || 0)) * .006); A.tf = t; pasa(mt.foco, rt.f2); [rt.f1, rt.f2] = [rt.f2, rt.f1]; d.tCol.value = rt.col.texture; d.tFoco.value = rt.f1.texture; pasa(mt.dof, rt.dof); }
      const u = mt.fin.uniforms; u.tCol.value = rt.dof.texture; u.tAire.value = rt.aire.texture; u.tBri.value = rt.bri[0].texture; u.pm.value.set(2 / W, 2 / H); u.conSuelo.value = q.ssr ? 1 : 0; u.mie.value = A.miedo; u.lat.value = A.lat; mt.dof.uniforms.mie.value = A.miedo; u.oeste.value = C.sumergido || C.hora === 'dia' ? .2 : C.momento === 'alba' ? .85 : .28; if (q.ssr) u.tSuelo.value = rt.suelo.texture; pasa(mt.fin, null); };
    return A;
  };
  return { crear };
})();
