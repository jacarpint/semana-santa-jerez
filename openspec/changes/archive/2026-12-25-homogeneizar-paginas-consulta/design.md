# Design

## Context

Cada página tiene su propia cabecera y composición. `Meteo` depende de `getWeather` en servidor; `Accesible` agrupa recursos municipales y enlaces al planificador; `Programa` y `Plano` tienen vistas imprimibles o botones de impresión; `en` y `fr` son portadas informativas; las páginas legales leen configuración de contacto; la 404 es una página de Next.

## Goals / Non-Goals

**Goals:**
- Un lenguaje visual y de estados común sin reescribir el contenido.
- Impresión limpia y estados de red claros.

**Non-Goals:**
- No se cambian datos ni fuentes.
- No se añaden idiomas nuevos.

## Decisions

- **Reutilizar `PageHeader`:** se migran las cabeceras al patrón común; las fotos quedan como banda opcional y se conservan los créditos. Este cambio depende de `compactar-cabeceras-editoriales`.
- **Meteo con estado en cliente:** la página mantiene los datos iniciales del servidor y, si falla la actualización o el servicio, muestra un aviso con reintento mediante recarga del segmento o botón existente; no se introduce un cliente de datos nuevo.
- **Impresión con `@media print`:** se revisan las clases `no-print` y la composición de Programa/Plano para ocultar cabecera, barra y acciones, y asegurar el aviso de datos. No se genera un PDF en servidor.
- **Página 404 con acciones:** se crea o ajusta `src/app/not-found.tsx` con los mismos tokens y enlaces a los destinos principales.
- **Accesible orientado a tareas:** los bloques existentes se ordenan por necesidad (zonas, aparcamiento, aseos, cruces) con encabezados y enlaces directos; no se cambian los datos.

## Risks / Trade-offs

- [Unificar cabeceras puede hacer perder contexto a páginas muy específicas] → se conserva un subtítulo y una acción contextual; la cabecera solo cambia su altura y composición.
- [La impresión depende del navegador] → se prueba con la emulación de impresión de Playwright y con el E2E existente.
- [Meteo puede mostrar un estado de error que tape el último dato válido] → si existe una previsión previa, se mantiene y se marca como desactualizada.

## Migration Plan

Cambios por página en commits separados, con reversión independiente. No hay migración de datos.
