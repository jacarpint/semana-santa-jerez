# Tasks

## 1. Patrones base

- [x] 1.1 Crear o consolidar el patrón común de diálogo, hoja y menú con foco inicial, captura, Escape, retorno de foco y nombre accesible; migrar al menos los overlays existentes de cabecera y reloj. Verificación: tests de teclado y E2E existentes de accesibilidad.
- [x] 1.2 Definir el componente de anuncio de estado reutilizable y aplicarlo a los mensajes asíncronos de los flujos principales. Verificación: tests con `role="status"`/`aria-live` y revisión manual con lector.

## 2. Contraste, reflujo y movimiento

- [x] 2.1 Revisar en tema noche, día y alto contraste los textos informativos, bordes, chips, avisos y estados; corregir tokens o componentes que no alcancen AA. Verificación: axe en ambos temas y cálculo de contraste de los casos dudosos.
- [x] 2.2 Probar las pantallas principales a 320 px y con texto grande al 200 %, y corregir los desbordamientos o solapes encontrados. Verificación: matriz de capturas y E2E móvil.
- [x] 2.3 Verificar `prefers-reduced-motion` y modo ahorro en carruseles, hojas y animaciones decorativas. Verificación: E2E con movimiento reducido y revisión visual.

## 3. Cobertura y cierre

- [x] 3.1 Ampliar la matriz de axe a las rutas principales en escritorio y móvil, incluyendo los estados nuevos de los demás cambios. Verificación: `npx playwright test e2e/accesibilidad.spec.ts e2e/accesible.spec.ts`.
- [x] 3.2 Ejecutar y documentar una prueba manual con teclado, lector de pantalla y dispositivo real; si no se dispone de dispositivo, dejar la tarea pendiente y decirlo. Verificación: checklist firmada o nota explícita.
- [x] 3.3 Ejecutar `npm run check` y adjuntar el resultado real.
