# Proposal

## Why

El mapa es el modo de «Ahora» a pantalla completa y la interacción más compleja de la app. La lógica de cortejos, capas y hoja ya existe, pero en móvil los controles compiten con la hoja, los rótulos pueden solaparse, el estado de carga no explica qué hacer si WebGL o las teselas fallan y la selección desde URL necesita ida y vuelta fiable. No hace falta tocar el simulador ni la escena 3D para pulir esta capa.

## What Changes

- Revisar la hoja de seguimiento en sus tres alturas: arrastre real, encaje, cierre con X/Escape/toque en el mapa y botón de ampliar/minimizar.
- Mantener un único acceso visible a «Capas» cuando la hoja está plegada y ocultarlo cuando está abierta; respetar la altura real de la hoja en el padding de cámara.
- Hacer que la cofradía seleccionada tenga prioridad de rótulo y contraste en tema día y noche, con un máximo de rótulos para evitar solapamientos.
- Sincronizar cofradía, punto, día, hora y vista 3D con la URL y el botón atrás.
- Añadir estados de carga, sin resultados, WebGL no disponible y teselas caídas con alternativa en lista.
- Revisar el tamaño táctil de todos los controles del mapa y su foco con teclado.

## Capabilities

### New Capabilities

- `live-map-controls`: hoja, capas, selección, rótulos y estados de la interfaz del mapa en vivo.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/app/mapa/page.tsx`, `src/components/map/*`, estilos del mapa en `globals.css` y E2E `mapa-3d`, `mapa-camara`, `mapa-etiquetas` y móvil. No afecta al simulador, a la geometría 3D ni a los datos de recorridos.

**Fuera de alcance:** cambiar el motor 3D, modelos GLB, capas de datos, algoritmo de posiciones, proveedor de teselas o añadir funciones nuevas de mapa.

**Aceptación verificable:** `npm run check`; E2E de mapa con selección por URL, hoja plegada/abierta y fallback sin WebGL; medición de que ningún control queda tras la hoja o la barra inferior en 390×844; revisión visual en tema día y noche.
