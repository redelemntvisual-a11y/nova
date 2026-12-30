// DERIVA · idiomas: la lengua del juego es el español y cada frase es su propia clave; lo que falte en un diccionario sale en español.
// Una clave con {} vale para frases con un trozo que cambia. Para añadir otro: datos/idiomas/xx.js, su línea en index.html y aquí en NOM.
(() => {
  const D = window.DERIVA, NOM = { es: 'Español', en: 'English', fr: 'Français' }, VOZ = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR' }, L = D.LENGUAS = D.LENGUAS || {};
  const auto = () => { if (D.prueba) return 'es'; const l = (navigator.languages || [navigator.language || 'es']).map(x => x.slice(0, 2).toLowerCase()).find(x => NOM[x]); return l || 'en'; };
  let act = NOM[D.ajustes.lengua] ? D.ajustes.lengua : auto(), pat = {}; const nodos = new Map();
  const patrones = k => pat[k] = pat[k] || Object.keys(L[k]).filter(c => c.includes('{}')).map(c => [new RegExp('^' + c.split('{}').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$'), L[k][c]]);
  D.t = s => { if (act === 'es' || typeof s !== 'string' || !s || !L[act]) return s; const d = L[act][s]; if (d !== undefined) return d; for (const [re, f] of patrones(act)) { const m = re.exec(s); if (m) { let i = 1; return f.replace(/\{\}/g, () => D.t(m[i++])); } } return s; };
  D.lengua = () => act; D.lenguaVoz = () => VOZ[act];
  const pinta = () => { document.documentElement.lang = act; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, p = n.parentNode; if (nodos.has(n) || !n.nodeValue.trim() || /SCRIPT|STYLE/.test(p.nodeName) || p.closest('[data-lengua], .llena, .pieguia, .aviso, .sub, .nota, .objetivo, .elige, .cartel, .libro section, .rueda, #obj-pausa, #carga')) continue; nodos.set(n, n.nodeValue); } nodos.forEach((s, n) => { const q = s.trim(); n.nodeValue = s.replace(q, () => D.t(q)); }); document.querySelectorAll('[data-lengua]').forEach(b => b.classList.toggle('sel', b.dataset.lengua === act)); };
  D.ponLengua = (k, guarda = true) => { act = NOM[k] ? k : 'es'; D.ajustes.lengua = guarda ? act : D.ajustes.lengua; if (guarda) D.guarda(); pinta(); D.juego.llena.pinta(); D.ui.otraLengua && D.ui.otraLengua(); };
  D.creaLenguas = () => { const e = document.querySelector('.lenguas'); e.innerHTML = Object.entries(NOM).map(([k, n]) => `<button data-lengua="${k}" lang="${k}">${n}</button>`).join(''); e.onclick = v => { const b = v.target.closest('button'); if (b) { D.audio.menu(); D.ponLengua(b.dataset.lengua); } }; pinta(); };
})();
