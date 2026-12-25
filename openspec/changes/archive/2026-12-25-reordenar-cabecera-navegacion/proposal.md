# Proposal

## Why

En móvil la cabecera acumula cuatro iconos pequeños sin texto y una píldora de hora sin contexto («21:10»), mientras la barra inferior repite destinos. El usuario no sabe si está viendo la Semana Santa real o una vista previa ni qué hay detrás de cada icono. En escritorio la navegación es más clara, pero debe seguir siendo la misma app.

## What Changes

- Simplificar la cabecera móvil: marca reconocible, búsqueda, notificaciones y reloj contextual; las herramientas secundarias se agrupan en «Más».
- Hacer que el reloj indique siempre el modo —«Vista previa» o «En directo»— junto con día y hora, y que todo el control abra el panel de momento.
- Reforzar el estado activo de la barra inferior con algo más que color y respetar `safe-area-inset-bottom`.
- Mantener los cuatro destinos principales y todas las rutas actuales; no se elimina ninguna herramienta.
- Alinear la cabecera de escritorio con los mismos nombres, iconos y estados.

## Capabilities

### New Capabilities

- `app-shell`: cabecera, navegación principal, barra inferior y control de momento compartidos por todas las pantallas.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/components/shell/TopNav.tsx`, `BottomNav.tsx`, `MoreMenu.tsx`, `ClockBar.tsx`, `nav-mas.ts`, `src/lib/nav.ts`, `src/app/layout.tsx`, `src/app/globals.css` y a los E2E de navegación, accesibilidad y móvil.

**Fuera de alcance:** cambiar las rutas o destinos, rediseñar el panel del reloj, unificar los avisos de simulación (cambio `unificar-avisos-datos-simulados`) y modificar la cabecera interna de cada página (cambio `compactar-cabeceras-editoriales`).

**Aceptación verificable:** `npm run check`; E2E de navegación y axe en escritorio y móvil; comprobación manual de que a 390 px todos los controles miden al menos 44 px, no hay desbordamiento y el reloj muestra modo, día y hora.
