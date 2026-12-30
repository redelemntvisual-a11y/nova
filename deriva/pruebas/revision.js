// Fallos ya corregidos que no deben volver: salir con el libro abierto, asar a medias, lluvia muda, desmontar, antorcha guardada, ojos bajo el agua. node pruebas/revision.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), tipo = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(R, u === '/' ? 'index.html' : u); try { r.setHeader('content-type', tipo[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); } catch (e) { r.statusCode = 404; r.end(); } }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); let mal = 0; p.on('pageerror', e => { mal++; console.log('ERROR', e.stack.slice(0, 500)); });
  await p.addInitScript(() => localStorage.setItem('deriva-1', JSON.stringify({ ajustes: { calidad: 'baja' } }))); await p.goto(`http://localhost:${s.address().port}/?prueba`); await p.waitForFunction('window.listo', null, { timeout: 100000 });
  const L = await p.evaluate(async () => {
    const D = DERIVA, G = D.juego, J = D.jugador, O = D.objetos, UI = D.ui, F = D.oficio, K = D.refugio, out = [], ok = (n, v, x = '') => out.push([!!v, n, x]);
    const av = async s => { for (let t = 0; t < s; t += 1 / 30) { G.paso(1 / 30); for (let i = 0; i < 6; i++) await null; } }, hasta = async (f, m = 40) => { for (let t = 0; t < m && !f(); t += 1 / 30) { G.paso(1 / 30); for (let i = 0; i < 6; i++) await null; } return f(); };
    const isla = async () => { G.empieza('libre'); await hasta(() => J.libre, 20); D.libre.px = -400; D.libre.pz = 230; await av(.5); D.mundo.cosas.find(c => /bajar al bote/.test(c.t)).f(); await hasta(() => D.mundo.nombre === 'isla' && J.libre, 20); D.cielo.pon('dia'); };
    await isla(); const W = D.mundo; F.s().guia = true; O.da('guia', 'daga'); for (const n of ['madera', 'hoja', 'fibra', 'piedra', 'concha']) F.pon(n, 20); F.s().visto || await av(1);
    // desmontar
    J.pon(-9, 73, .5); F.s().obras = [{ t: 'hoguera', x: -12, z: 70, a: 0 }]; F.s().casa = { x: -20, z: 74, a: 0, n: 3 }; K.levanta(); await av(.3);
    { const h = F.hay('madera'), c = n => K.L.find(q => q.t === n).cosas.find(c => c.man); O.fuerza('hacha'); const a = c('hoguera'), b1 = c('toldo'); ok('desmontar solo con hacha', a.si() && (O.fuerza(null), !a.si())); a.f(); b1.f(); await av(.3); ok('desmontar hoguera y fuerte', !K.L.length && !F.s().casa && !F.s().obras.length && F.hay('madera') > h && !W.fuegos.some(f => f.on && !f.g.parent)); }
    // lluvia y hora
    D.libre.llueve(); await av(8); { const a = D.audio.quiere && D.audio.quiere.lluvia; const e = D.libre.espera(2); await hasta(() => J.libre, 12); await e; ok('la lluvia se sigue oyendo', a > .1 && D.audio.quiere.lluvia > .1, a + '→' + D.audio.quiere.lluvia); }
    // ojos fuera del agua
    { let z = 95; while (W.T.alto(-10, z) > -1.2) z += .25; J.pon(-10, z, 2.6); let m = 9; for (let i = 0; i < 40; i++) { await av(.1); m = Math.min(m, D.cam.getWorldPosition(new THREE.Vector3()).y - D.mar.altura(J.x, J.z) * .25); } ok('ojos fuera del agua', m > .1, m.toFixed(2)); }
    // antorcha fabricada
    delete O.tiene.antorcha; J.pon(-9, 73, .5); await av(.3); D.guia.R.tea.f(); ok('la antorcha se guarda', F.s().antorcha === 1);
    // asar a medias
    F.s().obras = [{ t: 'hoguera', x: -12, z: 70, a: 0 }]; K.levanta(); K.L[0].f.on = 1; F.pon('carne', 2); J.pon(-12, 71.9, 0); O.fuerza(null); await av(1.5); const as = W.cosas.find(c => /^Asar/.test(typeof c.t === 'string' ? c.t : '')); const pu = as.si(); as.f(); await av(1); const es = !as.si(); G.menu(); await av(.5); await isla(); J.pon(-12, 71.9, 0); O.fuerza(null); K.L[0].f.on = 1; await av(1.5); ok('asar tras salir a medias', pu && es && as.si(), [pu, es, as.si()].join());
    // menú con el libro abierto
    D.guia.abre(); await av(.5); const ab = UI.panel === 'guia'; G.pausa(); G.menu(); await av(.3); G.empieza(1); await av(4); ok('partida nueva tras salir con el libro abierto', ab && !UI.panel && !D.guia.on, UI.panel); return out;
  });
  for (const [v, n, x] of L) { if (!v) mal++; console.log(v ? 'bien' : 'MAL ', n, x); } console.log(mal ? 'MAL: ' + mal : 'TODO BIEN'); await b.close(); s.close(); process.exit(mal ? 1 : 0);
});
