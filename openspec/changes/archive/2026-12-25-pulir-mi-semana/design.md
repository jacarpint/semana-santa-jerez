# Design

## Context

`PlanView` concentra la lectura del plan, el reloj, la agenda, las acciones de compartir/offline/ICS y `MiPuntoCard`. El plan vive en `localStorage` bajo `carrera-oficial:plan:cofradias:v1` y se sincroniza con un evento de almacenamiento. La cabecera actual es una tarjeta fotográfica grande.

## Goals / Non-Goals

**Goals:**
- Priorizar la agenda cuando el plan tiene contenido y mantener una bienvenida útil cuando está vacío.
- Reducir acciones dispersas a una barra comprensible sin perder funcionalidad.
- Conservar el formato de almacenamiento y las URLs de exportación.

**Non-Goals:**
- No se cambia el almacén local ni se añade backend.
- No se modifica el contenido del ICS ni el formato offline.

## Decisions

- **Dos modos de cabecera:** `PlanView` decide entre cabecera de bienvenida (plan vacío) y resumen compacto (plan con contenido). La foto solo se usa en el estado vacío; en el resto, una cabecera de texto con contador y próxima cita.
- **Resumen derivado:** se calcula con la misma agenda y el mismo reloj ya usados; no se guarda un resumen duplicado en `localStorage`.
- **Barra de acciones agrupada:** las acciones existentes se colocan en una fila desplazable o menú «Más acciones» según ancho; cada una conserva su comportamiento y su nombre accesible. La acción destructiva de quitar vive en cada tarjeta, no en la barra general.
- **Estados como render explícito:** un helper devuelve `vacio`, `pasado`, `sin-conexion` o `normal`, con tests unitarios y E2E.

## Risks / Trade-offs

- [Reordenar `PlanView` puede romper enlaces ancla o pruebas existentes] → conservar los `id` de secciones y actualizar las pruebas de forma explícita.
- [La barra de acciones puede volver a llenarse de botones] → máximo una acción primaria y el resto en un menú; en móvil se evalúa el ancho real.
- [El estado sin conexión depende del service worker] → mostrar el aviso existente sin prometer contenido que no se haya guardado.

## Migration Plan

Cambio directo en `PlanView` y estilos asociados. Reversión restaurando el componente y la página; no hay migración de datos.
