# Design

## Context

`TopNav` ya oculta la navegación principal por debajo de `lg`, pero mantiene visibles `BottomMoreMenu`, búsqueda, campana y `ClockBarChip`. `BottomNav` cubre los cuatro destinos en móvil. `ClockBarChip` solo enseña la hora. Las utilidades de navegación viven en `src/lib/nav.ts` y `nav-mas.ts`.

## Goals / Non-Goals

**Goals:**
- Una cabecera móvil corta, con controles etiquetados y sin funciones duplicadas.
- Un reloj que se entiende sin abrirlo y que sigue abriendo `ClockBar`.
- Cambios visuales y de accesibilidad sin tocar rutas ni el estado del simulador.

**Non-Goals:**
- No se unifica la presentación de `DemoNotice` ni la primera visita.
- No se cambia el comportamiento del reloj ni de la velocidad de simulación.

## Decisions

- **Mantener la barra inferior:** es el patrón mobile-first ya usado; se refuerza en lugar de sustituirlo por un menú hamburguesa. Alternativa descartada: mover toda la navegación a un cajón, que añade un toque en cada cambio de sección.
- **«Más» como único acceso secundario en móvil:** reutiliza `BottomMoreMenu` y `nav-mas.ts`; en la cabecera solo queda un botón con icono y nombre visible o `aria-label` explícito. Las herramientas no se duplican con la barra inferior.
- **Reloj con dos líneas o texto compacto:** el chip muestra modo y hora, con día accesible en `title`/`aria-label`. Se obtiene el modo del mismo hook que usa `ClockBar` para no crear una segunda fuente de verdad.
- **Objetivo táctil de 44 px:** se aplica a marca, iconos y cierre de menús; se comprueba con medición automática en E2E o auditoría.
- **Sin cambios de rutas:** las redirecciones y enlaces profundos existentes se mantienen.

## Risks / Trade-offs

- [La cabecera móvil puede quedar demasiado ancha con marca, búsqueda, campana y reloj] → la marca se reduce a símbolo en pantallas muy estrechas y el reloj usa formato compacto; se valida a 320 px.
- [Duplicar texto visible en el reloj puede romper el diseño] → se usa una etiqueta corta de modo y la hora; el día completo queda en el nombre accesible.
- [Tests visuales existentes dependen del texto de la hora] → actualizar selectores por rol y nombre accesible, no por posición.

## Migration Plan

Despliegue visual directo. Reversión restaurando los componentes de `src/components/shell` y `globals.css`.
