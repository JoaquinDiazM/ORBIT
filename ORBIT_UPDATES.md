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

- Versión: `1.3.1`
- Estado de la cohorte: `cerrada`
- IDs: `UPD-048`, `UPD-049`
- Cierre confirmado por JoaquinDiazM: 2026-11-28.

## Actualizaciones activas

### UPD-048 — Plantilla de anillo simple en Bee

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.1`

#### Solicitud original

Agregar a Bee de ORBIT Editor una segunda plantilla de zonas, de anillo simple,
junto a la disposición vigente de dos anillos bloqueados por nivel.

#### Especificación elaborada por el agente

- Objetivo observable: Bee ofrece dos opciones y el editor muestra la geometría
  correspondiente a la elegida. Se propone un centro y seis zonas vecinas para
  el anillo simple.
- Criterios propuestos: la plantilla de dos anillos sigue disponible. El anillo
  simple se previsualiza, valida y vuelve a abrir conservando su geometría. Las
  zonas abiertas conservan movimiento libre y fronteras transitables según la
  regla canónica. El flujo protege nodos, IDs, requisitos y progreso existente.
- Alcance: plantillas de zonas de Bee. Se preservan la Red académica y las reglas
  de progresión. El anillo simple se abre como borrador de curso nuevo.
- Decisión de JoaquinDiazM: implementación autorizada. Entregar un curso de
  demostración para personas que quieren conocer ORBIT y un JSON exportado
  para importar desde la cuenta administradora. La cohorte sigue abierta.

#### Preguntas bloqueantes

- Ninguna para crear un curso nuevo con un centro y seis zonas vecinas.

#### Implementación y revisión

- Base revisada: ORBIT 1.3.0. El documento editorial repone las zonas ausentes
  a partir de su plantilla. La edición base tiene 19 zonas y un digest válido.
- Rutas propias: Bee, modelo y formato editorial, validación de ediciones y
  una prueba de importación de plantilla en `tests/course-edition.test.mjs`.
- Resultado: Bee local abre un borrador separado de anillo simple con siete
  zonas. El JSON declara su plantilla y se importa como curso nuevo. Las
  ediciones de un curso existente conservan su plantilla, geometría y progreso.
- Invariantes verificados: movimiento libre, una Red de aprendizaje, apertura
  derivada y conservación de IDs. La demo usa las actividades del primer
  anillo y la Guía de exploración (`new-node-0001`) en Campamento Base.
- Pruebas automáticas: `npm run check` en una copia aislada de Windows, con
  715 pruebas superadas, cinco omitidas y ninguna fallida. La API real de
  Administración devolvió 201 al importar el JSON de la demo. La simulación
  alcanzó las siete zonas y sus quince lugares. Quedaron catorce advertencias
  del catálogo compartido por material del segundo anillo fuera de la demo.
- Preflight del entorno: interfaz abierta en la copia temporal y en el
  navegador integrado, separado de Edge. Origen `127.0.0.1:4173` con
  `Cache-Control: no-store`. El puerto quedó libre y el build local conserva
  la revisión de Electromagnetismo y coincide con la fuente en revisión.
- Autoría y preview: la base de plantilla tiene revisión
  `sha256:e53a279139317c5a20c4becf974b94692f380d74b32b2cda5f85b511998dee9f`.
  Se creó, compiló y previsualizó la guía desde Spider. Su botón de confirmación
  mostró la salida esperada. Bee guardó el rótulo «PRIMER RECORRIDO». Se exportó
  `tmp/UPD-048/primer-recorrido.orbit.json` y se verificó su persistencia al recargar.
  El servidor de ensayo materializó la revisión
  `sha256:5153fd4245657be5d05260cbdd6950ad08301e6366498ff6918b7fd18b93ebf9`.
- Revisión manual humana: JoaquinDiazM aprobó la plantilla y el entregable el
  2026-11-28.

### UPD-049 — Catálogo de cursos tras ingresar a ORBIT

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.1`

#### Solicitud original

Después de ingresar alias y contraseña, mostrar los cursos a los que la
persona tiene acceso. Docente puede tener varios cursos asignados por Admin.
Estudiante puede usar las mismas credenciales en varios cursos registrados
desde Owl, incluso con docentes distintos.

#### Especificación elaborada por el agente

- Criterios acordados: tras iniciar sesión, mostrar un catálogo con los
  cursos autorizados y abrir el elegido. Mostrar el estado de los cursos en
  mantenimiento. Cada curso conserva su avance y permisos por separado.
- Decisión de JoaquinDiazM: una cuenta del servidor, con credenciales que
  gestiona exclusivamente Administración. Admin crea, gestiona y asigna
  cuentas como docentes o estudiantes. Docente matricula cuentas existentes
  como estudiantes en sus propios cursos desde Owl. La baja actúa por curso.
- Una misma identidad puede ser docente en un curso y estudiante en otro.
  El servidor impide que tenga ambos roles en el mismo curso. Owl limita su
  catálogo a cuentas matriculables y nunca expone contraseñas ni hashes.
- Invariantes: preservar IDs, finalizaciones, generación de progreso y permisos
  en la migración de datos. Control de accesos y gestión de cuenta en servidor.

#### Preguntas bloqueantes

- Ninguna. Alcance y autorización registrados el 2026-11-28.

#### Implementación y revisión

- Base revisada: ORBIT 1.3.0. Las cuentas v1 distinguían un rol global y
  ligaban cada estudiante a un solo curso. El catálogo ya tenía selección
  básica, pero omitía la pantalla al haber un único curso disponible.
- Rutas propias: almacenamiento y API del servidor, catálogo, Administración,
  Owl, carga y sincronización por curso, guías operativas y ADR 0013.
- Resultado: Administración crea cuentas, restablece contraseñas, suspende y
  reactiva cuentas y asigna sus roles. Owl matricula cuentas existentes en el
  curso de su docente. Una baja afecta solo a esa matrícula. El esquema v2
  conserva los IDs, credenciales, asignaciones y generaciones del esquema v1.
- Pruebas automáticas: `npm run check` pasó en una copia aislada de Windows,
  con 718 pruebas superadas, cinco omitidas y cero fallos. Las pruebas HTTP
  verificaron migración v1, rol por curso, rechazo de roles simultáneos,
  permisos, suspensión, sesiones y avances independientes. El piloto local
  usó dos cursos y diez cuentas estudiantiles y comprobó la reconexión offline.
- Preflight del entorno: build validado `559a2ab1139e` concordante con la
  fuente y el paquete de 511 archivos. El puerto local 4173 quedó libre,
  sin locks, journals, tombstones ni procesos propios. El servidor de ensayo
  verificó HTTPS, `Cache-Control: no-store` e inicio y cierre de sesión con
  datos desechables. Se cerró y quedó listo para inicialización humana.
- Revisión manual humana: JoaquinDiazM reportó un resultado satisfactorio
  y aprobó UPD-049 el 2026-11-28. Probó el conjunto del flujo con un orden
  distinto al guion sugerido.

### UPD-051 — Lanzador con conexión, changelog y demo offline

- Estado: `propuesto`
- Tipo: `feature`
- Versión objetivo: `1.3.2`

#### Solicitud original

Mantener dos secciones en la ventana inicial. Arriba, conectar a un servidor
educativo por enlace, con una opción provisional para ORBIT.cl. Abajo, dividir
la sección entre Actualizaciones a la izquierda y ORBIT Offline a la derecha.
Mostrar siempre el changelog de la versión instalada. Incluir el curso adjunto
para probar como docente y estudiante, explicar que el avance se conserva en
el dispositivo y ofrecer un botón para restablecerlo.

#### Especificación elaborada por el agente

- Alcance propuesto: lanzadores Windows y Android. Esta ficha sustituye a
  `UPD-050` por decisión de JoaquinDiazM.
- Conexión: introducir el enlace y pulsar **Conectarse**. Mostrar **ORBIT.cl**
  como opción provisional identificada, sin intentar conectarse a ese dominio.
- Actualizaciones: mostrar las notas de la versión instalada incluso sin red.
  Conservar el flujo de actualización de Windows y definir el acceso a las
  descargas nuevas en Android durante la autorización.
- ORBIT Offline: abrir **Primer recorrido** sin red ni cuenta del servidor.
  Ofrecer los perfiles de Docente y Estudiante y explicar el guardado local.
  Se propone que **Restablecer avance** pida confirmación y afecte el avance
  de ambos perfiles de la demo, con los cursos del servidor intactos.
- Entregable de referencia: `primer-recorrido.orbit.json`, siete zonas,
  quince lugares y formato editorial v6. Su SHA-256 coincide con el archivo
  exportado por Spider y Bee para UPD-048.

#### Preguntas bloqueantes

- Confirmar si el restablecimiento afecta ambos perfiles de la demo o si se
  debe elegir un perfil. Confirmar el alcance de la actualización en Android.

#### Implementación y revisión

- Resultado: pendiente de autorización de JoaquinDiazM.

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

La última cohorte publicada y archivada es ORBIT 1.3.0.
