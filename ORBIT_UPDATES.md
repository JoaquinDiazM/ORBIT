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

- Versión: `1.3.4`
- Estado de la cohorte: `cerrada`
- IDs: `UPD-063`, `UPD-064`, `UPD-065`, `UPD-066`, `UPD-067`
- Cierre confirmado por JoaquinDiazM: 2026-11-30.

## Actualizaciones activas

### UPD-063 — Bee con edición libre de zonas

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.4`

#### Solicitud original

Anillo simple y Libre no aparecieron en el Editor que usó JoaquinDiazM. Quiere un
solo modo en Bee para crear, eliminar, mover y nombrar zonas con libertad mientras
el mapa siga conectado. Quitar las plantillas, los anillos y sus rótulos.

#### Especificación elaborada por el agente

- En 1.3.3 las opciones existen en el código publicado y se ocultan en cursos
  online, en la demo y en perfiles sin edición. Bee ofrecerá las mismas operaciones
  donde la cuenta tenga permiso para editar el curso, también en mapas existentes.
- Los cursos nuevos parten de un hexágono inicial. Se pueden agregar zonas en un
  lado libre, mover una zona a una celda libre, guardar sus nombres y eliminarla.
  El resultado debe ser un mapa no vacío y conectado por aristas, con coordenadas
  únicas. Mover una zona mantiene su ID y sus nodos conservan sus offsets.
- Si hay nodos asociados a la zona que se quiere eliminar, Bee identifica cuáles
  se deben reubicar. Las operaciones inválidas conservan el borrador y explican el
  motivo. Deshacer, rehacer, exportar y volver a importar conservan el mapa.
- Al abrir mapas de las plantillas anteriores se conservan IDs, posiciones,
  nombres, nodos y conexiones. Bee deja de mostrar sus selectores, anillos y rótulos.
  La importación histórica y la validación de la Red de aprendizaje se mantienen.
- Invariantes y decisiones aplicables: mapas hexagonales conectados por aristas,
  zona inicial alcanzable, permisos editoriales e IDs estables. Revisar los
  [ADR 0010](docs/decisions/0010-editorial-entities-and-map-metadata.md) y
  [0012](docs/decisions/0012-direct-world-navigation.md).

#### Preguntas bloqueantes

- Resuelta el 2026-11-30. JoaquinDiazM confirmó que se puede eliminar Campamento
  Base tras elegir otra zona como punto de inicio.

#### Implementación y revisión

- Autorizada por JoaquinDiazM el 2026-11-30.
- Base revisada: `be3ce87`.
- Rutas propias: modelo y documento del Editor, controles Bee, progresión, navegación y validación.
- Resultado: Bee edita cualquier mapa con permiso de autoría. Conserva IDs y offsets al mover
  zonas. La zona de inicio es reemplazable y el mapa conserva su conectividad.
  Hay cobertura de celdas ocupadas, rechazo de islas, reapertura, publicación
  y aparición del jugador en la nueva zona inicial.
  El selector de Bee filtra por nombre, ID y coordenadas. El cuadro amarillo se retiró.
- Pruebas automáticas: `npm run check` en copia aislada, 730 aprobadas,
  5 omitidas y 0 fallos. Build `ac55a509cf36`.
- Preflight del entorno: fuente y dist concordantes. Sondeo HTTP 200/no-store cerrado.
  Puerto 4173 libre, sin lock, journal ni tombstone de autoría.
- Revisión manual humana: Aprobada por JoaquinDiazM el 2026-11-30. Confirmó que el validador
  distingue qué zonas pueden ser iniciales. Autorizó sustituir la cuadrícula por
  un buscador y quitar el cuadro amarillo, con revisión automática de ese ajuste.
  [Guion para JoaquinDiazM](docs/reviews/UPD-063-067.md).

### UPD-064 — Incorporar Squid al menú de ORBIT Editor

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.4`

#### Solicitud original

Añadir Squid con un icono de calamar, al mismo nivel e inmediatamente debajo de
Spider en el menú Editor. Mover a Squid Crear, Modificar e Inventario.

#### Especificación elaborada por el agente

- Squid usa un icono de calamar reconocible en el menú retraído. Spider conserva
  Mover y Conectar. Las tres funciones trasladadas mantienen sus controles,
  permisos y acciones, incluida la selección de nodos en el mapa.
- Verificar con puntero y teclado que se puede crear un nodo en Squid, abrir
  Modificar y el preview de Editar contenido, pasar por Inventario y volver a
  Spider para moverlo o conectarlo, conservando el borrador.
- Actualizar las guías para reflejar la nueva ruta de autoría y conservar su
  procedimiento de compilación, preview, validación y aplicación. La ampliación
  de tipos de Inventario corresponde a UPD-067.

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Autorizada por JoaquinDiazM el 2026-11-30.
- Base revisada: `be3ce87`.
- Rutas propias: menú, inspector y controles del Editor, icono y guías de autoría.
- Resultado: Squid aparece debajo de Spider con el icono de calamar y reúne Crear,
  Modificar e Inventario. Spider conserva Mover y Conectar. El Editor comparte
  el compilador y preview. Se verificaron la estructura de los menús y la colocación
  por puntero con un borrador simulado.
- Pruebas automáticas: `npm run check` en copia aislada, 728 aprobadas,
  5 omitidas y 0 fallos. Build `dba4fa5ea5f7`.
- Preflight del entorno: fuente y dist concordantes. Sondeo HTTP 200/no-store cerrado.
  Puerto 4173 libre, sin lock, journal ni tombstone de autoría.
- Revisión manual humana: Aprobada por JoaquinDiazM el 2026-11-30 en el chat de coordinación.
  [Guion para JoaquinDiazM](docs/reviews/UPD-063-067.md).

### UPD-065 — Reducir la altura del botón del panel superior

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.4`

#### Solicitud original

Hacer que el botón de retraer el panel superior tenga el doble de ancho que de
alto. Con el panel plegado, recuperar más altura que en 1.3.3.

#### Especificación elaborada por el agente

- El botón 2:1 se centra bajo la barra. Al plegar, los paneles y el menú suben
  a su margen superior. Si una ventana ancha lo cubre, se puede recuperar el
  acceso al estrechar o cerrar la ventana. En Android queda separado de Inicio.
- Comparar el espacio del menú y de una ventana de nodo en Windows y Android
  horizontal antes y después de plegar. Verificar que se pueda volver a desplegar
  con teclado o toque y que los controles superiores sigan siendo accesibles.

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Autorizada el 2026-11-30. JoaquinDiazM confirmó el doble de ancho que de alto.
- Base revisada: `be3ce87`.
- Rutas propias: estilos compartidos del panel superior.
- Resultado: el botón mide 3,2 por 1,6 rem.
  En la corrección, el botón 2:1 queda debajo del centro de la barra. Al plegar,
  el menú y las ventanas recuperan el margen superior. Las ventanas se superponen
  al botón. La validación visual y táctil corresponde a la revisión humana.
- Pruebas automáticas: `npm run check` en copia aislada, 730 aprobadas,
  5 omitidas y 0 fallos. Build `ac55a509cf36`.
- Preflight del entorno: fuente y dist concordantes. Sondeo HTTP 200/no-store cerrado.
  Puerto 4173 libre, sin lock, journal ni tombstone de autoría.
- Revisión manual humana: JoaquinDiazM no aprobó la primera posición. El 2026-11-30 pidió centrar
  el botón bajo la barra y liberar su altura al plegar. Si una ventana se
  ensancha sobre el botón, la ventana debe quedar delante.
  Corrección aprobada por JoaquinDiazM el 2026-11-30.
  [Guion para JoaquinDiazM](docs/reviews/UPD-063-067.md).

### UPD-066 — Retirar el aviso de decoración de Bowerbird

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.4`

#### Solicitud original

Quitar el texto «Puedes decorar cualquier zona. En ORBIT, la apariencia de una
zona bloqueada se mostrará cuando la desbloquees; decorar no abre zonas ni
concede progreso.» de Bowerbird.

#### Especificación elaborada por el agente

- El aviso desaparece del panel en Docente y Estudiante. Verificar que se pueden
  elegir, guardar y recuperar paleta, motivo y contorno con los permisos actuales.

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Autorizada por JoaquinDiazM el 2026-11-30.
- Base revisada: `be3ce87`.
- Rutas propias: panel Bowerbird en editor.html.
- Resultado: El aviso se retiró del panel compartido. Se conservaron el catálogo
  y los controles de paleta, motivo y contorno. Pasaron las pruebas de los presets.
- Pruebas automáticas: `npm run check` en copia aislada, 728 aprobadas,
  5 omitidas y 0 fallos. Build `dba4fa5ea5f7`.
- Preflight del entorno: fuente y dist concordantes. Sondeo HTTP 200/no-store cerrado.
  Puerto 4173 libre, sin lock, journal ni tombstone de autoría.
- Revisión manual humana: Aprobada por JoaquinDiazM el 2026-11-30 en el chat de coordinación.
  [Guion para JoaquinDiazM](docs/reviews/UPD-063-067.md).

### UPD-067 — Ampliar el Inventario de Squid y convertir el nodo Base en ORBIT

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.4`

#### Solicitud original

Guardar y reinsertar también transportes, gadgets, el nodo Base y Debugger en el
Inventario de Squid. Convertir el nodo Base en personaje y llamarlo ORBIT.
Transporte, gadget y Debugger siguen sin edición de contenido ni metadatos.

#### Especificación elaborada por el agente

- Conservar el ID `base-camp`, su contenido y su colocación al convertirlo en el
  personaje ORBIT. La elección de la zona inicial corresponde a Bee y es
  independiente de la presencia de este personaje en el mapa.
- Guardar y reinsertar los cuatro tipos en una zona válida. Verificar los filtros,
  la desaparición del mapa activo, la restauración del mismo ID y la persistencia
  al reabrir el borrador. Conservar la acción nativa y los permisos de Debugger.
- Para transporte, gadget y Debugger, el alcance es el inventario reversible.
  Mantenerlos fuera de Crear, Modificar, el borrado definitivo y la Red de
  aprendizaje. Guardarlos o recuperarlos no concede progreso.
- Verificar la importación y carga de documentos anteriores que contienen `base`
  y tratar de forma compatible su identidad e historial. Depende de UPD-064 y
  requiere revisar el ciclo de vida definido en el
  [ADR 0010](docs/decisions/0010-editorial-entities-and-map-metadata.md).

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Autorizada por JoaquinDiazM el 2026-11-30.
- Base revisada: `be3ce87`.
- Rutas propias: documento, modelo, controles del Inventario y materialización del curso.
- Resultado: Squid guarda y reinserta transportes, gadgets y Debugger con su acción e ID,
  y protege sus datos y su borrado definitivo. ORBIT conserva el ID base-camp
  y su cuerpo. Se verificaron la acción de Debugger, la carga y reimportación
  de documentos anteriores y el recorrido de aplicación.
  La corrección sustituye el filtro de autoría que bloqueaba el diálogo Guardar.
  La lista de activos y la acción Guardar comparten la regla de Inventario.
  Se verificaron los tres tipos que fallaban y la protección de borrado.
- Pruebas automáticas: `npm run check` en copia aislada, 730 aprobadas,
  5 omitidas y 0 fallos. Build `ac55a509cf36`.
- Comprobación solicitada al aprobar: ORBIT Offline refleja el Inventario al
  volver al mapa incluido, con las finalizaciones conservadas. En el curso
  online, la nueva edición solo llega a Estudiante tras validar, publicar
  durante mantenimiento y reabrir. Las pruebas específicas de ambos modos
  pasaron con almacenamiento y servidor desechables.
- Preflight del entorno: fuente y dist concordantes. Sondeo HTTP 200/no-store cerrado.
  Puerto 4173 libre, sin lock, journal ni tombstone de autoría.
- Revisión manual humana: JoaquinDiazM informó el 2026-11-30 que Guardar no funcionaba para
  transportes, gadgets ni Debugger. Solicitó corregir la entrada desde Squid.
  Corrección aprobada por JoaquinDiazM el 2026-11-30.
  [Guion para JoaquinDiazM](docs/reviews/UPD-063-067.md).

### UPD-047 — Reabrir cursos guardados sin conexión en Windows

- Estado: `pospuesto`
- Tipo: `bug`
- Versión objetivo: `1.5.0`

#### Solicitud original

Corregir la reapertura sin conexión de cursos guardados en la aplicación
nativa de Windows. Android ya reabre la copia guardada correctamente.

#### Especificación elaborada por el agente

- Síntoma: después de preparar una copia, abrir el curso sin red en Windows
  deja la aplicación en «Conectando con ORBIT…».
- Criterios propuestos: preparar el curso con red, cerrar la aplicación, cortar
  la red y volver a abrir el curso desde el cliente Windows. Debe cargar la
  copia correspondiente a la cuenta, conservar el avance offline y sincronizar
  Estudiante al reconectar. Si falta una copia utilizable, debe informar el
  estado y permitir volver al lanzador.
- Alcance: cliente de Windows y sus copias de cursos. Edge está fuera del alcance.
  Android sirve de referencia para preservar la separación por cuenta y curso.
- Decisión: la cohorte 1.5.0 está cerrada y se conserva para una reapertura
  futura. Este punto no forma parte del ciclo activo.

#### Preguntas bloqueantes

- Ninguna para registrar el fallo. La autorización se decide en su cohorte.

#### Implementación y revisión

- Resultado: pendiente de la cohorte 1.5.0.

## Historial

Las cohortes verificadas y las propuestas descartadas se retiran de este archivo y se conservan,
junto con cada ficha y sus intercambios, en
[`docs/UPDATES_HISTORY.md`](docs/UPDATES_HISTORY.md). `CHANGELOG.md` mantiene solo el resumen
orientado a quienes usan ORBIT; los descartes no reciben versión ni entrada de changelog.

La última cohorte publicada y archivada es ORBIT 1.3.3.
