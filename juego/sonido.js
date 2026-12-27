// Todo el sonido se sintetiza: no hay archivos de audio todavía.
const Son = {
  ctx: null, out: null, v: 0.8,
  iniciar() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C();
    this.out = c.createGain(); this.out.gain.value = this.v;
    const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
    const n = c.sampleRate * 3; this.buf = c.createBuffer(1, n, c.sampleRate);
    const d = this.buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.lluvia = this.capa('lowpass', 900, 0.0); this.fino = this.capa('highpass', 3500, 0.0);
    this.viento = this.capa('bandpass', 320, 0.0, 3);
    const lfo = c.createOscillator(), g = c.createGain(); lfo.frequency.value = 0.09; g.gain.value = 150;
    lfo.connect(g); g.connect(this.viento.f.frequency); lfo.start();
    // zumbido grave de tensión
    this.dron = c.createGain(); this.dron.gain.value = 0; this.dron.connect(this.out);
    [41, 43.5, 61.7].forEach(f => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lp = c.createBiquadFilter(); lp.frequency.value = 130; o.connect(lp); lp.connect(this.dron); o.start(); });
  },
  capa(tipo, frec, vol, q) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.buf; s.loop = true; f.type = tipo; f.frequency.value = frec; if (q) f.Q.value = q; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(this.out); s.start(); return { f, g };
  },
  vol(v) { this.v = v; if (this.out) this.out.gain.value = v; },
  rampa(p, v, t = 1) { if (this.ctx) p.setTargetAtTime(v, this.ctx.currentTime, t / 3); },
  tiempo(m) { // 'tormenta' | 'fuera' | 'calma'
    if (!this.ctx) return;
    const [a, b, w] = { tormenta: [.16, .012, .2], fuera: [.34, .09, .34], calma: [0, 0, .025] }[m];
    this.rampa(this.lluvia.g.gain, a); this.rampa(this.fino.g.gain, b); this.rampa(this.viento.g.gain, w, 2);
  },
  tension(v) { if (this.ctx) this.rampa(this.dron.gain, v * .32, 3); },
  ruido(dur, tipo, frec, vol, { q = 1, a = .005, fin, pan = 0, ret = 0 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + ret, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    if (p.pan) p.pan.value = pan;
    s.buffer = this.buf; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(frec, t); if (fin) f.frequency.exponentialRampToValueAtTime(fin, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(p); p.connect(this.out); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05);
  },
  tono(f0, dur, vol, { tipo = 'sine', fin, ret = 0, a = .005 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + ret, o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + .05);
  },
  paso(k = 1, pan = 0) { this.ruido(.13, 'lowpass', 260 + Math.random() * 120, .34 * k, { pan }); this.tono(70 + Math.random() * 20, .08, .14 * k); },
  trueno(cerca = 1) { if (cerca > .7) this.ruido(.35, 'highpass', 900, .35, { fin: 300 }); this.ruido(3.4, 'lowpass', 420, .95 * cerca, { a: .03, fin: 60, ret: cerca > .7 ? .05 : .9 }); },
  vibrar() { [0, .5].forEach(r => { this.tono(155, .34, .1, { tipo: 'square', ret: r }); this.ruido(.34, 'bandpass', 230, .16, { ret: r, q: 4 }); }); },
  golpe() { this.tono(75, .4, .7, { fin: 35 }); this.ruido(.3, 'lowpass', 500, .5); this.ruido(.5, 'highpass', 3800, .22, { ret: .1 }); },
  puerta(n = 3, v = 1) { for (let i = 0; i < n; i++) { this.tono(105, .2, .95 * v, { fin: 55, ret: i * .42 }); this.ruido(.12, 'lowpass', 900, .75 * v, { ret: i * .42 }); } },
  bisagra() { this.tono(320 + Math.random() * 80, .6, .025, { tipo: 'sawtooth', fin: 190, a: .15 }); this.ruido(.25, 'lowpass', 500, .15, { ret: .45 }); },
  pitido() { this.tono(1900, .14, .05); this.tono(1900, .14, .05, { ret: .25 }); },
  clic() { this.ruido(.03, 'highpass', 2500, .2); },
  papel() { this.ruido(.35, 'highpass', 2600, .14, { a: .08 }); },
  latido() { this.tono(52, .16, .5, { fin: 38 }); this.tono(48, .18, .36, { fin: 34, ret: .24 }); },
  susto() { [98, 104, 185, 196, 740, 785].forEach(f => this.tono(f, 1.6, .15, { tipo: 'sawtooth', fin: f * .8 })); this.ruido(.8, 'lowpass', 1600, .7, { fin: 120 }); },
  pajaro() { const b = 2300 + Math.random() * 1500, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) this.tono(b * (1 + Math.random() * .2), .09, .02, { fin: b * 1.3, ret: i * .14 }); },
  tecla() { this.ruido(.035, 'bandpass', 1700 + Math.random() * 900, .3, { q: 2 }); }
};
// Sonidos con posición: se oyen a un lado, lejos o detrás de una pared.
Object.assign(Son, {
  en(x, y, z, f, oido) { // oido = {x,y,z,yaw}
    const c = this.ctx; if (!c) return; const dx = x - oido.x, dz = z - oido.z, d = Math.hypot(dx, dz, (y - oido.y) * 1.6), lado = (dx * Math.cos(oido.yaw) - dz * Math.sin(oido.yaw)) / Math.max(d, .4);
    const g = c.createGain(), lp = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); g.gain.value = 1.25 / (1 + d * .22); lp.type = 'lowpass'; lp.frequency.value = Math.max(420, 9000 / (1 + d * .8)); if (p.pan) p.pan.value = Math.max(-.9, Math.min(.9, lado));
    g.connect(lp); lp.connect(p); p.connect(this.out); const real = this.out; this.out = g; try { f(); } finally { this.out = real; } setTimeout(() => p.disconnect(), 9000);
  },
  bucle(n, tipo, f, q) { this.b = this.b || {}; if (!this.b[n]) this.b[n] = this.capa(tipo, f, 0, q); return this.b[n]; },
  agua(v) { if (this.ctx) this.rampa(this.bucle('agua', 'highpass', 1500).g.gain, v * .11, .3); },
  tele(v) { if (!this.ctx) return; const b = this.bucle('tele', 'bandpass', 700, 2.5); this.rampa(b.g.gain, v * (.05 + Math.random() * .16), .12); b.f.frequency.setTargetAtTime(380 + Math.random() * 900, this.ctx.currentTime, .04); },
  madera() { this.ruido(.12, 'lowpass', 700, .3); this.tono(140, .09, .16, { fin: 90 }); },
  cajon() { this.ruido(.3, 'bandpass', 500, .22, { q: 1.5, a: .1 }); this.ruido(.06, 'lowpass', 600, .3, { ret: .28 }); },
  muelles() { this.ruido(.35, 'lowpass', 420, .3, { a: .06 }); this.tono(210, .16, .03, { tipo: 'triangle', fin: 150, ret: .08 }); },
  cisterna() { this.clic(); this.ruido(3.6, 'bandpass', 900, .3, { q: .8, a: .25, fin: 340 }); },
  respira(v = 1) { this.ruido(1.1, 'bandpass', 620, .16 * v, { q: 2.2, a: .55, fin: 480 }); this.ruido(1.3, 'bandpass', 420, .2 * v, { q: 2, a: .35, fin: 260, ret: 1.35 }); },
  crujido() { this.tono(92 + Math.random() * 30, .28, .06, { tipo: 'sawtooth', fin: 70, a: .06 }); this.ruido(.1, 'bandpass', 480, .12, { q: 5, ret: .06 }); },
  chirrido() { for (let i = 0; i < 9; i++) this.tono(260 + i * 22 + Math.random() * 30, .16, .035, { tipo: 'sawtooth', fin: 250 + i * 25, ret: i * .13, a: .03 }); }
});
