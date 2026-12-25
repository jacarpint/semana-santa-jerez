# Design

## Context

`src/app/horarios/page.tsx` es cliente, mantiene `vista`, `puntoId` y `day` en estado local y lee parámetros con `searchParams`/`history.replaceState` en parte del flujo. Los carruseles ya usan `scroll-fade-x`, pero no desplazan el chip activo a la vista. `Tablon.tsx` usa una tabla con primera columna `sticky` y cabecera fija.

## Goals / Non-Goals

**Goals:**
- Un estado de selección único, derivado de la URL, que gobierne controles y contenido.
- Carruseles predecibles con teclado, gesto y lector de pantalla.
- Tablón legible sin cambiar sus datos.

**Non-Goals:**
- No se cambia `getHorariosDelPunto` ni los cálculos de paso.
- No se añade una cuarta vista ni filtros nuevos.

## Decisions

- **URL como fuente de verdad:** usar los helpers de navegación de Next para leer y escribir los parámetros, con valores por defecto cuando falten y `replace` o `push` según el tipo de cambio. Alternativa descartada: seguir duplicando estado local y URL, que ya provoca desincronizaciones.
- **Centrar el chip activo con `scrollIntoView`:** tras montar y al cambiar la selección, con `inline: "center"` y `block: "nearest"`, respetando `prefers-reduced-motion`. El padding lateral evita que el primer y último chip queden pegados al borde.
- **Controles con roving tabindex o grupo de radios:** los chips funcionan como grupo de selección única; se usan botones con `aria-pressed` o radios según semántica existente y se garantiza foco visible. No se depende solo del gesto.
- **Tablón con dos señales:** sombra en el borde mientras haya contenido a la derecha y texto de ayuda accesible; las celdas mantienen prefijo textual para los estados.
- **Estados calculados una vez:** la vista decide entre `sin-datos`, `sin-proximos`, `jornada-pasada` y `normal` con los datos ya existentes.

## Risks / Trade-offs

- [Sincronizar con la URL puede provocar parpadeos al cambiar de vista] → actualizar primero el estado derivado y usar transiciones nativas de Next sin recargar.
- [El desplazamiento automático del chip puede mover la página verticalmente] → usar `block: "nearest"` y un contenedor con `overflow-x` controlado.
- [Los E2E actuales asumen la URL sin parámetros] → ajustar aserciones y conservar los valores por defecto.

## Migration Plan

Despliegue directo en `/horarios`. Reversión restaurando `page.tsx` y los componentes de horarios.
