// Campo abierto: fuera de la finca se anda por donde se quiera. Solo paran las cosas que pararían a una persona: troncos,
// paredes, tapias, barandillas, un cortado y, en la historia, lo que está cerrado a esas alturas. También dice dónde hay agua.
{
  const C = Casa, X = C.caminos, { U, W, RIO } = C.terreno, YA = X.yAgua, CE = 5, cl = (i, j) => i * 4096 + j, P = C.puente;

  // ---------- troncos ----------
  // el bosque lejano son árboles sueltos en una malla: se apuntan por cuadros para mirar solo los de al lado
  const T = new Map(), mete = (x, z, r) => { const c = cl(Math.floor(x / CE), Math.floor(z / CE)); let l = T.get(c); if (!l) T.set(c, l = []); l.push(x, z, r); };
  { const w = new THREE.Matrix4(), e = w.elements; for (const t of C.bosqueF) if (t.o) for (let i = 0; i < t.o.count; i++) { t.o.getMatrixAt(i, w); const h = Math.hypot(e[4], e[5], e[6]); if (h > .1) mete(e[12], e[14], .1 + h * .018); } for (const a of C.arboles) mete(a[0], a[1], .16); }
  C.tronco = (x, z, m = 0) => { const i = Math.floor(x / CE), j = Math.floor(z / CE); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = T.get(cl(i + a, j + b)); if (l) for (let k = 0; k < l.length; k += 3) { const r = l[k + 2] + m; if ((l[k] - x) ** 2 + (l[k + 1] - z) ** 2 < r * r) return true; } } return false; };

  // ---------- paredes ----------
  const caja = (x, z, m) => { for (const c of C.obstaculos) { const a = x - c[0], b = z - c[1]; if (Math.abs(a) + Math.abs(b) < (c[2] + c[3] + m * 2) && Math.abs(a * c[4] - b * c[5]) < c[2] + m && Math.abs(a * c[5] + b * c[4]) < c[3] + m) return true; } return false; }; C.edificio = caja;
  const tapia = (x, z, y) => { for (const [a, b, c, d, y0, y1] of C.tapias) { if (y + .35 > y1 || y + 1.6 < y0) continue; const p = c - a, q = d - b, t = Math.max(0, Math.min(1, ((x - a) * p + (z - b) * q) / (p * p + q * q))); if ((x - a - p * t) ** 2 + (z - b - q * t) ** 2 < .09) return true; } return false; };

  // ---------- agua ----------
  // cuánta agua hay sobre el fondo del río en este punto (0, en seco)
  C.agua = (x, z) => { const o = U(x, z) - RIO(W(x, z)); return Math.abs(o) > 27 ? 0 : Math.max(0, YA - C.campoY(x, z)); };
  // el muro del paseo: se puede saltar al agua desde arriba y trepar desde abajo
  const enMuro = (o, v) => o > 25.35 && o < 26.35 && v > -47 && v < 72;

  // ---------- suelo según la altura a la que estés ----------
  const a0 = C.alto; C.alto = (x, z, y) => { if (C.enFinca(x, z, -.3)) return a0(x, z, y);
    const v = W(x, z), u = U(x, z), o = u - RIO(v), w = Math.abs(v - P.v), up = u - P.u;
    if (w < 2.75 && up > -34 && up < 34) { if (y < P.y - 1.6) { const c = C.campoY(x, z); if (c < P.y - 1.6) return c; } if (w > 2.22) return P.y + .89; }
    if (enMuro(o, v)) return y < -14.4 ? C.campoY(x, z) : -13.05;
    const s = a0(x, z, y); if (Math.abs(o) < 27 && y < s - 1.2) return C.campoY(x, z); return s; };

  // ---------- por dónde no se pasa ----------
  C.todo = () => true; C.nadable = () => true; // juego.js pone aquí lo que está permitido en cada momento
  C.limite = (x, z, y = 0) => { if (C.enFinca(x, z)) return false; const v = C.via(x, z), en = v.e < 0, k = v.k, e = v.e; if (C.enFinca(x, z, -.4)) return !en;
    if (!C.todo()) { if (e > 7) return true; if (!en && !C.porton.obj && !/monte|claro|cencerros|columpio/.test(k)) return true; if (!en && !C.pasoPuente() && U(x, z) - P.u > -12 && Math.abs(W(x, z) - P.v) < 12) return true; }
    if (Math.hypot(x - 6, z - 6) > 232 && e > 2) return true; if (!C.nadable() && C.agua(x, z) > .5 && y < YA + .6) return true;
    if (tapia(x, z, y)) return true; return !en && (C.tronco(x, z, .2) || caja(x, z, .22)); };
}
