# inclusive-accessibility Specification

## Purpose

Define las garantías de accesibilidad que debe cumplir cualquier pantalla o componente interactivo de la app, con independencia de la ruta.

## Requirements

### Requirement: Patrones interactivos accesibles

Todo diálogo, hoja, menú o panel desplegable SHALL tener un nombre accesible, SHALL poder cerrarse con Escape o con un control visible, SHALL mantener el foco dentro mientras está abierto y SHALL devolverlo al elemento que lo abrió al cerrarse. Los menús SHALL poder recorrerse con flechas o tabulación de forma predecible.

#### Scenario: Cerrar un diálogo con Escape

- **WHEN** un diálogo está abierto y se pulsa Escape
- **THEN** se cierra y el foco vuelve al control que lo abrió

#### Scenario: Recorrer un menú con teclado

- **WHEN** se abre el menú «Más» con teclado
- **THEN** las opciones son alcanzables con Tab o flechas, se ve el foco y se puede salir con Escape sin quedar atrapado

### Requirement: Contraste y significado en todos los temas

Los textos informativos, bordes de controles y estados SHALL cumplir el contraste AA en tema noche, tema día y alto contraste. Ningún estado o categoría SHALL comunicarse solo mediante color.

#### Scenario: Estado en tema día

- **WHEN** se muestra un aviso de advertencia en tema «Día de cal»
- **THEN** el texto y el icono mantienen contraste suficiente y el mensaje incluye texto, no solo un color

### Requirement: Reflujo y tamaño táctil

Las pantallas principales SHALL funcionar a 320 px de ancho y con el texto ampliado al 200 % sin pérdida de contenido ni desplazamiento horizontal de la página. Los controles interactivos SHALL tener un objetivo táctil de al menos 44×44 px o una separación equivalente que evite pulsaciones accidentales.

#### Scenario: Texto grande en Horarios

- **WHEN** se activa el texto grande y se abre Horarios a 390 px
- **THEN** los chips, títulos y horas siguen siendo legibles y se puede cambiar de día y de punto sin que la página se desborde

### Requirement: Cambios asíncronos anunciados

Los cambios de estado relevantes —resultado de una búsqueda, cálculo de ruta, guardado del plan, error de red o cambio de momento— SHALL anunciarse de forma no intrusiva a tecnologías de asistencia mediante regiones `aria-live` o etiquetas asociadas.

#### Scenario: Error al calcular una ruta

- **WHEN** el cálculo de una ruta falla y aparece un aviso
- **THEN** el aviso se anuncia como región de estado y el foco no se pierde del contexto de la acción

### Requirement: Movimiento y ahorro respetados

Con `prefers-reduced-motion` o modo ahorro activo, las animaciones decorativas y los desplazamientos automáticos SHALL reducirse o eliminarse, y el contenido SHALL seguir siendo comprensible y operable.

#### Scenario: Carrusel con movimiento reducido

- **WHEN** se cambia de día en Horarios con movimiento reducido activado
- **THEN** el chip activo queda visible sin animación de desplazamiento y el cambio se percibe igualmente
