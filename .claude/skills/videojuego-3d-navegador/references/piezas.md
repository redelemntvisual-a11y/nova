# Piezas avanzadas (`assets/piezas/`)

Son los archivos reales de un juego terminado, **no un módulo que se enchufe**: el código es denso y cada uno espera cosas del suyo (`C` = el mundo, `C.h` = ayudas para hacer cajas y cilindros, `g` = lo que presta juego.js). Úsalos así: lee la cabecera y la función `crear`, haz una lista de lo que piden, y copia la parte que resuelve lo difícil adaptándola a `Mundo` y `juego.js`. Si es más corto escribirlo de nuevo siguiendo la idea, hazlo.

Equivalencias con la plantilla: `C.scene`→`Mundo.scene`, `C.campoY`→`Mundo.campo`, `C.alto`→`Mundo.alto`, `C.agua`→`Mundo.agua`, `choca`→`Mundo.choca`, `C.cols`→`Mundo.cols`, `C.uT/uSol/uContra` iguales.

| Archivo | Lo que resuelve | Qué necesita |
|---|---|---|
| `andar.js` | Versión completa del movimiento: vida, aguante, frío, subirse a muebles, salir de una piscina | `C.caminos.yAgua`, `C.vaso`, `son`. La plantilla ya trae lo principal |
| `campo.js` | Campo abierto con río, puente con pretil, tapias en diagonal, límites según la historia | Terreno con coordenadas a lo largo del río (`U`, `W`, `RIO`) |
| `luz.js` | Niebla con haces de sol y linterna, oclusión, reflejos en el suelo, desenfoque, grano, suavizado. Sustituye a `ren.render` | `C.hora`, mapa de sombras. La función `fuera()` lleva escritas las medidas de una casa: cámbialas |
| `sonido.js` | Sonido con sitio (HRTF), eco, otra planta apagada, lluvia, fuego, animales, brazadas, susurros | Lista `ARCHIVOS`: deja solo los que tengas en `son/` (aquí hay una selección) |
| `espejo.js` | Espejos: uno por fotograma, a baja resolución, con el protagonista en la capa 1 | Lista `C.espejos` |
| `fisica.js` | Coger, soltar, lanzar, empujar y romper objetos | `C.cols`, `C.alto`, `C.h` |
| `fauna.js` + `fauna/*.json` | Cabra, ciervo, gallina, gato, jabalí, mastín, oveja y vaca con esqueleto, pelo por capas y costumbres. `Fauna.crea` y `Fauna.puebla` | `C.fabrica`, `C.agua`, `C.dentro`, `C.enFinca`, `C.tronco` |
| `gente.js` | Personas con esqueleto: ropa, pelo, barba, piel, tela que se mueve | **No trae los cuerpos.** Exporta uno de MakeHuman (CC0) y pásalo al mismo formato: listas de vértices, triángulos, huesos y pesos como en los json de `fauna/` |
| `cuerpo.js` | Coloca el cuerpo del protagonista bajo la cámara: pies, manos, comer, conducir | Un cuerpo hecho con `gente.js` |
| `hierba.js` | Hierba por cuadros que se reciclan, varias densidades | Lo mismo que la de la plantilla, más fina |
| `coche.js` | Interior de coche: cuadro con agujas, volante, asientos, puertas, pedales | `C.coche.g` (la carrocería), `C.h` |
| `viajes.js` | Conducir (motor, freno, marcha, choques) y remar en barca | `coche.js`, sendas `C.sendas` |
| `buceo.js` | Bucear: luz verde, burbujas, bancos de peces, restos y cofre en el fondo | Río de `campo.js` |
| `miedo.js` | Apariciones de reojo, cosas que se mueven solas, comprobar si te están viendo | Un personaje que mover, `rayo()` para saber si algo tapa |

Texturas (`piezas/tex`: `_c` color, `_n` relieve y rugosidad) y sonidos: copia al juego solo lo que uses. `fotos.js` ya conoce todos esos nombres de textura.

Formato de un cuerpo (`fauna/oveja.json`): `huesos` y `nom` (esqueleto), `p` posiciones, `n` normales, `j` huesos por vértice, `w` pesos, `c` color o pelo, `f` largo de pelo, `i` triángulos, todo en texto base64. El desempaquetado está al principio de `fauna.js`.
