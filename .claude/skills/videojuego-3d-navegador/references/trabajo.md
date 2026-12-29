# Forma de trabajar

## Tandas
- Agrupa lo que pidan en tandas que se puedan enseñar. Cada una acaba probada y subida; no dejes el juego roto entre medias.
- Apunta **todos** los puntos de cada mensaje, también los dictados a trozos. Al cerrar, repásalos uno a uno. Si un mensaje llega cortado, resuelve lo que se entiende y dilo.
- Las capturas con fallos valen oro: localiza el sitio exacto, reprodúcelo con `foto.js`, arregla la causa y vuelve a hacer la misma foto. Luego busca el mismo fallo en el resto del mapa: casi nunca está en un solo sitio.
- Al añadir algo, revisa lo que toca: lo nuevo es lo que más rompe. Pide "arreglos de lo nuevo" a tu propia tanda antes de que te los pidan.
- No cambies sin permiso decisiones ya tomadas (distribución de una casa, tono, final).

## Hablar con la persona
Suele saber de cine, música o su pueblo, no de código. Cuenta lo que verá y hará en el juego, no nombres de archivos. Di qué has comprobado y qué no. Preguntas, pocas: solo lo que cambia el juego.

## Lugares y personas reales
- Para una casa: pide un plano dibujado a mano con medidas aproximadas y fotos de cada pared; con eso salen las proporciones. Para un pueblo: capturas de mapa y de calle. No pongas direcciones exactas, matrículas ni nombres de vecinos.
- Personajes inventados. No calques la cara ni la voz de una persona real sin que lo haya autorizado.
- Hechos delicados: ficción clara, sin nombres reales para los culpables, y la violencia contra niños fuera de plano.

## Código
- Archivos sueltos sin compilar: se abren, se cambian y se suben tal cual. Uno por tema; el orden en `index.html` importa.
- Partida guardada: no renombres lo que ya se guarda. Lee siempre con valores por defecto, para que las partidas viejas sigan entrando.
- `node --check` a cada .js antes de probar. Git desde el primer día.
- Haz las pruebas cortas (menos de un minuto) y en paralelo de dos en dos: el navegador sin tarjeta gráfica es lento.

## Subirlo
Es una carpeta estática: sirve cualquier alojamiento de páginas (GitHub Pages, Netlify, itch.io con un .zip, o un artifact si hay herramienta). Hace falta http: abrir el index.html con doble clic no carga texturas ni sonidos. Para probar en casa: `python3 -m http.server` dentro de la carpeta. Vigila el peso: menos de 20–30 MB. Sube solo lo cambiado y comprueba que no haya archivos que den 404.

## Licencias
- Texturas: Poly Haven y ambientCG (CC0). Ramas de árboles: EZ-Tree (MIT: conserva su aviso, está en `tex/LEEME.txt`). Sonidos: CC0. Animales de `piezas/fauna`: hechos para el juego original de quien comparte esta skill. Copia los LEEME junto a los archivos.
- Si añades recursos, apunta origen y licencia en su LEEME. Personas: MakeHuman exporta cuerpos CC0. Sonidos nuevos: Kenney, OpenGameArt y Freesound, filtrando por CC0.
