---
name: videojuego-3d-navegador
description: Crea y mejora videojuegos 3D que se juegan en el navegador y en el móvil (Three.js, sin compilar), en primera o tercera persona - aventuras narrativas tipo Firewatch, terror, exploración, mundo abierto pequeño, conducir, nadar. Trae una plantilla que ya funciona (andar, saltar, nadar, bosque, lago, cabaña, horas del día, diálogos, menú, táctil, guardado, idiomas), piezas de código avanzadas, texturas y sonidos libres, y pruebas automáticas que recorren el mapa. Úsala siempre que alguien pida un videojuego, un mapa por el que andar, un paseo en 3D, convertir un corto, guion, casa o lugar en juego, o arreglar fallos de un juego así (se queda pillado, objetos que flotan, manos o pies raros, va lento, se ve pobre), aunque no diga "3D" ni "Three.js". También ayuda con el guion, el menú, los idiomas y el sonido de juegos 2D, pero su motor es 3D.
---

# Videojuego 3D para el navegador

Todo esto sale de haber hecho un juego real de terror narrativo de principio a fin, con decenas de rondas de correcciones de su autor. La plantilla ahorra las primeras semanas; las notas ahorran repetir los errores.

## Cómo empezar

1. **Habla del juego antes de programar.** Qué se siente al jugar, quién eres, qué quieres, qué te lo impide, cómo acaba. Si hay historia, guion corto primero: `references/historia.md`. Si la persona ya lo tiene claro y pide empezar, empieza.
2. **Copia la plantilla** `assets/plantilla/` a la carpeta del juego. Cambia `CLAVE` (index.html) y el título. Funciona tal cual, sin compilar.
3. **Comprueba que arranca** con los scripts de abajo antes de tocar nada.
4. **Cambia el mundo** (`mundo.js`) y borra la historia de ejemplo de `juego.js`.
5. **Trabaja por tandas**: un grupo de mejoras, pruebas, subir, enseñar, escuchar. Ver `references/trabajo.md`.

La plantilla es un punto de partida, no el aspecto final: cabaña, lago y pinos son un ejemplo. Un juego en una estación espacial o en una ciudad no debe parecerse a ella.

## Qué hay en la plantilla

| Archivo | Qué hace |
|---|---|
| `mundo.js` | Terreno, agua, árboles, hierba, cabaña, cielo, horas. Expone `Mundo.alto(x,z,y)`, `Mundo.agua(x,z)`, `Mundo.choca(x,z,y)` |
| `jugador.js` | Andar con peso, rodear esquinas, saltar, caer, nadar, aguante, despegarse si se atasca |
| `juego.js` | Teclado, ratón, táctil, `cosa()`, `dice()`, `aviso()`, `pregunta()`, `lee()`, menú, guardado, bucle |
| `fotos.js` | Viste materiales con texturas reales según el nombre (`Fotos.viste('nogal', mat)`) y decide el nivel gráfico |
| `flora.js` | Árboles con ramas (olivo, encina, pino, ciprés, matas), hierba y flores |
| `sonido.js` | Efectos, ambientes en bucle, límite de volumen |
| `idiomas.js` | El español es la clave; cada idioma es `idiomas/xx.json` |

Coordenadas en metros: x derecha, y arriba, z hacia el sur; se mira hacia (−sin yaw, −cos yaw).

Añadir algo que se usa:

```js
cosa(new THREE.Vector3(4, 1, -6), 'Coger la llave', async () => { sav.el.llave = 1; guarda(); await dice('Tú', 'Pesa más de lo que parece.'); }, () => !sav.el.llave);
```

`dice`, `aviso` y `espera` van con el reloj del juego: la pausa los detiene. No uses `setTimeout` para la historia.

## Pruebas

Necesitan Node y Playwright con Chromium. Con `?prueba` en la dirección el reloj no corre solo y `window.juego` deja mover el juego a mano, así una partida entera se comprueba en segundos.

```bash
node scripts/foto.js JUEGO salida.jpg --nivel alta --hora tarde "J.x=3;J.z=-20;J.y=M.alto(3,-20);J.yaw=1.2"
node scripts/foto.js JUEGO movil.jpg --movil "iPhone 13 landscape" --nivel movil
node scripts/paseante.js JUEGO 40      # anda al azar por el mapa y dice dónde se queda pillado
node scripts/partida.js JUEGO [movil]  # juega la historia: reescribe PASOS con la tuya
python3 scripts/textos.py JUEGO        # frases sin traducir
```

Después de cada tanda: las cinco, y **mira las fotos de verdad** (abre las imágenes) en los tres niveles gráficos y a varias horas. Un número verde no dice que una mano esté del revés. Si no hay Playwright ni terminal, dilo y pide capturas a la persona.

Lo que estas pruebas no ven: el sonido, la fluidez en un móvil de verdad y si da miedo o aburre. Dilo así, no lo des por bueno.

## Cuándo leer lo demás

- `references/errores.md`: antes de dar por hecha una tanda y siempre que algo falle. Lista de fallos reales con causa y arreglo.
- `references/aspecto.md`: cuando pidan más realismo, mejor luz, hierba, agua, manos, animales, o que vaya más fluido.
- `references/historia.md`: guion, diálogos, terror, perseguidor, finales, modo exploración.
- `references/piezas.md`: coche, nadar y bucear, animales, personas con esqueleto, espejos, objetos con física, luz volumétrica, sustos. Explica qué necesita cada archivo de `assets/piezas/`.
- `references/trabajo.md`: tandas, cómo hablar con quien no programa, subirlo, licencias y límites.
