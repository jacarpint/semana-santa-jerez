# Tasks

## 1. Selección y URL

- [x] 1.1 Unificar la lectura y escritura de `vista`, `dia`, `punto` y `hora` en `src/app/horarios/page.tsx`, con valores por defecto y sincronización con atrás/adelante y recarga. Verificación: tests unitarios de parseo/construcción de parámetros y `npm run test`.
- [x] 1.2 Añadir el centrado del chip activo al montar y al cambiar, con `scroll-padding` y degradados en ambos bordes, y comprobar que el chip seleccionado queda completamente visible a 320 y 390 px. Verificación: E2E de enlace profundo y capturas.
- [x] 1.3 Revisar la navegación de vista y el contexto de día para que sigan accesibles al desplazarse sin ocupar demasiada altura. Verificación: captura a 390 px con scroll intermedio.

## 2. Tablón y estados

- [x] 2.1 Mejorar el tablón móvil: primera columna y cabecera legibles, señal de desplazamiento horizontal y estados con texto además de color. Verificación: E2E a 320 px y revisión con axe.
- [x] 2.2 Implementar los estados de día sin cofradías, punto sin pasos próximos y jornada pasada con acciones para cambiar de día o de momento. Verificación: tests de los estados y E2E con reloj fijado.
- [x] 2.3 Unificar los textos introductorios de las tres vistas sin cambiar su significado. Verificación: revisión de capturas y `npm run lint`.

## 3. Cierre

- [x] 3.1 Actualizar y ejecutar `npx playwright test e2e/horarios.spec.ts e2e/calendario.spec.ts e2e/enlace-plan.spec.ts e2e/jornada.spec.ts`. Verificación: resultados reales adjuntados.
- [x] 3.2 Ejecutar `npm run check` y confirmar que no se han tocado datos ni cálculos de paso. Verificación: salida real y diff acotado.
