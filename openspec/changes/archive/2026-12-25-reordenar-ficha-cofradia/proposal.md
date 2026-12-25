# Proposal

## Why

La ficha de una cofradía es la página donde se decide si verla, guardarla o ir a su encuentro. Ahora la foto ocupa casi toda la primera pantalla y el estado aparece repetido tres veces («Ya recogida» en el chip, el título del panel y el bloque de control), mientras la acción principal queda al borde de la barra inferior. Los colores de la corporación se usan como único indicador en algunos puntos.

## What Changes

- Cabecera compacta con nombre, templo, día, estado y acción principal visible sin atravesar una foto grande.
- Un único bloque de estado y una sola línea de control; eliminar la triplicación del mismo dato.
- Ordenar la información según la decisión de la persona: estado y próximo hito, línea de control, horarios de paso, recorrido, cómo llegar y datos de la hermandad.
- Revisar los estados antes de salir, en la calle, en la carrera y recogida, y el estado sin datos.
- Acompañar los colores de la corporación con texto o símbolo y garantizar contraste.
- Revisar el enlace «Ver en el mapa» con día y hora y su vuelta a la ficha.

## Capabilities

### New Capabilities

- `confraternity-profile`: ficha de una hermandad, estado en vivo, acciones y presentación de sus datos.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/app/cofradias/[slug]/page.tsx`, `CofradiaHero.tsx`, `CofradiaTitulo.tsx`, `CofradiaTimeline.tsx`, `EstadoEnVivoPanel.tsx`, `CofradiaActions.tsx`, `FichaBolsillo.tsx`, `StatusChip.tsx` y E2E de ficha, accesibilidad, itinerario y plan.

**Fuera de alcance:** cambiar los datos de la hermandad, el cálculo de la línea de control, el mapa (cambio `pulir-controles-mapa`) y la vista imprimible salvo que se rompa por la cabecera.

**Aceptación verificable:** `npm run check`; E2E de ficha en estado antes de salir, en la calle y recogida; captura a 390×844 con nombre, estado, próximo hito y acción principal visibles antes de la barra inferior; axe sin regresiones.
