# Proposal

## Why

El directorio de hermandades y el buscador son las dos puertas de entrada para encontrar una cofradía o una página. El directorio tiene filtros que no siempre explican cuándo no hay resultados y las tarjetas mezclan demasiados datos; el buscador dedica la primera pantalla a una foto y no ofrece un estado sin resultados tan útil como podría.

## What Changes

- En Cofradías, hacer los filtros y el buscador más escaneables, con contador comprensible y estado sin resultados que permita limpiar filtros. Las tarjetas mostrarán nombre, templo, día, estado y si está en Mi Semana con texto además de color.
- Mantener el filtro y la búsqueda en la URL para que se pueda compartir o volver atrás.
- En Buscar, reducir la cabecera fotográfica, enfocar el campo al entrar y agrupar resultados por tipo con un estado sin resultados que sugiera qué probar.
- Revisar los atajos de búsqueda y la navegación por teclado del buscador.
- No se cambia el índice de búsqueda, los datos ni las rutas de destino.

## Capabilities

### New Capabilities

- `directory-and-search`: directorio de hermandades y búsqueda global de cofradías, puntos y páginas.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/app/cofradias/page.tsx`, `src/components/cofradias/CofradiasExplorer.tsx`, `CofradiaCard.tsx`, `src/app/buscar/page.tsx`, `src/components/buscar/Buscador.tsx` y E2E de buscar, cofradías y accesibilidad.

**Fuera de alcance:** cambiar el algoritmo o el índice de búsqueda, añadir nuevos tipos de resultado, modificar fichas de cofradía y crear sinónimos nuevos sin revisión de datos.

**Aceptación verificable:** `npm run check`; E2E de Cofradías con filtro sin resultados, limpieza de filtros y URL restaurada; E2E de Buscar con resultados, sin resultados y apertura por teclado; capturas a 390×844 con el campo de búsqueda y el comienzo de resultados visibles en la primera pantalla.
