// Sonido del juego. Casi todo son grabaciones (carpeta son/): unas salen del propio corto
// (truenos, golpe de susto, nota, vibración del móvil, teclas y mañana) y el resto son CC0. Ver son/LEEME.txt.
// Cadena: ambiente y efectos -> compresor -> altavoces. El eco de la casa va aparte.
const Son = {
  ctx: null, out: null, v: .8, buf: {}, lazos: {}, ult: {}, modo: 'calma',
  ARCHIVOS: `lluvia lluvia2 viento nevera agua motor gotera c_manana c_tension c_trueno1 c_trueno2 c_trueno3 c_susto c_nota c_vibra c_teclas1 c_teclas2 c_teclas3
    ${['madera', 'gres', 'hierba', 'tela'].map(s => [1, 2, 3, 4, 5].map(i => `p_${s}${i}`).join(' ')).join(' ')} p_bota1 p_bota2 p_bota3 p_bota4 p_bota5 p_bota6
    trueno1 trueno2 aguijon1 aguijon2 aguijon3 aguijon4 latido jadeo respira1 susurro buho1 buho2 rama1 rama2 hojas1 hojas2 verja cadena arranque cisterna papel1 papel2 reloj aullido silbido
    crujido1 crujido2 crujido3 abre1 abre2 cierra1 cierra2 cierra3 cuchillo pestillo clic tela1 tela2 cacerola cristal chapa madera1 madera2 tabla saco blando chirrido golpeP golpeP2 retumbo caida subida portazo chapon radio1 radio2`.trim().split(/\s+/),
  // se bajan y se descodifican nada más abrir la página, sin esperar al primer clic
  async cargar() {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return; const o = new O(1, 1, 44100), cola = [...this.ARCHIVOS];
    const uno = async n => { for (let i = 0; i < 2; i++) try { const r = await fetch(`son/${n}.mp3`); if (!r.ok) throw 0; const d = await r.arrayBuffer(); this.buf[n] = await new Promise((s, f) => { const p = o.decodeAudioData(d, s, f); if (p && p.catch) p.catch(f); }); return; } catch (e) { /* se reintenta una vez; si falla, ese sonido se calla */ } };
    await Promise.all(Array.from({ length: 8 }, async () => { while (cola.length) await uno(cola.shift()); })); this.listo = true;
  },
  iniciar() {
    if (this.ctx) { this.ctx.resume(); return; }
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return; const c = this.ctx = new K(), G = (v, a) => { const g = c.createGain(); g.gain.value = v; g.connect(a); return g; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .18; lim.connect(c.destination); this.sal = lim;
    const mj = this.mojado = c.createBiquadFilter(); mj.type = 'lowpass'; mj.frequency.value = 20000; mj.connect(lim); this.master = G(this.v, mj); this.out = this.fx = G(1, this.master); { // el ambiente tiene su propio regulador: lluvia y viento no suben más de la cuenta y dejan sitio a pasos, voces y sustos
      const r = c.createDynamicsCompressor(); r.threshold.value = -30; r.knee.value = 12; r.ratio.value = 2.6; r.attack.value = .08; r.release.value = .7; r.connect(G(.2, this.master)); this.amb = G(.66, r); this.cosasB = G(.42, this.master); }
    // eco: una casa de paredes encaladas, corta y algo oscura
    const n = c.sampleRate * 1.9 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, a = .75 - .55 * t; y += (Math.random() * 2 - 1 - y) * a; d[i] = y * Math.pow(1 - t, 3.2) * (i < 500 ? i / 500 : 1); } }
    const cv = c.createConvolver(); cv.buffer = ir; this.eco = G(.5, cv); cv.connect(this.master); this.rev = this.eco;
    const nr = c.sampleRate * 2, rb = this.rb = c.createBuffer(1, nr, c.sampleRate), d = rb.getChannelData(0); for (let i = 0; i < nr; i++) d[i] = Math.random() * 2 - 1;
    // zumbido grave que crece con la tensión
    this.dron = G(0, this.amb); [36.7, 37.4, 55.3].forEach(f => { const o = c.createOscillator(), lp = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; lp.frequency.value = 95; o.connect(lp); lp.connect(this.dron); o.start(); });
    // lumbre: brasas que respiran y chasquidos sueltos, hechos a mano
    { const m = c.sampleRate * 7, fb = c.createBuffer(1, m, c.sampleRate), q = fb.getChannelData(0); let y = 0, y2 = 0; for (let i = 0; i < m; i++) { const w = Math.random() * 2 - 1; y += (w - y) * .018; y2 += (y - y2) * .1; q[i] = y2 * 1.9 * (.7 + .3 * Math.sin(i / m * 6.2832 * 5) * Math.sin(i / m * 6.2832 * 3)); } for (let k = 0; k < 95; k++) { const a = Math.random() * (m - 4000) | 0, l = 60 + Math.random() * 900 | 0, v = Math.pow(Math.random(), 2.4) * .75 + .04; let z = 0; for (let i = 0; i < l; i++) { const w = Math.random() * 2 - 1; z += (w - z) * .55; q[a + i] += z * v * Math.exp(-i / l * 5); } } this.buf.lumbre = fb; }
    this.reloj = setInterval(() => this.vivo(), 400);
  },
  vol(v) { this.v = v; if (this.master) this.master.gain.value = v; },
  rampa(p, v, t = 1) { if (this.ctx) p.setTargetAtTime(v, this.ctx.currentTime, t / 3); },
  al(a, b) { return a + Math.random() * (b - a); },
  // elige una toma distinta de la anterior: 'p_madera*5' -> p_madera1..5
  toma(n) { const m = n.match(/^(.*)\*(\d+)$/); if (!m) return n; let i; do i = 1 + Math.random() * m[2] | 0; while (+m[2] > 1 && i === this.ult[m[1]]); this.ult[m[1]] = i; return m[1] + i; },
  // v volumen, t tono, r cuánto varía, ret retraso, de desde qué segundo, dur, lp filtro, eco, a entrada suave
  toca(n, { v = 1, t = 1, r = .05, ret = 0, de = 0, dur, lp, hp, eco = .25, a = 0, pan } = {}) {
    const c = this.ctx, b = this.buf[this.toma(n)]; if (!c || !b) return null; const s = c.createBufferSource(), g = c.createGain(), t0 = c.currentTime + ret; s.buffer = b; const k = t * this.al(1 - r, 1 + r); s.playbackRate.value = k; let q = s;
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; q.connect(f); q = f; } if (hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; q.connect(f); q = f; } if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; q.connect(p); q = p; }
    v *= this.al(.9, 1.08); g.gain.setValueAtTime(a ? .0001 : v, t0); if (a) g.gain.linearRampToValueAtTime(v, t0 + a); if (dur) { g.gain.setValueAtTime(v, t0 + dur * .7); g.gain.linearRampToValueAtTime(.0001, t0 + dur); }
    q.connect(g); g.connect(this.out); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e); e.connect(this.rev); } s.start(t0, de); if (dur) s.stop(t0 + dur + .05); return s;
  },
  ruido(dur, tipo, frec, vol, { q = 1, a = .005, fin, ret = 0 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + ret, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rb; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(frec, t); if (fin) f.frequency.exponentialRampToValueAtTime(fin, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05);
  },
  tono(f0, dur, vol, { tipo = 'sine', fin, ret = 0, a = .005, eco = 0 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + ret, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(this.out); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e); e.connect(this.rev); } o.start(t); o.stop(t + dur + .05);
  },
  // sonido con sitio: con cascos se oye de dónde viene; lejos o en otra planta llega apagado y con más eco
  en(x, y, z, f, oido) {
    const c = this.ctx; if (!c) return; const dx = x - oido.x, dy = y - oido.y, dz = z - oido.z, d = Math.hypot(dx, dy * 1.4, dz), piso = Math.abs(dy) > 1.9, sn = Math.sin(oido.yaw), cs = Math.cos(oido.yaw), de = dx * cs - dz * sn, fr = -dx * sn - dz * cs;
    const g = c.createGain(), lp = c.createBiquadFilter(), p = c.createPanner(), e = c.createGain(); p.panningModel = 'HRTF'; p.rolloffFactor = 0; const l = Math.max(.35, Math.hypot(de, dy, fr)), X = [de / l, dy / l, -fr / l]; if (p.positionX) { p.positionX.value = X[0]; p.positionY.value = X[1]; p.positionZ.value = X[2]; } else p.setPosition(...X);
    g.gain.value = 1.35 / (1 + d * .16); lp.type = 'lowpass'; lp.frequency.value = piso ? 1100 : Math.max(900, 15000 / (1 + d * .32)); e.gain.value = Math.min(2.4, .7 + d * .16); g.connect(lp); lp.connect(p); p.connect(this.fx); e.connect(this.eco);
    const o = this.out, r = this.rev; this.out = g; this.rev = e; try { f(); } finally { this.out = o; this.rev = r; } setTimeout(() => { p.disconnect(); e.disconnect(); }, 12000);
  },
  // ---------- capas que suenan siempre y cambian despacio ----------
  lazo(k, n, lp = 20000, t = 1) { let l = this.lazos[k]; if (l) return l; const c = this.ctx, b = this.buf[n]; if (!c || !b) return null; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.cose(n, b); s.loop = true; s.playbackRate.value = t; f.frequency.value = lp; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(/^(ra|ro|mo|ag|lu|te|ne|re|go)/.test(k) ? this.cosasB : this.amb); s.start(0, Math.random() * b.duration); return this.lazos[k] = { s, f, g }; },
  // el final de cada grabación se funde con su principio: al dar la vuelta no hay corte
  cosidos: {}, cose(n, b) { if (this.cosidos[n]) return this.cosidos[n]; const c = this.ctx, x = Math.min(b.length >> 2, b.sampleRate * (n === 'reloj' ? .02 : 1.2) | 0), L = b.length - x, o = c.createBuffer(b.numberOfChannels, L, b.sampleRate); for (let k = 0; k < b.numberOfChannels; k++) { const a = b.getChannelData(k), d = o.getChannelData(k); d.set(a.subarray(0, L)); for (let i = 0; i < x; i++) { const u = i / x * Math.PI / 2; d[i] = a[i] * Math.sin(u) + a[L + i] * Math.cos(u); } } return this.cosidos[n] = o; },
  nivel(k, n, v, lp, seg = 1, t) { if (v <= .001 && !this.lazos[k]) return; const l = this.lazo(k, n, lp, t); if (!l) return; this.rampa(l.g.gain, v, seg); if (lp) this.rampa(l.f.frequency, lp, seg); },
  // la tormenta respira: rachas de viento, lluvia que aprieta y afloja, la casa que cruje
  vivo() {
    const c = this.ctx; if (!c || c.state !== 'running') return; const s = performance.now() / 1000, ab = this.modo === 'fuera' ? 1 : this.modo === 'tormenta' ? this.ab : 0, mez = (x, y) => x + (y - x) * ab, lpm = (x, y) => x * Math.pow(y / x, ab), on = (p, f) => .5 + .5 * Math.sin(s * p + f + 1.7 * Math.sin(s * p * .37 + f)), a = on(.31, 0) * on(.13, 2), b = on(.17, 4), m = this.modo, fu = m === 'fuera', to = m === 'tormenta';
    const ll = fu || to ? 1 : 0; this.nivel('ll', 'lluvia', ll * (mez(.17, .75) + mez(.06, .3) * b), lpm(330, 12000), .7); this.nivel('ll2', 'lluvia2', ll * (mez(.03, .45) + mez(.02, .25) * a + (this.alto && !fu ? .07 : 0)), lpm(this.alto ? 1500 : 800, 14000), .7, .93); this.nivel('vi', 'viento', ll * (mez(.07, .4) + mez(.14, .65) * a), lpm(420, 3000), 1); const da = this.dia ? this.abD : 0; this.nivel('ma', 'c_manana', m === 'calma' && this.dia ? .35 + 1.15 * da : 0, 900 * Math.pow(18, da), 1);
    if (this.dia) { this.campo(s); return; } const u = this.prox || (this.prox = { si: s + 9, cr: s + 14, bu: s + 25 });
    if (s > u.si) { u.si = s + this.al(14, 34); if (to || fu) this.toca('silbido', { v: this.al(.06, .15), t: this.al(.55, .95), a: .6, eco: .6, pan: this.al(-.8, .8) }); }
    if (s > u.cr) { u.cr = s + this.al(11, 30); if (to) this.toca('crujido*3', { v: this.al(.08, .22), t: this.al(.5, .8), lp: 1800, eco: .9, pan: this.al(-.9, .9) }); if (fu) this.toca('hojas*2', { v: this.al(.12, .3), t: this.al(.8, 1.1), pan: this.al(-.9, .9) }); }
    if (s > u.bu) { u.bu = s + this.al(35, 80); if (fu) this.toca(Math.random() < .75 ? 'buho*2' : 'aullido', { v: this.al(.12, .22), lp: 2600, eco: .9, pan: this.al(-.8, .8) }); }
  },
  ab: .1, abD: .1, alto: false, // cuánto entra de la calle: 0 encerrado, 1 al raso
  abierto(v, dia, alto) { this.ab = v; this.abD = dia; this.alto = alto; if (this.eco) this.rampa(this.eco.gain, .5 - .34 * v, .6); },
  // voz sintética: puntos [segundo, frecuencia], temblor y boca (filtro)
  voz(pts, vol, { tipo = 'sawtooth', boca = 900, q = 2, am = 0, amp = .6, pan = 0, ret = 0, eco = .5, lp = 6000 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + ret, fin = pts[pts.length - 1][0], o = c.createOscillator(), f = c.createBiquadFilter(), l = c.createBiquadFilter(), g = c.createGain(); o.type = tipo; pts.forEach(([a, h], i) => i ? o.frequency.linearRampToValueAtTime(h, t + a) : o.frequency.setValueAtTime(h, t)); f.type = 'bandpass'; f.frequency.value = boca; f.Q.value = q; l.frequency.value = lp;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + fin * .18); g.gain.setValueAtTime(vol, t + fin * .62); g.gain.exponentialRampToValueAtTime(.0001, t + fin); let x = g; if (am) { const v = c.createGain(), w = c.createOscillator(), k = c.createGain(); v.gain.value = 1 - amp / 2; w.frequency.value = am; k.gain.value = amp / 2; w.connect(k); k.connect(v.gain); w.start(t); w.stop(t + fin + .05); g.connect(v); x = v; }
    o.connect(f); f.connect(l); l.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; x.connect(p); x = p; } x.connect(this.out); if (eco) { const e = c.createGain(); e.gain.value = eco; x.connect(e); e.connect(this.rev); } o.start(t); o.stop(t + fin + .05);
  },
  oveja(v = .2, pan = 0, lp = 5000) { const f = this.al(250, 340), d = this.al(.6, 1); this.voz([[0, f], [d * .3, f * 1.12], [d, f * .82]], v, { boca: 950, q: 1.3, am: this.al(7, 10), pan, lp }); },
  vaca(v = .3, pan = 0, lp = 1400) { const f = this.al(92, 112); this.voz([[0, f], [.5, f * 1.35], [1.3, f * 1.28], [2.1, f * .8]], v, { boca: 420, q: 1, pan, lp, eco: .8 }); },
  cabra(v = .2, pan = 0, lp = 5000) { const f = this.al(330, 420), d = this.al(.45, .75); this.voz([[0, f * .9], [d * .25, f * 1.2], [d, f * .85]], v, { boca: 1350, q: 1.6, am: this.al(12, 16), pan, lp }); },
  ladrido(v = .4, pan = 0, lp = 5000) { const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const f = this.al(120, 150), r = i * this.al(.26, .36); this.voz([[0, f], [.035, f * 2.3], [.1, f * 1.7], [.17, f * .7]], v, { boca: 620, q: 1.1, ret: r, pan, lp, eco: .7 }); this.voz([[0, f * .5], [.05, f], [.15, f * .4]], v * .7, { tipo: 'square', boca: 380, q: .8, am: 60, amp: .5, ret: r, pan, lp: Math.min(lp, 1600) }); } },
  maullido(v = .15, pan = 0, lp = 6000) { const f = this.al(560, 700), d = this.al(.45, .8); this.voz([[0, f * .8], [d * .3, f * 1.25], [d * .7, f * 1.15], [d, f * .75]], v * .7, { boca: 1500, q: 2.4, pan, lp }); }, ronroneo(v = .12) { this.voz([[0, 52], [1.2, 56], [2.4, 50]], v, { boca: 210, q: .8, am: 25, amp: .8, lp: 700, eco: .05 }); },
  grunido(v = .3, pan = 0, lp = 2400) { const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const f = this.al(62, 88); this.voz([[0, f], [.08, f * 1.5], [.28, f * .8]], v, { boca: 330, q: 1.2, am: this.al(26, 38), amp: .8, ret: i * .34, pan, lp }); } },
  berrea(v = .3, pan = 0, lp = 1800) { const f = this.al(120, 150); this.voz([[0, f], [.5, f * 1.7], [1.6, f * 1.5], [2.3, f * .8]], v, { boca: 560, q: 1.3, am: 17, amp: .3, pan, lp, eco: 1 }); },
  gallina(v = .12, pan = 0, lp = 5000) { let t = 0; const n = 3 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { this.voz([[0, 520], [.03, 640], [.09, 430]], v * .6, { boca: 1300, q: 1.6, ret: t, pan, lp }); t += this.al(.16, .34); } this.voz([[0, 560], [.12, 900], [.42, 620]], v, { boca: 1500, q: 1.4, am: 24, amp: .3, ret: t, pan, lp }); },
  cencerro(v = .1, pan = 0, n = 3) { for (let i = 0; i < n; i++) { const r = i * this.al(.32, .6), f = this.al(610, 650); [[1, 1], [1.62, .5], [2.41, .3]].forEach(([k, a]) => this.voz([[0, f * k], [.45, f * k * .995]], v * a, { tipo: 'triangle', boca: f * k, q: .8, ret: r, pan })); } },
  trino(v = .05, pan = 0, lp = 12000) { const k = Math.random(), t0 = [0], p = (f0, f1, d, g = 1) => { this.voz([[0, f0], [d * .5, f1], [d, f0 * .94]], v * g, { tipo: 'sine', boca: (f0 + f1) / 2, q: .5, ret: t0[0], pan, lp, eco: .35 }); t0[0] += d; };
    if (k < .3) { const f = this.al(2100, 2900); for (let i = 0; i < 4 + Math.random() * 3; i++) { p(f * this.al(.8, 1.2), f * this.al(.9, 1.45), this.al(.1, .24)); t0[0] += this.al(.02, .12); } } else if (k < .55) { const f = this.al(4200, 5400); for (let i = 0; i < 9; i++) { p(f, f * 1.12, .055, .7); t0[0] += .035; } } else if (k < .8) { for (let i = 0; i < 2 + Math.random() * 3; i++) { p(3900, 5000, .09); t0[0] += .02; p(3300, 3000, .13); t0[0] += .16; } } else { for (let i = 0; i < 2; i++) { p(690, 700, .2, 1.3); t0[0] += .12; p(545, 540, .32, 1.3); t0[0] += .75; } } },
  // mañana de campo: pájaros a menudo; ovejas con cencerro, alguna vaca y gallinas del pueblo de vez en cuando
  campo(s) { const u = this.cam || (this.cam = { p: s + 1, o: s + 7, v: s + 24, g: s + 14 }), k = .22 + .78 * this.abD, lp = 1100 * Math.pow(9, this.abD), P = () => this.al(-.85, .85); if (s > u.p) { u.p = s + this.al(1.6, 6); this.trino(this.al(.02, .065) * k, P(), lp * 1.4); } if (s > u.o) { u.o = s + this.al(13, 34); const p = P(); this.cencerro(.05 * k, p, 2 + Math.random() * 4 | 0); this.oveja(this.al(.05, .13) * k, p, lp); if (Math.random() < .5) setTimeout(() => this.oveja(this.al(.03, .08) * k, p * .8, lp), 1300); } if (s > u.v) { u.v = s + this.al(45, 95); this.vaca(this.al(.09, .17) * k, P(), 700 + 500 * this.abD); } if (s > u.g) { u.g = s + this.al(24, 60); this.gallina(this.al(.03, .07) * k, P(), lp); } },
  // el hombre silba una tonada lenta. Compuesta para el juego
  silbar(v = 1, a = 0, b = 10, eco = 1.3) { let m = [[0, 659, .55], [.62, 784, .3], [.96, 740, .75], [1.85, 659, .4], [2.3, 587, .34], [2.68, 494, 1.25], [4.25, 587, .5], [4.8, 659, .3], [5.14, 622, .5], [5.7, 494, 1.5]].slice(a, b); m = m.map(([r, f, d]) => [r - m[0][0], f, d]); const c = this.ctx; if (!c) return; m.forEach(([r, f, d], i) => { f *= 1.5; const t = c.currentTime + r, o = c.createOscillator(), vb = c.createOscillator(), vg = c.createGain(), g = c.createGain(); o.frequency.setValueAtTime(f * (i ? .95 : .9), t); o.frequency.exponentialRampToValueAtTime(f, t + .07); o.frequency.setValueAtTime(f, t + d * .85); o.frequency.exponentialRampToValueAtTime(f * .97, t + d); vb.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .009, t + d * .6); vb.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2 * v, t + .06); g.gain.setValueAtTime(.17 * v, t + d * .75); g.gain.exponentialRampToValueAtTime(.0001, t + d + .06); o.connect(g); g.connect(this.out); const e = c.createGain(); e.gain.value = eco; g.connect(e); e.connect(this.rev); o.start(t); vb.start(t); o.stop(t + d + .1); vb.stop(t + d + .1); this.ruido(d, 'bandpass', f, .035 * v, { q: 7, a: .05, ret: r }); }); },
  // bajo el agua: todo lo de fuera se queda sordo y lejano, y aparece el rumor del agua en los oídos
  mojar(v) { if (!this.ctx) return; const c = this.ctx; this.rampa(this.mojado.frequency, v ? 520 : 20000, v ? .12 : .35); this.rampa(this.mojado.Q, v ? .3 : .7, .2);
    if (!this.hondo) { const g = this.hondo = c.createGain(); g.gain.value = 0; g.connect(this.sal); const s = c.createBufferSource(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), k = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = this.rb; s.loop = true; s.playbackRate.value = .5; a.type = b.type = 'lowpass'; a.frequency.value = 210; b.frequency.value = 260; k.gain.value = 1.5; l.frequency.value = .13; lg.gain.value = 60; l.connect(lg); lg.connect(a.frequency); s.connect(a); a.connect(b); b.connect(k); k.connect(g); s.start(); l.start(); this.burB = c.createBiquadFilter(); this.burB.type = 'lowpass'; this.burB.frequency.value = 1500; this.burB.connect(this.sal); }
    this.rampa(this.hondo.gain, v ? .34 * this.v : 0, v ? .5 : .25); if (!v) { this.ruido(.35, 'bandpass', 1500, .16, { q: .5, a: .03, fin: 600 }); for (let i = 0; i < 5; i++) this.gota(.05 + Math.random() * .04, .1 + i * .16 + Math.random() * .1); } },
  // una burbuja: un tono corto que sube y se apaga enseguida. En racimos, unas gordas y otras finas
  burbujas(n = 7) { const c = this.ctx; if (!c) return; const sal = this.burB || this.out; let t = c.currentTime + .02; for (let i = 0; i < n; i++) { t += .03 + Math.pow(Math.random(), 2) * .22; const r = Math.random(), f = 130 + 520 * r * r, d = .035 + .07 * (1 - r), o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.35 + Math.random() * .5), t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime((.05 + .05 * (1 - r)) * this.v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(sal); o.start(t); o.stop(t + d + .02); } },
  chapuzon() { this.toca('blando', { v: 1, t: .6, eco: .1 }); this.ruido(.12, 'lowpass', 700, .5, { fin: 200, a: .004 }); this.ruido(.75, 'bandpass', 1500, .34, { q: .4, fin: 420, a: .02, ret: .03 }); this.ruido(1.1, 'highpass', 2600, .07, { fin: 1400, ret: .16, a: .12 }); this.burbujas(12); }, brazada() { this.ruido(.7, 'lowpass', this.al(600, 950), .15, { a: .22, fin: 260 }); this.ruido(.35, 'bandpass', this.al(1200, 1700), .035, { q: .6, ret: .18, a: .08, fin: 800 }); },
  cama() { this.toca('tela*2', { v: .8, t: .62 }); this.toca('crujido3', { v: .2, t: .95, ret: .08 }); this.toca('crujido2', { v: .13, t: 1.2, ret: .42 }); this.toca('blando', { v: .5, t: .8, lp: 700 }); }, hierro() { this.toca('chapa', { v: .22, t: 1.7, r: .1, eco: .4 }); this.toca('cadena', { v: .1, t: 1.5, ret: .04 }); }, esfuerzo() { this.toca('jadeo', { v: .2, t: .9, r: .08, dur: .7, eco: .15 }); }, bajo(v = 1) { this.toca('jadeo', { v: .13 * v, t: .82, r: .05, lp: 1500, eco: 0, dur: 1.4 }); },
  tiempo(m) { this.modo = m; this.vivo(); },
  tension(v) { if (!this.ctx) return; this.rampa(this.dron.gain, v * .42, 3); this.nivel('te', 'c_tension', v * .55, 900 + v * 2500, 3); },
  // calla el ambiente un momento para que el golpe se oiga solo, y lo devuelve despacio
  hueco(n = .12, seg = .6, vuelve = 3) { const c = this.ctx; if (!c) return; const g = this.amb.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(n, t, .04); g.setTargetAtTime(.66, t + seg, vuelve / 3); },
  // cada susto, su sonido
  susto(k = 'nevera') {
    const T = (n, o) => this.toca(n, { r: .02, ...o });
    if (k === 'espejo') { this.hueco(.02, 1.6, 4); T('c_susto', { v: 1.15, de: .85, eco: .35 }); T('retumbo', { v: 1, ret: .05 }); T('aguijon2', { v: .5, t: .8, ret: .1 }); this.cuerdas(1.1, .07, .72, 760); } // el golpe del corto
    else if (k === 'nevera') { this.hueco(.03, 1.2, 4); T('aguijon4', { v: 1.05, de: .5 }); T('cristal', { v: .8 }); T('chapon', { v: .9, ret: .03 }); T('c_nota', { v: .22, t: .5, ret: .5, a: .4 }); }
    else if (k === 'cuchillo') { this.hueco(0, 2.4, 5); T('portazo', { v: 1.1 }); T('cuchillo', { v: 1, t: .85 }); T('c_susto', { v: 1.2, t: 1.12, de: .9 }); T('aguijon1', { v: .9, de: .9, t: 1.05 }); this.tono(900, .8, .16, { tipo: 'sawtooth', fin: 1500, eco: .5 }); }
    else if (k === 'ventana') { this.hueco(.15, 1, 3); T('aguijon3', { v: .6, t: .75 }); T('caida', { v: .5, dur: 2.2 }); this.cuerdas(.9, .06, .8, 640); }
    else if (k === 'sombra') { this.hueco(.1, 1.4, 4); T('retumbo', { v: 1, t: .55 }); T('c_nota', { v: .4, t: .42, a: .5, dur: 3, eco: .9 }); T('respira1', { v: .3, t: .6, ret: .5, lp: 1200, eco: .8 }); } // grave y lenta: algo grande que pasa
    else if (k === 'carrera') { this.hueco(.2, 1, 3); this.cuerdas(1.3, .09, 1.7, 420); T('retumbo', { v: .8 }); T('jadeo', { v: .5, t: .55, eco: .4 }); } // viene hacia ti
    else if (k === 'arbol') { this.hueco(.2, .7, 3); T('c_nota', { v: .32, t: this.al(.62, .8), a: .05, dur: 2.2, eco: .6 }); T('retumbo', { v: .7, t: .8 }); }
    else { this.hueco(.3, .4, 2); T('retumbo', { v: .55, t: .9 }); }
  },
  subida(s = 2) { this.hueco(.35, s, 3); this.toca('subida', { v: .75, t: 2 / s, r: 0, eco: .4 }); },
  // ---------- casa y personaje ----------
  suelo: 'madera',
  paso(k = 1) { // k > 1.5: las botas del hombre
    if (k > 1.5) { this.toca('p_bota*6', { v: .42 * k, t: .72, r: .06, eco: .5 }); this.toca('blando', { v: .16 * k, t: .7, lp: 400 }); return; }
    k *= this.suelo === 'hierba' ? 1.5 : 2.3; const s = this.suelo; if (s === 'madera') { this.toca('p_bota*6', { v: .17 * k, t: 1.02, r: .08, lp: 2600, eco: .2 }); this.toca('p_madera*5', { v: .14 * k, t: .8, r: .1 }); } else if (s === 'hierba') { this.toca('p_hierba*5', { v: .42 * k, t: .85, r: .12, eco: 0 }); this.ruido(.12, 'bandpass', 1500, .02 * k, { a: .03 }); } else this.toca(`p_${s}*5`, { v: (s === 'tela' ? .3 : .26) * k, t: .85, r: .08, eco: s === 'gres' ? .45 : .15 });
  },
  trueno(cerca = 1) {
    const ab = this.modo === 'fuera' ? 1 : this.ab; if (cerca > .7) { this.hueco(.45, .3, 2.5); this.toca('trueno2', { v: (.75 + .35 * ab) * cerca, eco: .3, lp: 1300 * Math.pow(12, ab) }); this.toca('c_trueno*3', { v: (.65 + .25 * ab) * cerca, ret: .12, t: .95, lp: 1500 * Math.pow(12, ab) }); this.ruido(.22, 'highpass', 1800, .3 * cerca * ab, { fin: 500 }); }
    else this.toca(Math.random() < .7 ? 'c_trueno*3' : 'trueno1', { v: .35 + cerca * .5, t: this.al(.75, 1), ret: this.al(.7, 1.9), lp: (420 + 900 * cerca) * (1 + 2 * ab), eco: .5, a: .08 });
  },
  vibrar() { this.toca('c_vibra', { v: .95, r: .01, eco: .3 }); },
  golpe() { this.toca('madera*2', { v: .9, t: .7 }); this.toca('retumbo', { v: .75, r: .1 }); this.toca('tabla', { v: .5, ret: .07, t: .8 }); },
  puerta(n = 3, v = 1) { for (let i = 0; i < n; i++) { const r = i * .4 + this.al(0, .05); this.toca('golpeP', { v: .8 * v, t: .72, ret: r, eco: .5 }); this.toca('madera*2', { v: .5 * v, t: .6, ret: r }); this.toca('retumbo', { v: .22 * v, ret: r, dur: .3 }); } },
  bisagra() { this.toca('pestillo', { v: .4 }); this.toca('abre*2', { v: .6, ret: .06 }); if (Math.random() < .6) this.toca('crujido*3', { v: .28, t: this.al(.55, .8), ret: .15 }); },
  cierra() { this.toca('crujido*3', { v: .16, t: .7 }); this.toca('cierra*3', { v: .75, ret: .3 }); },
  chirrido() { this.toca('chirrido', { v: .2, t: .62, lp: 2600, eco: .6 }); this.toca('crujido1', { v: .6, t: .42, ret: .2, eco: .6 }); this.toca('crujido2', { v: .6, t: .38, ret: 1.3, eco: .6 }); this.toca('crujido3', { v: .45, t: .45, ret: 2.3, eco: .6 }); },
  portazo() { this.hueco(.3, .4, 2); this.toca('cierra*3', { v: 1.1, t: .8 }); this.toca('portazo', { v: .85, t: 1.1 }); },
  pitido() { this.tono(1900, .14, .05, { eco: .3 }); this.tono(1900, .14, .05, { ret: .25, eco: .3 }); },
  clic() { this.toca('clic', { v: .3, t: 1.3, eco: .1, dur: .12 }); },
  gota(v = .1, ret = 0) { const f = this.al(620, 900); this.tono(f, .07, v, { tipo: 'sine', fin: f * 1.7, eco: .6, ret }); this.ruido(.03, 'highpass', 2600, v * .5, { a: .002, ret }); },
  // violines apretados que resbalan hacia arriba (o caen): el nervio de los sustos con él delante
  cuerdas(seg = 1.6, v = .1, sube = 1.5, base = 520) { const c = this.ctx; if (!c) return; const t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(), e = c.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(1300, t); f.frequency.linearRampToValueAtTime(2600, t + seg); f.Q.value = .5; e.gain.value = .5; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + seg * .12); g.gain.setValueAtTime(v, t + seg * .75); g.gain.exponentialRampToValueAtTime(.0001, t + seg + .5); f.connect(g); g.connect(this.out); g.connect(e); e.connect(this.rev);
    [1, 1.059, 1.122, 1.414, 1.498, 2.02].forEach((k, i) => { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * k, t); o.frequency.exponentialRampToValueAtTime(base * k * sube, t + seg); l.frequency.value = 6 + i * .7; lg.gain.value = base * k * .012; l.connect(lg); lg.connect(o.frequency); const q = c.createGain(); q.gain.value = .22; o.connect(q); q.connect(f); o.start(t); l.start(t); o.stop(t + seg + .55); l.stop(t + seg + .55); }); },
  // el pitido de los oídos cuando todo se para
  pitidoOido(seg = 2.4) { this.tono(3150, seg, .035, { a: .05, eco: 0 }); this.tono(6240, seg * .8, .012, { a: .05, eco: 0 }); },
  papel() { this.toca('papel*2', { v: .6, r: .1 }); },
  latido(v = 1.1, t = 1) { this.toca('latido', { v, t, r: .02, eco: 0 }); },
  respira(v = 1) { this.toca('jadeo', { v: .42 * v, t: .68, r: .04, lp: 2600, eco: .35 }); },
  susurro() { this.toca('susurro', { v: .5, t: .55, lp: 4000, eco: .8, a: .1 }); this.toca('susurro', { v: .3, t: .42, ret: .35, lp: 3000, eco: .9 }); },
  tecla() { const n = this.toma('c_teclas*3'), b = this.buf[n]; if (b) this.toca(n, { v: .8, de: Math.random() * Math.max(0, b.duration - .3), dur: .22, eco: .1 }); },
  crujido() { this.toca('crujido*3', { v: .34, t: this.al(.5, .85), eco: .5 }); },
  rama() { this.toca('rama*2', { v: .9, t: this.al(.75, 1.05), eco: .3 }); this.toca('hojas*2', { v: .5, ret: .1 }); }, hojas() { this.toca('hojas*2', { v: .7, t: this.al(.8, 1.1) }); }, cadena() { this.toca('cadena', { v: .7, eco: .5 }); }, verja() { this.toca('verja', { v: .5, t: .8, eco: .5 }); },
  manotazo(v = 1) { this.toca('cristal', { v: 1.1 * v, t: .82 }); this.toca('golpeP', { v: .9 * v, t: .8, ret: .01, eco: .6 }); this.toca('retumbo', { v: .7 * v, r: .1, ret: .01 }); this.ruido(.22, 'bandpass', 1900, .3 * v, { q: 5, a: .002, fin: 900 }); this.toca('cristal', { v: .5 * v, t: 1.3, ret: .09 }); },
  cristal() { this.toca('cristal', { v: .7, t: 1.1 }); this.toca('cristal', { v: .7, t: 1.05, ret: .28 }); this.toca('cristal', { v: .8, t: 1.12, ret: .52 }); }, aullido() { this.toca('aullido', { v: .5, t: .9, lp: 2400, eco: 1 }); },
  rueda() { for (let i = 0; i < 6; i++) this.toca('blando', { v: .55 * Math.pow(.7, i), t: 1.5 + i * .06, ret: .52 * (1 - Math.pow(.72, i)) / .28, eco: .5 }); }, // un balón que cae solo
  metal() { this.toca('chapa', { v: .7, t: .8, eco: .7 }); this.toca('cacerola', { v: .6, t: .75, ret: .05, eco: .7 }); this.toca('cadena', { v: .4, ret: .18 }); },
  caldera() { this.toca('chapon', { v: .7, t: 1.15, eco: .6 }); this.toca('chapa', { v: .5, t: .5, ret: .25, eco: .8 }); },
  corredera() { this.ruido(.75, 'bandpass', 620, .1, { q: 1.4, a: .15, fin: 420 }); this.toca('tela1', { v: .4, t: .5 }); this.toca('cierra1', { v: .5, ret: .7 }); },
  porton() { for (let i = 0; i < 7; i++) this.toca('chapa', { v: .22, t: this.al(.5, .8), ret: i * .33, eco: .5 }); this.toca('verja', { v: .5, t: .7 }); this.toca('chapon', { v: .5, ret: 2.4 }); },
  saco() { this.toca('saco', { v: .9, t: .8 }); this.toca('cadena', { v: .35, ret: .15, t: 1.2 }); this.toca('cadena', { v: .2, ret: .8 }); },
  bateria() { [[0, 0], [.22, 1], [.44, 0], [.55, 0], [.66, 1], [.88, 2]].forEach(([r, k]) => { if (k === 0) { this.tono(110, .22, .6, { fin: 42, ret: r, eco: .3 }); } if (k === 1) { this.ruido(.2, 'highpass', 1400, .3, { ret: r }); this.toca('saco', { v: .5, t: 1.6, ret: r }); } if (k === 2) this.ruido(1.6, 'highpass', 5200, .22, { ret: r }); }); },
  bombo() { this.tono(105, .3, .8, { fin: 40, eco: .7 }); this.toca('blando', { v: .7, t: .7, eco: .7 }); this.ruido(1.1, 'highpass', 6000, .04, { ret: .02 }); },
  guitarra() { [82.4, 123.5, 164.8, 196, 246.9, 311].forEach((f, i) => { this.tono(f, 2.2, .05, { tipo: 'sawtooth', ret: i * .045, eco: .3 }); this.tono(f * 2.003, 1.2, .018, { tipo: 'square', ret: i * .045 }); }); },
  consola() { [523, 659, 784, 1047].forEach((f, i) => this.tono(f, .12, .04, { tipo: 'square', ret: .2 + i * .1 })); },
  madera() { this.toca('cierra*3', { v: .4, t: 1.15 }); }, cajon() { this.toca('abre2', { v: .5, t: 1.3 }); this.toca('cierra1', { v: .3, ret: .4 }); }, muelles() { this.toca('tela*2', { v: .7, t: .7 }); this.toca('crujido3', { v: .14, t: 1.2, ret: .1 }); }, cisterna() { this.clic(); this.toca('cisterna', { v: .7, ret: .12, eco: .5 }); }, arranque() { this.toca('arranque', { v: .9, r: .01, eco: .6 }); },
  claxon() { [392, 494].forEach(f => { this.tono(f, .55, .12, { tipo: 'sawtooth', eco: .5 }); this.tono(f * 1.004, .55, .06, { tipo: 'square', eco: .3 }); }); }, rasca() { for (let i = 0; i < 9; i++) this.ruido(.07, 'bandpass', 900 + Math.random() * 1500, .32, { q: 3, ret: i * .075, eco: .3 }); this.toca('chirrido', { v: .5, t: 2.1, de: .2, dur: .7 }); this.toca('chapa', { v: .5, t: .6, ret: .68 }); },
  // radio: la emisora n (1 copla, 2 locutor) entra y se corta; "cerca" (0..1) es él rondando, y entonces manda el ruido
  radio(v, n = 1, cerca = 0, dentro = true) { if (!this.ctx) return; for (const k of [1, 2]) this.nivel('ra' + k, 'radio' + k, n === k ? v * .85 * (1 - .8 * cerca) : 0, dentro ? 6000 : 1500, .12); if (!this.ra) { if (v <= 0) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rb; s.loop = true; f.type = 'bandpass'; f.Q.value = .8; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.cosasB); s.start(); this.ra = { f, g }; } this.rampa(this.ra.g.gain, v * (.05 + Math.random() * .05 + cerca * (.3 + .35 * Math.random())), .1); this.ra.f.frequency.setTargetAtTime(1300 + 700 * Math.sin(this.ctx.currentTime * .7) + Math.random() * 500, this.ctx.currentTime, .08); },
  sintoniza() { this.tono(700, .5, .05, { fin: 2600 }); this.tono(2400, .4, .04, { fin: 900, ret: .45 }); this.ruido(.9, 'bandpass', 900, .16, { q: 1.2, a: .05, fin: 2600 }); },
  // ---------- aparatos: el volumen llega ya calculado según lo cerca que estés ----------
  paseante(v, t) { this.nivel('pas', 'motor', v * .3, 900 + v * 1800, .25, t); }, pito() { this.tono(415, .22, .09, { tipo: 'sawtooth', eco: .4 }); },
  rio(v) { this.nivel('ri', 'agua', v * .34, 700 + v * 2600, .8, .62); },
  rueda(v, tierra) { this.nivel('ro', 'lluvia', v * (tierra ? .5 : .28), tierra ? 900 + v * 1500 : 500 + v * 700, .15, tierra ? .6 : .5); }, remo(v = 1) { this.brazada(); this.toca('blando', { v: .22 * v, t: .5 }); this.toca('madera', { v: .3 * v, t: this.al(.6, .8), ret: .05 }); }, gotea() { for (let i = 0; i < 4; i++) this.ruido(.05, 'bandpass', this.al(1400, 2600), .035, { q: 6, a: .003, ret: .06 + i * this.al(.05, .1) }); },
  agua(v) { this.nivel('ag', 'agua', v * .9, 9000, .3); }, motor(v, rev = 0) { this.nivel('mo', 'motor', v * 1.5, 1800 + rev * 2200, .25, .8); const l = this.lazos.mo; if (l) this.rampa(l.s.playbackRate, .8 + rev * .95, .3); }, lumbre(v) { this.nivel('lu', 'lumbre', v * 1.5, 7000, .5); }, frigo(v) { this.nivel('ne', 'nevera', v * .5, 2500, .8); }, gotas(v) { this.nivel('go', 'gotera', v * .9, 6000, .8); }, pendulo(v) { this.nivel('re', 'reloj', v * .5, 5000, .8); },
  tele(v) { if (!this.ctx) return; if (!this.tv) { if (v <= 0) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rb; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.cosasB); s.start(); this.tv = { f, g }; } this.rampa(this.tv.g.gain, v * (.05 + Math.random() * .16), .12); this.tv.f.frequency.setTargetAtTime(380 + Math.random() * 900, this.ctx.currentTime, .04); }
};
Son.cargar();
