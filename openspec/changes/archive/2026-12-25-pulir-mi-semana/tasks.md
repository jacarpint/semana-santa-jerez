# Tasks

## 1. Cabecera y resumen

- [x] 1.1 Separar en `PlanView` la cabecera de plan vacío de la de plan con contenido: sin hero cuando hay cofradías, con resumen, contador y próxima cita en la primera pantalla. Verificación: captura a 390×844 con una cofradía guardada y `npm run typecheck`.
- [x] 1.2 Extraer el cálculo de próxima cita y estado del plan a un helper testeable que use la agenda y el reloj existentes. Verificación: tests unitarios con hora fija para plan vacío, con una cofradía y con el plan ya pasado.

## 2. Agenda y acciones

- [x] 2.1 Reorganizar la agenda agrupada por día y ordenar las tarjetas con la línea de control y acciones de quitar/compartir, conservando `id` y enlaces. Verificación: E2E `e2e/enlace-plan.spec.ts e2e/plan.spec.ts`.
- [x] 2.2 Agrupar compartir, guardar offline, calendario e imprimir en una barra o menú con una sola acción primaria y nombres accesibles. Verificación: E2E de apertura de cada acción y captura en móvil.
- [x] 2.3 Implementar y cubrir los estados vacío, con una cofradía, semana pasada, sin conexión y sincronización entre pestañas. Verificación: tests unitarios y E2E con dos páginas o evento de almacenamiento.

## 3. Cierre

- [x] 3.1 Revisar la exportación ICS, la impresión y el aviso de procedencia en el plan. Verificación: E2E `e2e/imprimible.spec.ts e2e/calendario.spec.ts` y `e2e/lectura.spec.ts`.
- [x] 3.2 Ejecutar `npm run check` y adjuntar el resultado real.
