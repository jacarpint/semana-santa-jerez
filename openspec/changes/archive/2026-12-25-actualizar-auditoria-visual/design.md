# Design

## Context

`scripts/diseno/auditar-todo.mjs` y `auditar.mjs` son anteriores a la simplificación de rutas: siguen incluyendo `/llegar`, `/cerca`, `/calle`, `/pasaporte`, `/qr`, `/kiosco`, `/reportes`, `/familia`, `/facil`, `/kml`, `/3d/ar` y `/docs`. El script actual solo recorre el estado que devuelve la fecha real y no prepara `localStorage` ni el reloj simulado.

## Goals / Non-Goals

**Goals:**
- Un único inventario de rutas vigentes y estados reproducible desde línea de comandos.
- Informe legible en JSON y resumen por consola, con fallo de proceso si una ruta devuelve error o hay errores de JavaScript.
- Base para comparar capturas antes y después de los demás cambios.

**Non-Goals:**
- No se añade Playwright como suite nueva ni se ejecuta en CI con umbral de píxeles.
- No se automatiza el login del panel.

## Decisions

- **Fuente única de casos:** exportar la matriz desde un módulo `scripts/diseno/casos-auditoria.mjs` para que `auditar-todo.mjs` y una futura comparación de capturas compartan rutas, viewports y estados. Así se evita duplicar listas.
- **Estado previo mediante `addInitScript`:** las preferencias reales viven en claves `carrera-oficial:*` de `localStorage`. Se inyectan antes del primer pintado; para el reloj se usan los controles públicos de la app cuando el estado no se pueda fijar por almacenamiento, evitando acoplar la auditoría a detalles internos del simulador.
- **Comprobaciones geométricas en el navegador:** tras `networkidle` se mide `scrollWidth`, elementos con borde fuera del viewport y la intersección con la barra inferior fija. Se excluyen regiones desplazables legítimas y adornos `pointer-events-none`.
- **Rutas retiradas fuera del listado:** las redirecciones se comprueban en un caso aparte de enlaces permanentes, no como si fueran páginas vivas.

## Risks / Trade-offs

- [El mapa y el 3D consumen mucha memoria en Chromium headless] → usar un contexto nuevo por caso pesado y cerrar la página, o marcar esos casos como opcionales si el entorno no tiene WebGL.
- [Los estados dependientes del reloj pueden variar con la fecha real] → el caso de «vista previa fuera de la semana» acepta el modo que la app muestre y lo registra en el informe; los estados de día se fijan con el control de momento.
- [Capturas grandes y ruido en el repositorio] → la salida sigue en `.tmp/auditoria`, ignorada por git.

## Migration Plan

Sustitución directa de los scripts; no hay migración de datos. Para revertir basta restaurar los scripts y la sección de documentación.
