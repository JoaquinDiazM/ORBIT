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

- Versión: `1.3.6`
- Estado de la cohorte: `cerrada`
- IDs: `UPD-070`, `UPD-071`, `UPD-072`, `UPD-073`, `UPD-074`
- Cierre confirmado por JoaquinDiazM: 2026-11-30.

## Actualizaciones activas

### UPD-070 — Elegir la raíz de la Red de aprendizaje

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.6`

#### Solicitud original

Permitir elegir el nodo raíz. Actualmente Taller Vectorial sigue siendo la raíz exigida
aunque se retire de la Red o del mapa.
JoaquinDiazM también pide un botón rojo con un basurero al lado de **Guardar** en cada
fila de nodos activos del Inventario de Squid, para borrar directamente.

#### Especificación elaborada por el agente

- Objetivo observable: elegir en **Spider → Conectar** una lección o misión activa de la
  Red y guardar esa elección en el borrador y la edición del curso.
- Criterios de aceptación: elegir otra raíz, retirar Taller Vectorial de la Red o guardarlo en
  Inventario, reabrir el borrador y comprobar que se conserva la elección. Seleccionar la raíz
  tampoco cambia sus conexiones automáticamente. **Validar** señala prerrequisitos de la raíz,
  raíces adicionales o ramas inalcanzables. Una edición reparada parte de la raíz elegida.
- Compatibilidad: los cursos existentes conservan su raíz efectiva hasta que el docente la
  cambie. La validación de alcance territorial y las reglas de apertura siguen vigentes.
- Alcance: elección de raíz y selección inicial en Spider. Rigen las protecciones existentes de
  borrado definitivo de nodos publicados. La raíz nunca puede ser un personaje.
- Borrado directo: confirmar desde la fila activa, mostrar sus conexiones afectadas y
  retirar el nodo de forma atómica, reservando su ID. El botón respeta los permisos y
  la protección contra borrado. **Guardar** conserva su acción reversible.
- Dependencias, invariantes o ADR: raíz única, grafo acíclico, IDs estables y alcance académico
  y territorial. Revisar el ADR 0009 y el impacto de una publicación en el avance existente.

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Base revisada: ORBIT 1.3.5, `6f36a859aa222f8a19d848350c432886f4bdc69e`.
- Hallazgo: el validador exige el ID `vector-workshop` y Spider también lo prefiere al
  elegir la selección inicial.
- Autorización y aprobación explícitas de JoaquinDiazM: 2026-11-30.
- Resultado: Spider guarda una raíz elegida y la pasa a los validadores editorial y de
  ejecución. La elección no modifica conexiones. El basurero de Squid confirma el
  impacto, retira las aristas del nodo activo y reserva su ID.
- Pruebas automáticas: nueva raíz con Taller Vectorial inventariado, persistencia,
  edición publicada, y borrado directo con aristas y protección de IDs.
- Preflight: 4173 libre y sin journal o lock activo de autoría. Pruebas aisladas.
- Revisión humana: aprobación anticipada en el chat. Sin sesión canónica de navegador.

### UPD-071 — Retirar los controles visibles auxiliares de ancho

- Estado: `publicando`
- Tipo: `bug`
- Versión objetivo: `1.3.6`

#### Solicitud original

Quitar el texto «Ancho: arrastra el borde izquierdo o enfócalo y usa ←/→. Inicio restaura.»
y el botón **Restaurar ancho**, conservando el borde ajustable de las ventanas.

#### Especificación elaborada por el agente

- Criterios de aceptación: las ventanas redimensionables de ORBIT y ORBIT Editor dejan de
  mostrar ese texto y botón. El borde sigue admitiendo arrastre y foco. Las flechas cambian
  el ancho, Inicio lo restaura y la preferencia se conserva al recargar.
- Invariantes: conservar el nombre y rango accesibles del borde, el anuncio de cambios y los
  límites actuales de ancho.

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Hallazgo: ambos productos usan el mismo redimensionador y su barra auxiliar.
- Autorización y aprobación explícitas de JoaquinDiazM: 2026-11-30.
- Resultado: ORBIT y ORBIT Editor conservan el borde ajustable y el anuncio accesible,
  y retiran la barra de ayuda y el botón de restauración.
- Pruebas automáticas: arrastre, teclado, tecla Inicio, límites y persistencia.
- Revisión humana: aprobación anticipada en el chat.

### UPD-072 — Ampliar el catálogo de Bowerbird con Órbitas y Aristas

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.6`

#### Solicitud original

Añadir dos paletas, tres motivos (uno estático y dos animados) y dos contornos. Uno
de los motivos animados se llama **Órbitas** y muestra tres cuerpos. **Aristas 1**
remarca tres lados separados del hexágono con líneas sólidas. **Aristas 2** remarca los
otros tres.

#### Especificación elaborada por el agente

- Propuesta para las opciones libres: **Cobalto y cobre** y **Carbón y marfil**;
  **Roseta** como motivo estático y **Luciérnagas** como el segundo animado.
- **Órbitas**: un cuerpo grande fijo y ligeramente desplazado del centro del hexágono,
  uno menor que repite una órbita elíptica alrededor del primero y otro que sigue una
  trayectoria hiperbólica. En cada pasada, este último entra y sale por la misma arista
  del hexágono. El ciclo vuelve a empezar fuera de la vista.
- **Aristas 1 y 2**: cada variante remarca tres aristas alternas con trazos sólidos que
  no se tocan. Las dos variantes juntas cubren las seis aristas.
- Criterios de aceptación: comparar las siete opciones nuevas en la vista previa y en el
  mapa. Guardarlas, recargar y verificar que los presets anteriores siguen disponibles.
  Con movimiento reducido, los dos motivos animados muestran una representación estática.
- Dependencias e invariantes: renderizado compartido de Bowerbird, compatibilidad de
  los IDs del catálogo, permisos de apariencia y reducción de movimiento del ADR 0008.

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Autorización y aprobación explícitas de JoaquinDiazM: 2026-11-30.
- Resultado: el catálogo compartido incorpora dos paletas, tres motivos y dos contornos.
  Órbitas comparte un foco entre sus cónicas y reinicia la pasada fuera del hexágono.
- Pruebas automáticas: combinaciones del catálogo, trazas de Canvas, contornos alternos,
  foco, retorno fuera de la vista y cuadros estáticos con movimiento reducido.
- Guion de revisión en Debug: con una edición de ensayo aplicada con Órbitas en Inicio,
  iniciar `npm run dev` y abrir `http://127.0.0.1:4173/?profile=debug&debug=1` en Edge
  externo. Comprobar un cuerpo fijo y dos trayectorias con un foco común. El visitante
  desaparece y vuelve por la arista derecha. Activar movimiento reducido para ver la
  escena fija. Repetir con Aristas 1 y Aristas 2 y detener el terminal con Ctrl+C.
- Revisión humana: aprobación anticipada en el chat. El guion queda documentado.

### UPD-073 — Ocultar todas las conexiones en el modo Oculta

- Estado: `publicando`
- Tipo: `bug`
- Versión objetivo: `1.3.6`

#### Solicitud original

En **Ajustes → Visual → Red de aprendizaje → Oculta**, no dibujar ninguna conexión
entre nodos, incluidas las recién desbloqueadas.

#### Especificación elaborada por el agente

- Criterios de aceptación: cambiar a **Oculta** con conexiones ya visibles y completar
  un nodo que desbloquee otro. En ambos casos el mapa queda sin líneas. **Directo** y
  **Total** recuperan sus respectivas vistas al seleccionarlos. El ajuste se conserva al
  volver a abrir ORBIT.
- Invariante: la preferencia controla el dibujo y no altera progresión ni disponibilidad.

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Hallazgo: el filtro actual deja pasar la conexión recién desbloqueada en modo **Oculta**.
- Autorización y aprobación explícitas de JoaquinDiazM: 2026-11-30.
- Resultado: Oculta devuelve una lista de conexiones vacía. Directo y Total conservan
  el resaltado de desbloqueo.
- Pruebas automáticas: desbloqueo directo, cascada y cambio de filtro sin cambiar avance.
- Revisión humana: aprobación anticipada en el chat.

### UPD-074 — Configurar un personaje de bienvenida

- Estado: `publicando`
- Tipo: `feature`
- Versión objetivo: `1.3.6`

#### Solicitud original

Permitir designar un nodo tipo personaje de la zona inicial para que se active
automáticamente la primera vez que se entra a ORBIT con una cuenta nueva.

#### Especificación elaborada por el agente

- Objetivo observable: el docente puede seleccionar en el Editor un personaje activo de
  Inicio o dejar la bienvenida desactivada. Al entrar por primera vez al mapa, se abre
  la interacción habitual del personaje y el jugador decide cómo continuar.
- Decisión: primera entrada al mapa de cada curso por cuenta. En ORBIT Offline se
  usa el perfil local de la demo.
- Criterios de aceptación: habilitar una bienvenida, entrar con una cuenta por primera vez
  al mapa del curso y observar que se abre una sola vez. Cerrar sin completar, recargar
  y volver a entrar sin una nueva apertura automática. Un personaje movido fuera de Inicio
  o retirado se identifica al validar para que el docente pueda cambiar la selección.
- Invariantes: el personaje queda fuera de la Red de aprendizaje. Abrir su interacción
  no lo completa ni otorga recompensas. Elegir un personaje existente no implica escribir
  contenido académico.
- Dependencias e invariantes: edición por curso, aislamiento de identidades y persistencia
  del primer ingreso. Revisar el ADR 0013 si la regla alcanza varios dispositivos online.

#### Preguntas bloqueantes

- Ninguna.

#### Implementación y revisión

- Autorización y aprobación explícitas de JoaquinDiazM: 2026-11-30.
- Resultado: Squid permite elegir un personaje de Inicio. El servidor registra la
  primera entrada sin tocar avance. La demo admite personajes de Inicio incluidos
  en su mapa y usa el guardado de cada perfil. El guardado local o las finalizaciones
  del servidor identifican una visita previa en instalaciones antiguas.
- Pruebas automáticas: curso y perfil aislados, dos sesiones concurrentes, persistencia
  tras reiniciar el servidor, personaje retirado, guardado previo y ausencia de premios.
- Revisión humana: aprobación anticipada en el chat.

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

La última cohorte publicada y archivada es ORBIT 1.3.5.
