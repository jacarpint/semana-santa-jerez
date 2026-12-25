# Tasks

## 1. Componentes y estados comunes

- [x] 1.1 Revisar `AdminUI.tsx` y completar los patrones de aviso, campo con error, estado vacío, estado en curso y diálogo de confirmación accesible con los tokens de la app. Verificación: `npm run typecheck` y captura de cada estado.
- [x] 1.2 Revisar `AdminNav` y las cabeceras de las páginas del panel para que indiquen sección y acción principal y funcionen en móvil. Verificación: capturas a 390 px de `/admin`, `/admin/cofradias`, `/admin/publicaciones` y `/admin/reportes`.

## 2. Formularios y acciones

- [x] 2.1 Adaptar `CofradiaEditor` y `RouteEditor` al estado común de guardado, error y éxito, con errores asociados a campos y foco en el primer inválido. Verificación: E2E de guardado correcto y error de validación.
- [x] 2.2 Aplicar el mismo patrón a tokens, importación, ajustes y reportes sin cambiar las acciones de servidor ni sus resultados. Verificación: `npm run test` y revisión de que las acciones no cambian de firma.
- [x] 2.3 Añadir confirmación accesible a restauración de publicaciones y al borrado de tokens, con cancelación por Escape y retorno de foco. Verificación: E2E de cancelar y confirmar.

## 3. Cierre

- [x] 3.1 Añadir o ampliar pruebas E2E de foco tras crear/guardar/borrar y de uso móvil del panel. Verificación: `npx playwright test e2e/panel.spec.ts e2e/operacion.spec.ts e2e/tokens.spec.ts e2e/publicaciones.spec.ts`.
- [x] 3.2 Ejecutar `npm run check`, comprobar que autenticación, persistencia y publicación no cambian y adjuntar resultados reales.
