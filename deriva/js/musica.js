// DERIVA · música: aire de taberna y de mar abierto, compuesta para el juego y tocada al vuelo. Compás de 6/8, re dórico.
// Cada situación es una «pista» con sus instrumentos; al cambiar, una se apaga despacio mientras entra la otra.
(() => {
  const D = window.DERIVA, A = D.audio; let C, mus, sala, ondas, P = null, prox = 0, sona = '', vez = 0, tapado = 0;
  const az = (a, b) => a + Math.random() * (b - a), hz = m => 440 * Math.pow(2, (m - 69) / 12), uno = L => L[Math.random() * L.length | 0];

  // ---------- partituras: [nota MIDI, corcheas]. 0 = silencio. Cada línea son ocho compases de seis corcheas ----------
  const MEL = {
    // «Deriva»: la canción del barco. A pregunta, B se abre al mar
    A: [[69, 3], [71, 1], [69, 2], [67, 3], [62, 3], [65, 2], [67, 1], [69, 3], [64, 6], [62, 2], [64, 1], [65, 2], [69, 1], [72, 3], [71, 1], [69, 2], [71, 2], [69, 1], [67, 2], [64, 1], [62, 6]],
    B: [[74, 3], [72, 1], [70, 2], [69, 4], [72, 2], [70, 2], [69, 1], [67, 3], [69, 6], [65, 2], [67, 1], [69, 2], [70, 1], [67, 3], [72, 3], [69, 2], [67, 1], [64, 3], [62, 6]],
    // «Isla sin nombre»: la de los días de sol
    C: [[72, 2], [69, 1], [65, 3], [64, 2], [67, 1], [69, 3], [74, 3], [72, 1], [70, 2], [67, 6], [69, 2], [74, 1], [72, 2], [69, 1], [65, 3], [67, 1], [69, 2], [70, 2], [69, 1], [67, 2], [65, 1], [67, 6]],
    // «Elena»
    E: [[69, 4], [72, 2], [67, 4], [64, 2], [65, 2], [67, 2], [69, 2], [74, 4], [72, 2], [69, 3], [70, 1], [72, 2], [76, 4], [74, 2], [74, 2], [72, 2], [70, 2], [72, 6]],
    // «Deriva», en mayor: la del final
    F: [[69, 3], [71, 1], [69, 2], [67, 3], [62, 3], [66, 2], [67, 1], [69, 3], [64, 6], [62, 2], [64, 1], [66, 2], [69, 1], [73, 3], [71, 1], [69, 2], [71, 2], [69, 1], [67, 2], [64, 1], [62, 6]],
    G: [[74, 3], [73, 1], [71, 2], [69, 4], [74, 2], [71, 2], [69, 1], [67, 3], [69, 6], [67, 2], [69, 1], [71, 2], [74, 1], [76, 3], [73, 3], [74, 2], [71, 1], [69, 3], [74, 6]],
    // lamento grave para la tormenta y el asedio: notas largas
    L: [[62, 6], [65, 4], [64, 2], [62, 6], [58, 6], [62, 4], [65, 2], [67, 6], [69, 6], [62, 6]],
    // templo: casi un rezo
    T: [[62, 6], [63, 4], [62, 2], [58, 6], [57, 6], [62, 4], [65, 2], [67, 4], [65, 2], [63, 6], [62, 6]],
  };
  const ARM = {
    A: ['Dm', 'G', 'F', 'C', 'Dm', 'Am', 'G', 'Dm'], B: ['Bb', 'F', 'Gm', 'Dm', 'Bb', 'C', 'Am', 'Dm'], C: ['F', 'Am', 'Bb', 'C', 'Dm', 'Bb', 'Gm', 'C'], E: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C'],
    F: ['D', 'G', 'D', 'A', 'Bm', 'A', 'G', 'D'], G: ['G', 'D', 'Em', 'A', 'G', 'A', 'G', 'D'], L: ['Dm', 'Bb', 'Dm', 'Gm', 'Dm', 'C', 'Am', 'Dm'], T: ['Gm', 'Gm', 'Bb', 'Dm', 'Gm', 'Bb', 'Eb', 'Dm'], Q: ['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'C', 'C'], N: ['Dm', 'Dm', 'Gm', 'Gm', 'Dm', 'Dm', 'Bb', 'Am'],
  };
  const AC = { Dm: [38, 45, 53, 57, 64], Bb: [34, 46, 53, 57, 62], F: [41, 48, 53, 57, 67], C: [36, 48, 55, 60, 62], G: [43, 50, 55, 59, 62], Gm: [43, 50, 55, 58, 62], Am: [33, 45, 52, 55, 60], D: [38, 45, 54, 57, 64], A: [33, 45, 52, 59, 61], Bm: [35, 47, 54, 57, 62], Em: [40, 47, 55, 59, 62], Eb: [39, 46, 55, 58, 65] };

  // ---------- pista: un grupo de instrumentos con su mando ----------
  // instrumento: [volumen, lado (-1..1), sala, filtros [tipo, Hz, Q, dB]]
  const INS = {
    colchon: [1, 0, .7, [['highpass', 60, .5, 0], ['peaking', 300, .8, -3]]], pedal: [1, 0, .4, [['lowpass', 380, .5, 0]]], arpa: [.8, .18, .6, [['lowpass', 2400, .4, 0], ['peaking', 220, 1, 2]]],
    chelo: [1, -.24, .6, [['peaking', 230, 1.4, 4], ['peaking', 520, 1.6, -4], ['peaking', 980, 1.3, 3], ['lowpass', 3200, .5, 0]]], violin: [.75, .3, .75, [['highpass', 180, .5, 0], ['peaking', 480, 1.6, 3], ['peaking', 1250, 1.8, 3], ['highshelf', 3400, 0, -8]]],
    silbato: [.42, .42, 1, [['highpass', 350, .5, 0], ['lowpass', 4200, .5, 0]]], concertina: [.62, -.42, .6, [['highpass', 160, .5, 0], ['peaking', 900, 1.2, 3], ['lowpass', 2300, .6, 0]]], zanfona: [.6, -.12, .5, [['peaking', 1050, 2.2, 6], ['lowpass', 2100, .6, 0]]],
    trompa: [.8, .1, .8, [['peaking', 420, 1.2, 3], ['lowpass', 1500, .5, 0]]], coro: [1, 0, 1.1, [['lowpass', 2600, .5, 0]]], parche: [1, 0, .4, [['lowpass', 1500, .5, 0]]], lejos: [.35, -.3, 1.5, [['lowpass', 900, .5, 0]]], campana: [.5, .5, 1.3, [['lowpass', 2600, .5, 0]]], arcos: [.8, -.1, .45, [['peaking', 260, 1.2, 3], ['lowpass', 2000, .5, 0]]],
  };
  const pista = () => { const s = C.createGain(), r = C.createGain(); s.connect(mus); r.connect(sala); return { s, r, c: {}, F: new Set() }; };
  const canal = n => { if (P.c[n]) return P.c[n]; const [v, lado, sa, fs] = INS[n], e = C.createGain(), p = C.createStereoPanner(), q = C.createGain(); let u = e; e.gain.value = v; if (n === 'coro') { const m = C.createGain(); for (const [f, k, Q] of [[330, 1.5, 3.2], [640, .8, 4.5], [1050, .22, 6], [2450, .06, 7]]) { const b = C.createBiquadFilter(), g = C.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = Q; g.gain.value = k; e.connect(b); b.connect(g); g.connect(m); } u = m; }
    for (const [t, f, Q, g] of fs) { const b = C.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = Q; b.gain.value = g; u.connect(b); u = b; } p.pan.value = lado; u.connect(p); p.connect(P.s); q.gain.value = sa; p.connect(q); q.connect(P.r); return P.c[n] = e; };
  const suena = (s, t, fin, off) => { off === undefined ? s.start(t) : s.start(t, off); s.stop(fin); const p = P; p.F.add(s); s.onended = () => p.F.delete(s); return s; };
  const osc = (onda, f, ds, t, fin) => { const o = C.createOscillator(); if (typeof onda === 'string') o.type = onda; else o.setPeriodicWave(onda); if (f) o.frequency.value = f; o.detune.value = ds; return suena(o, t, fin); };
  const apaga = (p, s) => { const n = C.currentTime; for (const g of [p.s, p.r]) { g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, s / 3.2); } for (const f of p.F) try { f.stop(n + s * 1.5); } catch (e) { /* ya había acabado */ } setTimeout(() => { p.s.disconnect(); p.r.disconnect(); }, (s * 1.5 + 9) * 1000); };

  // ---------- instrumentos ----------
  // una frase entera con el mismo arco (o el mismo soplo): las notas se ligan y respiran, no suenan a teclado
  const VOZ = {
    chelo: { o: -12, on: ['sawtooth', 'sawtooth'], ds: [-3, 4], br: [420, 1500], li: .032, vi: [5.1, 13], at: .16, ai: .012, k: .15 }, violin: { o: 0, on: ['sawtooth', 'sawtooth'], ds: [-3, 3], br: [900, 3000], li: .022, vi: [5.7, 15], at: .12, ai: .014, k: .085 },
    silbato: { o: 12, on: ['flauta'], ds: [0], br: [2600, 4600], li: .006, vi: [5, 9], at: .05, ai: .07, k: .12, adorna: 1 }, concertina: { o: 0, on: ['lengua', 'lengua'], ds: [-6, 7], br: [1100, 2300], li: .002, vi: [0, 0], at: .07, ai: 0, k: .09 },
    zanfona: { o: 0, on: ['sawtooth', 'sawtooth'], ds: [-4, 5], br: [900, 1900], li: .004, vi: [0, 0], at: .05, ai: .01, k: .07, adorna: 1 }, trompa: { o: -12, on: ['sawtooth', 'sawtooth', 'sawtooth'], ds: [-6, 0, 7], br: [260, 1150], li: .03, vi: [4.6, 5], at: .12, ai: 0, k: .11 },
    coro: { o: -12, on: ['sawtooth', 'sawtooth', 'sawtooth', 'sawtooth'], ds: [-15, -5, 6, 14], br: [900, 1800], li: .06, vi: [4.7, 14], at: .3, ai: .01, k: .16 },
  };
  const frase = (ins, L, t0, e, k = 1, oct = 0) => {
    const V = VOZ[ins], ch = canal(ins); let i = 0, t = t0;
    while (i < L.length) { if (!L[i][0]) { t += L[i][1] * e; i++; continue; } const T = []; let q = t; while (i < L.length && L[i][0]) { T.push([L[i][0] + V.o + oct, q + az(-.012, .012), L[i][1] * e]); q += L[i][1] * e; i++; } t = q;
      const a = T[0][1], fin = q + .5, f = C.createBiquadFilter(), g = C.createGain(), os = V.on.map((w, j) => osc(ondas[w] || w, 0, V.ds[j], a, fin)); f.type = 'lowpass'; f.Q.value = .6; f.frequency.setValueAtTime(V.br[0], a); g.gain.setValueAtTime(0, a); f.connect(g); g.connect(ch); os.forEach(o => o.connect(f));
      let vg = null, ag = null, af = null; if (V.vi[0]) { const v = osc('sine', V.vi[0] * az(.95, 1.05), 0, a, fin); vg = C.createGain(); vg.gain.setValueAtTime(0, a); v.connect(vg); os.forEach(o => vg.connect(o.detune)); } if (V.ai) { const s = C.createBufferSource(); s.buffer = A.motor.ruido; s.loop = true; af = C.createBiquadFilter(); af.type = 'bandpass'; af.Q.value = 2.2; ag = C.createGain(); ag.gain.value = V.ai / V.k; s.connect(af); af.connect(ag); ag.connect(g); suena(s, a, fin, Math.random() * 3); }
      T.forEach(([m, s, d], j) => { const h = hz(m), pk = V.k * k * az(.88, 1.06) * (d > e * 2.5 ? 1 : .86), li = j ? V.li : .004; let s1 = s; if (V.adorna && j && d > e * 1.6 && Math.random() < .45) { for (const o of os) o.frequency.setTargetAtTime(hz(m + 2), s, .004); s1 = s + .055; } for (const o of os) j ? o.frequency.setTargetAtTime(h, s1, li) : o.frequency.setValueAtTime(h, s); if (af) af.frequency.setTargetAtTime(h * 2, s, .01);
        // cada nota nace un poco por debajo, se hincha y cede el sitio a la siguiente
        g.gain.setTargetAtTime(pk * (j ? .74 : .5), s, V.at * .3); g.gain.setTargetAtTime(pk, s + V.at * .6, Math.max(.05, d * .22)); g.gain.setTargetAtTime(pk * .7, s + d * .72, d * .16); f.frequency.setTargetAtTime(V.br[1] * az(.85, 1.1), s + .03, d * .3); f.frequency.setTargetAtTime(V.br[0] * 1.5, s + d * .65, d * .2);
        if (vg) { vg.gain.setTargetAtTime(0, s, .04); if (d > .55) vg.gain.setTargetAtTime(V.vi[1], s + .28, .3); } });
      g.gain.setTargetAtTime(0, q - .1, .11); }
  };
  // colchón: cuerda ancha, medio coro a cada lado, que entra y sale como la respiración
  const colchon = (c, t, d, k, br = 620) => { const ch = canal('colchon'), fin = t + d * 1.45; for (const la of [-1, 1]) { const f = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.setValueAtTime(br * .55, t); f.frequency.linearRampToValueAtTime(br * az(.9, 1.2), t + d * .6); f.frequency.linearRampToValueAtTime(br * .5, fin); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + d * .42); g.gain.setValueAtTime(k, t + d * .9); g.gain.linearRampToValueAtTime(0, fin - .05); p.pan.value = la * .72;
    for (const m of [c[1], c[2], c[3], c[4]]) { const q = C.createGain(); q.gain.value = m > 60 ? .6 : 1; osc('sawtooth', hz(m), la * az(3, 8), t, fin).connect(q); q.connect(f); } f.connect(g); g.connect(p); p.connect(ch); } };
  const pedal = (m, t, d, k) => { const ch = canal('pedal'), g = C.createGain(), fin = t + d * 1.3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + d * .35); g.gain.setValueAtTime(k, t + d * .85); g.gain.linearRampToValueAtTime(0, fin - .05); for (const [n, v, w, ds] of [[m, .8, 'triangle', 0], [m + 7, .3, 'sawtooth', 3], [m + 12, .22, 'sawtooth', -4]]) { const q = C.createGain(); q.gain.value = v; osc(w, hz(n), ds, t, fin).connect(q); q.connect(g); } g.connect(ch); };
  const voces = (c, t, d, k) => { const ch = canal('coro'), g = C.createGain(), fin = t + d * 1.3, v = osc('sine', 4.6, 0, t, fin), vg = C.createGain(); vg.gain.value = 9; v.connect(vg); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + d * .4); g.gain.setValueAtTime(k, t + d * .85); g.gain.linearRampToValueAtTime(0, fin - .05); for (const [m, la] of [[c[1], -.6], [c[2], .55], [c[3], -.2], [c[1] - 12 > 33 ? c[1] - 12 : c[1], .1]]) { const p = C.createStereoPanner(); p.pan.value = la; for (const ds of [-9, 8]) { const o = osc('sawtooth', hz(m), ds + az(-3, 3), t, fin); vg.connect(o.detune); o.connect(p); } p.connect(g); } g.connect(ch); };
  const arpa = (m, t, k) => { const ch = canal('arpa'), s = C.createBufferSource(), g = C.createGain(), p = C.createStereoPanner(); s.buffer = A.motor.pulsa(m); g.gain.value = k * az(.8, 1.1); p.pan.value = D.lim((m - 58) / 30, -.7, .7); s.connect(g); g.connect(p); p.connect(ch); suena(s, Math.max(C.currentTime, t + az(-.008, .02)), t + 2.7); };
  const golpe = (n, t, k, f = 104, f2 = 66, d = .3) => { const ch = canal(n), o = osc('sine', 0, 0, t, t + d + .1), g = C.createGain(); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f2, t + d * .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ch); const s = C.createBufferSource(), b = C.createBiquadFilter(), h = C.createGain(); s.buffer = A.motor.ruido; b.type = 'lowpass'; b.frequency.value = f * 7; h.gain.setValueAtTime(k * .35, t); h.gain.exponentialRampToValueAtTime(.0001, t + .06); s.connect(b); b.connect(h); h.connect(ch); suena(s, t, t + .08, Math.random() * 3); };
  const campana = (t, k = .1, m = 62) => { const ch = canal('campana'); for (const [p, a, d] of [[1, 1, 5], [2, .5, 3.6], [2.76, .35, 2.4], [5.4, .12, 1.2]]) { const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k * a, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); osc('sine', hz(m) * p, 0, t, t + d).connect(g); g.connect(ch); } };
  // arcos cortos que galopan
  const galope = (c, t, e, k, br = 1100) => { const ch = canal('arcos'); for (let i = 0; i < 6; i++) { const s = t + i * e + az(-.006, .006), d = e * .85, m = [c[1], c[1], c[2], c[1], c[3], c[2]][i], g = C.createGain(), f = C.createBiquadFilter(), v = k * (i % 3 ? .55 : 1) * az(.85, 1.1); f.type = 'lowpass'; f.frequency.setValueAtTime(br * (i % 3 ? .7 : 1.1), s); f.frequency.exponentialRampToValueAtTime(br * .4, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + d); for (const ds of [-5, 5]) osc('sawtooth', hz(m), ds, s, s + d).connect(f); f.connect(g); g.connect(ch); } };

  // ---------- qué suena en cada sitio ----------
  // e: segundos por corchea · v: volumen · f: secciones de cuatro compases, en orden. Letras: p colchón, d pedal, h arpa, H arpa suelta, c coro, b bodhrán, x tambores hondos, g galope, z tambor lejano, k campana, r latido, s silbidos, n roce;
  // «A1>violin» toca la primera mitad de la melodía A; «A2>» la segunda. «/Q» elige otra armonía
  const TEMA = {
    menu: { e: .44, v: 1, br: 560, f: ['p d/Q', 'p h k/Q', 'p h A1>chelo', 'p h A2>chelo', 'p d c/Q', 'p h B1>silbato', 'p h B2>silbato', 'd H/Q'] },
    mar: { e: .4, v: .9, br: 600, f: ['p d/Q', 'p h/Q', 'p h A1>violin|concertina', 'p h A2>violin|concertina', 'p H/Q', 'd', 'p h b B1>silbato|violin', 'p h b B2>silbato|violin', 'p c/Q', 'H', 'p h b A1>concertina|chelo', 'p h b A2>concertina|chelo', 'd', ''] },
    dia: { e: .42, v: .85, br: 640, f: ['p H/C', 'p h C1>silbato|violin', 'p h C2>silbato|violin', 'H/C', '', 'p h b/C', 'p h C1>concertina|chelo', 'p h C2>concertina|chelo', 'p H/C', ''] },
    calma: { e: .56, v: .8, br: 440, f: ['p d/Q', 'p H/Q', 'd', 'p A1>chelo', 'p A2>chelo', '', 'p c/Q', 'H k/Q', 'p B1>silbato', 'p B2>silbato', ''] },
    noche: { e: .6, v: .8, br: 330, f: ['d z/N', 'd c/N', 'z', 'd p/N', 'd z L1>chelo', 'd'] },
    acecho: { e: .5, v: .9, br: 360, f: ['d r n/N', 'd r s z/N', 'd r n c/N', 'd r z/N'] },
    templo: { e: .62, v: .9, br: 380, f: ['d c/T', 'p H/T', 'd c T1>chelo', 'd p T2>chelo', 'd H k/T'] },
    elena: { e: .43, v: 1, br: 620, f: ['p h/E', 'p h E1>chelo', 'p h E2>chelo', 'p h c E1>violin', 'p h c E2>violin', 'p H/E', 'p h B1>concertina', 'p h B2>concertina'] },
    tormenta: { e: .235, v: 1, br: 800, f: ['p g/L', 'p g x/L', 'p g x L1>trompa', 'p g x L2>trompa', 'c d x/L', 'p g x A1>zanfona', 'p g x A2>zanfona', 'p g x c/L'] },
    epico: { e: .2, v: 1.05, br: 900, f: ['g x p/L', 'g x c L1>trompa', 'g x c L2>trompa', 'g x p A1>violin', 'g x p A2>violin', 'g x p B1>trompa', 'g x c B2>trompa'] },
    asedio: { e: .215, v: 1, br: 800, f: ['g x/L', 'g x p A1>zanfona', 'g x p A2>zanfona', 'g x c L1>trompa', 'g x c L2>trompa', 'p d x/L'] },
    final: { e: .42, v: 1.05, br: 760, f: ['p h/F', 'p h F1>chelo', 'p h F2>chelo', 'p h c F1>violin', 'p h c F2>violin', 'p h b c G1>concertina', 'p h b c G2>concertina', 'p h b c G1>violin F1>trompa', 'p h b c G2>violin F2>trompa', 'p H/F'] },
  };
  const mitad = (L, w) => { const R = []; let s = 0; for (const n of L) { if ((s < 24) === (w === 1)) R.push(n); s += n[1]; } return R; };
  const ARP = [[0, 2, 3, 4, 3, 2], [0, 3, 2, 4, 3, 2], [0, 2, 4, 3, 4, 2]];
  const bloque = (T, x, t) => {
    const [que, h] = x.split('/'), L = que.split(' ').filter(Boolean), m = L.find(q => q[2] === '>'), par = m && m[1] === '2' || !m && vez % 2 ? 4 : 0, Ac = ARM[h || (m ? m[0] : 'A')].slice(par, par + 4).map(n => AC[n]), e = T.e, bar = e * 6, hay = q => L.includes(q), ra = e < .3;
    if (hay('p')) for (let i = 0; i < 4; i += Ac[i + 1] === Ac[i] ? 2 : 1) colchon(Ac[i], t + i * bar, Ac[i + 1] === Ac[i] ? bar * 2 : bar, ra ? .03 : .04, T.br);
    if (hay('d')) pedal(Ac[0][0] < 36 ? Ac[0][0] + 12 : Ac[0][0], t, bar * 4, .11);
    if (hay('c')) for (let i = 0; i < 4; i += 2) voces(Ac[i], t + i * bar, bar * 2, .07);
    if (hay('h')) Ac.forEach((c, i) => { const a = uno(ARP); a.forEach((j, q) => { if (q === 0 || Math.random() < .84) arpa(c[j] + (c[j] < 41 ? 12 : 0) + (q === 3 && Math.random() < .4 ? 12 : 0), t + i * bar + q * e, q ? .15 : .24); }); });
    if (hay('H')) Ac.forEach((c, i) => { arpa(c[1], t + i * bar, .2); if (Math.random() < .75) arpa(c[uno([3, 4])] + 12, t + i * bar + e * uno([2, 3]), .13); if (Math.random() < .5) arpa(c[4] + 12, t + i * bar + e * 4, .1); });
    if (hay('b')) for (let i = 0; i < 4; i++) for (const [q, k] of [[0, .3], [2, .1], [3, .2], [5, .13]]) golpe('parche', t + (i * 6 + q) * e, k * az(.8, 1.1), q ? 118 : 96, q ? 80 : 62, q ? .2 : .34);
    if (hay('x')) for (let i = 0; i < 4; i++) for (const [q, k] of i === 3 ? [[0, .62], [2, .3], [3, .5], [4, .34], [5, .42]] : [[0, .62], [3, .4], [5, .22]]) golpe('parche', t + (i * 6 + q) * e, k * az(.85, 1.05), q ? 88 : 70, q ? 56 : 38, q ? .4 : .75);
    if (hay('g')) Ac.forEach((c, i) => galope(c, t + i * bar, e, .1));
    if (hay('z')) for (let i = 0; i < 2; i++) { const o = t + az(0, bar * 1.6) + i * bar * 2; uno([[0, .3, .45, 1.2, 1.5], [0, .22, .9, 1.12, 1.34, 2.2], [0, .7, .9]]).forEach((s, j) => golpe('lejos', o + s, j % 3 ? .3 : .5, j % 3 ? 128 : 88, j % 3 ? 92 : 60, .28)); }
    if (hay('r')) for (let i = 0; i < 8; i++) { golpe('parche', t + i * bar / 2, .26, 60, 38, .24); golpe('parche', t + i * bar / 2 + .26, .16, 54, 34, .22); }
    if (hay('n')) { const o = uno([50, 53, 57]); frase('chelo', [[o + 12, 6], [o + 13, 6], [o + 12, 6], [o + 11, 6]], t + bar * .5, e * .85, .35); }
    if (hay('k')) campana(t + bar * uno([1, 2, 3]), .07, uno([62, 69])); if (hay('s')) { const a = Math.random() * 6.28, J = D.jugador; A.silbido({ x: J.x + Math.cos(a) * 26, y: 4, z: J.z + Math.sin(a) * 26 }); }
    for (const q of L) if (q[2] === '>') frase(uno(q.slice(3).split('|')).trim() && (T.toca && q[1] === '2' ? T.toca[q[0]] : (T.toca = { ...T.toca, [q[0]]: uno(q.slice(3).split('|')) })[q[0]]), mitad(MEL[q[0]], +q[1]), t, e, ra ? 1.8 : 1);
    return bar * 4;
  };

  // ---------- quién manda ----------
  A.peligro = 0;
  const real = () => A.peligro > 0 && A.musica !== 'nada' && A.musica !== 'asedio' ? 'epico' : A.musica === 'isla' || A.musica === 'mar' ? D.cielo.act.luna > .5 && D.cielo.hora !== 'amanecer' ? (A.musica === 'isla' && D.libre && !D.sinFieras ? 'noche' : 'calma') : A.musica === 'isla' ? 'dia' : 'mar' : A.musica;
  A.pon = n => { A.musica = n; };
  // un monstruo a la vista: la orquesta entra enseguida y se retira sola cuando pasa
  A.monstruo = (s = 6) => { A.peligro = Math.max(A.peligro, A.peligro > 0 ? s : s + 5); };
  const abre = () => { if (C) return true; const M = A.motor; if (!M) return false; C = M.C; mus = M.mus; sala = M.sala; const on = L => C.createPeriodicWave(new Float32Array(L.length), new Float32Array(L)); ondas = { flauta: on([0, 1, .16, .07, .02]), lengua: on([0, 1, .62, .55, .4, .3, .24, .16, .12, .08, .05]) }; return true; };
  A.compasea = () => {
    if (!abre()) return; const n = real(), T = TEMA[n], a = C.currentTime;
    if (n !== sona) { const pri = n === 'epico' || n === 'tormenta' || n === 'asedio' || n === 'nada', ya = !sona; if (P) apaga(P, pri ? 1.6 : 4.5); P = null; sona = n; vez = 0; prox = a + (ya || pri ? .15 : 1.6); if (T) T.toca = null; }
    if (!T || prox > a + .5) return; if (prox < a) prox = a + .05; if (!P) { P = pista(); P.s.gain.value = P.r.gain.value = T.v; } const x = T.f[vez % T.f.length]; prox += bloque(T, x || 'q', prox); vez++;
  };
  A.acorde = (n = 'Bb') => { if (!A.listo || C && C.state !== 'running' || !abre()) return; const era = P; P = pista(); const c = AC[n], t = C.currentTime + .03; colchon(c, t, 4.5, .06, 700); pedal(c[0] < 36 ? c[0] + 12 : c[0], t, 4.5, .14); c.forEach((m, i) => arpa(m + 12, t + .1 + i * .13, .22)); campana(t + .1, .05, c[4]); const p = P; P = era; setTimeout(() => { p.s.disconnect(); p.r.disconnect(); }, 16000); };
})();
