# Tasks

## 1. Estructura de la portada

- [x] 1.1 Reducir la cabecera de `src/app/page.tsx` a identificación, contexto y control de momento; mover los accesos al mapa y al tablón al bloque de estado en vivo y retirar de la cabecera los avisos que tengan su propio cambio. Verificación: `npm run typecheck` y captura a 390×844.
- [x] 1.2 Reordenar las secciones para que el estado en vivo preceda a calendario, cuenta atrás, tiempo y recomendaciones, conservando los `id` de anclas. Verificación: E2E de portada y búsqueda de enlaces `#` afectados.

## 2. Estados del panel en vivo

- [x] 2.1 Refactorizar `AhoraPanel` para devolver vistas explícitas: cofradías en la calle, intervalo sin cortejos, jornada terminada y vista previa, con la próxima cita calculada desde la agenda y el reloj existentes. Verificación: tests unitarios de los estados con horas fijas.
- [x] 2.2 Ajustar las tarjetas en vivo para que el orden sea calle actual, próximo control con hora, cuenta atrás y tiempo de paso, sin elementos decorativos que compitan con el dato. Verificación: captura con cortejo activo y `npm run test`.
- [x] 2.3 Añadir pruebas E2E de los estados con cortejos, sin cortejos y fuera de la semana usando el control de momento. Verificación: `npx playwright test e2e/flujos.spec.ts e2e/jornada.spec.ts`.

## 3. Cierre

- [x] 3.1 Revisar la portada en tema día, noche, texto grande y a 320 px. Verificación: casos correspondientes de la auditoría visual y sin desbordamiento.
- [x] 3.2 Ejecutar `npm run check` y adjuntar el resultado real.
