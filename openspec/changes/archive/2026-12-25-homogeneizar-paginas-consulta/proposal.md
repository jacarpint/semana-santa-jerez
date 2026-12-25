# Proposal

## Why

Programa, Plano, Meteo, Accesible, los idiomas, las páginas legales y la 404 son destinos secundarios, pero se llega a ellos desde la cabecera, el pie y enlaces compartidos. Cada uno usa una cabecera, un ritmo y unos estados distintos; algunos muestran avisos antes del contenido o no explican qué hacer cuando la red falla.

## What Changes

- Aplicar la cabecera compacta y los patrones visuales comunes a Programa, Plano, Meteo, Accesible, EN/FR, créditos, legales y 404.
- Separar con claridad la vista de consulta de Programa y Plano de su versión imprimible, y revisar que la impresión no herede adornos de pantalla.
- En Meteo, priorizar lluvia y viento y añadir estados de carga, sin datos y error de red.
- En Accesible, convertir los accesos en información práctica y revisar el foco y la lectura fácil.
- En la 404 y en las páginas legales, ofrecer una navegación clara de vuelta a la app.
- No se cambia el contenido sustantivo ni las fuentes de datos de estas páginas.

## Capabilities

### New Capabilities

- `event-reference-pages`: páginas públicas de consulta y referencia distintas de la portada, horarios, ficha, plan, mapa, guía y directorio.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/app/programa/page.tsx`, `src/app/plano/page.tsx`, `src/app/meteo/page.tsx`, `src/app/accesible/page.tsx`, `src/app/en/page.tsx`, `src/app/fr/page.tsx`, componentes de `programa`, `plano`, `weather` y `accesibilidad`, y E2E de programa, plano, meteo, accesible, temáticas, lectura e imprimible.

**Fuera de alcance:** traducir contenido nuevo, cambiar el proveedor meteorológico, modificar el plano municipal o los datos de accesibilidad, y reescribir textos legales.

**Aceptación verificable:** `npm run check`; E2E de Programa y Plano en pantalla e impresión, Meteo con datos y error, Accesible y 404; axe sin regresiones; capturas a 390×844 con el contenido principal visible en la primera pantalla.
