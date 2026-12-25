# Design

## Context

La ficha se compone en `src/app/cofradias/[slug]/page.tsx` con `CofradiaHero`, `CofradiaTitulo`, `EstadoEnVivoPanel`, `CofradiaTimeline`, `CofradiaAcciones`, `FichaBolsillo` y otros paneles. `EstadoEnVivoPanel` y `StatusChip` consumen la línea de control. La ruta imprimible es independiente.

## Goals / Non-Goals

**Goals:**
- Una sola narración del estado y acceso inmediato a la acción principal.
- Mantener los mismos datos y enlaces profundos.
- Reducir la altura de la cabecera sin perder identidad.

**Non-Goals:**
- No se modifica el modelo de la cofradía ni la línea de control.
- No se rehacen los paneles de recorrido o cómo llegar más allá del orden y la presentación.

## Decisions

- **Cabecera con información, no solo foto:** `CofradiaHero` pasa a un encabezado compacto con escudo, nombre, templo, día y chip de estado; la foto puede quedar como banda breve o miniatura con crédito. Se reutiliza la variante de cabecera del cambio `compactar-cabeceras-editoriales`.
- **Un solo componente de estado:** `EstadoEnVivoPanel` absorbe el chip y el resumen; se eliminan el chip duplicado del título y el texto repetido del bloque. `StatusChip` se mantiene para listas y mapa.
- **Acción principal junto al título:** `CofradiaActions` se extrae a una barra de acciones bajo la cabecera, con guardar/quitar como acción primaria y mapa/compartir como secundarias. En móvil queda antes del bloque de estado extendido.
- **Colores con etiqueta:** donde hoy se pinta una muestra de color se añade nombre textual del color o del paso. Se revisa el contraste de los chips de estado en ambos temas.
- **Enlaces profundos intactos:** «Ver en el mapa» conserva los parámetros actuales; se añade una prueba de ida y vuelta.

## Risks / Trade-offs

- [El escudo y la foto son parte de la identidad de la hermandad] → se conserva el escudo en la cabecera y la foto como banda o miniatura; no se eliminan créditos.
- [Reordenar paneles puede romper anclas o E2E] → mantener `id` existentes y actualizar pruebas de forma explícita.
- [La acción de guardar cambia de sitio y puede duplicarse con la barra fija] → dejar una sola acción primaria visible y el resto en el menú de la ficha.

## Migration Plan

Despliegue directo. Reversión restaurando la página y los componentes de ficha. La vista imprimible se comprueba después del cambio.
