# schedule-browsing Specification

## Purpose

Garantiza que Horarios permita comparar días, puntos y cofradías sin perder la selección ni la orientación, especialmente en pantallas pequeñas.

## Requirements

### Requirement: La selección siempre queda visible

Al cargar o cambiar el día o el punto, el chip seleccionado SHALL quedar completamente dentro del área visible de su carrusel. Si hay más opciones fuera de la vista, SHALL mostrarse una indicación visual en el borde correspondiente.

#### Scenario: Punto seleccionado en un carrusel desplazado

- **WHEN** se abre `/horarios?dia=sabado-santo&punto=catedral` en un móvil de 390 px
- **THEN** el chip de Catedral es visible por completo y el resto del carrusel conserva su orden

#### Scenario: Más opciones a la derecha

- **WHEN** el carrusel tiene opciones que no caben en el ancho disponible
- **THEN** el borde con contenido adicional muestra una señal visual y el carrusel se puede desplazar por gesto y teclado

### Requirement: Estado de navegación en la URL

La vista, el día, el punto y, cuando exista, la hora SHALL reflejarse en la URL. Cambiar cualquiera de ellos SHALL actualizar la URL sin recargar la página, y atrás/adelante o una recarga SHALL restaurar la misma selección.

#### Scenario: Enlace compartido de tablón

- **WHEN** una persona abre un enlace a `/horarios?vista=tablon&dia=jueves-santo&hora=21:00`
- **THEN** se muestra la vista de tablón para Jueves Santo a las 21:00 y los controles reflejan esa selección

#### Scenario: Volver atrás tras cambiar de vista

- **WHEN** la persona cambia de «Por punto» a «Por día» y pulsa atrás
- **THEN** vuelve a «Por punto» con el día y el punto anteriores

### Requirement: Tablón utilizable en móvil

El tablón SHALL mantener legibles la cabecera y la primera columna mientras se desplaza, SHALL indicar que se puede desplazar horizontalmente y SHALL expresar cada estado con texto o símbolo además de color.

#### Scenario: Consulta de una cofradía en pantalla estrecha

- **WHEN** se desplaza el tablón en horizontal a 320 px
- **THEN** el nombre de la cofradía permanece visible y las celdas conservan su significado

### Requirement: Estados sin datos

Horarios SHALL explicar cuándo un día no tiene cofradías, cuándo un punto no tiene pasos próximos y cuándo la hora representada ya ha pasado, ofreciendo una acción útil para cambiar de día o de momento.

#### Scenario: Después del último paso del día

- **WHEN** la hora representada es posterior al último paso del día seleccionado
- **THEN** la vista lo indica y permite cambiar de día o volver a un momento con actividad
