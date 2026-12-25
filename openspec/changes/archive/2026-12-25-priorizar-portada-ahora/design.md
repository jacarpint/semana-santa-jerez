# Design

## Context

`src/app/page.tsx` ordena hoy cabecera, estado, panel `AhoraPanel`, calendario, cuenta atrás, tiempo y recomendaciones. La cabecera incluye `EstadoTiempo`, `DemoNotice`, dos botones, `Bienvenida` y `AvisoLluvia` antes del panel. `AhoraPanel` recibe la agenda ya resumida y trabaja en cliente con el reloj simulado.

## Goals / Non-Goals

**Goals:**
- Reducir el trecho entre la llegada a `/` y la primera respuesta útil.
- Resolver con copy y jerarquía los estados sin cofradías.
- No duplicar el aviso ni el control de momento en varios sitios.

**Non-Goals:**
- No se cambia `getLineaControl`, el simulador ni el formato de la agenda.
- No se rehacen las tarjetas de otras pantallas.

## Decisions

- **Separar «cabecera de identificación» de «estado en vivo»:** la cabecera se queda en eyebrow, título, una línea de contexto y el control de momento; el aviso y la primera visita pasan a componentes secundarios según su cambio. Los botones «Abrir mapa» y «Tablón» bajan al bloque en vivo.
- **Un único componente de estado:** `AhoraPanel` calcula el estado (en calle, entre cortejos, jornada terminada, vista previa) y devuelve una vista diferenciada; se evita que la página decida con condiciones dispersas.
- **Próxima cita como dato derivado:** se calcula a partir de la agenda y del reloj existentes, sin introducir `Date.now()` en render; los tests fijan la hora.
- **Móvil primero, escritorio en dos columnas:** en escritorio el estado en vivo ocupa la columna principal y el tiempo/cuenta atrás la lateral cuando el ancho lo permite, sin alterar el orden de lectura móvil.

## Risks / Trade-offs

- [Mover secciones puede romper enlaces con anclas existentes] → conservar los `id` actuales y actualizar los E2E que navegan por anclas.
- [El estado «sin cortejos» puede ser confuso si la próxima cita es de otro día] → mostrar siempre día y hora, no solo la hora.
- [Más densidad en el primer viewport] → limitar el número de tarjetas visibles inicialmente y ofrecer «Ver todas» sin scroll horizontal obligatorio.

## Migration Plan

Cambio directo en la portada. Reversión restaurando `page.tsx` y `AhoraPanel`. No hay migración de datos.
