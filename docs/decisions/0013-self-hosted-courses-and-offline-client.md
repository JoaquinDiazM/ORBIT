# ADR 0013: servidor docente y cliente instalable con estudio sin conexión

- Estado: aceptado e implementado en 1.0.0 alfa (UPD-027).
- Fecha: 2026-10-31
- Enmienda: ADR 0001, 0003, 0007 y 0008 para el modo online de 1.0.0.

## Contexto

JoaquinDiazM autorizó UPD-027 como único punto de 1.0.0 hasta `en-revision`. Confirmó un
servidor del equipo docente en Windows/Linux, cuentas por alias y contraseña, estudio sin
conexión con sincronización, y una aplicación Windows instalable desde el navegador. El ensayo
de dos máquinas precede al piloto de diez estudiantes, dos docentes y dos cursos plantilla.
El curso completo de Electromagnetismo sigue fuera de esta entrega.

El prototipo estático y sus perfiles no proporcionan autorización entre personas. Tampoco se
puede extender al servidor el reinicio total de perfiles del helper local: el usuario exige
conservar avances y decidir explícitamente las incompatibilidades.

## Decisión

### Dos modos explícitos

Conservar la distribución estática, el Editor offline y el helper local de origen fijo. Añadir
un servidor opcional de cursos con APIs propias y páginas marcadas como online. Un fallo de
conexión nunca concede acceso docente ni transforma una página online en una sesión local.
No se reutilizan tokens, locks o endpoints del helper de desarrollo como autenticación remota.

Cada instancia de curso tiene identidad independiente de su plantilla editorial. Dos cursos
pueden partir del mismo documento conservando IDs académicos; sus cuentas, avances y ediciones
son independientes. Solo se materializan documentos que superen los contratos y la validación
de progresión existentes. Un digest verifica integridad, no autoría ni firma personal.

### Servidor pequeño y portable

Usar Node.js 24 y sus módulos nativos, sin dependencia npm adicional. Persistir un estado
versionado en un directorio privado separado del build, con un único escritor, reemplazo
atómico y recuperación comprobable. Validar el estado y las ediciones al abrirlo. Las copias
incluyen metadatos de formato e integridad; restaurar exige detener el servicio, verificar el
archivo y conservar una copia de seguridad del estado reemplazado. Una restauración cambia la
época de identidad para que un cliente antiguo no resucite progreso o credenciales.

Este diseño cubre un servidor y el piloto pequeño. No ofrece múltiples escritores, alta
disponibilidad ni almacenamiento de red compartido. El directorio de datos no se aloja en
OneDrive u otro sincronizador mientras el servicio esté en uso. Revisar esta decisión antes
de superar estos límites; no añadir una base de datos por anticipación.

### Identidad y permisos

Desde UPD-049, Administración crea y gestiona las cuentas y asigna sus roles por curso.
El alias y la credencial pertenecen a una sola identidad del servidor. Esa identidad puede ser
docente y estudiante en cursos distintos. Cada curso admite un solo rol por cuenta.
Los docentes consultan en Owl los alias de cuentas disponibles y gestionan las matrículas de
estudiantes en sus cursos. Owl muestra el catálogo sin credenciales ni matrículas ajenas.
El catálogo tras ingresar muestra los cursos y el rol de la cuenta. Las cuentas administrativas
son operativas y el monitor muestra avance y finalización.

El esquema de almacenamiento v2 conserva los responsables de cada curso y usa un registro
por matrícula estudiantil con su propia generación de avance. La migración del esquema v1
verifica el respaldo y conserva IDs, hashes, matrículas, progreso y generaciones sin fusionar
cuentas. La siguiente transacción confirmada persiste el esquema v2. Las comprobaciones de
autorización se repiten por curso antes de confirmar una escritura.

Las contraseñas se procesan con scrypt, sal aleatoria individual y parámetros explícitos; no
se pueden recuperar, solo restablecer. Hay límites de peticiones y de recursos criptográficos.
Las sesiones son aleatorias, caducan y usan cookies HttpOnly/SameSite; las mutaciones verifican
origen, formato JSON y protección CSRF. No almacenar contraseñas ni tokens de sesión en el
almacenamiento del navegador o los logs. Servir por HTTPS para Internet o VPN; HTTP se admite
solo en loopback para desarrollo o un túnel autenticado. Una VPN no reemplaza HTTPS.

La [guía de OWASP sobre contraseñas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
documenta scrypt como alternativa cuando no se dispone de Argon2id; se elige el módulo nativo
con un costo equivalente a N=2^15, r=8, p=3 y sal aleatoria de al menos 16 bytes, siguiendo la
[API crypto de Node](https://nodejs.org/docs/latest-v24.x/api/crypto.html).

### Progreso y funcionamiento sin conexión

El servidor almacena como avance académico únicamente finalizaciones por cuenta/curso/revisión.
Owl muestra avance y finalización. El motor deriva conceptos, recompensas y apertura. No sincronizar posiciones,
respuestas, intentos, preferencias personales ni concesiones de Debug. Las escrituras son
idempotentes y no permiten que un curso o una cuenta sobrescriban otros.
UPD-036 guarda los IDs de las etapas superadas de las lecciones en el dispositivo, con la
cuenta, curso, revisión y generación del progreso local. La sincronización y Owl conservan
el contrato de finalizaciones de nodos.

UPD-074 guarda los IDs de cursos ya abiertos por cada cuenta. Una solicitud autenticada y
ligada a la revisión publicada registra la primera entrada al mapa en una transacción y
devuelve, si corresponde, el personaje de bienvenida de Inicio. Cambiar de dispositivo,
revisión o matrícula conserva la marca por cuenta y curso. Para instalaciones anteriores se
reconoce una visita por el guardado local existente o por finalizaciones del servidor. Estudiar
una copia de un curso offline no repite la bienvenida. La demo local usa su guardado por perfil.

Después de un acceso válido, el estudiante puede preparar este dispositivo para estudiar sin
conexión. La copia de curso, el progreso y su identidad se aíslan por servidor/cuenta/curso.
La interfaz explica que los datos quedan en ese dispositivo y exige un acceso offline explícito;
no simula validar una contraseña sin servidor. Al reconectar, vuelve a comprobar sesión,
generación de cuenta y revisión antes de sincronizar. Una respuesta tardía nunca sobrescribe
finalizaciones posteriores ni cambia la identidad activa.

Dar de baja a un estudiante elimina su matrícula y avance de ese curso. La cuenta conserva
sus otros cursos. Una matrícula posterior recibe otra generación. Suspender la cuenta o
restablecer su contraseña revoca sus sesiones en el servidor. Cuando un dispositivo reconecta,
vuelve a comprobar acceso y generación.
Las copias exportadas están bajo custodia del administrador y contienen datos privados; su
conservación y eliminación deben incluirse en la operación del equipo docente.

### Edición y publicación

Los borradores se guardan en el dispositivo por servidor/cuenta/curso. Importar/exportar permite
trasladarlos sin introducir colaboración simultánea. La interfaz distingue guardar borrador
de publicar. La autoría académica mantiene Spider, compilación y preview reales.

Publicar exige mantenimiento explícito, que cierra el acceso y sincronización estudiantiles.
Una copia offline ya descargada puede seguir funcionando y se reconcilia al reconectar.
El servidor valida el documento, comprueba revisión base y calcula un plan ligado a su digest.
Una publicación compatible conserva finalizaciones. Si cambia un contrato académico, elimina
IDs o invalida prerrequisitos, el plan identifica finalizaciones afectadas y exige confirmar su
reinicio parcial. El historial conserva esa decisión para reconciliar clientes antiguos;
revisiones desconocidas se rechazan sin borrar silenciosamente su copia local.

La publicación online no ejecuta Git, no cambia archivos fuente del repositorio ni usa el
coordinador local que reinicia los tres perfiles. La actualización del producto y la de un
curso son operaciones distintas, ambas con copia previa y compatibilidad comprobada.

UPD-036 añade la frase del mapamundi al documento editorial como texto opcional. Docentes
asignados la editan desde Spider. Una cuenta administradora usa un control limitado en la
vista administrativa de ORBIT Editor. Su operación comprueba la cuenta y la revisión en la
transacción, publica durante mantenimiento y solo acepta la frase de un nodo activo. La
publicación exige que las finalizaciones se conserven.

### Aplicación instalable y distribución

Usar PWA para la aplicación Windows, con manifiesto, iconos y caché explícita de recursos.
No introducir Electron, instalador .exe ni motor adicional. La instalación la proporciona
Edge/Chrome y requiere un origen seguro; véanse
[MDN sobre instalación](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
y la [documentación de Edge](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps-chromium/how-to/).
La caché no intercepta ni almacena respuestas de cuentas, sesiones o APIs. La edición offline
se valida y almacena aparte; una actualización de recursos no reinicia avances.

El build y un paquete portable deben ofrecer instrucciones verificables para iniciar,
respaldar, restaurar y actualizar en Windows/Linux. No se contrata ni publica infraestructura
durante esta implementación. La instalación del navegador y el ensayo humano quedan como
revisión aplicable, separados de las pruebas automáticas.

## Alternativas consideradas

- Solo sitio estático: conservarlo como modo offline, pero no satisface cuentas y cursos.
- Backend externo o servicio global: añade proveedores y operación que el usuario descartó.
- Framework de servidor, SQLite externo o Electron: mayores dependencias y empaquetado; no son
  necesarios para un único escritor y el tamaño del piloto. Revisar si cambia la escala.
- UPD-027 usaba una cuenta estudiantil por curso. UPD-049 separa identidad y matrícula para
  compartir credenciales entre cursos y conservar permisos y avances separados.
- Reset total al publicar: contradice la conservación de avance solicitada.

## Consecuencias y regla de revisión

### Actualización asistida del paquete docente

UPD-042 prepara el paquete nuevo junto al anterior con el servidor detenido y mantiene
el bloqueo de la instancia hasta activar el destino. La ruta de datos permanece estable.
El asistente verifica el release o candidato y comprueba que el paquete nuevo puede leer
una copia del estado. El administrador decide si conserva esa copia. La decisión docente
sobre el avance se mantiene en la administración del curso.

La política predeterminada admite clientes compatibles con el contrato del servidor.
La opción de versiones exactas compara la versión web y, cuando el lanzador Windows la
declara, también la de ese lanzador. Un lanzador anterior sin identificador se comprueba
como cliente web. La comprobación se aplica a las solicitudes al servidor, incluida la
reconexión offline. Las versiones declaradas son metadatos de compatibilidad. Las cuentas,
los permisos, la generación del progreso y la revisión del curso conservan sus validaciones.

Esta decisión amplía expresamente el límite estático para el modo online autorizado. Conserva
movimiento, Red única, apertura derivada, IDs, fuentes académicas y separación de autoría.
Introduce operación y custodia de datos a cargo del equipo docente, con límites explícitos.
Antes de revisar el cambio deben probarse permisos negativos, aislamiento, reconexión,
incompatibilidades, eliminación, recuperación y ejecución en ambas plataformas. Reconsiderar
este ADR ante varias instancias escritoras, datos adicionales, publicación
sin mantenimiento, colaboración remota o una nueva dependencia.
