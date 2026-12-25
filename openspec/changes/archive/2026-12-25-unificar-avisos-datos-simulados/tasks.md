# Tasks

## 1. Fuente única del aviso

- [x] 1.1 Centralizar la redacción de procedencia en una constante reutilizable y adaptar `DemoNotice` para tener resumen visible, detalle desplegable con `aria-expanded`/`aria-controls` y variante de impresión. Verificación: `npm run typecheck`.
- [x] 1.2 Revisar todas las páginas que muestran `DemoNotice` y textos propios de procedencia; dejar un solo aviso por pantalla y reutilizar la constante en ficha y programa. Verificación: búsqueda de textos duplicados en `src/` y `npm run test`.

## 2. Primera visita secundaria

- [x] 2.1 Cambiar `Bienvenida` para que en móvil sea una hoja secundaria que no desplace el estado en vivo y en escritorio una tarjeta lateral; conservar la clave de almacenamiento y el flujo de instalación. Verificación: captura a 390 y 1440 px.
- [x] 2.2 Añadir un acceso para volver a abrir la primera visita desde ayuda o ajustes. Verificación: prueba manual con teclado y lector de pantalla.
- [x] 2.3 Añadir o actualizar un E2E que compruebe el aviso único, el desplegable y que la primera visita no reaparece tras cerrarla. Verificación: `npx playwright test e2e/flujos.spec.ts e2e/accesibilidad.spec.ts`.

## 3. Cierre

- [x] 3.1 Comprobar la impresión de ficha y programa con el aviso de procedencia visible. Verificación: E2E de `e2e/imprimible.spec.ts` o captura de impresión.
- [x] 3.2 Ejecutar `npm run check` y adjuntar el resultado real.
