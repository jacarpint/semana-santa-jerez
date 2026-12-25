# app-shell Specification

## Purpose

Define cómo se orienta y se mueve una persona por la aplicación en cualquier dispositivo, especialmente en móvil y durante la Semana Santa.

## Requirements

### Requirement: Cabecera móvil con acciones reconocibles

La cabecera SHALL mostrar como máximo la marca, el acceso a búsqueda, las notificaciones, el control de momento y un único acceso a herramientas secundarias. Cada control SHALL tener nombre accesible y un objetivo táctil de al menos 44×44 px.

#### Scenario: Herramientas agrupadas en móvil

- **WHEN** una persona usa la app con un viewport menor de 1024 px
- **THEN** las herramientas secundarias aparecen dentro de «Más» y no como iconos sueltos en la cabecera
- **AND** la barra inferior mantiene exactamente los cuatro destinos principales

#### Scenario: Cabecera de escritorio

- **WHEN** el viewport es de 1024 px o más
- **THEN** los cuatro destinos principales y «Más» son visibles y utilizables con teclado en la cabecera

### Requirement: El reloj declara el modo y el momento

El control de momento SHALL mostrar si la app está en directo o en vista previa, además del día y la hora que se están representando. Al activarlo SHALL abrir el panel de control de momento.

#### Scenario: Vista previa fuera de la Semana Santa

- **WHEN** la fecha real está fuera de la semana declarada y la app usa el reloj simulado
- **THEN** el control muestra explícitamente «Vista previa» junto con día y hora
- **AND** su nombre accesible incluye esa misma información

#### Scenario: Semana Santa en curso

- **WHEN** la app usa la fecha real dentro de la Semana Santa
- **THEN** el control muestra «En directo» junto con día y hora

### Requirement: Estado activo comprensible en la barra inferior

La barra inferior SHALL existir solo en móvil, mostrar los cuatro destinos principales y señalar el activo sin depender únicamente del color. Su contenido no SHALL quedar tapado por el área segura inferior del dispositivo.

#### Scenario: Destino activo con lector de pantalla

- **WHEN** una persona navega a Horarios
- **THEN** el enlace de Horarios tiene `aria-current="page"` y un indicador visual además del cambio de color

#### Scenario: Dispositivo con área segura

- **WHEN** la app se abre en un móvil con gesto inferior
- **THEN** la barra y sus etiquetas quedan por encima del área segura y siguen siendo pulsables
