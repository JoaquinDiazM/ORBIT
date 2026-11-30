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

- Versión: `1.3.3`
- Estado de la cohorte: `cerrada`
- IDs: `UPD-052`, `UPD-053`, `UPD-054`, `UPD-055`, `UPD-056`, `UPD-057`, `UPD-058`, `UPD-059`, `UPD-060`, `UPD-061`, `UPD-062`
- Cierre confirmado por JoaquinDiazM: 2026-11-29.

## Actualizaciones activas

### UPD-052 — Plantilla Libre en Bee

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Agregar a Bee la plantilla **Libre** para diseñar mapas con zonas en
cualquier dirección y cantidad.

#### Especificación elaborada por el agente

- Objetivo observable: al crear un curso, Bee permite partir de la plantilla
  Libre y agregar zonas en posiciones hexagonales libres, sin anillos
  obligatorios ni cupos de zonas impuestos por la plantilla.
- Decisión confirmada: un Campamento Base fijo. Docente puede agregar una zona
  junto a cualquiera de las existentes, en cualquiera de sus seis lados libres.
  Esto permite ramificar el mapa y mantiene la continuidad desde Base.
- Criterios: crear un mapa irregular en varias direcciones, superar las 19
  zonas del doble anillo y volver a abrir el curso importado conservando
  las coordenadas e IDs. Los duplicados se rechazan y Estudiante puede
  consultar el mapa con los permisos actuales.
- Invariantes: geometría hexagonal, fronteras entre zonas abiertas, apertura
  derivada de la Red y alcance del contenido desde Base. El límite de relaciones
  académicas por zona de Directa (ADR 0012) es independiente del total de zonas.
- Alcance: cursos nuevos en Bee. Se conservan las plantillas existentes y
  sus guardados.
- Ajuste autorizado al aprobar: retirar la demarcación de niveles en Libre
  y permitir eliminar zonas no iniciales en las tres plantillas. Los lugares
  deben reubicarse antes y el mapa debe seguir conectado a Base.

#### Preguntas bloqueantes

- Ninguna. JoaquinDiazM autorizó el 2026-11-29 el inicio con Base y el
  crecimiento por zonas contiguas.

#### Implementación y revisión

- Base revisada: `69e0f2d`, con UPD-053 ya incorporado localmente.
- Rutas propias: Bee, documento y modelo editoriales, carga de plantillas,
  guía del Editor y pruebas del modelo.
- Resultado: Libre abre con Base y permite agregar zonas desde los lados
  libres de la zona seleccionada. La contigüidad se valida al importar y los
  IDs se ligan a la celda. Bee separa el borrador de Libre de los anillos.
- Pruebas automáticas: `npm run check` pasó en copia aislada con 724 pruebas
  aprobadas, 5 omitidas y 0 fallos. Los casos nuevos cubren persistencia,
  deshacer/rehacer, fallo de guardado, modo consulta, islas rechazadas e
  importación de una edición con 21 zonas alcanzables por progresión normal.
- Preflight del entorno: 4173 libre al terminar el sondeo HTTP. Editor,
  ORBIT y el módulo de Libre respondieron `200` con `Cache-Control: no-store`.
  Fuente, `dist` y `build-info.json` concordantes. Sin lock, journal,
  tombstone ni proceso de autoría o sondeo del agente.
- Revisión manual humana: JoaquinDiazM aceptó Libre el 2026-11-29 y autorizó
  los ajustes indicados con verificación automática.
- Resultado de los ajustes: Bee elimina zonas vacías y conectadas desde las
  tres plantillas y conserva historial, Base, nodos e IDs. Libre omite la
  demarcación y los rótulos de anillo.
- Verificación de los ajustes: `npm run check` aprobó 728 pruebas, omitió 5
  y terminó sin fallos. Las regresiones cubren las tres plantillas, zonas
  ocupadas, Base, fragmentación, historial, persistencia y dibujo Libre.

### UPD-053 — Recuperar la actualización de ORBIT en Windows

- Estado: `publicando`
- Tipo: `bug`
- Versión objetivo: `1.3.3`

#### Solicitud original

**Instalar y reiniciar** en 1.3.1 abre el instalador de 1.3.2 y queda
esperando que se libere el ejecutable. JoaquinDiazM autoriza corregirlo y
distribuir candidatas de prueba. Menciona McAfee como posible causa y
prefiere resolverlo manteniendo la protección.

#### Especificación elaborada por el agente

- El instalador de destino permite actualizar desde 1.3.1 y volver a abrir ORBIT
  conservando la dirección del servidor y los datos locales.
- El instalador distingue un acceso compatible de una escritura bloqueada.
  Ante un bloqueo persistente permite reintentar o cancelar con el código
  de Windows y conserva el ejecutable anterior.
- La instalación por usuario, firma y versión del actualizador y el formato
  de progreso se rigen por [ADR 0014](docs/decisions/0014-tauri-windows-client.md).
  La candidata debe permitir probar el salto con McAfee activo.

#### Preguntas bloqueantes

- Ninguna para preparar la corrección y su candidata.

#### Implementación y revisión

- Base revisada: `4eef470`, ORBIT 1.3.2, Tauri CLI 2.12.6 y Updater 2.14.1.
- La captura corresponde al mensaje de espera del instalador. No identifica
  el proceso que usaba el archivo ni acredita un bloqueo de McAfee.
- Rutas propias: comprobación NSIS, pruebas Windows, flujo de release de
  Windows y ADR 0014.
- Resultado: NSIS espera solo si falla el acceso necesario sobre el
  ejecutable. Ofrece **Reintentar** y **Cancelar** con el código de Windows
  si la espera se agota.
- Pruebas automáticas: `npm run check` pasó en una copia aislada de Windows
  con 722 pruebas aprobadas y 5 omitidas. NSIS cubrió instalación limpia, cierre
  demorado, lectura compatible, bloqueos transitorio y persistente, reintento
  y desinstalación. En una cuenta desechable el instalador firmado, invocado
  con los argumentos de Tauri, reemplazó el 1.3.1 oficial y reabrió ORBIT con
  el servidor guardado y el mismo arranque de Windows.
  [GitHub Actions](https://github.com/JoaquinDiazM/ORBIT/actions/runs/46315608223).
- Preflight del entorno: copia temporal, PID y puerto 4173 comprobados antes y después
  del sondeo. ORBIT y Editor respondieron `200` con `Cache-Control: no-store`.
  Versiones, build ID y revisión de curso concordaron con el checkout
  canónico. Sin lock, journal ni tombstone de autoría activo.
- Candidata: [1.3.3-rc.1](https://github.com/JoaquinDiazM/ORBIT/releases/tag/v1.3.3-rc.1),
  preliminar de Windows firmada y con los tres hashes de sus archivos
  verificados. GitHub sigue resolviendo el canal estable a 1.3.2.
- Revisión manual humana: en «Corrige el actualizador y McAfee», JoaquinDiazM instaló
  la preliminar y abrió ORBIT desde su acceso directo. El hilo verificó que
  el binario instalado era 1.3.3-rc.1 y que el enlace del servidor se conservó.
  El lanzador de la preliminar aún mostraba 1.3.2, la versión de sus notas.
  JoaquinDiazM aprobó UPD-053 el 2026-11-29. El clic **Instalar y reiniciar**
  se comprueba en el canal estable cuando esté disponible.

### UPD-054 — Preferencias iniciales de sonido y de Red

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Empezar con ambos sonidos al 50 % y Directo en la Red de aprendizaje de Visual. Guardar los cambios del usuario entre sesiones.

#### Especificación elaborada por el agente

- Un perfil o curso sin preferencias arranca con Ambiente y Efectos al 50 % y filtro **Directo**. Ajustar cualquier valor y reabrir conserva lo elegido. Verificar cuentas del servidor y perfiles locales sin sobrescribir preferencias previas. Visual ofrece por separado **Directa** como modo de navegación; confirmar que el pedido se refiere al filtro **Directo**.

#### Preguntas bloqueantes

- Ninguna. JoaquinDiazM confirmó **Directo** para el filtro de Red y **Global**
  como modo de navegación inicial.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: Modelo de progreso, controles iniciales y pruebas de persistencia.
- Resultado: Perfiles nuevos empiezan al 50 % en ambas categorías, con Red Directo y navegación Global. Se conservan valores guardados.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Perfiles nuevos, volúmenes independientes y persistencia al reabrir.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).

### UPD-055 — Quitar el aviso sobre el mapa al acercarse a un nodo

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Retirar el aviso flotante con la tecla E y el nombre del lugar que aparece al recorrer el mapa, según la captura adjunta.

#### Especificación elaborada por el agente

- Acercarse a un nodo no abre ese aviso. La interacción conserva el alcance, la tecla E en Windows y el toque en Android. Comprobar que los marcadores y la información accesible siguen identificando los nodos.

#### Preguntas bloqueantes

- Ninguna para autorizar el alcance descrito.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: Mapa, interacción, estilos y pruebas del runtime.
- Resultado: Retirado el aviso flotante. La detección de nodos y sus acciones siguen disponibles por tecla y toque.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Selección del nodo cercano, proyección y ausencia del aviso en el HTML.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).

### UPD-056 — Quitar la leyenda fija de teclas de Windows

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Retirar la leyenda de teclas de la esquina inferior derecha de Windows.

#### Especificación elaborada por el agente

- La esquina queda libre en el cliente Windows y **Ajustes → Ayuda** conserva la lista de teclas. Comprobar que todos los atajos siguen funcionando.

#### Preguntas bloqueantes

- Ninguna para autorizar el alcance descrito.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: Lanzador nativo, estilos y Ayuda.
- Resultado: Ocultada la leyenda en el cliente de Windows desde el servidor o la demo empaquetada. Ayuda conserva los atajos.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Candidata Windows x64 compilada con identidad review133. El paquete incluye la marca de plataforma, que oculta la leyenda en la demo.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).

### UPD-057 — Panel superior retráctil con marco y fondo

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Plegar el panel superior en Windows y Android, recuperar su marco y fondo y retirar la sección de Transporte.

#### Especificación elaborada por el agente

- Un control en el borde superior pliega y despliega el panel. El menú izquierdo y las ventanas de nodos recuperan el espacio vertical al plegar, también en Android horizontal. El panel abierto recupera el recuadro de las capturas del README y deja de mostrar el transporte activo.

#### Preguntas bloqueantes

- Ninguna para autorizar el alcance descrito.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: HUD, estilos, controles y pruebas de interfaz.
- Resultado: Control superior accesible, fondo y marco recuperados. El espacio se recalcula al plegar y se retiró Transporte del HUD.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Cambio de visibilidad y estado accesible del botón, prueba de progreso y coexistencia de paneles.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).

### UPD-058 — Renombrar Biblioteca a Formulario

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Usar un icono de cuaderno para Biblioteca, llamarla Formulario y renombrar su submenú Formulario a Fórmulas.

#### Especificación elaborada por el agente

- El cuaderno identifica **Formulario** y la opción **Fórmulas** abre el panel de fórmulas con sus desbloqueos actuales. Verificar menú expandido, iconos solos y teclado.

#### Preguntas bloqueantes

- Ninguna para autorizar el alcance descrito.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: Menú, vistas de referencia y pruebas de foco.
- Resultado: Formulario usa un cuaderno. Fórmulas, Constantes y Símbolos conservan sus paneles y accesos.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Etiquetas, jerarquía, apertura y retorno de foco con el menú contraído.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).

### UPD-059 — Gadgets como entrada principal con brújula

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Sacar Gadgets de Formulario y situarlo al nivel de Contenido y Ajustes con un icono de brújula.

#### Especificación elaborada por el agente

- Gadgets se abre directamente desde el menú principal en ambos tamaños del menú y conserva las herramientas y sus requisitos de acceso.

#### Preguntas bloqueantes

- Ninguna para autorizar el alcance descrito.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: Menú, controlador y pruebas de herramientas.
- Resultado: Gadgets usa una brújula y abre directamente el panel principal de herramientas.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Apertura, foco y desbloqueo reactivo de Gadgets.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).

### UPD-060 — Integrar el Glosario en las referencias del Formulario

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Eliminar el submenú Glosario y distribuir sus entradas en los otros submenús, especialmente Fórmulas y Símbolos.

#### Especificación elaborada por el agente

- Inventariar cada entrada del Glosario, asignar un destino por significado y conservar definiciones, referencias y requisitos aplicables. Verificar que el contenido quede localizable desde el menú. Los cambios de fuente académica seguirán el recorrido de Spider y su preview cuando corresponda.

#### Preguntas bloqueantes

- Ninguna para autorizar el alcance descrito.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: Presentación de referencias y pruebas de desbloqueo.
- Resultado: Seis definiciones van a Símbolos. Campo conservativo y sus dos teoremas van a Fórmulas. Se conservan texto, notación, fuente y requisitos.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Los dos destinos muestran las entradas cuando se completa Taller Vectorial.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).

### UPD-061 — Retirar la nota demostrativa de Ayuda

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Quitar de Ajustes → Ayuda el texto sobre contenido demostrativo y preparación de la arquitectura para unidades completas.

#### Especificación elaborada por el agente

- El párrafo indicado deja de aparecer en Ayuda. Revisar las instrucciones de teclas y los demás controles de ese panel.

#### Preguntas bloqueantes

- Ninguna para autorizar el alcance descrito.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: Panel Ayuda y pruebas del HTML.
- Resultado: Retirado el párrafo solicitado de Ayuda.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Ausencia del párrafo y conservación del panel y sus controles.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).

### UPD-062 — Volver a Inicio en Android con un botón compacto

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.3`

#### Solicitud original

Reemplazar la cinta superior nativa de Android con un botón **>>** en la esquina superior derecha.

#### Especificación elaborada por el agente

- El botón vuelve al lanzador desde el curso y la demo. Conserva etiqueta accesible, respeta el área segura y no reserva una franja superior. Probar junto al control de plegado de UPD-057 en Android horizontal.

#### Preguntas bloqueantes

- Ninguna para autorizar el alcance descrito.

#### Implementación y revisión

- Base revisada: `cc212a2`.
- Rutas propias: Actividad Android, HUD web y empaquetado de la demo.
- Resultado: El botón >> abre el lanzador desde el curso y la demo, superpuesto en la esquina superior derecha. El WebView ocupa toda la altura.
- Pruebas automáticas: `npm run check` pasó con 728 pruebas aprobadas y 5 omitidas. Recursos web Android empaquetados y comprobados. La compilación nativa del APK queda en el guion de revisión.
- Preflight del entorno: fuente, dist y build concordantes. Servicio de VS Code en 4173 verificado con respuesta no-store.
- Revisión manual humana: JoaquinDiazM aprobó este update el 2026-11-29 en
  el chat de coordinación. [Guion de revisión](docs/reviews/UPD-054-062.md).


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

La última cohorte publicada y archivada es ORBIT 1.3.2.
