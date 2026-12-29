// node paseante.js <carpeta> [paseos=40] : suelta al jugador por el mapa, lo hace andar al azar y avisa de dónde se queda pillado.
// Es la prueba que más fallos encuentra: esquinas, escalones, huecos entre árboles, orillas de las que no se sale.
const { abre } = require('./comun'); (async () => {
  const [, , dir, n = 40] = process.argv, g = await abre(dir), R = await g.p.evaluate(async n => {
    const j = juego, { J, M, pies } = j, tecla = d => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyW' })); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, anda = t => { for (let i = 0; i < t / .05; i++) { pies.mover(.05); pies.vertical(.05); } }, out = { tramos: 0, metros: 0, nadando: 0, pillado: [], hundido: [] }; j.entra(true); tecla(1);
    for (let q = 0; q < n; q++) { let x, z; do { const a = r() * 6.283, d = r() * 100; x = Math.cos(a) * d; z = Math.sin(a) * d; } while (M.choca(x, z, M.alto(x, z)) || M.agua(x, z) > 0); J.x = x; J.z = z; J.y = M.alto(x, z); pies.quieto();
      for (let h = 0; h < 5; h++) { J.yaw = r() * 6.283; const a = [J.x, J.z]; anda(5); const d = Math.hypot(J.x - a[0], J.z - a[1]); out.tramos++; out.metros += d; if (J.nada) out.nadando++; if (J.y < M.campo(J.x, J.z) - .3) out.hundido.push([J.x, J.y, J.z]);
        if (d < .8) { let m = 0; for (let e = 0; e < 8; e++) { J.yaw = e * .785; const c = [J.x, J.z]; anda(1.2); m = Math.max(m, Math.hypot(J.x - c[0], J.z - c[1])); } if (m < .8) out.pillado.push([J.x, J.y, J.z].map(v => +v.toFixed(2))); } } await new Promise(f => setTimeout(f)); } tecla(0); out.metros = Math.round(out.metros); return out; }, +n);
  console.log(R, 'errores:', g.errores()); process.exitCode = R.pillado.length || R.hundido.length || g.errores().length ? 1 : 0; await g.cierra();
})().catch(e => { console.error(e.message); process.exit(1); });
