# Design

## Context

`HeroFoto` tiene `compacta` con `min-h-[15rem]` y paddings que, con el texto, superan los 300 px. `PageHeader` ya existe en `src/components/ui/PageHeader.tsx` pero no se usa de forma general. Las páginas afectadas son Cofradías, Mi Semana, Guía, Programa, Buscar, Accesible, Rutas y Rutas temáticas.

## Goals / Non-Goals

**Goals:**
- Un patrón de cabecera reutilizable, medible y con jerarquía consistente.
- Reducir la presencia de fotos repetidas manteniendo la identidad editorial y los créditos.

**Non-Goals:**
- No se cambian los textos de marca ni se eliminan fotos del manifiesto.
- No se toca la cabecera de portada, que no usa `HeroFoto`.

## Decisions

- **Tres variantes explícitas:** `banda` (foto como fondo corto, altura máxima orientativa 180–220 px en móvil), `tarjeta` (foto pequeña junto al título) y `texto` (sin foto). `HeroFoto` conserva su API y gana una variante compacta real; las páginas eligen la variante según necesidad.
- **Prioridad a la altura:** se usan `min-h` y `max-h` acotados y se limita el número de líneas de descripción en móvil mediante copy más corto, no con truncado ciego. La medición se hace con la auditoría visual.
- **Contraste en tema día:** el overlay oscuro solo se aplica dentro de la zona de texto o se usa una superficie intermedia; no se oscurece la foto completa en modo día.
- **Aplicación por lotes:** primero el componente y una página piloto (Cofradías), luego el resto en commits por página para poder revisar y revertir.

## Risks / Trade-offs

- [Reducir las fotos puede restar identidad visual] → se conserva la banda fotográfica en rutas clave y se compensa con tipografía y color; la decisión se valida con capturas antes/después.
- [Alturas fijas pueden romper con texto grande] → se usan mínimos, no alturas cerradas, y se prueba con `data-texto="grande"`.
- [Créditos demasiado pequeños sobre foto] → el crédito mantiene tamaño legible y contraste; si no cabe, se coloca bajo la banda.

## Migration Plan

Se introduce la nueva variante sin romper la API de `HeroFoto`; las páginas migran una a una. Reversión por página si alguna pierde legibilidad.
