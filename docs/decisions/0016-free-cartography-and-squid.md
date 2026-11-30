# ADR 0016 — Cartografía libre y ciclo de vida de los nodos laterales

- Estado: aceptado para UPD-063, UPD-064 y UPD-067. Enmendado por UPD-068.
- Fecha: 2026-11-30.

## Contexto

Bee solo añadía zonas en un borrador local especial. El mapa publicado conservaba
sus anillos como restricciones de edición. El nodo Base también combinaba una
identidad de sistema con una función de orientación que puede cumplir un personaje.

## Decisión

Bee edita por contigüidad en cualquier curso con permiso de edición. Se mantienen
la geometría axial y la regla de apertura de aristas. Cada borrador conserva
coordenadas únicas y una zona inicial. Los nodos de una zona que se mueve conservan
su posición relativa y sus IDs. Retirar una zona conserva sus nodos, su fuente y
sus conexiones, con referencia a la zona retirada hasta que se reubiquen. Los
sectores desconectados pueden persistir en el borrador. La validación para aplicar o
publicar exige un solo componente conectado y una zona existente para cada nodo
activo. Los nodos en Inventario pueden conservar su última referencia y requieren
una zona existente para reinsertarse. Para retirar la zona inicial, el autor elige
otro punto de inicio primero.

En el documento v6, `initialAreaId` activa la cartografía libre y declara el punto
de inicio. Su ausencia conserva el contrato de las ediciones anteriores. Abrir un
curso anterior mantiene sus coordenadas y nombres. Las antiguas plantillas
identifican los catálogos de origen para leer documentos publicados. Los rótulos
viejos siguen siendo legibles en sus documentos y se omiten en el Editor.
El punto de inicio del curso materializado determina la aparición, la apertura
inicial y la preferencia de vecindad de navegación Directa.

Spider conserva Mover y Conectar. Squid reúne Crear, Modificar e Inventario y usa
el mismo modelo, compilador y preview. Inventario admite retirada reversible de
transporte, gadget y Debugger, con sus acciones y permisos de perfil. Esos tipos
conservan su contenido y quedan protegidos contra el borrado definitivo. El nodo
`base-camp` se presenta como el personaje ORBIT y conserva su posición y cuerpo.
El Editor prepara la definición editable del personaje a partir de su cuerpo
existente. La lectura de documentos publicados preserva su digest original.

En **ORBIT Offline**, el mapa incluido lee el Inventario de Squid al volver
del Editor. La retirada local conserva la finalización y las recompensas del
nodo. Si el destino de reinserción existe solo en el borrador de Bee, el
nodo reaparece en su ubicación del mapa incluido.

En un curso del servidor, Guardar modifica el borrador del docente. El curso
publicado cambia al validar, publicar durante mantenimiento y reabrir el
acceso. Las copias de ese curso se actualizan al reconectar al servidor.

## Alternativas consideradas

- Reescribir las ediciones publicadas para borrar los campos heredados cambiaría
  sus revisiones. La transición ocurre al preparar o publicar un borrador.
- Duplicar herramientas para cursos nuevos y existentes volvería a excluir
  cartografía válida del flujo normal de Bee.

## Consecuencias

El curso sigue validando su Red de aprendizaje, incluidas la raíz única y la
alcanzabilidad. El esquema de progreso se conserva. El Editor mantiene la
previsualización y el procedimiento de aplicación ya establecidos.

## Regla de revisión

Revisar importación de documentos anteriores, coordenadas ocupadas, conectividad,
reemplazo de la zona inicial, inicio normal en el curso publicado y el Inventario de
cada tipo con permisos de Estudiante y Docente. Esta decisión amplía los
[ADR 0009](0009-single-learning-network.md), [0010](0010-editorial-entities-and-map-metadata.md),
[0011](0011-academic-source-and-content-authoring.md) y [0012](0012-direct-world-navigation.md).
