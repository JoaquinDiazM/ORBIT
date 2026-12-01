# Plan de la demo offline de ORBIT 1.4.0

## Punto de partida

El borrador exportado `orbit-editor-2026-12-01.json` contiene **ocho zonas, 23 nodos
académicos y 26 conexiones de prerrequisito**. Hay 20 lecciones, tres misiones y un personaje activo.
**Leyes de Newton** es la raíz (`new-node-0021`) y **ORBIT** es la bienvenida configurada
(`base-camp`). Los 23 cuerpos académicos todavía usan la plantilla provisional. En la
verificación de solo lectura, el documento pasó la validación y se materializó en memoria
como `primer-recorrido` con las ocho zonas y los 23 nodos alcanzables.

Conservar el grafo completo, los títulos, IDs, coordenadas, posiciones de nodos, apariencias,
Inicio e Inventario. La convergencia de Luz y Estrellas
da sentido a Cuerpo negro. Las tres trayectorias preparan **Orbitas II**, que exige compararlas
antes de elegir entre navegación espacial y relatividad. La conexión conceptual de Difracción
con Antenas puede aparecer como un recordatorio breve en la misión.

El público de la demo es una persona curiosa con física escolar básica. Puede aprender a partir
de dibujos, comparaciones y retroalimentación, con ecuaciones breves cuando ayuden a leer una
figura. En los primeros minutos, resolver un problema concreto cambia las rutas disponibles en
el mapa.

## Primera entrada y primeros minutos

**ORBIT (`base-camp`)** conserva su papel de bienvenida no evaluada.

1. Invitar a entender cómo se mueven los cuerpos, qué informa la
   luz de las estrellas y cómo usamos ambas ideas para observar y viajar.
2. Enseñar movimiento, interacción y cierre de panel. En Windows, `WASD` o flechas para
   moverse, `E` o espacio cerca de un nodo y `Esc` para cerrar. En Android, joystick para
   caminar, toque sobre un nodo cercano para abrirlo y botón de cierre en el panel.
   Explicar que completar actividades habilita rutas y que las fronteras transitables
   unen zonas abiertas.
3. Cerrar con **«Busca primero Leyes de Newton dentro de
   Campamento Base»**. La indicación termina en el nombre de la zona.

**Leyes de Newton** empieza con una predicción visual que se puede resolver a partir del
dibujo. La salida desbloquea Gravedad, Ondas y Equilibrio hidrostático. La meta es que una
persona nueva encuentre Newton y resuelva su primera predicción en cinco minutos, sin ayuda
oral. Llegar a Hohmann o Espacio-tiempo curvo requiere nueve nodos con la misión incluida.
Antenas requiere doce.

## Plan por nodo

Cada lección se escribe alrededor de un fenómeno, una figura con rótulos y una decisión de
salida con explicación. Las misiones combinan ideas de sus prerrequisitos en dos o tres
decisiones encadenadas. Los tiempos orientativos son 2–4 minutos por lección y 4–8 por misión.
Los nombres y requisitos de la tabla provienen del borrador.

| Zona | Nodo | Requiere | Fenómeno y figura | Decisión que cierra el nodo |
| --- | --- | --- | --- | --- |
| Campamento Base | Leyes de Newton (`new-node-0021`) | Raíz | Tres viñetas de un trineo muestran inercia, fuerza neta y fuerzas de interacción entre dos cuerpos. | Ante una fuerza neta nula, predecir cómo sigue un objeto que ya se mueve y distinguir el par que actúa sobre cuerpos diferentes. |
| Campamento Base | Gravedad (`new-node-0003`) | Leyes de Newton | Mismo cuerpo cerca y lejos de un planeta. Flechas radiales y tamaños de aceleración bajo la misma escala. | Asociar la atracción hacia el centro con el cambio de dirección y elegir en cuál posición es mayor la aceleración. |
| Campamento Base | Ondas (`new-node-0004`) | Leyes de Newton | Dos instantes de un pulso en una cuerda con un punto material marcado y una cresta identificada. | Distinguir el movimiento del punto del avance del pulso. |
| Campamento Base | Equilibrio hidrostático (`new-node-0005`) | Leyes de Newton | Columna de fluido en reposo y fuerzas sobre una lámina. Comparar presión por arriba y por abajo. | Elegir el diagrama de fuerzas que equilibra el peso de la lámina y justificar por qué aumenta la presión con profundidad. |
| Luz | Onda electromagnetica (`new-node-0007`) | Ondas | Frente de una onda plana en el vacío con campo eléctrico, magnético y dirección de propagación etiquetados. | Reconocer qué oscila y qué dirección corresponde a la propagación. |
| Luz | Espectro electromagnético (`new-node-0010`) | Onda electromagnetica | Una escala que ordena radio, infrarrojo, visible y bandas de alta frecuencia, con el visible ampliado. | Ordenar tres señales por longitud de onda o frecuencia y asignar una banda a un instrumento de ejemplo. |
| Luz | Difracción (`new-node-0011`) | Espectro electromagnético | Dos aperturas a la misma longitud de onda. Comparar el ancho angular del patrón central. | Predecir cuál apertura distingue dos fuentes puntuales cercanas en condiciones ideales. |
| Estrellas | Estrellas (`new-node-0006`) | Equilibrio hidrostático | Corte de una estrella parecida al Sol. Una capa muestra gravedad hacia dentro y fuerza neta de presión hacia fuera. | Distinguir qué mantiene una capa en equilibrio y señalar dónde se origina la energía que se estudiará en Fusión nuclear. |
| Estrellas | Fusión nuclear (`new-node-0009`) | Estrellas | Esquema del núcleo con el balance global simplificado de hidrógeno a helio, más energía. | Identificar dónde se libera esa energía y separar la producción en el núcleo de la luz que escapa de la superficie. |
| Estrellas | Temperatura estelar (`new-node-0008`) | Fusión nuclear | Corte con núcleo y fotosfera rotulados. Comparación visual de dos colores estelares con una escala esquemática. | Elegir qué temperatura se puede estimar a partir de la luz superficial y qué parte de la estrella describe. |
| Astrofisica | Cuerpo negro (`new-node-0012`) | Temperatura estelar + Espectro electromagnético | Curvas de radiancia espectral por longitud de onda sobre los mismos ejes, con picos marcados. | Deducir cuál modelo tiene mayor temperatura a partir del pico y justificar hacia qué lado se desplaza. |
| Astrofisica | Radiación térmica (`new-node-0013`) | Cuerpo negro | Dos superficies de igual temperatura y área con distinta emisividad y un detector en la misma banda. | Explicar por qué pueden emitir señales diferentes aunque su temperatura sea la misma. |
| Astrofisica | Espectroscopía (`new-node-0026`) | Cuerpo negro | Continuo y patrones etiquetados de emisión y absorción. Separar la forma global de la ubicación de las líneas. | Usar un patrón de líneas para identificar una especie entre opciones y explicar qué información aporta el continuo. |
| Instrumentación | Antenas (`new-node-0022`) | Radiación térmica + Espectroscopía | **Misión.** Dos registros simulados del mismo campo muestran un continuo y una línea de hidrógeno neutro cerca de 21 cm. Diagramas simples de receptor y haz. | Elegir un radiotelescopio con receptor y modo espectral adecuados, y explicar qué diferencia la línea del fondo continuo. |
| Orbitas | Orbitas I (`new-node-0014`) | Gravedad | Tres lanzamientos tangenciales desde la misma distancia al centro. Flechas de velocidad y gravedad y tres trayectorias de referencia. | Reconocer una órbita como caída libre con movimiento tangencial y anticipar qué cambia al variar la rapidez inicial. |
| Orbitas | Órbitas elípticas (`new-node-0015`) | Orbitas I | Elipse con el cuerpo central en un foco y dos flechas de velocidad en los extremos cercano y lejano. | Identificar por dónde se mueve más rápido el mismo objeto y reconocer esa trayectoria como ligada. |
| Orbitas | Trayectorias parabólicas (`new-node-0016`) | Orbitas I | Tres condiciones desde el mismo punto, con el caso límite resaltado. Modelo ideal de dos cuerpos. | Identificar la parábola como el caso límite de escape y distinguir la rapidez de partida de la rapidez que tiende a cero muy lejos. |
| Orbitas | Trayectorias hiperbólicas (`new-node-0017`) | Orbitas I | Una pasada con flechas de entrada y salida relativas al cuerpo central. Sobreponer las direcciones lejos del encuentro. | Reconocer escape con rapidez residual y que una pasada ideal puede desviar la dirección sin perder la rapidez asintótica en este marco. |
| Orbitas | Orbitas II (`new-node-0018`) | Órbitas elípticas + Trayectorias parabólicas + Trayectorias hiperbólicas | Comparación con un foco, escala y punto de partida comunes. Tres tarjetas muestran resultado y supuesto del modelo. | Elegir una trayectoria para quedar ligado, escapar justo en el umbral o efectuar una pasada con rapidez de salida. |
| Relatividad | Límites de la mecánica newtoniana (`new-node-0019`) | Orbitas II | Comparación de una órbita aproximada con un esquema exagerado del desplazamiento del perihelio. Mercurio como caso de observación y modelo. | Decidir cuándo basta el cálculo newtoniano y cuándo el efecto observable exige un refinamiento relativista. |
| Relatividad | Espacio-tiempo curvo (`new-node-0024`) | Límites de la mecánica newtoniana | **Misión.** Observador, galaxia de primer plano y fuente de fondo. Comparar trayectos de luz y una vista esquemática de arcos. | Identificar qué objeto desvía la luz y distinguir la posición aparente de la fuente de su ubicación en el esquema. |
| Viajes espaciales | Propulsión (`new-node-0020`) | Orbitas II | Sonda y masa expulsada en vacío, con flechas de momento. Una viñeta muestra un impulso tangencial sobre una órbita. | Elegir el sentido de expulsión para producir el cambio de velocidad que pide la maniobra. |
| Viajes espaciales | Transferencia de Hohmann (`new-node-0023`) | Propulsión | **Misión.** Dos órbitas circulares coplanares alrededor del mismo cuerpo, media elipse tangente y dos puntos de maniobra. | Seleccionar los lugares y sentidos de los impulsos para subir a la órbita exterior, y explicar por qué llegar a su radio todavía exige circularizar. |

Fuentes de trabajo para movimiento y modelos centrales. Usar esquemas originales y presentar los
supuestos de cada escena. [Leyes de Newton, NASA Glenn](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/newtons-laws-of-motion/) ·
[Gravitación, OpenStax §13.1](https://openstax.org/books/university-physics-volume-1/pages/13-1-newtons-law-of-universal-gravitation) ·
[Fluidos, OpenStax §14.1](https://openstax.org/books/university-physics-volume-1/pages/14-1-fluids-density-and-pressure) ·
[Ondas, OpenStax §16.1](https://openstax.org/books/university-physics-volume-1/pages/16-1-traveling-waves) ·
[Mecánica orbital, capítulo 7 de JPL](https://spsweb.fltops.jpl.nasa.gov/portaldataops/mpg/MPG_Docs/MPG%20Book/Release/Chapter7-OrbitalMechanics.pdf) ·
[Empuje de cohetes, NASA Glenn](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/rocket-thrust/)

Para luz, estrellas e instrumentación se distinguen temperatura, banda de observación y
composición. El ejercicio de 21 cm usa datos simulados, etiquetados como tales, y toma el caso de
observación de H I como referencia. El color nunca es la única pista. [El Sol, NASA Science](https://science.nasa.gov/sun/facts/) ·
[Espectro electromagnético, NASA Webb](https://science.nasa.gov/asset/webb/the-electromagnetic-spectrum/) ·
[Tipos de espectros, NASA Webb](https://science.nasa.gov/mission/webb/science-overview/science-explainers/spectroscopy-101-types-of-spectra-and-spectroscopy/) ·
[Instrumentos de Webb, NASA Science](https://science.nasa.gov/mission/webb/science-overview/science-explainers/webbs-scientific-instruments/) ·
[Mediciones de H I a 21 cm con el Green Bank Telescope, Boothroyd y colaboradores](https://arxiv.org/abs/1110.1765)

Para relatividad se diferencian el modelo y la observación. La misión usa una geometría idealizada
y rótulos para identificar las imágenes aparentes. [La órbita de Mercurio, Einstein Online](https://www.einstein-online.info/en/planetAstray/) ·
[Observación de lente gravitacional, NASA Hubble](https://science.nasa.gov/missions/hubble/hubble-images-galaxies-near-and-far/)

## Entrega visual y avance de la demo

- **1.4.0.** Los controles disponibles ya permiten predicciones con alternativas, revelaciones y
  secuencias guiadas. La fuente actual ofrece figuras específicas de campos y cargas, sin
  una figura genérica para órbitas, ondas o espectros. Incluir en este mismo update un tipo
  pequeño de **figura estática local registrada**, seleccionable en Squid, con descripción
  accesible y pie. El preview y ORBIT deben usar el mismo renderer. Las figuras se empaquetan
  para funcionar offline. Radios, perfiles de onda y curvas comparten escalas cuando se
  comparan. Cada figura se declara por ID y usa recursos empaquetados.
- Reutilizar viñetas de fuerzas para Base y Propulsión, curvas comunes para las cónicas y
  ejes y bandas comunes para Luz y Astrofísica. El primer ensayo cubre
  bienvenida, Newton, Gravedad y Orbitas I. Debe comprobarse la figura completa y el feedback
  también en Android horizontal antes de multiplicar el formato por todo el curso.
- **Progreso de la demo.** La plantilla llega a los 23 nodos con cero conceptos del catálogo
  anterior. Mostrar el avance de **nodos de la Red completados de 23** en ORBIT Offline.
  Evitar que la demo muestre tarjetas de Electromagnetismo cuya condición depende de lugares
  retirados. Conservar el indicador y el catálogo del curso de Electromagnetismo.
- **Versiones siguientes.** El primer candidato para el motor visual permite variar una rapidez inicial
  con pasos por teclado y botones táctiles y comparar trayectorias. Después, superponer curvas
  al variar temperatura o apertura. La primera edición usa las mismas preguntas y modelos
  con figuras estáticas, de forma que los controles se puedan añadir sin rehacer la Red.

## Orden de trabajo y verificación

1. Con el alcance autorizado, importar una copia del borrador en ORBIT Editor aislado.
   Preparar el formato visual acordado y escribir desde **Squid → Modificar → Editar
   contenido**. Compilar y recorrer cada etapa, respuesta y explicación en el preview
   compartido. Registrar ID, revisión base, figuras, fuentes y límites del modelo.
2. Completar el tramo de órbitas hasta las dos misiones orientales. Completar Luz y Estrellas,
   su convergencia en Astrofísica y la misión Antenas. El candidato de release contiene los
   23 nodos con contenido evaluable y el texto de bienvenida. Se conserva el alcance indicado
   para el resto de personajes, gadgets y transportes.
3. Exportar el borrador revisado y comparar los 23 IDs y las 26 aristas con el adjunto.
   Comparar también los ocho hexágonos, sus coordenadas y apariencias, los offsets,
   el Inventario y el personaje de Inicio. Probar la apertura por adyacencia desde un
   perfil vacío, con las tres misiones alcanzables y sin depender del modo Debug.
4. Hacer la validación y aplicación canónicas con JoaquinDiazM en Edge externo y un terminal
   visible de VS Code, en la copia de ensayo destinada a esta demo. Usar el origen fijo que
   exige el repositorio. Tras aprobar la exportación, incorporarla al empaquetado de
   **Primer recorrido** para Windows y Android. El destino es la demo instalada.
5. Ejecutar `npm run check` y probar ambas aplicaciones sin red, desde el lanzador hasta
   la bienvenida, el primer desbloqueo y las tres misiones. Revisar guardado por perfil
   y restablecimiento de la demo. Ensayar la actualización desde la demo previa con avance y
   un borrador de Docente guardados. El recorrido nuevo abre en Inicio con su bienvenida y
   avance propios. Al volver, recuerda la bienvenida. Verificar por separado que sigan
   disponibles los cursos guardados del servidor. En revisión humana, observar si alguien
   nuevo puede explicar una idea física y elegir su siguiente ruta después de Newton.

La [guía de autoría](CONTENT_AUTHORING.md), la [guía de fuente y preview](CONTENT_SOURCE_GUIDE.md)
y la [guía del Editor](EDITOR_GUIDE.md) definen el procedimiento y los entornos de revisión.
