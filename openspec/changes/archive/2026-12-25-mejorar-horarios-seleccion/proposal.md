# Proposal

## Why

En Horarios, los carruseles de día y de punto aparecen cortados por ambos lados y el punto seleccionado puede quedar fuera de la vista. La vista de tablón depende de un desplazamiento horizontal poco señalado. Además, la URL no siempre refleja con fidelidad el estado de navegación al volver atrás o cambiar de vista.

## What Changes

- Hacer que el chip seleccionado de día y de punto quede siempre completamente visible al cargar y al cambiar, con degradado en los bordes y `scroll-padding` para que se entienda que hay más opciones.
- Mantener visibles la navegación de vista y el contexto de día mientras se desplaza el contenido, sin robar altura útil.
- Sincronizar vista, día, punto y hora con la URL en ambos sentidos, incluyendo atrás/adelante y recarga.
- Mejorar el tablón en móvil: cabecera y primera columna legibles, indicación de desplazamiento y estados que no dependan solo del color.
- Definir estados para días sin cofradías, puntos sin paso próximo y horas ya pasadas.
- Unificar la introducción de las tres vistas.

## Capabilities

### New Capabilities

- `schedule-browsing`: consulta de horarios por punto, tablón y día, incluida la selección de día, punto y vista.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/app/horarios/page.tsx`, `src/components/horarios/PuntoTimeline.tsx`, `Tablon.tsx`, estilos de `scroll-fade-x` en `globals.css` y E2E de horarios, calendario, enlaces y móvil.

**Fuera de alcance:** cambiar los cálculos de paso o la línea de control, modificar el dataset, rediseñar la ficha de cofradía y añadir nuevas vistas.

**Aceptación verificable:** `npm run check`; E2E que abre un enlace profundo con `vista`, `dia`, `punto` y `hora`, comprueba el chip seleccionado dentro del viewport, navega atrás/adelante y verifica el estado vacío; capturas a 320 y 390 px sin chips cortados.
