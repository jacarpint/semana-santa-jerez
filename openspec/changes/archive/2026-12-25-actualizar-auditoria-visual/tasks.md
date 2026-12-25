# Tasks

## 1. Inventario vigente y matriz de casos

- [x] 1.1 Extraer a `scripts/diseno/casos-auditoria.mjs` la lista de rutas públicas vigentes (portada, mapa, cofradías, ficha, horarios, plan, guía, rutas, programa, plano, meteo, accesible, buscar, idiomas, API, créditos, legales, 404 e imprimible) y los viewports 320×568, 390×844, 768×1024 y 1440×900, excluyendo las rutas redirigidas del recorrido principal. Verificación: `node --check scripts/diseno/casos-auditoria.mjs`.
- [x] 1.2 Definir en el mismo módulo los estados `base`, `fuera-de-semana`, `sabado-noche`, `mi-semana-vacia`, `mi-semana-llena`, `tema-dia`, `texto-grande`, `alto-contraste`, `movimiento-reducido` y `sin-conexion`, con las claves de `localStorage` y acciones de preparación necesarias. Verificación: test unitario con Vitest que comprueba que no hay claves duplicadas ni rutas retiradas.

## 2. Auditoría navegable

- [x] 2.1 Reescribir `scripts/diseno/auditar-todo.mjs` para recorrer la matriz, cerrar el contexto entre casos pesados y guardar en `.tmp/auditoria/informe.json` ruta, viewport, estado, código HTTP, duración, errores de consola y errores de página. Verificación: `node --check` y ejecución contra la app arrancada.
- [x] 2.2 Añadir comprobaciones de `scrollWidth > innerWidth`, elementos interactivos fuera del viewport y elementos tapados por la barra inferior, ignorando regiones con scroll horizontal legítimo. Verificación: ejecución real con al menos un hallazgo conocido de la revisión previa o salida vacía si ya no existe.
- [x] 2.3 Hacer que el script termine con código distinto de cero si alguna ruta devuelve 5xx, hay errores de JavaScript o falla una comprobación geométrica; permitir `--sin-geometria` para capturas rápidas. Verificación: ejecución de ambos modos.

## 3. Documentación y cierre

- [x] 3.1 Actualizar la sección «Verificación visual» de `docs/DISENO.md` con la matriz de estados, la salida y el significado del código de salida. Verificación: revisión de enlaces y comandos copiados literalmente.
- [x] 3.2 Ejecutar `npm run check` y adjuntar el resultado real; si no se puede arrancar la app en el entorno, dejarlo indicado sin marcar como hecha la ejecución de la auditoría.
