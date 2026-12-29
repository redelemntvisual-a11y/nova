// Sonido: grabaciones cortas de son/ y ambientes en bucle. Se descargan al abrir y se oyen tras el primer toque,
// que es cuando el navegador deja sonar. Si falta un archivo, ese sonido se calla y el juego sigue.
const Son = {
  ctx: null, buf: {}, lazos: {}, v: .8, ult: {},
  ARCHIVOS: 'p_hierba1 p_hierba2 p_hierba3 p_hierba4 p_hierba5 p_madera1 p_madera2 p_madera3 p_madera4 p_madera5 viento agua abre1 cierra1 papel1 buho1 lluvia'.split(' '),
  async cargar() {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return; const o = new O(1, 1, 44100);
    await Promise.all(this.ARCHIVOS.map(async n => { try { const r = await fetch(`son/${n}.mp3`); if (!r.ok) return; const d = await r.arrayBuffer(); this.buf[n] = await new Promise((s, f) => { const p = o.decodeAudioData(d, s, f); if (p && p.catch) p.catch(f); }); } catch (e) { /* sin este sonido */ } }));
  },
  iniciar() {
    if (this.ctx) { this.ctx.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; const c = this.ctx = new K();
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.connect(c.destination); this.out = c.createGain(); this.out.gain.value = this.v; this.out.connect(lim);
  },
  vol(v) { this.v = v; if (this.out) this.out.gain.value = v; },
  // 'p_hierba*5' elige una toma distinta de la anterior: repetir la misma canta mucho
  toca(n, { v = 1, t = 1, r = .06 } = {}) {
    const m = n.match(/^(.*)\*(\d+)$/); if (m) { let i; do i = 1 + Math.random() * m[2] | 0; while (+m[2] > 1 && i === this.ult[m[1]]); this.ult[m[1]] = i; n = m[1] + i; }
    const c = this.ctx, b = this.buf[n]; if (!c || !b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = t * (1 - r + Math.random() * 2 * r); g.gain.value = v; s.connect(g); g.connect(this.out); s.start();
  },
  // ambiente continuo: se llama cada poco con el volumen que toca y cambia despacio
  lazo(n, v) {
    const c = this.ctx; if (!c) return; let l = this.lazos[n]; if (!l) { if (!this.buf[n] || v < .01) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.out); s.start(0, Math.random() * s.buffer.duration); l = this.lazos[n] = g; }
    l.gain.setTargetAtTime(v, c.currentTime, .6);
  },
  callar(si) { if (this.ctx) si ? this.ctx.suspend() : this.ctx.resume(); },
};
