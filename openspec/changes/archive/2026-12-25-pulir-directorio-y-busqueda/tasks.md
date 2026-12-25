# Tasks

## 1. Directorio de hermandades

- [x] 1.1 Sincronizar búsqueda, filtros y orden de `CofradiasExplorer` con la URL, conservando los valores por defecto y la restauración al volver atrás. Verificación: tests unitarios de parseo y E2E de filtro compartido.
- [x] 1.2 Añadir contador comprensible, estado sin resultados con filtros activos y acción «Limpiar filtros». Verificación: E2E de combinación sin resultados y `npm run test`.
- [x] 1.3 Revisar `CofradiaCard` y `StatusChip` para mostrar nombre, templo, día, estado y pertenencia a Mi Semana con texto o símbolo además de color. Verificación: capturas a 390 px y axe.

## 2. Buscador

- [x] 2.1 Aplicar la cabecera compacta en `/buscar`, enfocar el campo cuando corresponda y revisar el foco tras limpiar o abrir una sugerencia. Verificación: E2E de teclado y captura de la primera pantalla.
- [x] 2.2 Mejorar el estado sin resultados y la agrupación de resultados por tipo sin cambiar el índice ni el algoritmo. Verificación: E2E con término con resultados y término sin coincidencias.

## 3. Cierre

- [x] 3.1 Ejecutar `npx playwright test e2e/buscar.spec.ts e2e/cofradias-clics.spec.ts e2e/accesibilidad.spec.ts`. Verificación: resultados reales adjuntados.
- [x] 3.2 Ejecutar `npm run check` y confirmar que no se ha modificado el índice de búsqueda ni los datos. Verificación: salida real y diff acotado.
