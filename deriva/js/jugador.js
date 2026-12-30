// DERIVA · jugador: andar con peso, rodear esquinas, saltar, caer y vadear. Trabaja en las coordenadas del mundo actual
// (en el barco son las de la cubierta, así el balanceo nunca descoloca los pies).
(() => {
  const D = window.DERIVA;
  const J = D.jugador = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, libre: false, mira: false, corre: false, aire: false, vel: 0, fase: 0, bob: 0, aguante: 1, alto: 1.62, hondo: 0, lento: 1, temblor: 0, inclina: 0 };
  J.entrada = { f: 0, s: 0, corre: false, salta: false };
  let vx = 0, vz = 0, vy = 0, dip = 0, lado = 1, atasco = 0, M = null;
  J.alPaso = () => {}; J.alCaer = () => {};
  J.pon = (x, z, yaw = J.yaw, y) => { M = D.mundo; J.x = x; J.z = z; J.y = y ?? M.alto(x, z, 1e3); J.yaw = yaw; J.pitch = 0; vx = vz = vy = 0; J.aire = false; };
  const choca = (x, z) => M.choca(x, z, J.y);
  const AB = [0, .3, .6, .9, 1.2, 1.42];
  const da = (dx, dz) => { const l = Math.hypot(dx, dz); if (l < 1e-5) return 0; const a0 = Math.atan2(dz, dx); for (const a of AB) for (const s of a ? [lado, -lado] : [1]) { const k = l * Math.cos(a), x = J.x + Math.cos(a0 + a * s) * k, z = J.z + Math.sin(a0 + a * s) * k; if (choca(x, z)) continue; if (a) lado = s; J.x = x; J.z = z; return k; } return 0; };
  const libera = dt => { if (!choca(J.x, J.z)) { atasco = 0; return; } if ((atasco += dt) < .25) return; for (let r = .15; r < 5; r += .15) for (let i = 0; i < 16; i++) { const a = J.yaw + i * .3927, x = J.x - Math.sin(a) * r, z = J.z - Math.cos(a) * r, y = M.alto(x, z, J.y + .5); if (M.choca(x, z, y)) continue; J.x = x; J.z = z; J.y = y; atasco = 0; return; } };
  J.paso = dt => {
    M = D.mundo; let { f, s, corre } = J.entrada, l = Math.hypot(f, s); if (l < .08 || !J.libre) f = s = l = 0; if (l > 1) { f /= l; s /= l; l = 1; }
    corre = corre && l > .5 && J.aguante > (J.corre ? 0 : .15); J.corre = corre; J.aguante = D.lim(J.aguante + dt * (corre ? -.045 : .14));
    const ag = M.agua ? M.agua(J.x, J.z) : -99; J.hondo = Math.max(0, ag - J.y); const v = (corre ? 4.7 : 2.35) * J.lento * (1 - .5 * D.lim(J.hondo / 1.2));
    const sy = Math.sin(J.yaw), cy = Math.cos(J.yaw), ux = -sy * f + cy * s, uz = -cy * f - sy * s; let vv = v; if (l && !J.aire) { const d = M.alto(J.x + ux * .6, J.z + uz * .6, J.y) - J.y; if (d < .9) vv /= 1 + Math.max(0, d / .6) * .7; }
    const k = 1 - Math.exp(-dt * (J.aire ? 1.2 : l ? 9 : 12)); vx += (ux * vv - vx) * k; vz += (uz * vv - vz) * k; const q = Math.hypot(vx, vz); let d = 0; if (q > .02) { const n = Math.ceil(q * dt / .12); for (let i = 0; i < n; i++) d += da(vx * dt / n, vz * dt / n); if (d < q * dt * .3) { vx *= .6; vz *= .6; } } if (l) libera(dt);
    J.vel = d / Math.max(dt, 1e-4); const anda = l && d > dt * .25 && !J.aire; J.bob = D.hacia(J.bob, anda ? 1 : 0, 8, dt);
    if (!J.aire) { const n0 = Math.floor(J.fase / Math.PI); J.fase += d / (corre ? 1.2 : .8) * Math.PI; if (Math.floor(J.fase / Math.PI) !== n0) J.alPaso(corre ? 1.3 : 1); }
    if (J.entrada.salta) { J.entrada.salta = false; if (J.libre && !J.aire && J.hondo < 1) { J.aire = true; vy = 3.7; } }
    dip *= Math.exp(-dt * 7); const su = M.alto(J.x, J.z, J.y);
    if (!J.aire) { if (su < J.y - .6) { J.aire = true; vy = 0; } else J.y += (su - J.y) * (1 - Math.exp(-dt * 16)); }
    if (J.aire) { vy -= 10.4 * dt; J.y += vy * dt; if (vy < 0 && J.y <= su) { const c = -vy; J.y = su; J.aire = false; vy = 0; dip = Math.min(.34, c * .032); J.alCaer(c); } }
  };
  // la cámara: balanceo del paso, golpe al caer y temblores
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  // lo más alto que llega el agua alrededor de la cara, con la ola de ese instante
  const sobre = M => { let m = -99; for (const [a, b] of [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]]) { const x = J.x + a, z = J.z + b, n = M.agua(x, z); m = Math.max(m, M.nombre === 'isla' && !n ? D.mar.altura(x, z) * (D.suave(0, 6.5, -M.T.alto(x, z)) * .92 + .08) : n); } return m; };
  J.ojos = (cam, dt) => { const t = D.U.t.value, k = J.bob * (J.corre ? 1.5 : 1), b = Math.sin(J.fase * 2) * .022 * k, l = Math.cos(J.fase) * .018 * k; J.temblor = D.hacia(J.temblor, 0, 1.6, dt); const T = J.temblor; cam.position.set(J.x + Math.cos(J.yaw) * l, J.y + J.alto - dip + b + Math.sin(t * 1.4) * .006, J.z - Math.sin(J.yaw) * l); if (D.mundo && D.mundo.agua && J.hondo > .5) cam.position.y = Math.max(cam.position.y, sobre(D.mundo) + .3); /* los ojos siempre fuera del agua */ e.set(J.pitch + (Math.sin(t * 31) + Math.sin(t * 47)) * .012 * T, J.yaw + Math.sin(t * 37) * .014 * T, l * .25 + Math.sin(t * 29) * .018 * T + J.inclina); cam.quaternion.setFromEuler(e); };
  J.haciaDonde = (x, y, z) => { const dx = x - J.x, dz = z - J.z, dy = y - J.y - J.alto; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; };
  J.gira = (x, y, z, k, dt) => { const d = J.haciaDonde(x, y, z); J.yaw += D.difAng(J.yaw, d.yaw) * (1 - Math.exp(-k * dt)); J.pitch = D.hacia(J.pitch, d.pitch, k, dt); };
})();
