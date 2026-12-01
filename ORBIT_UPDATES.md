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

- Versión: `1.4.0`
- Estado de la cohorte: `cerrada`
- IDs: `UPD-075`, `UPD-076`
- Cierre confirmado por JoaquinDiazM: 2026-12-01.

## Actualizaciones activas

### UPD-075 — Reemplazar la demo offline con el nuevo mapamundi

- Estado: `publicando`
- Tipo: `contenido`
- Versión objetivo: `1.4.0`

#### Solicitud original

Planificar el contenido de la plantilla adjunta para convertirla en la experiencia de
prueba de ORBIT Offline. Privilegiar intuiciones, esquemas y actividades visuales sobre
demostraciones extensas. Mantener el mapa y sus conexiones salvo mejora pedagógica
justificada. Cambiar la bienvenida de ORBIT para explicar el propósito, los controles y
la pista de buscar primero Leyes de Newton dentro de Campamento Base.

#### Especificación elaborada por el agente

- El [plan de la demo](docs/PLAN_DEMO_OFFLINE_1.4.0.md) define fenómeno, figura y actividad
  de salida para cada nodo. Conserva ocho zonas, 23 nodos académicos, 26 aristas, raíz,
  coordenadas, apariencias e inventario. La bienvenida da la pista de la zona inicial.
- Alcance de motor propuesto para autorización. Añadir figuras locales registradas con
  descripción accesible y preview compartido entre Squid y ORBIT. Medir avance por nodos
  completados y filtrar las tarjetas heredadas que la demo no puede desbloquear. Aplicar
  ambos ajustes de progreso y catálogo a la demo.
- Criterios de aceptación. Completar los 23 nodos con figuras y actividades que funcionen
  sin red en Windows y Android. Poder abrir las ocho zonas, resolver las tres misiones y
  llegar al 100 %. Verificar la bienvenida con un perfil nuevo y la actualización desde
  la demo anterior, incluido el borrador local de Docente y los cursos guardados.
- Autoría en Squid, compilación y preview según `AGENTS.md`. Validación y aplicación
  canónicas a cargo de JoaquinDiazM en la copia de ensayo de la demo.
- Fuera de alcance. Otros personajes, gadgets, transportes y nuevas simulaciones
  parametrizables. Los cursos online conservan su experiencia y su progreso.

#### Preguntas bloqueantes

- Ninguna. JoaquinDiazM autorizó el plan y cerró la cohorte con UPD-075 y UPD-076.

#### Implementación y revisión

- Base revisada: `c327a97` y exportación `orbit-editor-2026-12-01.json`. La validación y simulación de
  solo lectura alcanzaron las ocho zonas y los 23 nodos sin alterar el grafo. Se detectó
  que la demo heredaría un indicador basado en conceptos y tarjetas de Electromagnetismo
  con requisitos ausentes en este mapamundi.
- Autoría y preview aislados. Con la edición base temporal `sha256:4a70a8c2cd2e34bfa80c2a2a09d25274accc655cc9f185e3d20df6bfc5d3fd58`, se guardaron en Squid las fuentes de los 23 nodos de la Red y `base-camp`. Se comprobó la carga de las figuras, el intento incorrecto y su corrección en Newton, el cierre de la bienvenida y las siete decisiones de las tres misiones. El Editor exportó `primer-recorrido.desde-squid.orbit.json`, SHA-256 `b5abc557e63d24921d00d0f9d4b49a13804ddc9edd8113e333df955ce9f64a20`. El cotejo conservó las 26 aristas, todas las zonas, sus apariencias y posiciones, y los registros ajenos al contenido autorizado.
- Rutas propias: `src/core/`, `src/editor/`, `src/ui/`, `src/main.js`, `src/styles.css`, `public/assets/figures/`, helper de autoría, guías y pruebas relacionadas.
- Resultado: Squid y ORBIT renderizan los 23 diagramas locales con descripción y pie. El HUD de la demo cuenta nodos completados y el catálogo se limita a referencias alcanzables. El borrador de Docente se separa por revisión. La bienvenida se comprobó en ORBIT con `0 de 23` y permanece recordada al reabrir.
- Pruebas automáticas: `npm run check` en copias aisladas, 739 aprobadas, 5 omitidas y 0 fallos. Se materializó la edición de la demo y se revisó el staging de Windows y Android con las 23 figuras y los 23 nodos alcanzables. Los clientes nativos quedan pendientes de instalación para pruebas.
- Preflight del entorno: se verificaron respuestas `Cache-Control: no-store`, se cerraron las sesiones de agente y se comprobaron puerto, build y locks. La copia de ensayo se conserva para la revisión humana. En esa copia, los tests de servidor y progreso online usan una edición base fija para mantener su alcance mientras se valida el mapamundi.
- Revisión manual humana: la primera comprobación falló en enlaces Markdown porque la copia
  temporal del helper omitía `README_ADMIN.md`. Las 739 pruebas ejecutadas habían pasado.
  JoaquinDiazM pidió simplificar el ensayo y autorizó aligerar el check editorial.
- Corrección de revisión. El helper utiliza `npm run check:edition` para comprobar contenido,
  progresión y build en la copia y al aplicar. Conserva la verificación de revisión, el control
  de origen y la recuperación. Sirve los diagramas PNG del preview durante mantenimiento.
  `npm run check` sigue siendo obligatorio para entregar y publicar. La comprobación real del
  borrador, sin cambios en su digest, pasó en 7 s. La suite completa quedó en 739 aprobadas,
  5 omitidas y 0 fallos.
- El nuevo lanzador abre el mismo perfil separado de Edge desde una terminal visible. Al completar
  **Aplicar** y usar **Detener servidor**, comprueba la revisión `sha256:8f903038…` y arranca la
  prueba de juego en esa terminal. Se verificó la transición con servicios simulados. Queda
  pendiente la aplicación humana y comprobar bienvenida, Newton y primer desbloqueo.
- La directiva de la sesión de PowerShell del usuario bloqueó el lanzador `.ps1` antes de arrancar.
  El reemplazo `Probar-ORBIT-140.cmd` usa Node.js ya instalado para iniciar las dos fases de ensayo.
  Se comprobó la invocación desde PowerShell `Restricted` y la transición con servicios simulados.
  La revisión esperada del curso y el archivo de importación se conservan.
- Aprobación humana. JoaquinDiazM confirmó **Aplicar** con revisión
  `sha256:8f903038588362aedd472c26416fb328076785120a71411a5124973ba026a0f9`, fuente y build
  verificados, reinicio de los tres perfiles de ensayo, respaldo de la fuente anterior y conservación
  del borrador Docente y las preferencias personales de Bowerbird. Consideró el recorrido suficiente
  para el release. Se cotejó esa fuente con la exportación de Squid e incorporó la exportación exacta
  al paquete de ORBIT Offline con su ID `primer-recorrido`.

### UPD-076 — Simplificar Fórmulas y Símbolos en Formulario

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.4.0`

#### Solicitud original

Quitar «Campos y teoremas» de Fórmulas y «Magnitudes y operadores» de Símbolos.
Presentar únicamente Fórmulas en tarjetas. Mostrar Símbolos y Constantes como listas
simples, con la presentación actual de Constantes como referencia. Segunda y última
actualización de la 1.4.0 por decisión de JoaquinDiazM.

#### Especificación elaborada por el agente

- Criterios de aceptación. Fórmulas usa una sola cuadrícula y todos sus cuadros quedan en ella.
  Símbolos usa una sola tabla con las magnitudes y operadores disponibles. Constantes conserva
  su tabla y los requisitos de desbloqueo siguen siendo derivados.
- El cambio es de presentación. Los catálogos, IDs, reglas y progreso guardado siguen usando
  las fuentes actuales.

#### Preguntas bloqueantes

- Ninguna. El cambio fue solicitado directamente y el usuario confirmó el cierre con dos IDs.

#### Implementación y revisión

- Base revisada: `c327a97`.
- Rutas propias: `src/ui/ui-controller.js` y `tests/ui-panels.test.mjs`.
- Resultado: las fórmulas y términos comparten una cuadrícula única. Los símbolos y operadores disponibles salen en la misma tabla. Constantes conserva su tabla.
- Pruebas automáticas: se comprobaron el desbloqueo, las ecuaciones, la cuadrícula única de Fórmulas y la tabla de Símbolos. `npm run check` pasó junto con UPD-075.
- Preflight del entorno: mismo checkout verificado que UPD-075.
- Revisión manual humana: JoaquinDiazM aprobó Formulario en el chat.

### UPD-077 — Editar el Formulario de cada mapamundi con Sacred Ibis

- Estado: `propuesto`
- Tipo: `feature`
- Versión objetivo: `1.4.1`

#### Solicitud original

Incorporar **Sacred Ibis** al menú de herramientas de ORBIT Editor para administrar
Fórmulas, Símbolos y Constantes de Formulario, con soporte para varios mapamundis.
Primera actualización de la cohorte 1.4.1.

#### Especificación elaborada por el agente

- Cada edición de curso o mapamundi tiene su propio Formulario. Sacred Ibis permite crear,
  editar, ordenar y quitar entradas de las tres categorías, revisar su vista como estudiante
  e incluirlas en la exportación, importación y publicación del curso.
- Los documentos anteriores con el Formulario integrado de Electromagnetismo conservan sus
  entradas y requisitos. Dos mapamundis pueden definir el mismo símbolo para magnitudes
  diferentes sin compartir catálogo ni afectar el avance.
- Criterio de aceptación propuesto. Editar entradas de las tres categorías de un mapamundi,
  exportar e importar el curso, y comprobar que el juego presenta sus cambios al aplicar o
  publicar la edición, tanto online como en una copia offline.

#### Preguntas bloqueantes

- Confirmar si cada entrada puede estar disponible desde el inicio o desbloquearse al
  completar un nodo. Se recomienda admitir ambas opciones desde la primera versión.

#### Implementación y revisión

- Resultado: propuesta registrada. Pendiente de definición y autorización.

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

La última cohorte publicada y archivada es ORBIT 1.3.6.
