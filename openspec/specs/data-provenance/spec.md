# data-provenance Specification

## Purpose

Asegura que cualquier persona entienda de dónde salen los horarios y las posiciones, sin que los avisos sustituyan al contenido de la app.

## Requirements

### Requirement: Aviso único y ampliable

Cada pantalla SHALL mostrar como máximo un aviso de procedencia de datos. El aviso SHALL indicar que los datos base son de 2026 aplicados a 2027 y que las posiciones son estimadas, y SHALL ofrecer un detalle ampliable con el texto completo.

#### Scenario: Aviso en portada

- **WHEN** la portada está en modo de datos simulados
- **THEN** aparece un único aviso de procedencia y la tarjeta de primera visita no repite el mismo mensaje

#### Scenario: Detalle con teclado

- **WHEN** una persona pulsa «Ver detalle» con teclado o lector de pantalla
- **THEN** el botón comunica `aria-expanded` y el texto completo queda visible y asociado al botón

### Requirement: La primera visita no desplaza lo esencial

La tarjeta de primera visita SHALL mostrarse una sola vez por dispositivo hasta que se cierre, SHALL poder cerrarse con un control de al menos 44 px y SHALL quedar disponible de nuevo desde la ayuda o los ajustes. En móvil no SHALL ocupar el primer viewport antes del estado en vivo.

#### Scenario: Primera apertura en móvil

- **WHEN** una persona abre la app por primera vez en un móvil de 390×844
- **THEN** el bloque de estado en vivo es visible antes que la tarjeta de primera visita, o esta se presenta como hoja secundaria que no lo tapa

#### Scenario: Segunda apertura

- **WHEN** la persona cierra la primera visita y recarga la página
- **THEN** la tarjeta no vuelve a mostrarse automáticamente

### Requirement: El aviso se conserva al imprimir

Las vistas imprimibles SHALL mantener la indicación de que los datos son una aplicación no oficial de 2026 a 2027, aunque no muestren la tarjeta interactiva de primera visita.

#### Scenario: Impresión del programa

- **WHEN** se imprime o genera el PDF del programa
- **THEN** la versión impresa incluye el aviso de procedencia
