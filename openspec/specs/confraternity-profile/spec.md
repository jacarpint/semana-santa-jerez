# confraternity-profile Specification

## Purpose

Define qué información debe mostrar la ficha de una cofradía, en qué orden y cómo debe reflejar su estado en el momento representado.

## Requirements

### Requirement: Identidad y decisión en la primera pantalla

En un viewport de 390×844, la ficha SHALL mostrar el nombre de la cofradía, su templo, el día y el estado actual, junto con la acción principal de guardar o quitar de Mi Semana, antes de la barra inferior y sin necesidad de desplazarse.

#### Scenario: Ficha de una cofradía guardada

- **WHEN** se abre la ficha de una cofradía que ya está en Mi Semana
- **THEN** la acción principal indica que ya está guardada y permite quitarla
- **AND** el estado y el templo siguen siendo visibles en la primera pantalla

### Requirement: Estado mostrado una sola vez

El estado de la cofradía SHALL aparecer en un único bloque principal. No SHALL repetirse el mismo texto como chip, título y contenido de un panel en la misma vista.

#### Scenario: Cofradía ya recogida

- **WHEN** la cofradía ha terminado su recorrido en el momento representado
- **THEN** la ficha muestra el estado «Recogida» una sola vez como bloque principal
- **AND** la línea de control indica la hora de recogida y que no quedan controles pendientes

### Requirement: Orden de la información

La ficha SHALL presentar primero el estado y el próximo hito, después la línea de control, a continuación los horarios de paso y el recorrido, y finalmente cómo llegar y la información de la hermandad.

#### Scenario: Cofradía en la calle

- **WHEN** la cofradía está entre la salida y la recogida
- **THEN** se ven el control actual o siguiente con su hora y una acción para verla en el mapa en el momento representado

### Requirement: El color no es el único indicador

Los colores de la corporación SHALL acompañarse siempre de texto o símbolo. Cualquier dato de estado SHALL mantener contraste suficiente en tema día y noche.

#### Scenario: Lectura sin percepción de color

- **WHEN** una persona no distingue los colores de la corporación
- **THEN** puede identificar el paso, el estado y el día mediante etiquetas y símbolos
