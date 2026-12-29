# Fallos reales, causa y arreglo

## Moverse
| Se ve | Causa | Arreglo |
|---|---|---|
| Se queda pillado en un camino | Bordillos o escalones más altos que el paso; barreras invisibles junto a la senda | Paso de unos .45 m dentro y .7 fuera; en el campo solo paran troncos, paredes y cortados. Pasar `paseante.js` |
| Se clava en esquinas y troncos | Choca y se para | Probar abanicos de ángulos hacia los lados (`AB` en jugador.js) recordando el lado |
| Aparece dentro de un mueble o pared | Guardado, viaje o puerta que se cierra | `libera()`: busca el hueco más cercano |
| No se sube a una torre | Escalera que no toca el suelo o barandilla que tapa el paso | Medir el terreno bajo el primer peldaño; subirla andando en la prueba, no con un salto de posición |
| Solo se entra al agua por un punto | Zona prohibida en la orilla | Agua = profundidad en cada punto: se vadea, luego se nada, se sale por cualquier orilla. Probar decenas de puntos de cada orilla |
| Flota o se hunde al andar | La altura se calcula con la fórmula y no con los triángulos dibujados | Interpolar la misma malla (`Mundo.campo`) |
| Un piso atrapa al de otra planta | La altura ignora en qué piso estás | `alto(x,z,y)` siempre con la y actual |
| Una puerta sube y baja sola | Se acepta otra pulsación en marcha | Ignorar mientras se mueve; animar por su riel, no con dos giros |

## Dibujo
| Se ve | Causa | Arreglo |
|---|---|---|
| El cuerpo o algo desaparece solo en gráficos bajos | Error de shader: Lambert no tiene las mismas variables que Standard (`vViewPosition`, `vMapUv`) | Probar los **tres** niveles y mirar la consola. Declarar una `varying` propia |
| Media hierba o media copa negra | A dos caras, three voltea la normal | `normal = normalize(vNormal)` |
| Agua negra | Falta el reflejo del cielo | Sumar color del cielo según el ángulo (Fresnel) |
| Suelo a cuadros de lejos | La textura se repite | Fundir a su color medio con la distancia, y mezclar otra escala |
| Bordes que hormiguean en las sombras | La luz sigue al jugador de forma continua | Moverla a saltos de un píxel de su mapa |
| Caras que parpadean | Dos superficies en el mismo plano | Separarlas 5 mm o quitar la de debajo |
| Hojas negras en el cielo, cuadros alrededor de las ramas | Alfa mezclado con negro, o ramas del menú que siguen visibles | `premultiplyAlpha: 'none'`, `alphaTest`; esconder el decorado del menú al jugar |
| Brillos raros en muebles y botellas | Reflejo del entorno demasiado alto | Bajar `envMapIntensity` por material |
| Neblina de color bajo el agua | La luz de la hora sigue activa sumergido | Apagar haces y niebla de fuera al meter la cabeza |
| Caminos u objetos que flotan | Colocados con altura fija | Todo se apoya con `campo(x,z)`; en cuesta, tomar el punto más bajo de su base |
| Terreno que corta un camino en la cumbre | Malla demasiado gruesa | Moldear el terreno a la senda; más triángulos cerca |
| Animales dentro del agua o de casas | Rumbo al azar | Mirar agua, edificios y pendiente antes de cada paso |
| Piedra lanzada que se queda en el aire | La física se duerme por velocidad en el punto más alto | Dormir solo si además está apoyada |

## Lo demás
- Botones táctiles encimados: comprobar rectángulos en vertical y apaisado, y con el teclado de móvil fuera. Respetar 44 px.
- iPhone: el sonido solo arranca con un toque; `resume()` en cada entrada. No hay bloqueo de ratón ni pantalla completa para todo.
- Cambiar una semilla de azar compartida mueve todos los árboles: cada decorado con la suya.
- Historia bloqueada: `partida.js` tiene que llegar al FIN con todas las respuestas posibles, no solo con la primera.
- Texto nuevo sin traducir: `textos.py`.
- Nombres de variables sueltas que ya existían en `juego.js`: `node --check` lo caza.
