# Tasks

## 1. Inventario y reloj contextual

- [x] 1.1 Revisar `TopNav`, `BottomNav`, `MoreMenu`, `ClockBarChip` y `nav-mas.ts`; anotar qué control aparece en cada breakpoint y eliminar de la cabecera móvil los accesos secundarios duplicados. Verificación: `npm run typecheck`.
- [x] 1.2 Modificar `ClockBarChip` para mostrar el modo («Vista previa» o «En directo») y la hora representada, con día y modo completos en el nombre accesible, manteniendo la apertura de `ClockBar`. Verificación: test unitario del texto/aria si se extrae helper y `npm run test`.
- [x] 1.3 Añadir una prueba E2E que compruebe el texto visible y el nombre accesible del reloj en modo vista previa. Verificación: `npx playwright test e2e/flujos.spec.ts` (o spec nueva) con la app arrancada.

## 2. Cabecera y barra inferior

- [x] 2.1 Reorganizar `TopNav`: marca, búsqueda, notificaciones, reloj y «Más» en móvil; navegación principal y «Más» en escritorio; todos los controles con objetivo de 44 px. Verificación: `npm run typecheck` y captura a 320, 390 y 1440 px.
- [x] 2.2 Reforzar en `BottomNav` el estado activo con indicador visual y `aria-current`, y revisar el relleno inferior con `env(safe-area-inset-bottom)`. Verificación: E2E de navegación y `e2e/accesibilidad.spec.ts`.
- [x] 2.3 Ajustar los estilos necesarios en `globals.css` y en los menús para que no haya saltos de layout ni desbordamiento horizontal. Verificación: auditoría visual (`actualizar-auditoria-visual`) a 320 y 390 px.

## 3. Cierre

- [x] 3.1 Actualizar los E2E afectados por nombres o posiciones de controles y ejecutar `npx playwright test e2e/flujos.spec.ts e2e/accesibilidad.spec.ts e2e/visitantes.spec.ts`. Verificación: resultado real adjuntado.
- [x] 3.2 Ejecutar `npm run check` y revisar el diff para confirmar que no se han cambiado rutas, datos ni la lógica del reloj. Verificación: salida real de `npm run check`.
