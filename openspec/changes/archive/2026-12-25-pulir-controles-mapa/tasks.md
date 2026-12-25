# Tasks

## 1. Hoja y controles

- [x] 1.1 Extraer a un helper testeable la máquina de estados de alturas de la hoja (resumen, media, completa), gesto, encaje y cierre por X/Escape/mapa, y conectarla a la página sin cambiar su comportamiento externo. Verificación: tests unitarios y `npm run typecheck`.
- [x] 1.2 Revisar el acceso único a «Capas N», la pestaña de capas y el padding de cámara para que ningún control quede tapado en las tres alturas a 320 y 390 px. Verificación: E2E de mapa y captura de cada altura.

## 2. Selección, URL y rótulos

- [x] 2.1 Asegurar la sincronización de cofradía, punto, día, hora y vista 3D con la URL, incluyendo atrás/adelante y recarga. Verificación: E2E de enlace profundo y navegación atrás.
- [x] 2.2 Dar prioridad a la cofradía seleccionada en los rótulos y revisar el contraste en tema día y noche y la distinción sin color. Verificación: `npx playwright test e2e/mapa-etiquetas.spec.ts e2e/tematicas.spec.ts` y revisión visual.

## 3. Estados y cierre

- [x] 3.1 Añadir estados de carga, sin resultados y fallo de teselas, y un fallback en lista cuando WebGL no esté disponible. Verificación: prueba con WebGL deshabilitado en Playwright y captura del fallback.
- [x] 3.2 Ejecutar `npx playwright test e2e/mapa-3d.spec.ts e2e/mapa-camara.spec.ts e2e/plano.spec.ts e2e/accesibilidad.spec.ts`. Verificación: resultados reales adjuntados.
- [x] 3.3 Ejecutar `npm run check` y confirmar que no se han modificado simulador, datos ni geometría 3D. Verificación: salida real y diff acotado.
