# Registro vivo de actualizaciones de ORBIT

Este archivo es la cola operativa canónica de ORBIT. El agente la mantiene a partir de las
decisiones explícitas de JoaquinDiazM en el chat de Codex. El campo `Estado` registra qué
acción está habilitada. `CHANGELOG.md` resume lo publicado y `docs/ROADMAP.md` describe la
dirección estratégica.

## Uso rápido para JoaquinDiazM

1. Cuenta tu idea en el chat. El agente registra la propuesta, asigna un ID, propone versión y
   criterios verificables, y plantea las preguntas necesarias para definir el alcance.
2. Responde en el chat y autoriza explícitamente el punto cuando esté listo. También puedes
   declarar la versión, asignar un punto a una cohorte, posponerlo o descartarlo desde el chat.
3. Cuando el punto llegue a `en-revision`, el agente te guía en el chat con pasos y resultados
   esperados. Comunica allí el resultado y si apruebas el punto o pides correcciones. El agente
   registra qué se comprobó y qué quedó pendiente.
4. Cierra la cohorte en el chat cuando hayas fijado su lista de puntos. El agente publica una
   sola vez cuando la cohorte está cerrada y todos sus puntos están `aprobado`, conforme al
   procedimiento de publicación de este archivo.

Solo JoaquinDiazM puede autorizar, aprobar, posponer, descartar, cerrar o reabrir. La decisión
debe identificar el punto o la versión de forma inequívoca en su contexto. Al aprobar una
versión, basta con que su alcance aprobado esté claro. El agente registra la decisión y evita
pedirla otra vez. Los elogios y el silencio no constituyen aprobación.

Cada respuesta de entrega o seguimiento en el chat termina con una **lista de decisiones**.
Indica qué debe decidir JoaquinDiazM en el paso actual, con opciones concretas cuando proceda,
y señala si en ese momento no hay decisiones pendientes. Incluye versión, asignación de punto,
detalles de alcance, autorización, aprobación o cierre solo cuando corresponda. Se puede
seguir el ciclo completo desde el chat sin tener que abrir ni editar esta cola.
Enumera en cada checklist los updates pendientes de autorización, incluso si JoaquinDiazM
optó por esperar en el ciclo anterior. Identifica los puntos que requieren definir el
alcance antes de autorizar.
Incluye siempre la casilla **Nuevos updates** y déjala abierta para recibir ideas. Si una
propuesta llega sin versión, regístrala con `auto` y pregunta en la checklist del siguiente
ciclo a qué cohorte debe pertenecer.
Mientras haya una cohorte abierta, incluye en la checklist la decisión de cerrarla.
Cuando una revisión humana requiera iniciar un servicio, entrega en el chat los comandos
para su shell y entorno. Indica el directorio, el enlace esperado y cómo detener el servicio.
En cada entrega de una versión publicada indica si esa cohorte requiere cambiar el paquete
y relanzar el servidor docente, y si requiere reinstalar el cliente de Windows desde Releases.

## Estados permitidos

| Estado | Responsable | Significado y acción permitida |
|---|---|---|
| `propuesto` | Usuario o agente | Idea registrada. Puede refinarse, pero no se implementa. |
| `faltan-detalles` | Agente | Hay una decisión bloqueante. El agente escribe solo las preguntas mínimas y una recomendación comprensible. No modifica el producto. |
| `autorizado` | Solo usuario | Permite la revisión técnica previa y, si el alcance es sólido, la implementación. Si sigue ambiguo, vuelve a `faltan-detalles` sin tocar código. |
| `en-implementacion` | Agente | Hay trabajo local en curso dentro de la cohorte inmediata. Puede haber varios IDs de esa misma cohorte si sus alcances son independientes. |
| `en-revision` | Agente | Implementación y pruebas automáticas terminadas, con preflight prístino registrado. Espera la revisión humana aplicable y aprobación del usuario; puede quedar en un commit local de control, pero todavía no se versiona, no se incluye en el changelog ni se sube. |
| `aprobado` | Solo usuario | El resultado fue aceptado y su alcance queda congelado. Espera a los demás IDs de su cohorte; no autoriza un push parcial. |
| `publicando` | Agente | La cohorte completa está aprobada y su commit de release está preparado o en tránsito al remoto. Incluye una versión resuelta y se recupera antes que cualquier otro trabajo. |
| `bloqueado` | Agente | Un impedimento técnico o externo verificable impide continuar. Debe registrar causa, responsable y condición para reanudar. |
| `publicado` | Agente | El cambio aprobado quedó versionado, incluido en el changelog, confirmado, subido y verificado en el remoto. Es terminal; cualquier ampliación usa otro ID. |
| `pospuesto` | Solo usuario | No se trabaja hasta una nueva decisión. |
| `descartado` | Solo usuario | No se implementa: el agente archiva de inmediato la ficha completa en `docs/UPDATES_HISTORY.md` y la retira de esta cola, sin versión ni changelog. |

Flujo normal:

```text
propuesto → autorizado → en-implementacion → en-revision → aprobado
cohorte completa aprobada y cerrada → publicando → publicado y archivado
propuesto → faltan-detalles → autorizado
autorizado → faltan-detalles  (si el preflight descubre una decisión material)
en-revision → autorizado      (si el usuario solicita correcciones)
```

Un punto `en-revision` con correcciones solicitadas vuelve a `autorizado`. Un punto
`aprobado` que falla al revalidarse vuelve a `en-revision` o `bloqueado`; nunca se publica
un resultado distinto del que el usuario aprobó. Si corregirlo cambia el alcance acordado,
vuelve a `faltan-detalles` o `autorizado` para una nueva decisión. `pospuesto` solo se reactiva
por instrucción explícita del usuario. Un punto `descartado` sale de la cola; para reactivarlo,
el usuario debe pedir expresamente que su ficha vuelva desde el historial con un estado activo.

Las fichas de **Actualizaciones activas** se presentan por `Versión objetivo`: las versiones
semánticas explícitas van en orden ascendente, `auto` queda al final y los empates se resuelven
por ID ascendente. El estado —incluido `pospuesto`— no crea grupos ni altera ese orden.

## Orden obligatorio para el agente al ser activado

1. Leer este archivo completo, ejecutar `git fetch origin` y comparar HEAD con `origin/main`.
   Auditar `git log origin/main..HEAD` y `git diff origin/main...HEAD`: todo commit local que
   viajaría en el próximo push debe pertenecer a la cohorte inmediata. Si aparece uno ajeno o
   dudoso, bloquear la publicación y pedir dirección. Si el checkout tiene por delante un commit
   documental que archivó una cohorte ya verificada —local sin cohorte, remoto con sus IDs
   `publicando`—, subir y verificar exactamente ese cierre antes de cualquier otra acción.
   En esa misma lectura, archivar primero toda ficha cuyo estado sea `descartado`: moverla completa
   a la sección correspondiente de `docs/UPDATES_HISTORY.md`, añadir la fecha de descarte y
   retirarla de esta cola. Después de clasificar la bandeja, asignar o cambiar una versión, o
   archivar fichas, normalizar el orden de todas las actualizaciones activas según la regla
   anterior. Este trámite no modifica versión ni changelog y no autoriza código.
2. Recuperar primero una cohorte `publicando`, esté confirmada o todavía preparada en el índice
   o working tree. Si no existe aún el commit de release, comprobar que versión, changelog,
   estados y rutas sucias corresponden exactamente al lote y completar una sola vez esa misma
   preparación; ante mezcla o duda, pasar a `bloqueado`. Si el commit existe pero todavía no
   llegó al remoto, reintentar el mismo release sin cambiar versión ni duplicar changelog. Una
   cohorte aún `aprobado` con versión o changelog ya editados se trata también como preparación
   interrumpida, no como un release nuevo. Tras verificar el release, leer desde ese commit la
   lista original de cohorte —por ejemplo con `git show <hash>:ORBIT_UPDATES.md`— y exigir que el
   manifiesto histórico y las fichas coincidan exactamente antes de vaciar la cohorte. Crear un
   commit documental breve de cierre, subirlo y verificarlo.
3. Si la cohorte inmediata está cerrada y **todos** sus IDs están `aprobado`, revalidar el lote,
   confirmar primero en un commit local el árbol exacto con esos estados `aprobado`, resolver una
   sola versión, actualizar `CHANGELOG.md` y los archivos de versión, inspeccionar cada hunk y
   cambiar todos esos IDs a `publicando` dentro de un único commit de release. Hacer el push del
   release —que incluirá solo los commits locales ya auditados— y verificar el remoto antes del
   cierre documental del paso 2. Si falta una aprobación, no publicar parcialmente.
4. Recuperar cualquier ID `en-implementacion` de la cohorte inmediata. Distintos IDs de esa
   misma versión pueden avanzar en paralelo cuando sus rutas no se solapan; no se mezcla trabajo
   de otra versión.
5. Examinar los `autorizado` incluidos en la cohorte inmediata. Antes de editar, convertir cada
   intención en criterios verificables, declarar fuera de alcance y revisar invariantes. Si falta
   una decisión material, cambiarla a `faltan-detalles` y preguntar; si no, marcarla
   `en-implementacion` y proceder.
6. Al completar un ID, registrar por separado pruebas automáticas, preflight del entorno e
   instrucciones o evidencia de revisión manual humana. Cambiar el punto a `en-revision`, guiar
   la prueba por chat y crear de preferencia un commit local coherente. No hacer push, no
   modificar versión ni changelog.
7. Mientras exista una cohorte inmediata sin publicar, no implementar IDs destinados a una
   versión posterior. Sí se pueden refinar sus especificaciones y preguntas, incluso moverlos a
   `faltan-detalles`, sin tocar el producto por ellos.
8. Informar preguntas pendientes. No tocar código por puntos `propuesto`, `en-revision` o
   `pospuesto`; un punto `descartado` únicamente se archiva como indica el paso 1.

ORBIT trabaja **una sola cohorte de versión a la vez**. La siguiente comienza después de
publicar, archivar y verificar la anterior, incluso si hay otros checkouts. Los puntos de una
misma cohorte pueden avanzar en paralelo si son independientes. Nunca se usa `git add -A`:
se preparan rutas explícitas y se inspecciona
cada hunk, porque una ruta también podría contener cambios ajenos.

## Separación de entornos y pruebas manuales

Las pruebas manuales que usan el navegador, los perfiles Estudiante/Docente/Debug, progreso,
`localStorage`, Web Locks, caché, el origen `127.0.0.1:4173`, `npm run dev`,
`npm run editor:author` o **Aplicar edición al curso** pertenecen a JoaquinDiazM o a otro
desarrollador del repositorio. Se realizan en **Microsoft Edge** externo contra un servicio
iniciado por esa persona desde un terminal visible de **Visual Studio Code** en la raíz
canónica. El agente entrega por chat los pasos con resultados esperados y registra la evidencia
que el desarrollador comunica por allí. Las comprobaciones humanas se dan por superadas cuando
el desarrollador comunica su resultado.

Los agentes pueden ejecutar suites, builds, sondeos HTTP y E2E sin navegador únicamente en
primer plano y con almacenamiento inyectado, procesos acotados o raíces temporales. No deben
usar el perfil real del desarrollador, mutar su `localStorage`, borrar cachés, dejar servidores
en segundo plano ni ocupar el puerto canónico para una revisión humana. Si una prueba automática
necesita un servicio, debe comprobar primero que el puerto requerido está libre, aislarlo,
registrar su PID, terminarlo dentro de la misma prueba y demostrar que liberó sus recursos. Un
agente tampoco adopta o detiene procesos ajenos ni cambia la configuración global de Git para
resolver diferencias de entorno o propietario.

Para la autoría de contenido exigida por UPD-025, se permite además operar la UI real de
Spider y su preview en una copia temporal y un navegador/perfil cuyo aislamiento esté
comprobado. Rigen la identificación de raíz/origen/PID/almacenamiento, el origen fijo, el
servicio en primer plano y la limpieza de recursos propios. Si no se demuestra ese aislamiento
o falta acceso a la UI, se deja la autoría/preview pendiente; editar JSON o ejecutar APIs y
pruebas headless no sustituye ese recorrido. Esta excepción no autoriza la revisión ni
aplicación canónicas, el perfil real o un puerto alternativo para eludir barreras. El
procedimiento completo vive en [AGENTS.md](AGENTS.md#autoría-de-contenido-por-agentes).

Por autorización explícita de JoaquinDiazM del 2026-08-31, un agente puede iniciar el servicio
canónico únicamente para leer datos o endpoints de diagnóstico, siempre que 4173 esté libre.
Debe ejecutarlo en primer plano, no usar Edge ni perfiles persistentes, no pulsar **Aplicar**,
cerrarlo dentro de la misma intervención y verificar después puerto, PID, lock y journals.
Este permiso no convierte una inspección del agente en revisión manual ni autoriza mantener
sesiones entre turnos.

Antes de solicitar una prueba manual, el agente debe entregar un estado prístino y comprobar:

- checkout y rutas staged/unstaged explícitas;
- puerto `127.0.0.1:4173` libre o asociado exactamente al proceso visible del desarrollador;
- identidad PID/lock coherente y ausencia de procesos iniciados por agentes;
- ausencia de journals, tombstones o locks residuales de autoría;
- revisión coincidente entre fuente, `dist` y `build-info.json` cuando corresponda;
- respuestas locales con `Cache-Control: no-store` y una única URL/origen canónicos.

Una excepción que requiera limpiar o reemplazar estado real del navegador se explica primero y
solo la ejecuta el desarrollador. Un conflicto creado por el entorno del agente nunca se corrige
alterando silenciosamente el borrador Docente validado.

Durante una validación y aplicación humana el checkout queda **congelado**: ningún agente modifica
fuente, build, cola operativa o Git hasta que el desarrollador comunique el resultado. Para
**Aplicar**, el helper no exige que `git status --porcelain` esté vacío: deja intactas las demás
rutas locales y conserva en `.orbit-editor-backups/` una copia verificable de la fuente que
reemplaza. La revisión/digest sí debe permanecer idéntica entre validar y aplicar. Si cambia, se
informa y se vuelve a preparar el handoff; nunca se sustituye el borrador validado por otra
edición.

## Versionado y publicación

`auto` es el valor predeterminado. Antes de implementar, el agente asigna el punto autorizado a
la cohorte inmediata compatible o propone una cohorte futura. Si el usuario fija una versión
explícita, se conserva. La escala es:

- `X` — hito clave o contrato deliberadamente incompatible;
- `Y` — capacidad o subsistema grande;
- `Z` — arreglo, documentación, pulido o cambio compatible leve.

La cohorte inmediata debe ser la siguiente versión coherente respecto de la publicada. Una
cohorte futura no se implementa mientras la inmediata siga abierta, en revisión, aprobada o en
publicación. El usuario puede añadir IDs mientras la cohorte esté `abierta`; solo él puede
declararla `cerrada`, y ese cierre congela la lista hasta una reapertura explícita.

Al publicar, el agente ejecuta `node scripts/set-release-version.mjs X.Y.Z` para sincronizar
`package.json`, `package-lock.json` y `src/config.js`. Luego añade
una sola sección de cohorte a `CHANGELOG.md`, ejecuta `npm run check`, crea el commit de release,
hace el push del release y comprueba que `origin/main` apunte al mismo commit. El release deja
todos los IDs de la cohorte `publicando`; así, una interrupción se recupera de forma idempotente.
El commit documental posterior añade un manifiesto con la lista exacta de IDs, mueve todas sus
fichas a `docs/UPDATES_HISTORY.md` con la misma versión, fecha y hash, las retira de este archivo,
hace el segundo push de cierre y vuelve a verificar el remoto. No hay pushes parciales de IDs.
Las pruebas exigen que la última cohorte histórica coincida con la versión del paquete una vez
terminado `publicando`. El changelog resume el producto publicado; el historial conserva la
conversación y evidencia de cada UPD.

## Forma mínima de una actualización

El agente mantiene la ficha completa. Una idea expresada en el chat basta para iniciar una
propuesta. El formato permite registrar después los criterios, las decisiones y la evidencia.

```markdown
### [ID asignado por el agente] — Título

- Estado: `propuesto`
- Tipo: `feature | bug | contenido | infraestructura | documentación | épica`
- Versión objetivo: `auto`

#### Solicitud original

Un párrafo libre.

#### Especificación elaborada por el agente

- Objetivo observable:
- Decisiones confirmadas:
- Criterios de aceptación:
- Fuera de alcance:
- Dependencias, invariantes o ADR:

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Base revisada:
- Rutas propias:
- Resultado: no iniciada.
- Pruebas automáticas: no aplican todavía.
- Preflight del entorno: pendiente.
- Revisión manual humana: pendiente — pasos para JoaquinDiazM:
- Observaciones del usuario: ninguna.
```

## Bandeja de entrada

<!--
El agente registra aquí las ideas del chat que aún estén por clasificar.
- Título:
  Descripción:
-->

Sin propuestas pendientes de clasificar.

## Cohorte inmediata

- Versión: `1.4.2`
- Estado de la cohorte: `cerrada`
- IDs: `UPD-078`, `UPD-079`
- Cierre confirmado por JoaquinDiazM: 2026-12-06.

## Actualizaciones activas

### UPD-078 — Añadir una constelación y una red curvada a Bowerbird

- Estado: `en-revision`
- Tipo: `feature`
- Versión objetivo: `1.4.2`

#### Solicitud original

Añadir dos motivos estáticos al catálogo de Bowerbird. Uno muestra una constelación
diferente de la existente y el otro una red espacial curvada, tomando como referencia
visual la imagen adjunta en el chat.

#### Especificación elaborada por el agente

- La nueva constelación tiene una disposición de estrellas y conexiones reconociblemente
  distinta de **Constelación estática**. El segundo motivo dibuja una cuadrícula geométrica
  curvada hacia una depresión visible, adaptada al hexágono y a su paleta.
- Los dos motivos se pueden seleccionar y previsualizar en Bowerbird. Al volver a abrir
  el mapa, los motivos se conservan y permanecen estáticos con cualquier ajuste de animación.
- La imagen se usa únicamente como referencia visual para el trazado propio.
- El catálogo visual amplía sus IDs de forma aditiva. El dibujo compartido entre Editor y
  ORBIT conserva la cartografía, la apertura territorial y el progreso.

#### Preguntas bloqueantes

- Ninguna para registrar la propuesta.

#### Implementación y revisión

- Base revisada: `439f53299a929ef5f29a08fddbc155dc33c6b47b`, igual a `origin/main` tras `git fetch origin`.
- Rutas propias: `src/core/area-appearance.js`, `src/core/area-appearance-canvas.js`, `docs/EDITOR_GUIDE.md` y sus pruebas de catálogo y dibujo.
- Resultado: **Cruz del Sur** y **Red espacial curvada** se ofrecen en Bowerbird. Ambas usan el dibujo compartido del Editor y ORBIT. El patrón de la cruz se basa en las estrellas descritas por el [Observatorio Europeo Austral](https://www.eso.org/public/blog/navigating-the-stars/).
- Pruebas automáticas: `npm run check`, 748 correctas, 5 omitidas y 0 fallidas. Se comprobó que ambos motivos tienen un trazado visible y fijo, con IDs aceptados por el catálogo.
- Preflight del entorno: fuente, `dist` y `build-info.json` concordantes. HTTP local `200` con `Cache-Control: no-store`. Puerto 4173 libre y sin helper, journal ni tombstone de autoría.
- Revisión manual humana: pendiente. Elegir los dos motivos en Bowerbird, comprobar sus siluetas, activar la casilla de animación y observar que los motivos siguen fijos. Recargar la página para comprobar que se conserva el motivo elegido.

### UPD-079 — Desactivar por defecto las animaciones de motivos en ORBIT Editor

- Estado: `en-revision`
- Tipo: `feature`
- Versión objetivo: `1.4.2`

#### Solicitud original

Dejar desactivadas por defecto las animaciones de los motivos móviles en ORBIT Editor
para reducir la carga y ofrecer un control para reactivarlas en Bowerbird.

#### Especificación elaborada por el agente

- Al iniciar ORBIT Editor con la preferencia inicial, el mapa y el preview muestran
  una pose estática de los motivos animados. Bowerbird ofrece un control para activarlos
  y volver a desactivarlos en la sesión.
- La preferencia se guarda localmente en el Editor y se aplica solo a sus vistas. La opción
  del sistema de movimiento reducido conserva prioridad. El ajuste queda fuera de la
  edición exportada y de la ejecución de ORBIT normal.
- Criterio de aceptación. Probar un motivo móvil, como Engranajes, al abrir el Editor,
  al activar y al desactivar la opción. Comprobar que la animación del motivo se detiene
  efectivamente y que el motivo sigue siendo visible.

#### Preguntas bloqueantes

- Ninguna para registrar la propuesta.

#### Implementación y revisión

- Base revisada: `439f53299a929ef5f29a08fddbc155dc33c6b47b`, igual a `origin/main` tras `git fetch origin`.
- Rutas propias: `editor.html`, `src/editor/editor-app.js`, `src/editor/editor-main.js`, `src/editor/editor-ui-controller.js`, `src/editor/editor.css`, `docs/EDITOR_GUIDE.md` y `tests/editor-app-animation.test.mjs`.
- Resultado: los motivos móviles abren en pose fija. **Animar motivos en el Editor** cambia el estado y lo recuerda por navegador y origen. El sistema conserva prioridad para reducir el movimiento. La casilla se guarda fuera del borrador del curso.
- Pruebas automáticas: `npm run check`, 748 correctas, 5 omitidas y 0 fallidas. Se comprobaron la pose fija al abrir, el inicio y fin de cuadros continuos, el desplazamiento del mapa con la animación apagada, la reapertura y el movimiento reducido.
- Preflight del entorno: fuente, `dist` y `build-info.json` concordantes. HTTP local `200` con `Cache-Control: no-store`. Puerto 4173 libre y sin helper, journal ni tombstone de autoría.
- Revisión manual humana: pendiente. En Edge externo abrir el Editor desde `npm.cmd run dev` en un terminal visible de VS Code. Elegir Engranajes, marcar la opción, recargar, volver a Bowerbird y desmarcarla. Debe recordarse la opción y verse el motivo detenido al apagarla.

### UPD-047 — Bloquear la entrada cuando un servidor educativo no está disponible

- Estado: `pospuesto`
- Tipo: `bug`
- Versión objetivo: `1.5.0`

#### Solicitud original

Corregir la reapertura sin conexión de cursos guardados en la aplicación
nativa de Windows. Android ya reabre la copia guardada correctamente.
JoaquinDiazM cambió el alcance el 2026-12-05. Si el servidor educativo no está
disponible, el intento de entrada se detiene y se avisa que puede estar en
reparación, mantenimiento o cerrado. El mantenimiento de un curso dentro de un
servidor disponible conserva su aviso propio.

#### Especificación elaborada por el agente

- Conservar localmente la última copia disponible del avance del servidor. Un intento
  fallido termina con un aviso de servidor no disponible y una vuelta al lanzador.
  La copia guardada se conserva sin iniciar el curso desde ese intento.
- Criterios propuestos. Probar el intento con el servidor inaccesible y con una
  copia previa. Comprobar que la app deja de esperar, muestra el aviso y conserva
  el avance. Con el servidor disponible y un único curso en mantenimiento debe
  verse el aviso específico del curso. Con un servidor y curso operativos debe
  funcionar el acceso normal.
- El 2026-12-06 JoaquinDiazM confirmó el mismo bloqueo en Windows y Android. Primer
  recorrido incluido en ORBIT Offline conserva su flujo propio.
- Decisión: la cohorte 1.5.0 está cerrada y se conserva para una reapertura
  futura. Este punto no forma parte del ciclo activo.

#### Preguntas bloqueantes

- Ninguna para definir las plataformas. La autorización se decide en la cohorte 1.5.0.

#### Implementación y revisión

- Resultado: pendiente de la cohorte 1.5.0.

### UPD-080 — Revisar el motor de ORBIT mediante la mejora de Primer recorrido

- Estado: `faltan-detalles`
- Tipo: `épica`
- Versión objetivo: `1.5.0`

#### Solicitud original

Mejorar el contenido y la experiencia de **Primer recorrido** para revisar el motor
de ORBIT. La mejora podrá incluir imágenes estáticas, animaciones, interactividad y
otras capacidades que se concreten al definir el nuevo recorrido.
JoaquinDiazM confirmó que es la actualización principal de 1.5.0. El diseño avanzará
por paquetes y subpaquetes, con decisiones sobre qué puede hacer el estudiante y
qué puede configurar un docente en el Editor.
El 2026-12-06 definió el personaje ORBIT como inicio y pidió ilustrar el movimiento
recto y diagonal y ofrecer una demostración interactiva 2D de un lanzamiento.

#### Especificación elaborada por el agente

- Usar los nodos y las escenas que JoaquinDiazM elija como casos concretos para definir
  cada cambio del contenido y del motor. Por cada caso, describir qué observa o hace el
  estudiante y cómo se verificará en el Editor y en ORBIT Offline.
- **Bienvenida de Primer recorrido.** El personaje ORBIT (`base-camp`) abre el recorrido.
  Su ventana incluye por lo menos dos ejemplos de movimiento, uno recto y otro diagonal, con
  las flechas pulsadas y la estela. Incluye una demostración idealizada con ángulo de elevación
  ajustable con el ratón, un campo de rapidez inicial y un botón **Disparar**. La interacción
  también debe poder usarse con teclado y toque.
- **Autoría y recursos.** El docente puede importar imágenes propias. La opción de crear una
  imagen o esquema dentro del Editor aparece como **Próximamente**. La vista previa compartida
  valida y muestra la figura. Los recursos de una edición exportada deben viajar con ella y
  poder mostrarse en ORBIT Offline.
- **Contenido didáctico.** Estandarizar cuatro plantillas en `@orbit 1`: imagen 2D estática,
  imagen 2D animada, imagen 2D interactiva sin animación e imagen 2D interactiva animada.
  La propuesta es describir elementos, propiedades y controles en bloques declarativos al
  estilo de `tikzpicture`. El compilador y el renderer de ORBIT procesan esos bloques. El
  campo vectorial sirve de referencia para la tercera plantilla y el ejemplo de lanzamiento
  para la cuarta.
- **Animación.** En ORBIT normal, el reloj de una figura arranca al abrir su etapa. El
  estudiante puede reproducir, pausar o ajustar la velocidad entre 0,5× y 2×. La preferencia
  del sistema de movimiento reducido tiene prioridad. La demostración de lanzamiento espera
  a que se pulse **Disparar**.
- **Progresión.** Manipular los objetos sirve para explorar. El paso entre etapas se rige
  por los requisitos académicos, sin exigir que se usen las figuras interactivas.
- El alcance, la autorización y el orden se deciden en la cohorte 1.5.0. La ficha
  sobre el acceso a servidores no disponibles (UPD-047) conserva su estado.

#### Preguntas bloqueantes

- Confirmar si ORBIT es bienvenida obligatoria en todos los mapamundis o si es fija en
  Primer recorrido y los demás cursos mantienen su personaje asignable.
- Precisar si la primera entrega necesita figuras compuestas libremente a partir de formas,
  variables y controles, o si bastan plantillas configurables que luego se generalizarán.

#### Implementación y revisión

- Resultado: solicitud registrada el 2026-12-05 para la cohorte futura 1.5.0.

## Historial

Las cohortes verificadas y las propuestas descartadas se retiran de este archivo y se conservan,
junto con cada ficha y sus intercambios, en
[`docs/UPDATES_HISTORY.md`](docs/UPDATES_HISTORY.md). `CHANGELOG.md` mantiene solo el resumen
orientado a quienes usan ORBIT; los descartes no reciben versión ni entrada de changelog.

La última cohorte publicada y archivada es ORBIT 1.4.1.
