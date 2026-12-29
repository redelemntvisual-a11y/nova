// node foto.js <carpeta del juego> <salida.jpg> [--nivel alta|movil|baja] [--hora dia] [--menu] [--movil "iPhone 13"] ["código"]
// El código corre dentro del juego con J (jugador), M (mundo) y j (window.juego). Ej.: "J.x=3;J.z=-20;J.y=M.alto(3,-20);J.yaw=1.2"
const { abre } = require('./comun'); (async () => {
  const a = process.argv.slice(2), op = {}, r = []; for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) op[a[i].slice(2)] = a[i] === '--menu' ? true : a[++i]; else r.push(a[i]);
  const [dir, sal, js = ''] = r, g = await abre(dir, { nivel: op.nivel || 'alta', movil: op.movil });
  await g.p.evaluate(([h, menu, js]) => { const j = juego, { J, M } = j; if (h) M.hora(h); if (!menu) j.entra(true); j.mover(.5); new Function('j', 'J', 'M', js)(j, J, M); j.mover(.3); j.pinta(); }, [op.hora, op.menu, js]);
  await g.p.screenshot({ path: sal, type: 'jpeg', quality: 90, timeout: 60000 }); console.log(sal, await g.p.evaluate(() => { const i = juego.ren.info; juego.pinta(); return `triángulos ${i.render.triangles}, llamadas ${i.render.calls}, texturas ${i.memory.textures}`; })); if (g.errores().length) { console.log('ERRORES\n' + g.errores().join('\n')); process.exitCode = 1; } await g.cierra();
})().catch(e => { console.error(e.message); process.exit(1); });
