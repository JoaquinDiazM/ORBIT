# Guía de ORBIT

Esta guía describe **ORBIT** en `index.html`. Puede abrirse en modo estático con perfiles
locales, o mediante el servidor docente de la 1.0.0 alfa con una cuenta del curso. La autoría
se realiza en `editor.html`; consulta la [guía del Editor](EDITOR_GUIDE.md) y, para cuentas,
Owl y publicación online, la [guía del servidor](SERVER_GUIDE.md).

## Entrar al curso online

Abre el enlace de tu docente e ingresa con el alias y contraseña que te entregó. No hay registro
abierto. Tu cuenta estudiantil pertenece a un curso; para otro curso necesitas otra cuenta.
El rol lo determina el servidor y no se cambia mediante el selector de perfiles o la URL.

La barra de sesión identifica cuenta y curso y muestra si el avance está sincronizado o quedan
finalizaciones pendientes. El docente ve avance y finalización en Owl, sin tus respuestas ni
intentos. Si caduca la sesión, vuelve a ingresar con la misma cuenta; un fallo de conexión no
borra el avance del dispositivo.

Para estudiar sin conexión, entra primero al curso con red y comprueba la preparación de recursos
en **Aplicación** y la copia del curso. Después puedes elegir el acceso offline de ese dispositivo.
El acceso offline no valida una contraseña contra el servidor. Al volver la conexión, ORBIT comprueba
la cuenta y la edición antes de sincronizar; si informa una incompatibilidad, conserva la copia
y sigue sus indicaciones de recuperación.

Desde Edge/Chrome puedes instalar ORBIT en una ventana propia. **Cerrar sesión** o **Cerrar acceso
offline** retira el acceso a la copia, conservando finalizaciones pendientes para la misma cuenta.
Evita preparar acceso offline en navegadores compartidos. Instalación, mantenimiento y tratamiento
de datos se explican en la [guía del servidor](SERVER_GUIDE.md).

## Abrir el modo estático

Para ejecutar el clon local, sigue la [preparación del entorno](DEVELOPMENT.md#preparar-el-entorno)
y abre `http://127.0.0.1:4173/`. El origen es fijo; no añadas `editor.html` si deseas recorrer
el curso. La guía de desarrollo explica los modos de servicio y qué hacer si el puerto está ocupado.

El selector de la cabecera ofrece exactamente tres perfiles. **Estudiante** es el modo por
defecto. **Docente** conserva las mismas reglas curriculares, pero autocompleta al interactuar
una lección o misión que exige respuesta y abre su contenido ya completado para revisión. No
autocompleta lecturas, personajes u otros encuentros no evaluativos. **Debug** habilita la
Terminal de Cartografía, `F2`/`` ` `` y `window.OrbitDebug`; esas superficies no aparecen ni
pueden interactuarse en los otros dos perfiles. Son modos locales, no cuentas autenticadas.

## Objetivo de la demostración

Recorre el mundo, completa lecciones y misiones y adquiere conceptos. La Red de aprendizaje hace
elegibles nuevos nodos académicos; una zona vecina se abre cuando contiene uno de ellos. Sus
personajes, gadgets y transportes quedan disponibles para interactuar sin formar parte de la red.

La edición vigente materializa 19 zonas y 30 lugares activos; conserva además un lugar creado en
Inventario, fuera del runtime. La Estación de la Carta de Smith es opcional y no cambia el camino
necesario para completar la demostración.

El contenido actual es una demostración de mecánicas y estructura. No constituye todavía un curso completo.

## Progreso del HUD

La cabecera muestra una barra **Progreso** con el porcentaje de conceptos adquiridos en el
perfil activo. El valor se redondea al entero más cercano y va de `0 %` a `100 %`; no representa
el porcentaje de una misión individual. Para tecnologías de asistencia, la misma barra anuncia
también el conteo equivalente —por ejemplo, «35 %; 7 de 20 conceptos adquiridos»—. Cambiar de
perfil o reiniciarlo actualiza el indicador desde su propio avance, sin crear un guardado nuevo.

## Movimiento

En escritorio puedes ampliar las ventanas derechas arrastrando su borde izquierdo. Con teclado,
enfoca ese borde con Tab y usa las flechas izquierda/derecha; Shift aumenta el paso. Inicio o
**Restaurar ancho** recupera el tamaño predeterminado. El ancho se recuerda por producto y se
ajusta al espacio disponible; en móvil se conserva la ventana compacta.

- `WASD` o flechas: mover al personaje libremente.
- `Ctrl` + clic primario sobre un hexágono: saltar a su centro si esa zona ya está abierta.
- `Ctrl` + flecha, con foco en el mapa: saltar al centro de la zona abierta más cercana en esa
  dirección.
- Rueda del ratón: acercar o alejar la cámara.
- `E` o espacio: interactuar con el lugar más cercano.
- `Esc`: cerrar la ventana superior de la pila.

Las líneas luminosas indican fronteras transitables. Las barreras marcadas con candados separan una zona abierta de una zona todavía bloqueada.

## Navegación Global y Directa

En **Ajustes → Visual → Navegación** puedes elegir:

- **Global:** conserva el mapa completo y sus posiciones habituales; es el modo inicial.
- **Directa:** sitúa la zona actual en el centro y la rodea de hasta seis zonas. Prioriza las
  relacionadas por la Red, después Base si cabe y finalmente otras zonas con una selección
  estable. Puedes caminar hacia las vecinas abiertas; al entrar, el mapa se reorganiza.

Cambiar de modo conserva tu zona, posición y progreso; no abre ni cierra regiones. En Directa,
**Volver a la zona anterior** permite regresar durante la sesión aunque esa zona no aparezca
entre las nuevas vecinas. La elección del modo se guarda; el historial de regreso no.

Esta opción es independiente del filtro **Oculta / Directo / Total**, que solo cambia las
flechas de la Red. Si una edición histórica no admite Directa por tener demasiadas relaciones
entre zonas, el panel explica el motivo y Global sigue disponible.

## Progresión normal sugerida

1. Visita el **Taller Vectorial** en Campamento Base.
2. Cruza al **Altiplano Electrostático** y completa el Observatorio de Coulomb.
3. Explora en paralelo Circuitos y Ecuaciones Diferenciales; continúa por Magnetismo, Maxwell —que incorpora Inducción— y Ondas.
4. Recorre el segundo anillo de doce aplicaciones: entre ellas Antenas, Líneas de Transmisión, Guías de Onda, Máquinas Eléctricas y Fourier.
5. Integra esas ramas en Radioastronomía, Comunicaciones y el enlace lunar.

También existen recompensas opcionales que no son necesarias para abrir la siguiente zona.

## Zonas y Red de aprendizaje

Desde **Contenido**, puedes abrir dos paneles independientes.

- **Zonas:** regiones abiertas o bloqueadas por adyacencia y elegibilidad académica.
- **Red:** lecciones y misiones conectadas en dirección prerrequisito → destino. También se abre con `K`.

El panel **Zonas** incluye la exploración lateral y el inventario. El mundo no obliga a caminar por
las conexiones: la red controla elegibilidad académica, no la trayectoria física dentro de una zona.

## Visualización de la red

En el menú lateral, **Ajustes → Visual** abre el panel que configura las guías de la Red de
aprendizaje que se superponen sobre el mapamundi:

- **Oculta:** muestra únicamente la conexión que produjo el último desbloqueo de esta sesión. Si todavía no ocurrió uno, no dibuja conexiones.
- **Directo** (inicial): muestra todas las conexiones elegibles dentro de un mismo hexágono o entre dos hexágonos que comparten frontera.
- **Total:** muestra todas las conexiones elegibles entre lugares visibles, aunque sus hexágonos no sean vecinos.

Los pulsos recorren los arcos desde el prerrequisito hacia el destino. El arco amarillo continuo une dos nodos completados. El amarillo tenue a trazos, con pulsos más pequeños, va de un nodo completado a uno completable. El gris a trazos cortos va de un nodo completable a uno visible que aún está bloqueado. La leyenda de **Ajustes → Visual** muestra los tres arcos. Con movimiento reducido se dibujan estáticos. La etiqueta **NUEVO** identifica la relación causal del último desbloqueo durante la sesión. El nivel visual se guarda en el perfil y se puede cambiar sin alterar el progreso.

## Ventana principal y menú secundario

Al interactuar con un lugar, su ventana principal aparece a la derecha. El menú izquierdo puede mantener abierta a la vez una única ventana secundaria:

- **Contenido**, que despliega **Red** y **Zonas**;
- **Formulario**, que despliega **Fórmulas**, **Constantes** y **Símbolos**;
- **Gadgets**, con acceso directo a las herramientas;
- **Ajustes**, que despliega **Visual**, **Sonido** y **Ayuda**.

En escritorio puedes consultar esos paneles con la misión o lección actual abierta. Usa **Contraer menú** para mostrar solo iconos y vuelve a pulsar el mismo control para expandirlo. Los grupos se abren con clic, `Enter` o espacio. Al cerrar una vista, el foco vuelve a su acceso. `Esc` cierra primero el panel visible y después el último grupo abierto.

El botón del borde superior pliega o vuelve a mostrar el estado de la expedición. Los atajos de
Windows se consultan en **Ajustes → Ayuda**. En Android, **>>** vuelve al lanzador.

**Símbolos**, **Constantes** y **Fórmulas** muestran las entradas disponibles y las condiciones
de las todavía bloqueadas. **Símbolos** reúne también las definiciones de magnitudes y
operadores. **Fórmulas** incluye el campo conservativo y sus teoremas.

Las lecciones extensas se dividen en etapas. Una lectura habilita **Continuar**; una actividad habilita la etapa siguiente solo después de una respuesta correcta. Una vez completado el lugar, todas sus etapas quedan disponibles para revisión.

## Gadgets y transportes

- Abre **Gadgets** para usar la calculadora científica, disponible desde el
  inicio, y las herramientas que hayas adquirido.
- El **Depósito del Explorador de Campos** queda disponible en Campamento Base; interactuar y
  completarlo habilita un explorador cartesiano 2D en ese
  panel. Puedes escribir las componentes `Fx(x,y)` y `Fy(x,y)` y ajustar el dominio sin ejecutar
  JavaScript; los parámetros son efímeros y no modifican tu progreso.
- La **Estación de la Carta de Smith** queda disponible cuando se abre su zona; interactuar con
  este lugar lateral revela el esqueleto estático de la carta. Esta primera versión sirve como apoyo
  visual y no calcula todavía adaptaciones de impedancia.
- `T` alterna entre los transportes disponibles.

Los transportes cambian la velocidad de exploración, no los prerrequisitos académicos. La
calculadora no necesita recompensa; las otras herramientas muestran su condición de desbloqueo
en el mismo panel y nunca son la única señal de una concesión.

## Audio y ecuaciones

El ambiente comienza solo después de tu primer clic o tecla. **Ajustes → Sonido** abre dos controles independientes: **Ambiente** e **Interfaz y efectos**. Llevar uno a `0 %` silencia únicamente esa categoría; ambos valores se guardan en el perfil.

Las interacciones ordinarias solicitan el cue de confirmación predeterminado. Si una acción tiene un cue específico —por ejemplo, una finalización que abre una zona—, ese cue sustituye al predeterminado: nunca deben superponerse los dos. Las mismas acciones conservan siempre una indicación visual aunque el volumen esté en cero o el recurso no esté disponible.

El debugger permite probar los seis recursos: ambiente, cambio de hexágono, interacción, clic
de interfaz, zona desbloqueada y teletransporte. Sus procedencias y licencias se conservan en
[la atribución de audio](../public/assets/audio/ATTRIBUTION.md).

Las ecuaciones se escriben en TeX, se muestran con tipografía matemática y exponen MathML para tecnologías de asistencia.

## Contenido destacado

El **Observatorio de Coulomb** se recorre en cinco etapas. Su laboratorio permite mover exactamente tres cargas mediante puntero o teclado; la cuarta etapa desarrolla la relación conservativa mediante siete intervenciones guiadas.

La **Estación de Superconductividad** contiene dos lugares complementarios. Heike Kamerlingh Onnes aporta contexto histórico y un botón para registrar el encuentro, sin preguntas ni calificación; al completarlo aparecen fórmulas introductorias en el **Formulario**. El **Laboratorio de Transición Superconductora** es el punto de aprendizaje separado: allí se realiza la actividad evaluable y se adquiere el concepto de la zona. Los IDs internos heredados de zona, concepto y Onnes se conservan para no invalidar perfiles anteriores.

## Guardado del modo estático

El progreso se guarda automáticamente y por separado para cada perfil.

Estudiante, Docente y Debug:

```text
http://127.0.0.1:4173/?profile=student
http://127.0.0.1:4173/?profile=teacher
http://127.0.0.1:4173/?debug=1&profile=debug
```

Usa en los tres casos el mismo origen canónico de `npm run dev`.

Cambiar el selector recarga el perfil elegido, pero no copia logros ni preferencias. Cualquier
nombre desconocido vuelve a Estudiante; no se crean perfiles arbitrarios. El progreso de un
navegador no se sincroniza automáticamente con otro equipo.

El formato vigente es `v4`. Cada guardado identifica el curso y la revisión exacta que lo
produjo, además del perfil. Al abrir Estudiante, ORBIT puede consultar el antiguo perfil `normal`
y las claves `aea-progress`, pero solo conserva esos logros cuando la edición activa declara que
son compatibles. Una edición aplicada con reinicio total crea avances nuevos para Estudiante,
Docente y Debug; un progreso de otra revisión no se reactiva de forma silenciosa.

## Exportar e importar progreso estático

Cambia a Debug, abre el debugger con `F2` y usa:

- **Exportar progreso:** descarga un JSON del perfil actual.
- **Importar progreso:** valida e incorpora un JSON compatible.

Conserva copias antes de probar cambios incompatibles en el contenido.

Este JSON pertenece al progreso `v4` de ORBIT. No es compatible ni intercambiable con un
documento `orbit-editor-project` `v6`: el primero contiene logros y preferencias del perfil; el
segundo contiene fuente académica, cartografía, entidades e inventario, la Red de aprendizaje y
apariencias publicables.

## Relación con ORBIT Editor local

ORBIT Editor se abre en:

```text
http://127.0.0.1:4173/editor.html
```

Sin query, Docente edita nodos, contenido y conexiones con **Spider**, organiza zonas con
**Bee** y prepara apariencias con **Bowerbird**. Con `?profile=student`, puedes recorrer y
consultar Spider/Bee y guardar tu apariencia Bowerbird personal, pero no modificar el curso.
Con `?profile=debug`, Editor permanece bloqueado. Son capacidades locales, no autenticación.

El documento Docente `v6` se guarda separado de los avances. Las preferencias Bowerbird de
Estudiante también permanecen separadas: en ORBIT tienen prioridad sobre la apariencia publicada,
pero una zona bloqueada sigue neutral y los motivos respetan la reducción de movimiento.

Exportar un borrador no cambia el curso. La [guía de Editor](EDITOR_GUIDE.md) explica cómo
crear y editar contenido, importar/exportar y preparar la revisión y aplicación de una edición.
Durante el mantenimiento, ORBIT queda temporalmente bloqueado; la aplicación informa qué
progresos reiniciará y conserva el documento Docente y las preferencias personales.

## Accesibilidad básica

- La interfaz puede manejarse con teclado.
- Los estados no dependen exclusivamente del color.
- Las animaciones respetan la preferencia del sistema para reducir movimiento.

Esta base debe seguir mejorándose con pruebas reales de teclado, lectores de pantalla y contraste.
