# Proposal

## Why

La app persigue WCAG 2.2 AA y ya supera comprobaciones automáticas, pero el pulido introduce diálogos, hojas, menús, carruseles y estados nuevos que necesitan reglas comunes de teclado, foco y anuncio. Además, el uso real es en la calle, a pleno sol, con una mano y a veces con texto grande o alto contraste; los colores y transiciones deben seguir siendo legibles en esas condiciones.

## What Changes

- Definir y aplicar reglas comunes para diálogos, hojas, menús, avisos, formularios y regiones con desplazamiento horizontal: foco inicial, captura y retorno, Escape, nombres accesibles y teclado.
- Revisar el contraste de textos, bordes y estados en tema día y noche, y en alto contraste, sin depender solo del color.
- Comprobar el reflujo con texto al 200 %, el tamaño de los objetivos táctiles y el comportamiento con movimiento reducido.
- Añadir anuncios `aria-live` para cambios de estado asíncronos relevantes y evitar que los avisos interrumpan al lector de pantalla.
- Sistematizar las pruebas automáticas de axe en las rutas principales y documentar una prueba manual con lector de pantalla y dispositivo real.

## Capabilities

### New Capabilities

- `inclusive-accessibility`: accesibilidad transversal de la interfaz en temas, preferencias de lectura, teclado, lectores de pantalla y dispositivos táctiles.

### Modified Capabilities

Ninguna.

## Impact

Afecta a componentes de `src/components/ui`, `src/components/shell`, estilos de `src/app/globals.css`, pruebas E2E de accesibilidad y documentación de `docs/DISENO.md`. Puede requerir ajustes menores en componentes de los demás cambios.

**Fuera de alcance:** obtener una certificación formal de accesibilidad, auditar contenido externo, cambiar los datos o añadir compatibilidad con lectores de pantalla distintos de los probados manualmente.

**Aceptación verificable:** `npm run check`; `npx playwright test e2e/accesibilidad.spec.ts e2e/accesible.spec.ts`; cero violaciones críticas o serias de axe en las rutas principales; checklist manual firmada con teclado, VoiceOver o TalkBack y texto grande.
