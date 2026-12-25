# Tasks

## 1. Cabecera y acción principal

- [x] 1.1 Rediseñar `CofradiaHero`/`CofradiaTitulo` como cabecera compacta con escudo, nombre, templo, día, estado y acción principal bajo el título, con foto opcional y crédito. Verificación: captura a 390×844 y `npm run typecheck`.
- [x] 1.2 Reubicar `CofradiaActions` para que guardar/quitar sea la única acción primaria visible y mapa/compartir queden como secundarias, manteniendo el estado sincronizado con Mi Semana. Verificación: E2E de añadir y quitar y `e2e/plan.spec.ts`.

## 2. Estado y orden del contenido

- [x] 2.1 Unificar el estado en `EstadoEnVivoPanel`, eliminar la repetición de texto entre chip, título y panel, y cubrir los estados antes de salir, en la calle y recogida con tests. Verificación: tests unitarios y E2E de ficha.
- [x] 2.2 Reordenar las secciones de la ficha según el orden acordado, conservando los `id` y enlaces existentes. Verificación: `npx playwright test e2e/itinerario.spec.ts e2e/cofradias-clics.spec.ts`.
- [x] 2.3 Revisar los colores de corporación y estados para que siempre haya texto o símbolo y contraste suficiente en tema día y noche. Verificación: axe y revisión visual en ambos temas.

## 3. Cierre

- [x] 3.1 Comprobar ida y vuelta a `/mapa` con día y hora desde la ficha y la impresión de la ficha. Verificación: E2E `e2e/itinerario.spec.ts e2e/imprimible.spec.ts`.
- [x] 3.2 Ejecutar `npm run check` y adjuntar el resultado real.
