# Proposal

## Why

La portada muestra a la vez «Datos base de 2026» y una tarjeta de primera visita que vuelve a explicar que es una vista previa. En páginas interiores el aviso aparece antes del contenido útil. La honestidad de los datos es obligatoria, pero debe comunicarse una vez, con claridad y sin tapar la información principal.

## What Changes

- Reunir el aviso de datos simulados en un único componente discreto, con resumen visible y detalle ampliable.
- Eliminar avisos duplicados en una misma pantalla; las páginas interiores usan la variante compacta y las impresiones conservan el texto legal.
- Convertir la primera visita en una hoja o tarjeta secundaria que no empuja el contenido en vivo ni ocupa todo el ancho en escritorio, mostrada una vez por dispositivo y recuperable desde ayuda.
- Unificar la redacción: datos base de 2026 aplicados a 2027, posiciones estimadas y programa de 2027 pendiente de validar.
- No se cambia el origen de los datos ni se oculta el estado de simulación.

## Capabilities

### New Capabilities

- `data-provenance`: comunicación al usuario del origen, año y carácter estimado de los datos, y de la primera visita a la app.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `DemoNotice` en `src/components/ui/index.tsx`, `src/components/home/Bienvenida.tsx`, páginas que renderizan el aviso (portada, cofradías, ficha, horarios, plan, guía, rutas, programa) y E2E de portada, accesibilidad e impresión.

**Fuera de alcance:** cambiar textos legales de `/aviso-legal`, `/privacidad` o `/cookies`, modificar el estado de la temporada en base de datos y reordenar la cabecera global (cambio `reordenar-cabecera-navegacion`).

**Aceptación verificable:** `npm run check`; E2E que comprueba que el aviso aparece una sola vez por pantalla, que el detalle se expande con teclado y que la primera visita no se muestra tras cerrarla o haberla descartado.
