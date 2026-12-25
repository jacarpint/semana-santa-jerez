# Design

## Context

La Guía es una página de contenido con `PuntosGrid` y enlaces a horarios y mapa. El planificador vive en `src/components/routes/RutasView.tsx` y `RouteResult.tsx`, con llamada a proveedor externo y caída al grafo local. Las rutas temáticas están en `src/app/rutas/tematicas/page.tsx`.

## Goals / Non-Goals

**Goals:**
- Reducir la fricción de lectura y de formulario sin cambiar el contenido ni los cálculos.
- Hacer visibles los estados que hoy dependen de mensajes genéricos.

**Non-Goals:**
- No se toca el motor de enrutado ni los datos de puntos.
- No se añaden nuevas rutas temáticas.

## Decisions

- **Índice pegajoso en escritorio y filtro por secciones en móvil:** se reutilizan las secciones existentes y sus `id`; no se introduce una librería de scroll-spy. En móvil se muestran chips de sección que filtran o desplazan.
- **Cabecera compacta del cambio de cabeceras:** la foto de la guía pasa a banda breve o miniatura; la acción principal es contextual.
- **Formulario con estado explícito:** `RutasView` pasa a un estado discriminado (`editando`, `calculando`, `resultado`, `error`) y centraliza la validación; no se cambia la función que llama al proveedor.
- **Mensajes derivados del resultado:** el origen del cálculo (proveedor o grafo local) y el perfil ya existen en la respuesta; se muestran como nota estructurada en `RouteResult` en lugar de texto suelto.
- **Enlaces que conservan contexto:** las recomendaciones construyen URLs con día, punto y momento actuales usando los helpers existentes.

## Risks / Trade-offs

- [Un estado de filtro en la guía puede ocultar contenido que la persona esperaba ver] → filtro con opción «Todo» y conservar todos los `id` para enlaces externos.
- [Cambiar el estado del formulario puede afectar al cálculo en curso] → mantener la cancelación y el orden de respuestas actual; los tests cubren doble envío.
- [Los mensajes de accesibilidad de rutas ya tienen tests] → actualizar selectores por rol y texto visible, no por estructura interna.

## Migration Plan

Despliegue directo en Guía y Rutas. Reversión restaurando las páginas y componentes; no hay migración de datos ni de almacenamiento.
