# now-overview Specification

## Purpose

Define qué debe enseñar primero la portada de la app y cómo debe comportarse cuando hay o no hay cortejos en la calle.

## Requirements

### Requirement: El estado en vivo es lo primero

En la portada, tras la cabecera mínima de la página, SHALL aparecer el estado en vivo antes que el calendario, la cuenta atrás, el tiempo o los puntos recomendados. En un viewport de 390×844 SHALL verse al menos una cofradía en la calle o, si no la hay, la próxima cita, sin desplazarse.

#### Scenario: Cortejo en la calle

- **WHEN** hay al menos una cofradía en la calle en el momento representado
- **THEN** su tarjeta o resumen con próximo control y hora es visible en el primer viewport

#### Scenario: Intervalo sin cortejos

- **WHEN** es un día de Semana Santa pero no hay cortejos en la calle en ese momento
- **THEN** el bloque principal indica la próxima salida o control con día y hora, o que la jornada ha terminado
- **AND** no se muestra una tarjeta vacía sin explicación

### Requirement: Diferencia explícita entre directo y vista previa

La portada SHALL indicar si el momento mostrado es el real o una vista previa simulada, y SHALL ofrecer el acceso para cambiar de momento sin tener que buscar entre varias tarjetas.

#### Scenario: Fuera de la Semana Santa

- **WHEN** la fecha real está fuera de la semana y se usa el reloj simulado
- **THEN** la portada identifica el estado como vista previa y muestra el día y la hora simulados

### Requirement: Orden estable de las secciones

Las secciones de calendario, cuenta atrás, tiempo y recomendaciones SHALL aparecer después del estado en vivo y mantener su orden relativo en todos los estados.

#### Scenario: Portada completa en móvil

- **WHEN** se recorre la portada de arriba abajo
- **THEN** el estado en vivo precede al calendario y a las recomendaciones, y los enlaces de cada sección siguen llevando a su destino actual
