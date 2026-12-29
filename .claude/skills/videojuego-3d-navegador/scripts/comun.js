// Lo que comparten las pruebas: servidor local, navegador sin pantalla y three.js aunque no haya acceso al CDN.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
let chromium, devices; try { ({ chromium, devices } = require('playwright')); } catch (e) { console.error('Falta Playwright: npm i playwright && npx playwright install chromium'); process.exit(1); }
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg' };
const sirve = dir => new Promise(r => { const raiz = path.resolve(dir), s = http.createServer((q, a) => { let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(raiz) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TIPO[path.extname(f).slice(1)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }).listen(0, '127.0.0.1', () => r({ url: `http://127.0.0.1:${s.address().port}/`, cierra: () => s.close() })); });
// three.js de la versión que pida el index.html, bajado una vez de npm
const three = dir => { const v = (/three@([\d.]+)|three\.js\/([\d.]+)/.exec(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')) || []).slice(1).find(Boolean) || '0.160.0', d = path.join(os.tmpdir(), 'three-' + v), f = path.join(d, 'package/build/three.min.js'); if (!fs.existsSync(f)) { fs.mkdirSync(d, { recursive: true }); execSync(`npm pack three@${v} --silent && tar xzf three-${v}.tgz package/build`, { cwd: d }); } return fs.readFileSync(f); };
exports.abre = async (dir, { nivel = 'baja', movil, W = 960, H = 540, idioma = 'es-ES', sav = {} } = {}) => {
  const s = await sirve(dir), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext(movil ? { ...devices[movil], locale: idioma } : { viewport: { width: W, height: H }, locale: idioma }), p = await c.newPage(), errores = [], T = three(dir);
  p.on('pageerror', e => errores.push(e.stack.slice(0, 500))); p.on('console', m => { if (/error|warning/.test(m.type()) && !/GPU stall|swiftshader|are deprecated with r150/i.test(m.text())) errores.push(m.text().slice(0, 700)); }); p.on('response', r => { if (r.status() >= 400) errores.push(r.status() + ' ' + r.url()); });
  await p.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: T })); await p.route(/fonts\.g/, r => r.abort());
  const clave = (/CLAVE\s*=\s*'([^']+)'/.exec(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')) || [])[1];
  await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [clave, JSON.stringify({ ...sav, aj: { cal: nivel, ...sav.aj } })]);
  await p.goto(s.url + '?prueba'); await p.waitForFunction(() => window.juego && !document.getElementById('carga'), null, { timeout: 90000 }).catch(e => { console.log(errores.join('\n')); throw e; });
  return { p, errores: () => [...new Set(errores)], cierra: async () => { await b.close(); s.cierra(); } };
};
