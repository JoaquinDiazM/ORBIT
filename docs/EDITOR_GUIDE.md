# Guía de ORBIT Editor

ORBIT distingue dos aplicaciones que comparten la cartografía y el lenguaje visual:

- **ORBIT** se abre desde `index.html` y ofrece exactamente los perfiles locales Estudiante,
  Docente y Debug, con avances separados.
- **ORBIT Editor** se abre desde `editor.html` y permite preparar la disposición y apariencia
  del curso. Su helper de autoría puede validar y aplicar esa
  edición a la fuente y al build; el despliegue y Git siguen siendo pasos externos.

El Editor es una herramienta local para docentes y responsables de contenido. No es un panel de
administración remoto, no publica cambios y no incorpora autenticación. El helper opcional solo
escucha en `127.0.0.1`, escribe la ruta fija de la edición del curso y construye `dist/`; no se
copia al sitio construido. Si `editor.html` se sirve en una red, el control de acceso y la ventana
de mantenimiento pertenecen a la infraestructura que lo aloja.

## Abrir el Editor

Las instrucciones de inicio y aplicación canónicos de esta guía están destinadas al
desarrollador. Los agentes siguen el [procedimiento de autoría aislada](CONTENT_SOURCE_GUIDE.md#procedimiento-obligatorio-para-agentes)
y preservan el perfil, almacenamiento y procesos reales conforme a
[AGENTS.md](../AGENTS.md#autoría-de-contenido-por-agentes).

Con Node.js 24 LTS o posterior y las dependencias instaladas, inicia el servicio canónico desde
un terminal visible de VS Code y abre Editor en Edge externo:

```bash
npm install
npm run dev
```

Abre la URL exacta que imprime la terminal y añade `editor.html`. Normalmente será:

```text
http://127.0.0.1:4173/editor.html
```

El servidor no selecciona otro puerto: si 4173 está ocupado, detén el proceso anterior y vuelve a
ejecutar el comando. Abrir `editor.html` sin query equivale a Docente con acceso completo.
`profile` no carga progreso dentro del Editor: solo selecciona una capacidad local y el alcance
de Bowerbird sobre la misma edición base.

Si la página fue servida por `npm run dev` o `npm run editor:author` compatible, Docente ve
**Detener servidor** al final de General. La primera activación arma una confirmación durante ocho
segundos y la segunda detiene únicamente ese proceso ORBIT. Estudiante y Debug no reciben el
control; un hosting estático o proceso ajeno tampoco puede ser terminado desde el navegador.

Con `dev` estás en **modo normal**: ORBIT y Editor funcionan, y Resumen permite validar y revisar
impacto, pero muestra junto a **Aplicar** que la operación está bloqueada. Con `editor:author`
estás en **modo mantenimiento**: ORBIT queda cerrado y Editor comprueba la sesión antes de
habilitar la confirmación y la aplicación.

## Acceso local por perfil

- **Docente:** `editor.html` o `editor.html?profile=teacher`; dispone de General, Spider, Bee,
  Bowerbird, historial, importación, restauración, exportación y aplicación local asistida.
- **Estudiante:** `editor.html?profile=student`; puede abrir Spider y Bee para consultar nodos,
  conexiones y zonas, además de desplazar, ampliar y encuadrar el mapa. Bowerbird guarda
  sus preferencias personales. Las mutaciones Spider/Bee, historial, importación, restauración y
  exportación del borrador Docente quedan bloqueados. No hay un banner permanente: cada intento
  restringido muestra una alerta temporal, breve y específica.
- **Debug:** `editor.html?profile=debug`; muestra el bloqueo y no crea el modelo editorial.

`?debug=1` no eleva capacidades del Editor. Como cualquiera puede cambiar estas queries, la
matriz no es autenticación ni autorización real; esa protección corresponderá a infraestructura
y cuentas futuras.

## Estado editorial y separación del estudiante

Al comenzar, el Editor carga la edición publicada, migra si corresponde el borrador anterior y
crea un documento Docente independiente. Cada cambio válido se guarda automáticamente bajo:

```text
orbit-editor:v6:electromagnetism-applied
```

El documento `orbit-editor-project` `v6` reúne Spider, Bee y las apariencias Bowerbird que
Docente pretende publicar. Las migraciones puras `v1 → v2 → v3 → v4 → v5 → v6` preservan el mapa:
`v4` incorpora nombres y rótulos de nivel; `v5`, definiciones y ciclo de vida; `v6`, la fuente
académica editable sin duplicar su contenido compilado. Un
esquema o catálogo desconocido se rechaza sin sobrescribir el original.
En ese caso la copia visible de la edición base es de recuperación: las ediciones ordinarias permanecen
bloqueadas hasta que Docente usa **Restaurar** o importa explícitamente un documento válido.

Estudiante no modifica ese documento. Sus elecciones Bowerbird se guardan por separado en:

```text
orbit-bowerbird:v1:electromagnetism-applied:student
```

Si esa clave pertenece a un esquema o catálogo visual futuro, ORBIT conserva su JSON sin
reescribirlo y bloquea temporalmente cambios, restauraciones e importaciones Bowerbird. Así una
versión anterior no degrada preferencias creadas por una versión más nueva.

Ninguna de estas ramas lee, sobrescribe o migra claves `orbit-progress`. Completar lugares,
autocompletar como Docente o usar el debugger de ORBIT tampoco modifica el documento editorial
ni las preferencias personales.

El autoguardado protege frente a una recarga en el mismo navegador y equipo, pero no sustituye una copia versionada. Borrar los datos del sitio, usar otro navegador o cambiar de dispositivo puede hacer inaccesible ese borrador. Exporta JSON con frecuencia y antes de importar, restablecer o desplegar.

## Dos menús retractables

La interfaz conserva el menú general de ORBIT y añade un menú editorial. Ambos pueden minimizarse por separado; el control para volver a expandirlos permanece disponible y expone su estado mediante texto y atributos accesibles.

El menú editorial reúne estas herramientas.

- **Spider**, para mover nodos y editar conexiones.
- **Squid**, para crear, modificar e inventariar nodos.
- **Bee**, para crear, organizar, renombrar y eliminar zonas sin
  mezclarlos.
- **Bowerbird**, para elegir paleta, motivo y contorno dentro de un catálogo versionado.
- **Sacred Ibis**, para editar el Formulario de cada mapamundi.

Minimizar un menú no descarta la selección, el borrador ni el historial. En una ventana estrecha, conviene cerrar el panel que no se esté usando para conservar espacio sobre el mapa.

## Spider: ubicación y Red de aprendizaje

El desplegable **Modo** permite elegir **Mover** o **Conectar** en Spider.
Estudiante puede consultar los mapas y los nodos desde Spider, Squid y Bee.
Docente puede editar el borrador dentro de sus permisos.

### Mover un nodo

Con ratón o puntero:

1. Activa **Spider**.
2. Selecciona el nodo en el mapa o en la lista editorial.
3. Arrástralo hasta la posición deseada dentro de su hexágono.
4. Suelta el puntero para confirmar la operación.

El Editor guarda la posición como `areaId + offset {x,y}` respecto del centro de la zona. Si se suelta el nodo sobre otro hexágono definido, actualiza también su `areaId`; dentro de la zona de destino, el offset queda limitado al margen seguro. La zona y las coordenadas también pueden ajustarse desde el inspector y confirmarse con **Aplicar posición**.

Con teclado, selecciona el nodo desde la lista, enfoca el mapa y usa las flechas para desplazarlo.
`Shift` + flecha aplica un paso mayor. Los nodos pendientes de reubicación aparecen como
**Sin zona** en el selector. Para colocarlos, elige una zona y pulsa **Aplicar posición**.

### Añadir o retirar un nodo académico

Solo las lecciones (`lesson`) y misiones (`mission`) pueden pertenecer a la Red de aprendizaje.
El inspector indica si el nodo seleccionado pertenece a ella y ofrece **Retirar de la red** o
**Añadir a la red**. Retirar conserva el lugar, contenido, zona y offset, pero elimina sus
conexiones incidentes. Personajes, gadgets y transportes son laterales; Base y Debug conservan
sus políticas especiales. Todos permanecen fuera de la red y nunca muestran ese control.

En **Conectar**, selecciona una lección o misión de la Red y pulsa **Usar como raíz**.
Taller Vectorial es la raíz de las ediciones anteriores. **Validar** exige que la raíz elegida
carezca de prerrequisitos, que los demás nodos académicos activos tengan predecesores y que
todo el recorrido académico y territorial sea alcanzable. La elección guarda el ID elegido.
Puedes reorganizar las conexiones paso a paso en el borrador.

### Conectar nodos

Una flecha siempre se interpreta como:

```text
prerrequisito ─────────▶ destino
```

Spider edita todas las conexiones de la Red de aprendizaje: crear `A → B` significa que el
destino `B` requiere que `A` esté completado. Fuente y destino deben pertenecer a la red.
Selecciona primero la fuente, inicia **Conectar** y elige el destino. La interfaz identifica
ambos extremos antes de confirmar.

Todas las conexiones confirmadas se dibujan en amarillo brillante y continuo. No existe una
segunda clase derivada de conceptos o recompensas: cada flecha de la lista puede retirarse. Las
puntas mantienen siempre la dirección prerrequisito → destino.

Spider rechaza y anuncia:

- conexiones de un nodo consigo mismo;
- conexiones duplicadas;
- conexiones que formarían un ciclo;
- extremos inexistentes, laterales, fuera de la red o una operación incompleta.

Durante una reorganización sí puede existir temporalmente más de una raíz o una rama
inalcanzable. **Validar** y **Aplicar** permanecen bloqueados hasta recuperar la raíz única y la
alcanzabilidad integral.

Esta política conserva una única fuente de verdad: el documento `v6` declara explícitamente la
pertenencia y conexiones académicas; conceptos y recompensas continúan como resultados.

## Squid: autoría e Inventario

El desplegable **Modo** reúne **Crear**, **Modificar** e **Inventario**.

### Crear y modificar

**Modificar** muestra el ID estable como solo lectura y permite cambiar `title` y `shortTitle`
de `lesson`, `mission` y `npc`. **Editar contenido** abre la fuente académica con diagnósticos,
plantillas y preview. La [guía de fuente](CONTENT_SOURCE_GUIDE.md) explica la sintaxis, el
borrador recuperable y la matemática delimitada. Renombrar conserva el cuerpo.

**Frase del mapamundi** guarda una línea breve de invitación en el borrador del nodo
activo. Se muestra en ORBIT al acercar el mapa. Puedes dejarla vacía para retirarla.
En un servidor docente, la cuenta administradora abre **ORBIT Editor → Cursos** y
usa **Cargar frases del mapamundi**. La publicación se realiza durante el mantenimiento
del curso. Los docentes asignados usan Squid y el flujo normal de publicación.

Los agentes realizan la autoría y el preview en esa UI real; datos/JSON externos, modelos/API
y pruebas headless no sustituyen el recorrido. El
[procedimiento obligatorio](CONTENT_SOURCE_GUIDE.md#procedimiento-obligatorio-para-agentes)
define cómo aislarlo, registrar limitaciones, volver a comprobar una corrección autorizada y
exportar para revisión humana. Sin UI o aislamiento comprobado, autoría y preview quedan
pendientes.

**Crear** admite los mismos tres tipos. ORBIT asigna un ID monotónico `new-node-NNNN` que no
depende del título y nunca vuelve a utilizarse. Una lección o misión nueva contiene una etapa y
una alternativa genéricas válidas; un NPC contiene contexto y cierre `acknowledge`, no una
pregunta evaluativa. Elige el tipo y una zona desde los controles o inicia la colocación y haz
clic en un hexágono. El contenido genérico puede aplicarse para probarlo en ORBIT, pero todo nodo
académico activo debe conectarse antes de que la validación lo acepte. **Importar nodo** anuncia
**Próximamente** y no afecta la importación del proyecto editorial completo.

### Inventario y borrado

En **Modificar**, el selector **Personaje de bienvenida en Inicio** elige un personaje activo
de Inicio o deja el curso **Sin bienvenida**. La interacción se abre al entrar por primera vez
al mapa, una vez por cuenta y curso. Conserva sus reglas habituales de confirmación y avance.
Elige otro personaje o desactiva la bienvenida si retiras el nodo o lo mueves fuera de Inicio.
En **ORBIT Offline**, la bienvenida se elige entre los personajes de Inicio presentes en la demo
y se muestra una vez por perfil local. Restablecer el avance de la demo permite repetirla.

**Inventario** filtra por ID, título o tipo y separa tres operaciones:

- **Retirar de la Red** conserva el lugar activo y su posición, pero elimina sus aristas.
- **Guardar en Inventario** retira el lugar del mapamundi activo y enumera todas las conexiones
  incidentes que se eliminarán. No conserva conexiones suspendidas.
- **Borrar definitivamente** está disponible para nodos editables sin protección de borrado.
  El basurero de la fila activa inicia la confirmación con sus conexiones afectadas. También
  se puede borrar un nodo guardado. El ID queda reservado.

Al reinsertar, el nodo conserva ID, tipo, nombres y contenido. Escoge una zona o
haz clic en un hexágono. Una lección o misión vuelve a la Red sin aristas y debe
reconectarse en Spider. Transporte, gadget y Debugger se pueden guardar y
reinsertar. Sus datos y acciones permanecen protegidos. El personaje **ORBIT**
conserva el ID del nodo Base de versiones anteriores.

En **ORBIT Offline**, pulsa **Volver a ORBIT** para ver el Inventario guardado
en el mapa incluido, sin perder tu avance. Si reinsertas en una zona que solo
existe en el borrador de Bee, el nodo reaparece en su posición del mapa incluido.
Para un curso del servidor, activa **Mantenimiento**, valida el borrador,
publica el cambio y desactiva **Mantenimiento** para reabrir el acceso.

## Sacred Ibis y Formulario

El Formulario es parte de la edición de cada mapamundi. En **Sacred Ibis** elige un modo
en la lista superior.

- **Crear** abre una plantilla de fórmula, símbolo o constante. Conserva `@orbit 1` y el
  bloque `orbit:reference`. Escribe matemáticas en `tex`. Dentro de una cadena JSON,
  duplica la barra de comandos TeX, como `"\\alpha"`. La tarjeta o tabla debajo de la fuente
  muestra el mismo formato que verá un estudiante cuando la entrada esté disponible.
- **Modificar** abre la fuente de una entrada existente y conserva su asignación y estado.
- **Asignar** ofrece **Desde el inicio** y los nodos académicos activos del mapamundi.
  La entrada se desbloquea con la completación del nodo elegido. Si lo retiras, la entrada
  sigue bloqueada hasta que el docente la reasigne, la guarde o la elimine.
- **Inventario** permite guardar entradas fuera del Formulario, restaurarlas y eliminarlas.
  Las entradas guardadas conservan su fuente y asignación para recuperarlas más tarde.
  Los modos que consultan el catálogo admiten búsqueda y **Mostrar todas (A–Z)**.

Exportar, importar y publicar incluyen el catálogo. ORBIT lee el catálogo de la edición
activa o de la edición que el curso tenga guardada para jugar offline.

## Bee: organización libre de zonas

1. Abre **Bee** y selecciona una zona en el mapa, o escribe su nombre, ID o
   coordenadas en **Buscar zona** y elígela en **Zona**. Con **Agregar zona
   contigua**, elige uno de sus lados libres. En el Editor local Docente,
   **Nuevo curso** abre un borrador con un hexágono para exportar a Administración.
2. Arrastra una zona a una celda libre o cambia sus coordenadas **q** y **r**.
   Se conservan su ID y la posición relativa de los nodos. **Guardar nombres**
   cambia el título y la etiqueta breve.
3. **Usar como punto de inicio** asigna la aparición y apertura inicial a la
   zona seleccionada. Tras cambiar el inicio, Campamento Base se puede eliminar
   como cualquier otra zona.
4. **Eliminar zona** pide confirmación y permite dejar sectores desconectados y
   nodos pendientes de reubicación. Usa **Spider → Mover** para asignar una zona a
   cada nodo activo. Los nodos guardados siguen en **Squid → Inventario**, donde
   puedes elegir una zona al reinsertarlos. Todos los cambios se pueden deshacer y rehacer.

Los cursos existentes conservan su cartografía al abrirse. Los mapas viejos
pueden editarse con las mismas herramientas. Para aplicar o publicar el borrador,
**Validar** exige conectar sus sectores con Inicio, ubicar los nodos activos y
preservar la alcanzabilidad de la Red de aprendizaje y del mapa.

## Bowerbird: apariencia por zona

Bowerbird permite elegir una paleta, un motivo y un contorno para cualquiera de las 19 zonas.
Los controles usan IDs del catálogo visual `v1`; un preset desconocido se rechaza antes de
guardarse. La herramienta nunca cambia coordenadas, lugares, requisitos, concesiones ni
progreso.

**Cruz del Sur** y **Red espacial curvada** son motivos estáticos. Al abrir ORBIT Editor,
los motivos móviles muestran una pose fija. Activa **Animar motivos en el Editor** en
Bowerbird para ver el movimiento. El ajuste se recuerda en el navegador y el movimiento
reducido del sistema tiene prioridad. El motivo elegido se exporta con la zona.

El alcance depende del perfil:

- **Docente** edita la apariencia publicada dentro del documento común `v6`. Esos cambios
  participan en deshacer/rehacer, importación, exportación, diff y aplicación.
- **Estudiante** edita únicamente sus overrides personales. No cambia el historial ni el JSON
  Docente y sus preferencias se conservan durante una aplicación del curso.
- **Debug** no entra al Editor y no carga preferencias personales.

ORBIT resuelve la apariencia con la precedencia **personal Estudiante → publicada → canónica**.
Esta precedencia no elude la progresión: una zona bloqueada conserva la representación neutral y
solo revela su apariencia resuelta al desbloquearse. Los motivos que podrían animarse obedecen
`prefers-reduced-motion`; la información de estado continúa apoyándose en texto, trazos y
contraste, no solo en color.

## Deshacer y rehacer

Los botones **Deshacer** y **Rehacer** recorren el historial del borrador. También están disponibles los atajos habituales:

- `Ctrl`/`Cmd` + `Z`: deshacer;
- `Ctrl`/`Cmd` + `Shift` + `Z`: rehacer;
- `Ctrl` + `Y`: rehacer en plataformas que usan esa convención.

Mover, renombrar, crear, inventariar o reinsertar un nodo; añadirlo o retirarlo de la red;
crear o quitar una conexión; modificar una zona o el punto de inicio; y ajustar apariencias
Docente cuentan como operaciones completas. El autoguardado registra el resultado de
deshacer o rehacer. Importar otro archivo o restablecer la cartografía inicia un nuevo historial
para evitar combinar estados de procedencias distintas. Las preferencias Bowerbird Estudiante no
forman parte de este historial compartido.

**Borrar definitivamente** es la excepción deliberada: crea un tombstone y no puede revertirse
con Deshacer, Rehacer, Restaurar ni importar una copia anterior. Si Deshacer encuentra un snapshot
que intentaría revivirlo, conserva el tombstone y lo explica en el aviso de resultado.

Los atajos del historial editorial no interceptan la edición de campos de texto o coordenadas: dentro de un `input`, `select` o `textarea`, `Ctrl`/`Cmd` + `Z` conserva el comportamiento nativo del control.

## Exportar e importar

**Exportar JSON** descarga una instantánea versionada del documento Docente. El archivo identifica
su tipo (`orbit-editor-project`), esquema `v6`, catálogo visual, curso y versión de datos base;
contiene nombres, coordenadas y apariencias de zonas, el punto de inicio, definiciones y ciclo de
vida de nodos, tombstones, `areaId + offset` y
`learningNetwork.nodeIds + connections`. No contiene respuestas de usuarios, progreso ni preferencias
Bowerbird Estudiante.
Descargarlo no modifica la edición que usa ORBIT.

Solo los formatos heredados `v1`–`v4` pueden descartar con advertencia IDs desconocidos al
migrarse. En el documento vigente, un ID de zona o lugar desconocido se rechaza sin reemplazar el borrador. Si
una migración restaura entidades ausentes o rebasa otra versión base, el Editor abre **Resumen**,
muestra cada advertencia y conserva el detalle hasta la siguiente edición. Un JSON incompatible,
malformado o estructuralmente inválido no reemplaza el
borrador previo; si el valor ya persistido no puede interpretarse al iniciar, ORBIT abre una
copia de la edición base sin sobrescribir el texto local dañado. Mientras ese raw esté protegido, las
mutaciones normales fallan con una explicación; **Restaurar** o importar un documento que supere
el saneamiento estructural lo reemplaza de forma explícita y reactiva el autoguardado.

El documento normalizado no puede superar 900 000 bytes. Este margen garantiza que todo
borrador aceptado quepa también en la solicitud local de **Aplicar**; si se alcanza, **Validar**
lo marca como error antes de iniciar cualquier escritura.

**Importar JSON** permite continuar un borrador o revisar el trabajo de otra persona. El Editor
valida estructuralmente esquema, catálogo, IDs, coordenadas, conectividad, offsets, apariencias y
conexiones antes de reemplazar el estado local. Puede aceptar una red académicamente incompleta
para continuar reparándola; **Validar** y **Aplicar** permanecen bloqueados hasta recuperar la
raíz única y la alcanzabilidad integral. Exporta el documento actual antes de importar: una
importación que falla el saneamiento debe dejarlo intacto. Importar, restaurar, deshacer y rehacer
requieren Docente. Estudiante no puede importar ni exportar el documento del curso y tampoco
puede reemplazar ni modificar el borrador Docente; sus preferencias Bowerbird permanecen en su clave
personal separada.

Una carga externa puede adelantar `nextLocationSequence` como máximo 10 000 reservas respecto del
high-water confiable de la edición base o de la sesión actual. Un salto mayor se rechaza
atómicamente y no reemplaza el borrador; un contador inferior se eleva para no reciclar IDs. Las
publicaciones sucesivas pueden continuar avanzando porque cada edición validada pasa a ser el nuevo
piso confiable.

## Validar, revisar impacto y aplicar localmente

La revisión y aplicación canónicas siguientes corresponden a JoaquinDiazM u otro desarrollador,
en Edge externo y con el servicio iniciado desde un terminal visible de VS Code. El agente
entrega el borrador exportado y la evidencia de su autoría aislada; no opera el perfil real ni
ejecuta **Aplicar** sobre el curso canónico. Desde que el desarrollador valida hasta que comunica
el resultado de aplicación, el agente no modifica fuente, build, cola ni Git. Si cambia la
revisión o el digest, se informa y se prepara de nuevo el handoff sin sustituir silenciosamente
el borrador humano.

La aplicación asistida requiere el helper local, pero no un checkout limpio. Los demás cambios
del repositorio permanecen intactos y la fuente canónica que será reemplazada se guarda
automáticamente en `.orbit-editor-backups/`. Cierra las demás pestañas de ORBIT y ejecuta desde
la raíz:

```bash
npm run editor:author
```

Abre exactamente la URL `127.0.0.1` que imprime la terminal. Un servidor iniciado con
`npm run dev`, GitHub Pages u otro origen permite al perfil Docente editar y exportar, pero no
aplicar fuentes. Resumen identifica el modo normal y mantiene deshabilitadas tanto la
confirmación como **Aplicar**, incluso después de una validación correcta.

Después de detener `dev` e iniciar `editor:author`, la misma pestaña de Editor vuelve a comprobar
el servicio al recuperar foco, al volver desde segundo plano y mediante reintentos mientras el
origen no responde. El plan ya validado se conserva si el borrador no cambió; no es necesario
repetir la validación. **Volver a comprobar servicio** fuerza un sondeo inmediato y muestra el
origen y el código del fallo si el servicio sigue sin poder identificarse. En mantenimiento,
ejecuta `npm run check:edition` sobre una copia temporal del candidato. La comprobación valida la
edición y genera su build. Mientras se ejecuta muestra su estado y mantiene bloqueada la
aplicación. `npm run check` sigue siendo la verificación completa para entregas y publicaciones.

La copia contiene los insumos del validador y el build. Su build y caché npm se retiran al
terminar, también si falla; fuente, dist y progreso canónicos permanecen intactos. Un fallo muestra
el diagnóstico de las pruebas, incluidas sus salidas stdout y stderr. El resultado aprobado queda
ligado al borrador y a la sesión actual: editar, perder la conexión o reiniciar el helper exige
volver a comprobar. Un cambio del repositorio durante la prueba invalida su resultado.

El origen de mantenimiento es fijo: `http://127.0.0.1:4173`. No cambies `PORT` y detén primero
`npm run dev`; usar otro puerto separaría los Web Locks y los tres progresos locales que deben
reiniciarse. Solo puede existir un helper por checkout. Si una interrupción deja un journal,
ORBIT completo queda temporalmente bloqueado, pero `editor.html` permanece disponible para
finalizar o revertir desde Resumen.

En mantenimiento no se sirve ninguna variante de ORBIT: raíz, Estudiante, Docente, Debug y sus
módulos de arranque responden `503`; Editor, sus recursos y la API local permanecen disponibles.
Si una pestaña de ORBIT quedó abierta al detener `dev`, detecta la aparición de autoría, congela
la interfaz, libera su bloqueo compartido y recarga hacia esa barrera. Cierra igualmente las
demás pestañas antes de aplicar; el mecanismo coordina este navegador/origen, no otros equipos.

El helper no acepta apagarse desde la interfaz mientras ejecuta una comprobación, una aplicación o existe un
journal pendiente. Finaliza o recupera primero la transacción. Fuera de esas fases, el apagado
controlado responde al navegador, cierra el listener, libera el lock del helper y permite volver
a ejecutar el comando en 4173.

En **Resumen**, el flujo seguro es:

1. **Validar** el documento completo. La validación materializa las zonas y lugares activos,
   comprueba niveles, offsets, IDs, raíz única, conexiones, ciclos,
   adyacencia y alcanzabilidad total, y liga el plan al digest del borrador actual.
2. Revisar el **diff** de zonas y punto de inicio, nodos creados/renombrados/inventariados/restaurados/
   eliminados, posiciones, conexiones y apariencias, junto con la tabla de impacto
   de Estudiante, Docente y Debug. Cada fila informa si el guardado es legible y cuántos lugares
   completados y conceptos adquiridos se eliminarán.
3. Pulsar **Volver a comprobar servicio** en mantenimiento y esperar la comprobación aprobada del
   borrador. También puede pulsarse antes de **Validar**: calcula el plan y después comprueba la
   copia. Un fallo se muestra aquí, antes de reemplazar archivos o reiniciar perfiles.
4. Leer el alcance del reinicio y activar la confirmación accesible en línea. Una edición posterior
   invalida el plan y su comprobación; hay que revisar y comprobar de nuevo.
5. Elegir **Aplicar**. El helper verifica que la revisión anterior coincida, escribe de forma
   atómica `public/data/courses/electromagnetism-applied.edition.json` y ejecuta
   `npm run check:edition` sobre la revisión instalada. Después el navegador instala la edición
   y reinicia los tres perfiles. El helper cierra el journal al completar ambas partes.

Los rechazos de sesión, revisión o bloqueo aparecen junto al control y también como
alerta temporal; una respuesta positiva ya no puede quedar visualmente como un botón inerte.

El reinicio total elimina logros, posición, transporte activo, ajustes y overrides de depuración
de Estudiante, Docente y Debug, incluidas sus claves legadas compatibles. Conserva el documento
Docente `v6`, las preferencias Bowerbird Estudiante y cualquier dato no relacionado. Nunca usa
`localStorage.clear()`.

Si falla la validación, la comprobación o el build, no se instala la edición. Si una interrupción
ocurre entre sistema de archivos y navegador, el journal y el respaldo permiten que Resumen
continúe la aplicación pendiente o restaure fuente y build. No inicies otra aplicación mientras
exista una recuperación pendiente. El helper no consulta ni muta Git: no crea commits, no ejecuta
`git add` y no hace push. Cada aplicación conserva además la copia persistente anterior; puedes
eliminar respaldos antiguos después de confirmar el cambio en Git.

Después de aplicar, detén `editor:author`, inicia `npm run dev`, recorre ORBIT en Estudiante,
Docente y Debug, revisa `dist/build-info.json` y publica mediante el flujo normal del repositorio.
Aplicar localmente no despliega el sitio.

## Controles y accesibilidad

- Todos los botones y listas editoriales admiten navegación con `Tab` y activación con `Enter` o `Espacio`.
- Los movimientos de nodos disponen de flechas como alternativa al arrastre.
- Los cambios, rechazos y selecciones se anuncian por texto; color y posición no son la única señal.
- Los estados de los menús retractables se exponen mediante `aria-expanded`.
- `Esc` cancela una conexión o un arrastre pendiente sin confirmar cambios parciales.
- La reducción de movimiento del sistema elimina transiciones y motivos animados prescindibles,
  sin cambiar las reglas editoriales.

## Alcance y limitaciones actuales

El Editor permite autoría académica, cartográfica y visual local. Todavía no permite:

- crear nuevas figuras interactivas o medios remotos desde la fuente académica;
- crear o eliminar zonas, conceptos o recompensas;
- mover zonas a celdas ocupadas o dejar grupos de zonas desconectados;
- gestionar varias rutas o cursos;
- colaborar simultáneamente entre dispositivos;
- autenticar o proteger realmente los perfiles locales;
- crear commits, preparar el índice, hacer push o publicar automáticamente;
- cargar imágenes o assets Bowerbird arbitrarios: las opciones pertenecen al catálogo versionado.

La autoría académica restringida se define en el
[ADR 0011](decisions/0011-academic-source-and-content-authoring.md). La publicación remota y la
arquitectura multicurso requieren contratos y revisiones posteriores. Consulta también [Arquitectura](ARCHITECTURE.md), [Diseño del mundo y la
Red de aprendizaje](WORLD_AND_KNOWLEDGE_DESIGN.md), [Checklist de QA](QA_CHECKLIST.md), [ADR
0007](decisions/0007-static-local-editor.md) y [ADR
0008](decisions/0008-scoped-appearance-and-local-course-application.md), enmendados por [ADR
0009](decisions/0009-single-learning-network.md) y [ADR
0010](decisions/0010-editorial-entities-and-map-metadata.md).
