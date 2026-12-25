# Proposal

## Why

La Guía y el planificador de Rutas son las dos herramientas para decidir dónde colocarse y cómo llegar, pero la guía se presenta como un texto largo con una foto inicial muy alta y el planificador no explica bien todos sus estados. En la calle, con prisa y a pleno sol, ambas necesitan una lectura más rápida y una salida clara cuando algo falla.

## What Changes

- Convertir la Guía en una página de consulta con índice o filtros de secciones, recomendaciones escaneables y enlaces directos al horario de paso y al mapa.
- Destacar una acción principal por contexto: ver horarios de un punto, abrir el mapa o planificar una ruta.
- En Rutas, revisar la jerarquía del formulario en móvil, la validación de origen y destino, los estados de cálculo, el error de red y la ruta alternativa.
- Explicar con claridad cuándo se usa el perfil de silla de ruedas y cuándo la ruta ha caído al grafo local.
- Mantener el grafo, los proveedores y los cálculos de rutas existentes.

## Capabilities

### New Capabilities

- `visitor-guidance`: guía práctica de la Semana Santa y planificador de rutas peatonales accesibles.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/app/guia/page.tsx`, `src/components/guia/PuntosGrid.tsx`, `src/app/rutas/page.tsx`, `src/app/rutas/tematicas/page.tsx`, `src/components/routes/*` y E2E de rutas, accesibilidad y visitantes.

**Fuera de alcance:** cambiar el motor de rutas, añadir proveedores, modificar el grafo peatonal o los puntos recomendados, y crear contenido editorial nuevo.

**Aceptación verificable:** `npm run check`; E2E de la guía que navega de una recomendación a Horarios y al mapa; E2E de rutas con resultado, validación fallida, error de proveedor y perfil de silla; capturas a 390×844 sin formularios ni resultados tapados por la barra inferior.
