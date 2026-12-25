# Proposal

## Why

La app se usa en la calle, con red móvil irregular, batería limitada y a menudo con la PWA instalada. El pulido añade más capas visuales y estados; si no se mide el coste de imágenes, fuentes, mapas y actualizaciones del service worker, la experiencia puede degradarse justo cuando más importa. Además, los estados de sin conexión y nueva versión deben ser comprensibles y no dejar a la persona atrapada.

## What Changes

- Establecer un presupuesto de rendimiento móvil para las rutas principales y medirlo con Lighthouse en un entorno reproducible.
- Revisar la carga de imágenes de cabecera, fuentes y componentes pesados: tamaños responsive, prioridad solo para la imagen LCP, carga diferida de mapa y 3D y exclusión en modo ahorro.
- Revisar el service worker y los avisos de sin conexión y nueva versión: qué queda disponible, cómo se actualiza y cómo se recupera la app al volver la red.
- Evitar que el reloj, las animaciones o los componentes cliente provoquen trabajo innecesario con la pestaña oculta o el modo ahorro activo.
- Mantener el funcionamiento completo sin backend, sin claves y sin servicios de pago.

## Capabilities

### New Capabilities

- `performance-and-offline`: rendimiento percibido, uso de recursos y comportamiento de la PWA en redes lentas o sin conexión.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `next.config.ts`, `public/sw.js`, `src/components/shell/PwaRegister.tsx`, `PwaUpdateNotice.tsx`, `OfflineNotice.tsx`, `src/lib/pwa.ts`, `src/lib/pwa-update.ts`, `src/lib/save-mode.tsx`, componentes de mapa/3D y configuración de Lighthouse.

**Fuera de alcance:** cambiar el proveedor de mapas, añadir un CDN, introducir dependencias de analítica o rendimiento de terceros, y prometer teselas o 3D completos sin conexión.

**Aceptación verificable:** `npm run check`; `npm run build`; Lighthouse móvil en portada, horarios y ficha con LCP ≤ 2,5 s, CLS ≤ 0,1 e INP de laboratorio ≤ 200 ms en red simulada; prueba PWA de instalar, abrir offline la agenda guardada y recibir el aviso de nueva versión.
