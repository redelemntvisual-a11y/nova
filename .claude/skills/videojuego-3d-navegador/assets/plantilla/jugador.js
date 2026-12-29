// El cuerpo al andar: arranca y frena con peso, rodea esquinas y troncos en vez de clavarse, salta, cae y nada.
const Jugador = {
  crear({ J, M, entrada, alPaso, alCaer }) {
    const A = { vx: 0, vz: 0, vy: 0, aire: false, dip: 0 }; let lado = 1, atasco = 0; J.fase = 0; J.bob = 0; J.aguante = 1; J.nada = false;
    // de frente y, si algo estorba, abriéndose poco a poco a un lado o a otro
    const AB = [0, .3, .6, .9, 1.2, 1.42], da = (dx, dz) => { const l = Math.hypot(dx, dz); if (l < 1e-5) return 0; const a0 = Math.atan2(dz, dx); for (const a of AB) for (const s of a ? [lado, -lado] : [1]) { const k = l * Math.cos(a), x = J.x + Math.cos(a0 + a * s) * k, z = J.z + Math.sin(a0 + a * s) * k; if (M.choca(x, z, J.y)) continue; if (a) lado = s; J.x = x; J.z = z; return k; } return 0; };
    // si por lo que sea acaba dentro de algo, sale por el hueco más cercano: nadie debe quedarse pillado
    const libera = dt => { if (!M.choca(J.x, J.z, J.y)) { atasco = 0; return; } if ((atasco += dt) < .25) return; for (let r = .15; r < 4; r += .15) for (let i = 0; i < 16; i++) { const a = J.yaw + i * .3927, x = J.x - Math.sin(a) * r, z = J.z - Math.cos(a) * r, y = M.alto(x, z, J.y + .5); if (M.choca(x, z, y)) continue; J.x = x; J.z = z; J.y = y; atasco = 0; return; } };
    A.mover = dt => {
      let { f, s, corre } = entrada(), l = Math.hypot(f, s); if (l < .08 || !J.libre) f = s = l = 0; if (l > 1) { f /= l; s /= l; l = 1; }
      corre = corre && l > .5 && !J.nada && J.aguante > (A.corre ? 0 : .15); A.corre = corre; J.aguante = Math.max(0, Math.min(1, J.aguante + dt * (corre ? -.07 : .12)));
      const hondo = J.nada ? 0 : Math.max(0, Math.min(1.1, M.YA - J.y)) * (M.agua(J.x, J.z) > 0 ? 1 : 0); let v = (J.nada ? 1.2 : corre ? 4 : 2.1) * (1 - .5 * hondo);
      const sy = Math.sin(J.yaw), cy = Math.cos(J.yaw), ux = -sy * f + cy * s, uz = -cy * f - sy * s; if (l && !A.aire && !J.nada) { const d = M.alto(J.x + ux * .6, J.z + uz * .6, J.y) - J.y; if (d < .9) v /= 1 + Math.max(0, d / .6) * .8; } // cuesta arriba cuesta
      const k = 1 - Math.exp(-dt * (A.aire ? 1.2 : l ? 9 : 12)); A.vx += (ux * v - A.vx) * k; A.vz += (uz * v - A.vz) * k; const vv = Math.hypot(A.vx, A.vz); let d = 0; if (vv > .02) { const n = Math.ceil(vv * dt / .12); for (let i = 0; i < n; i++) d += da(A.vx * dt / n, A.vz * dt / n); if (d < vv * dt * .3) { A.vx *= .6; A.vz *= .6; } } if (l) libera(dt);
      // el pie suena cuando toca el suelo: el paso va con la distancia andada, no con el reloj
      const anda = l && d > dt * .25 && !A.aire; J.bob += ((anda ? 1 : 0) - J.bob) * (1 - Math.exp(-dt * 8)); if (A.aire) return; const n0 = Math.floor(J.fase / Math.PI); J.fase += d / (corre ? 1.12 : .78) * Math.PI; if (Math.floor(J.fase / Math.PI) !== n0) alPaso(corre ? 1.3 : 1, hondo > .02 || J.nada);
    };
    A.saltar = () => { if (!J.libre || A.aire || J.nada) return false; A.aire = true; A.vy = 3.6; return true; };
    A.vertical = dt => {
      A.dip *= Math.exp(-dt * 7); const s = M.alto(J.x, J.z, J.y);
      if (M.agua(J.x, J.z) > 1.15 && J.y < M.YA - .95) { J.nada = true; A.aire = false; A.vy = 0; J.y += (M.YA - 1.3 - J.y) * (1 - Math.exp(-dt * 4)); return; } J.nada = false;
      if (!A.aire) { if (s < J.y - .6) { A.aire = true; A.vy = 0; } else J.y += (s - J.y) * (1 - Math.exp(-dt * 18)); }
      if (A.aire) { A.vy -= 10.4 * dt; J.y += A.vy * dt; if (A.vy < 0 && J.y <= s) { const v = -A.vy; J.y = s; A.aire = false; A.vy = 0; A.dip = Math.min(.34, v * .032); alCaer(v); } }
    };
    A.quieto = () => { A.vx = A.vz = A.vy = 0; A.aire = false; };
    return A;
  }
};
