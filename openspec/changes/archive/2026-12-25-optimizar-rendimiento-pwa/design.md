# Design

## Context

La app ya usa `next/image` con fotos locales, `placeholder="blur"`, service worker versionado en `public/sw.js`, avisos `OfflineNotice` y `PwaUpdateNotice`, y modo ahorro en `src/lib/save-mode.tsx`. El mapa y el 3D se cargan en cliente. Lighthouse está configurado en `lighthouserc.json` y `lighthouserc.mobile.json`, pero la medición es manual.

## Goals / Non-Goals

**Goals:**
- Medir antes y después con el mismo entorno y evitar regresiones.
- Reducir el coste de la primera carga y el trabajo en segundo plano.
- Hacer comprensibles las promesas de la PWA.

**Non-Goals:**
- No se promete mapa ni 3D offline completo.
- No se añade analítica de terceros ni un servicio de monitorización.

## Decisions

- **Línea base primero:** ejecutar Lighthouse móvil sobre portada, Horarios y ficha antes de tocar el código y guardar los valores en el PR o en el cambio. Los umbrales del spec se aplican a esas rutas.
- **Imágenes responsive:** revisar `sizes`, tamaños generados y prioridad en `HeroFoto`/`FotoEditorial`; las fotos secundarias no usan `priority`. La foto LCP puede usar `fetchPriority="high"` y el resto carga diferida.
- **Carga bajo demanda real:** el mapa y el 3D se importan con `dynamic(..., { ssr: false })` ya existente; se comprueba que el modo ahorro y las rutas sin mapa no los incluyan en el bundle inicial. Se mide el tamaño con `npm run bundles:analizar`.
- **Service worker mínimo y explícito:** se revisan precache y estrategia de red solo para la agenda y recursos ya cubiertos. El aviso de actualización espera a que no haya un formulario o acción en curso, o pide confirmación, y recarga una vez.
- **Pausa por visibilidad:** `useSimClock` y las animaciones ya contemplan pausa; se revisa con pruebas de temporizadores y no se duplica lógica. La coherencia al volver se consigue recalculando desde la hora, no acumulando ticks.

## Risks / Trade-offs

- [Lighthouse varía según la máquina y la red] → usar la misma configuración, documentar el entorno y comparar tendencia, no solo el valor absoluto.
- [Reducir prioridad de imágenes puede empeorar el LCP] → medir cada cambio de prioridad y revertir si empeora.
- [El aviso de actualización puede aparecer en mal momento] → posponer mientras haya una acción en curso y recordar que se puede actualizar al salir.
- [Probar offline en Playwright requiere control del service worker] → usar el contexto con `serviceWorkers: "allow"` y una prueba manual documentada si el entorno no lo permite.

## Migration Plan

Despliegue directo; el service worker se versiona como hasta ahora. Reversión: restaurar la versión anterior del SW y los componentes de aviso. No hay migración de datos.
