# Design

## Context

`src/app/mapa/page.tsx` es una página cliente grande que orquesta `LiveMap`, la hoja de seguimiento, capas, selección, reloj y URL. `docs/DISENO.md` ya fija las reglas de la hoja, capas y padding de cámara. Los componentes de mapa viven en `src/components/map/` y la lógica de vista en `src/lib/map-view/`.

## Goals / Non-Goals

**Goals:**
- Pulir la interfaz del mapa sin tocar el modelo de posiciones ni la escena 3D.
- Hacer la selección y la hoja más predecibles y accesibles.
- Cubrir fallos de entorno con una salida utilizable.

**Non-Goals:**
- No se cambia el proveedor de estilos, el motor 3D ni los recorridos.
- No se añaden capas ni datos nuevos.

## Decisions

- **Extraer la máquina de estados de la hoja:** alturas, gesto, encaje y cierre pasan a un hook o helper con tests, para que la página no mezcle eventos táctiles con selección y URL.
- **URL y estado derivado:** la selección se lee de los parámetros existentes y se escribe con el router; el botón atrás se prueba explícitamente. Se conservan los parámetros actuales para no romper enlaces compartidos.
- **Prioridad de rótulos en el modelo de vista:** el máximo de rótulos se mantiene, pero la seleccionada se incluye siempre y se filtran primero las que se solapen con ella. No se fuerza una librería de etiquetas nueva.
- **Fallback en lista:** si falla WebGL o la carga de teselas, se muestra un panel con las cofradías y su próximo control usando los datos ya disponibles. No se intenta renderizar un mapa estático nuevo.
- **Medición de solapes:** la auditoría geométrica del cambio `actualizar-auditoria-visual` sirve como comprobación base; los controles se validan también a 320 px.

## Risks / Trade-offs

- [Tocar `mapa/page.tsx` puede introducir regresiones en una página de 1.500 líneas] → cambios acotados, pruebas E2E existentes como red y extracción solo de la máquina de estados de la hoja.
- [El fallback sin WebGL puede quedar como una experiencia de segunda] → se diseña como lista útil con enlace a Horarios, no como mensaje de error.
- [Los rótulos dependen del zoom] → la prioridad se aplica en cada cambio de vista y se prueba con varias cofradías visibles.

## Migration Plan

Despliegue directo. Reversión por componente; no hay migración de datos. Las pruebas de mapa se ejecutan antes de mezclar el cambio.
