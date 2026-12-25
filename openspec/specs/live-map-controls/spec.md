# live-map-controls Specification

## Purpose

Define el comportamiento de los controles y estados de la interfaz del mapa en vivo sin alterar los datos que representa.

## Requirements

### Requirement: Hoja de seguimiento con tres alturas

La hoja SHALL poder plegarse, quedar a media altura o desplegarse, siguiendo el dedo y encajando por posición o velocidad. X, Escape y el toque en el mapa SHALL plegarla a resumen. La barra de momento SHALL vivir dentro de la hoja y no SHALL existir otra barra flotante sobre el mapa.

#### Scenario: Arrastrar la hoja hacia arriba

- **WHEN** una persona arrastra el tirador desde resumen hasta la parte superior
- **THEN** la hoja se despliega y el mapa mantiene visible el área no cubierta

#### Scenario: Cerrar con Escape

- **WHEN** la hoja está abierta y se pulsa Escape
- **THEN** la hoja se pliega a resumen y el foco vuelve al control que la abrió

### Requirement: Acceso único a capas

Mientras la hoja está plegada SHALL existir un único acceso visible a «Capas» que indique cuántas capas están activas. Al abrir la hoja o el panel de capas, ese acceso no SHALL duplicarse.

#### Scenario: Capas activas con la hoja plegada

- **WHEN** hay tres capas activas y la hoja está en resumen
- **THEN** el control muestra «Capas 3» y abre la pestaña de capas al pulsarlo

### Requirement: Selección y rótulos legibles

La cofradía seleccionada SHALL tener prioridad de rótulo y legibilidad sobre las demás. El número de rótulos visibles SHALL estar limitado para reducir solapamientos y la selección SHALL distinguirse sin depender solo del color.

#### Scenario: Seleccionar una cofradía desde la URL

- **WHEN** se abre `/mapa?cofradia=la-soledad&dia=viernes-santo&hora=21:30`
- **THEN** la cofradía queda seleccionada, su tarjeta muestra el momento indicado y el mapa centra su posición
- **AND** al pulsar atrás se restaura la selección anterior o ninguna

### Requirement: Estados de carga y fallo

El mapa SHALL indicar mientras carga, cuando no hay resultados para la selección y cuando WebGL o las teselas no están disponibles. En caso de fallo SHALL ofrecer una alternativa en lista con las cofradías y sus próximos controles.

#### Scenario: WebGL no disponible

- **WHEN** el navegador no puede crear el contexto WebGL
- **THEN** el mapa muestra un aviso comprensible y una lista navegable de cofradías en lugar de una pantalla en blanco

### Requirement: Controles táctiles y de teclado

Todos los controles del mapa SHALL tener un objetivo táctil de al menos 44×44 px, foco visible y nombre accesible. Ninguno SHALL quedar tapado por la hoja, la barra inferior o el área segura.

#### Scenario: Control de capas en móvil

- **WHEN** la hoja está en cualquiera de sus tres alturas en un viewport de 390×844
- **THEN** el acceso a capas o el contenido de la hoja sigue siendo pulsable y visible
