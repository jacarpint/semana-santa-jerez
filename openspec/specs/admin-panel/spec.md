# admin-panel Specification

## Purpose

Define cómo se presenta y se opera el panel de administración de la temporada, con especial atención a la claridad de las acciones y a los errores.

## Requirements

### Requirement: Coherencia visual con la app pública

Las páginas del panel SHALL usar los mismos tokens, tipografía, radios y patrones de aviso que la app pública, con una cabecera de página compacta que indique la sección y la acción principal. En móvil, la navegación del panel SHALL ser utilizable sin depender de una tabla ancha.

#### Scenario: Abrir Publicaciones en móvil

- **WHEN** una persona administradora abre `/admin/publicaciones` a 390 px
- **THEN** puede identificar la sección, recorrer las versiones y abrir sus acciones sin desbordamiento horizontal de página

### Requirement: Estados de operación visibles

Toda acción que guarde, publique, importe o elimine SHALL indicar que está en curso, impedir un segundo envío mientras se ejecuta y mostrar un resultado de éxito o error comprensible. El resultado SHALL anunciarse a tecnologías de asistencia.

#### Scenario: Guardar una cofradía

- **WHEN** se guarda un cambio en una cofradía
- **THEN** el botón refleja el estado en curso, se deshabilita mientras tanto y al terminar aparece un aviso de éxito o de error anunciado con `aria-live`

#### Scenario: Error de validación

- **WHEN** un formulario tiene un campo obligatorio vacío o inválido
- **THEN** el error aparece asociado al campo, el foco se mueve al primer campo inválido y no se envía la operación

### Requirement: Confirmación de acciones destructivas

Restaurar una publicación, eliminar un token o cualquier acción que reemplace o borre datos SHALL pedir confirmación en un diálogo accesible que explique la consecuencia y nombre la acción. Cancelar no SHALL modificar nada.

#### Scenario: Cancelar una restauración

- **WHEN** se abre la confirmación de restaurar una versión y se pulsa Cancelar o Escape
- **THEN** el diálogo se cierra sin cambios y el foco vuelve al botón que lo abrió

#### Scenario: Confirmar una restauración

- **WHEN** se confirma la restauración
- **THEN** se ejecuta la operación existente y el resultado se anuncia igual que en cualquier guardado

### Requirement: Foco predecible tras una acción

Después de crear, guardar o borrar, el foco SHALL situarse en un lugar predecible y relacionado con el resultado, sin perderse al final del documento ni quedar atrapado en un diálogo cerrado.

#### Scenario: Crear un token

- **WHEN** se crea un token correctamente
- **THEN** el foco pasa al aviso de éxito o al nuevo elemento, y el formulario queda en un estado comprensible
