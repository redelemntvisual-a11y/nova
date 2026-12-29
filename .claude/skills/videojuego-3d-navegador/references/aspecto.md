# Que se vea bien y vaya fluido

## Orden de lo que más se nota
1. **Luz**: una principal con dirección clara, cielo distinto al suelo (hemisférica), niebla del color del horizonte, tono ACES. Atardecer y amanecer con sol bajo (6–8°) lucen más que el mediodía. De noche, casi todo oscuro y pocas luces cálidas.
2. **Texturas reales** en metros: madera con la veta a lo largo, relieve y rugosidad, no solo color. Ampliar la tabla `USO` de `fotos.js`: `nombre: ['foto', metros, relieve, {opciones}]`.
3. **Suelo vivo**: hierba solo alrededor de quien mira, matas variadas, tierra en el camino, piedras, hojas. Más alta y tupida lejos de lo pisado.
4. **Desorden creíble**: objetos girados unos grados, desgaste, cosas de alguien que vive ahí. Nada perfectamente alineado.
5. **Efectos de cámara**: niebla con haces, oclusión, grano leve (`piezas/js/luz.js`). Al final, no al principio.

Coherencia antes que cantidad: puertas de 2,05 m, mesas de .75, peldaños de .17, barandillas de 1. Cada camino lleva a algún sitio.

## Cuerpo en primera persona
- Al mirar abajo se tienen que ver piernas y pies. El cuerpo va unos 15 cm detrás de la cámara y sin cabeza en la vista propia (sí en espejos y sombra).
- Manos: relajadas, dedos algo curvados, palmas hacia el muslo; suben solo para hacer algo. Lo que se coge cuelga del hueso de la mano, no de la cámara.
- El pie apoya cuando suena el paso: misma fase para animación, balanceo y sonido.
- Míralas en foto desde la cámara y desde fuera. Es donde más fallos se cuelan.

## Fluidez
- Presupuesto orientativo: móvil 250–500 mil triángulos y menos de 100 llamadas; ordenador 1,5–2 millones y 200.
- Junta piezas quietas del mismo material en una malla; repite con `InstancedMesh`; parte los bosques en zonas para que no se dibujen las de detrás.
- Una sola luz con sombra. Las luces de punto cuestan en todos los materiales: máximo 4–6 y las lejanas a cero (cambiar cuántas hay recompila todo y da un tirón).
- Tres niveles: altos, medios (móvil), sencillos. Por defecto según `pointer:coarse`. La resolución se baja sola si va lento.
- Interiores en sitio aparte y montados la primera vez que se entra.
- Compila los shaders durante la carga, no al girar una esquina (`ren.compile`).
- Comprueba triángulos y llamadas: los escribe `foto.js`.
