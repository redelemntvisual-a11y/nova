# Historia, tono y miedo

## Antes de programar
Una página: quién eres, qué quieres, qué ocultas, qué descubres, qué cambia al final. Luego la lista de escenas con **lugar, qué hace el jugador, qué sabe al salir**. Si una escena solo se mira, busca algo que hacer. Pule el guion con la persona antes de montar decorados caros.

- Lo que se juega manda sobre lo que se cuenta: una carta corta, una taza de más o barro junto al sofá valen por un monólogo.
- Frases cortas, de hablar. Nada de explicar lo que se está viendo.
- Las decisiones se notan: cambian una frase, un objeto o el final. Dos o tres finales bien distintos mejor que diez parecidos.
- Un sitio pequeño y denso gana a un mapa grande vacío.
- Mensajes de objetivo: aparecen unos segundos y se van; se repiten si pasa un rato.

## Montarla
Una variable de etapa en la partida guardada (`sav.et`) y cada `cosa` con su condición. Las escenas son funciones `async` con `await dice()`, `await espera()`. Al entrar con Continuar, coloca el mundo según la etapa: puertas, objetos cogidos, hora.

## Terror
- El sonido hace la mitad: silencio, un crujido en otra planta, y muy de vez en cuando el golpe. Pasos del otro oídos a través de la pared (paso bajo y más eco si es otra planta).
- Mejor verlo de reojo que de frente. Aparece donde ya has mirado, quieto, y no está al volver.
- Oscuro pero legible: siempre una ventana, un relámpago o una linterna que diga por dónde se va.
- Alterna: tensión, alivio, tensión. Tres sustos fuertes por hora sobran.
- Perseguidor: patrulla, oye (correr y puertas suenan), busca en el último sitio donde te vio y se cansa. Más rápido que tú andando, más lento corriendo al principio. Escondites que se puedan mirar por la rendija. Camino con búsqueda en rejilla, porque en línea recta se queda en las puertas.
- Que te coja es una escena, no solo un fundido; y se vuelve a un punto cercano.

## Modo exploración
Muy agradecido: el mismo mundo sin sustos, elegir la hora, cosas que hacer (coche, barca, bañarse, mirador, vecinos que hablan, secretos). Se abre desde el menú y no toca la partida de la historia.
