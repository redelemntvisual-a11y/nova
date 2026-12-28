// Materiales fotografiados: color, relieve y brillo de superficies reales (tex/, dominio público, ver tex/LEEME.txt).
// Cada juego son dos imágenes: _c (color) y _n (rojo y verde: relieve; azul: rugosidad).
const Fotos = (() => {
  // color medio de cada foto, en luz lineal: sirve para conservar el tono que ya tenía cada mueble
  const MEDIA = { roble: [.42, .378, .344], nogal: [.42, .269, .185], caoba: [.42, .138, .04], tarima: [.419, .288, .18], tablas: [.42, .339, .294], yeso: [.42, .416, .407], losa: [.42, .345, .274], lino: [.42, .42, .42], tweed: [.42, .42, .42], punto: [.42, .42, .42], cuero: [.42, .42, .42], plast: [.42, .42, .42], acero: [.42, .42, .42], oxido: [.42, .239, .142], ladrillo: [.42, .198, .106], corteza: [.414, .356, .25], piedra: [.419, .325, .253], tierra: [.42, .284, .189], hierba: [.42, .311, .097] };
  // material: [foto, metros que ocupa, fuerza del relieve, opciones]
  // veta: la madera corre a lo largo de la pieza. macro: rompe la repetición en paños grandes.
  // solo: conserva el dibujo que ya tenía y toma solo el relieve. alma: cuánto color propio de la foto se conserva (0..1)
  const USO = {
    yeso: ['yeso', 2.2, 1, { macro: 1 }], encalado: ['yeso', 2.6, 1.5, { macro: 1 }], cal2: ['yeso', 2, 1.4, { macro: 1 }], cemento: ['yeso', 2.4, 1.7, { solo: 1 }], hormigon: ['yeso', 3, 1.4, { macro: 1 }], macetas: ['yeso', .8, 1.2, {}], persiana: ['plast', .5, .6, { solo: 1 }],
    madera: ['nogal', 1.1, 1.3, { veta: 1, alma: .35 }], mesa: ['caoba', 1.2, 1.2, { veta: 1 }], mesaC: ['nogal', 1.2, 1.2, { veta: 1, alma: .3 }], mesab: ['roble', 1.2, 1.3, { veta: 1 }], roble: ['nogal', 1.4, 1.2, { veta: 1, alma: .3 }], puertaE: ['nogal', 1.3, 1.6, { veta: 1, alma: .3 }], viga: ['caoba', 1.3, 2.2, { veta: 1 }], cana: ['roble', .6, 2, { veta: 1 }],
    tarima: ['tarima', 2.4, 1.3, { macro: 1, alma: .5 }], listones: ['tablas', 1.05, 1, { macro: 1, alma: .3 }],
    gres: ['losa', 1.42, 1.3, { giro: Math.PI / 4, macro: 1, alma: .4 }], gresA: ['losa', 1.42, 1.4, { giro: Math.PI / 4, macro: 1, alma: .5 }],
    sofa: ['tweed', .5, 1.5, {}], sofaV: ['tweed', .5, 1.5, {}], cojin: ['lino', .35, 1.6, {}], sabana: ['lino', .7, 1.4, {}], lino: ['lino', .7, 1.2, {}], telaR2: ['tweed', .4, 1.4, {}], jersey: ['punto', .34, 2.2, {}], manta: ['punto', .9, 1, { solo: 1 }], lana: ['punto', .5, 1, {}], colcha: ['lino', .5, 1.6, { solo: 1 }], alfombra: ['tweed', .55, 2, { solo: 1 }],
    cuero2: ['cuero', .6, 1.3, {}], lona: ['cuero', .4, .35, {}], bota: ['cuero', .5, 1, {}], tolex: ['cuero', .25, 1.6, {}], cueroC: ['cuero', .5, 1.4, {}],
    blanco: ['plast', .8, 1, {}], negro: ['plast', .5, 1.4, {}], plas: ['cuero', .32, .7, {}], plas2: ['plast', .5, 1.2, {}], goma: ['plast', .3, 2, {}], nevera: ['plast', .9, .8, {}], interP: ['plast', .3, .6, {}],
    metal: ['acero', .5, 1.5, {}], acero: ['acero', .5, 1.5, {}], hierro: ['oxido', .9, 1.6, { alma: .25 }], laton: ['acero', .4, 1, {}], llanta: ['acero', .5, 1, {}],
    ladrillo: ['ladrillo', 1.5, 1.2, { macro: 1, alma: .7 }], ladrillo2: ['ladrillo', 1.5, 1.2, { alma: .7 }], piedra: ['piedra', 1.6, 1.3, {}], muro: ['piedra', 2.4, 1.2, {}],
    tronco: ['corteza', 1.3, 1.1, { alma: .4 }], tronco2: ['corteza', 1.3, 1.1, { alma: .4 }], tierra: ['tierra', 2, 1.1, { macro: 1, alma: .5 }], camino: ['tierra', 2.4, 1.2, { macro: 1, alma: .4 }], hierba: ['hierba', 3.2, 1.2, { macro: 1, alma: .45 }], empedrado: ['piedra', 1.4, 1, { solo: 1 }], tejas: ['oxido', 1.4, 1, { solo: 1 }],
  };
  // brillo que toma del entorno (reflejos): [cuánto]
  const BRILLO = { cromo: 1.3, metal: .9, acero: 1, laton: 1, hierro: .5, llanta: 1, chapaC: 1.1, chapa: .8, loza: .55, azulejo: .5, marmol: .3, sangre: .9, agua2: 1.2, nevera: .4, blanco: .12, negro: .12, goma: .15, plas: .3, plas2: .35, mesa: .14, mesaC: .14, tarima: .15, gres: .3, vidrio: .8, bota: .25, lona: .3, tele: .6, pantalla: .6, faro: 1, piloR: .8, ambar: .8, cueroC: .2, cuero2: .15 };
  let nivel = 'alta'; try { nivel = JSON.parse(localStorage.getItem('pastor-trevejo-1')).aj.cal || 'alta'; } catch (e) { if (matchMedia('(pointer:coarse)').matches) nivel = 'movil'; }
  const lado = nivel === 'alta' ? 1024 : 512, vivas = new Map(), espera = [];
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
  // baja la imagen y la reparte a todas las copias de esa textura; si falla, queda un color liso
  const baja = (n, k) => { const id = n + '_' + k; if (vivas.has(id)) return vivas.get(id); const l = []; vivas.set(id, l); espera.push((async () => {
    const c = document.createElement('canvas'); c.width = c.height = 4; let g = c.getContext('2d'); g.fillStyle = k === 'n' ? 'rgb(128,128,128)' : 'rgb(174,174,174)'; g.fillRect(0, 0, 4, 4);
    try { const r = await fetch('tex/' + id + '.jpg'); if (!r.ok) throw r.status; const b = await createImageBitmap(await r.blob()); c.width = c.height = Math.min(lado, b.width); g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); b.close && b.close(); } catch (e) { console.info('sin foto', id, e); }
    l.lista = c; l.forEach(t => { t.image = c; t.needsUpdate = true; }); })()); return l; };
  const copias = new Map();
  const textura = (n, k, m, giro = 0) => { const id = [n, k, m, giro].join(); if (copias.has(id)) return copias.get(id); const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / m, 1 / m); t.rotation = giro; if (giro) t.repeat.multiplyScalar(1); t.anisotropy = nivel === 'alta' ? 8 : 4; t.colorSpace = k === 'c' ? THREE.SRGBColorSpace : THREE.NoColorSpace; copias.set(id, t); const l = baja(n, k); l.push(t); if (l.lista) { t.image = l.lista; t.needsUpdate = true; } return t; };
  const medias = new Map(); const media = t => { if (!t || !t.image || !t.image.getContext) return [1, 1, 1]; if (medias.has(t.image)) return medias.get(t.image); const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(t.image, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += lin(d[i + k]) / 256; medias.set(t.image, s); return s; };
  const NM = () => THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = vec3( texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0, 0. ); mapN.z = sqrt( max( .05, 1. - dot( mapN.xy, mapN.xy ) ) );');
  // viste un material recién creado con su foto, sin cambiarle el tono medio
  const viste = (n, m) => {
    const u = USO[n]; if (BRILLO[n]) m.userData.brillo = BRILLO[n]; if (!u || m.isMeshBasicMaterial || m.isMeshPhongMaterial) return m;
    const [f, me, re, o] = u; m.userData.foto = o.solo ? null : { me, veta: o.veta };
    if (!o.solo) { const v = media(m.map), q = MEDIA[f], a = o.alma || 0, c = [m.color.r * v[0], m.color.g * v[1], m.color.b * v[2]], lu = x => .2126 * x[0] + .7152 * x[1] + .0722 * x[2], z = lu(c) / lu(q); m.userData.mapa0 = m.map; m.map = textura(f, 'c', me, o.giro); m.color.setRGB(...c.map((x, i) => (x / q[i]) * (1 - a) + z * a)); }
    if (!m.isMeshStandardMaterial) return m;
    m.bumpMap = null; m.normalMap = textura(f, 'n', me, o.giro); m.normalScale.setScalar(re);
    const mac = o.macro && nivel === 'alta'; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( roughness * ( .55 + .9 * texture2D( normalMap, vNormalMapUv ).b ), .05, 1. );').replace('#include <normal_fragment_maps>', NM()); if (mac) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { float v1 = texture2D( map, vMapUv * .137 + .31 ).g / ' + MEDIA[o.solo ? 'lino' : f][1].toFixed(3) + '; diffuseColor.rgb *= mix( 1., clamp( v1, .55, 1.5 ), .45 ); }'); };
    m.customProgramCacheKey = () => 'foto' + (mac ? f : ''); return m;
  };
  // coordenadas en metros para lo que no las trae, y la veta a lo largo de cada pieza
  let semilla = 11; const az = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  const pisa = o => {
    const g = o.geometry, f = o.isMesh && o.material.userData && o.material.userData.foto; if (!f || g.userData.pisada || !g.attributes.uv) return; g.userData.pisada = 1; const u = g.attributes.uv, n = g.attributes.normal, p = g.parameters || {}, e = o.scale; let cambia = null;
    if (g.type === 'CylinderGeometry') { const r = Math.max(p.radiusTop, p.radiusBottom), l = 2 * Math.PI * r, v = Math.max(1, Math.round(l / f.me)) * (l > f.me * .6 ? f.me : l); cambia = i => Math.abs(n.getY(i)) > .9 && Math.abs(r) > 1e-4 && i >= (p.radialSegments + 1) * (p.heightSegments + 1) ? [u.getX(i) * 2 * r * e.x, u.getY(i) * 2 * r * e.z] : f.veta ? [u.getY(i) * p.height * e.y, u.getX(i) * v] : [u.getX(i) * v, u.getY(i) * p.height * e.y]; }
    else if (g.type === 'SphereGeometry') { const r = p.radius; cambia = i => [u.getX(i) * 6.28 * r * e.x, u.getY(i) * 3.14 * r * e.y]; }
    else if (g.type === 'TorusGeometry') cambia = i => [u.getX(i) * p.arc * p.radius, u.getY(i) * 6.28 * p.tube];
    else if (g.type === 'PlaneGeometry') cambia = i => [u.getX(i) * p.width * e.x, u.getY(i) * p.height * e.y];
    else if (g.type === 'BoxGeometry' && f.veta) { const w = p.width, h = p.height, d = p.depth, m = Math.max(w, h, d); cambia = i => { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)), [, V] = x > y && x > z ? [d, h] : y > z ? [w, d] : [w, h]; return V === m ? [u.getY(i), u.getX(i)] : [u.getX(i), u.getY(i)]; }; }
    const a = f.veta ? az() * 5 : 0, b = f.veta ? az() * 5 : 0; if (cambia || a) { const l = []; for (let i = 0; i < u.count; i++) l.push(cambia ? cambia(i) : [u.getX(i), u.getY(i)]); l.forEach((q, i) => u.setXY(i, q[0] + a, q[1] + b)); }
  };
  // un cuarto pequeño con una lámpara cálida y una ventana fría: lo que reflejan metales, loza y chapa
  const entorno = (ren, M) => {
    if (nivel === 'baja') return () => {}; const s = new THREE.Scene(), b = (x, y, z, w, h, d, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); s.add(m); };
    b(0, 0, 0, 10, 5, 10, 0x6b6257, .5); b(0, -2.4, 0, 9.8, .1, 9.8, 0x4a3524, .5); b(0, 2.4, 0, 9.8, .1, 9.8, 0x8a8478, .55); b(-4.8, .4, -1, .1, 2, 1.6, 0xbfd8ff, 7); b(-4.7, .4, -1, .14, 2.1, .08, 0x20242a, 1); b(3, 1.9, 2.4, 1.1, .2, 1.1, 0xffd9a0, 11); b(-1, 2.2, -3.2, .5, .1, 2.2, 0xfff0dc, 5); b(4.7, -.8, -2, .2, 2.6, 2.4, 0x3a2416, .7); b(1, -1.4, 4.6, 3.4, 1.8, .3, 0x2a2c30, .8);
    const p = new THREE.PMREMGenerator(ren), t = p.fromScene(s, .02, .1, 30).texture; p.dispose(); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    const l = Object.values(M).filter(m => m.isMeshStandardMaterial && m.userData.brillo); l.forEach(m => { m.envMap = t; m.needsUpdate = true; }); return k => l.forEach(m => { m.envMapIntensity = m.userData.brillo * k; });
  };
  return { viste, textura, pisa, entorno, listas: () => Promise.all(espera), espera: p => { espera.push(p); }, nivel };
})();
