# AGENTS.md

## Proyecto

`carrera-oficial-jerez` es una PWA ciudadana para la Semana Santa de Jerez de
la Frontera: portada «Ahora» con los cortejos en la calle, horarios de paso por
puntos de control, mapa en vivo con MapLibre, experiencia 3D con Three.js,
planificador de rutas peatonales, Mi Semana, meteorología, accesibilidad y un
panel de administración con PGlite. Funciona **sin backend ni claves
obligatorias**: el seguimiento es una simulación determinista basada en
horarios y recorridos, con el contrato preparado para GPS real futuro.

- **Stack**: Next.js 16 (App Router) · React 19 · TypeScript estricto ·
  Tailwind CSS v4 · MapLibre GL 6 · Three.js · Drizzle + PGlite (solo panel) ·
  Vitest · Playwright + axe-core · Lighthouse CI · Biome.
- **Idioma**: castellano en documentación, comentarios, UI, respuestas y
  commits; identificadores y APIs en inglés.
- **Node**: 22.20+ (lo exige la CLI de OpenSpec; `engines` lo declara).

## Comandos

```bash
npm ci
npm run check           # PUERTA: typecheck + lint (Biome, 0 errores) + tests
npm run typecheck       # tsc --noEmit
npm run lint            # biome lint . (warnings heredados permitidos; no añadir errores)
npm run test            # Vitest (src/**/*.test.ts; TZ=Europe/Madrid)
npm run build           # build de producción (scripts/vercel/build.mjs)
npm run start           # servidor de producción
npm run dev             # http://localhost:3000
npm run dev:tunnel      # desarrollo + túnel temporal OpenTunnel (móvil)
npm run test:e2e        # Playwright (requiere app arrancada en localhost:3000)
npm run datos           # datos:generate + datos:kml-merge + datos:validate
npm run datos:validate  # valida el dataset (schema, SEASON_YEAR, coherencia)
npm run datos:todo      # descarga KML y regenera todo el dataset
npm run datos:seed-admin # ¡PISA! repuebla cofradías del panel (PGlite) desde src/lib/data; no crea el admin
npm run salud           # comprueba /api/salud (SALUD_URL=...)
npm run lighthouse      # auditoría Lighthouse (requiere servidor)
npm run auth:hash -- "contraseña"   # genera ADMIN_PASSWORD_HASH scrypt
npm run push:keys       # genera claves VAPID
```

- `npm run dev` / `build` / `start` requieren `TZ=Europe/Madrid` (Docker ya lo
  fija); los tests lo fijan en `vitest.config.mts`. Sin esa zona los horarios
  de pared y el cambio de hora del 28-mar-2027 se desplazan.
- No ejecutes `next dev` y `next build` a la vez sobre el mismo `.next`; si
  trabajas en paralelo, usa worktrees/rutas distintas.
- `.data/`, `.tmp/`, `.vercel*`, `test-results/` y `.next` no se versionan.

## Mapa del código

- `src/lib/` — dominio sin React:
  - `types.ts`, `data/` (cofradías, templos, calles, servicios, recomendados,
    rutas temáticas, schema y validación), `db/` (PGlite/Drizzle del panel).
  - `live/` y `demo-clock.ts`: simulador de posiciones, reloj demo, línea de
    control, tiempos de paso.
  - `routing/`: grafo peatonal, cortes fijos/dinámicos, ORS/Valhalla/fallback
    local, perfiles peatón y silla de ruedas.
  - `map/`, `map-view/`, `three-d/`, `ar/`: modelos de vista, capas y 3D.
  - `api/` (`rutas/`, `contracts.ts`, `openapi.ts`, `acceso.ts`): API pública,
    tokens, límites, salud.
  - `auth/`, `push/`, `notifications/`, `i18n/`, `config/`.
  - `__tests__/`: 66 archivos de tests unitarios del dominio.
- `src/app/`: rutas públicas (`/`, `/mapa`, `/horarios`, `/plan`, `/cofradias`,
  `/rutas`, `/meteo`, `/programa`, `/plano`, `/accesible`, `/en`, `/fr`,
  `/buscar`, `/guia`, legales), API (`/api/*`) y panel (`/admin/*`). Las rutas
  retiradas se mantienen como redirecciones permanentes en `next.config.ts`.
- `src/components/`: UI por dominio (`map/`, `live/`, `home/`, `horarios/`,
  `plan/`, `routes/`, `three-d/`, `admin/`, `shell/`, `ui/`…).
- `public/`: modelos GLB locales, KML, fotos, iconos y `sw.js` (service worker).
- `scripts/datos/`, `scripts/data/`: pipeline de datos (generación desde
  fuentes 2026, merge KML, validación). `scripts/vercel/build.mjs`: build.
- `e2e/`: 27 specs de Playwright (incluye axe-core WCAG 2.2 AA y móvil).
- `docs/`: documentación de producto y operación (ver más abajo); `archivo/` y
  `presentacion/` son históricos.
- `openspec/`: especificaciones vivas (`specs/`) y cambios en curso
  (`changes/`).

## Reglas e invariantes

- **Evidencia, no afirmaciones**: no digas que un check pasa sin ejecutarlo.
  La puerta es `npm run check`; `npm run build` cuando el cambio pueda romper
  el build. Si tocas datos, `npm run datos:validate`. Si tocas UI/API, valora
  `npm run test:e2e`.
- **Honestidad de datos**: la app debe avisar de que los datos son de
  demostración/simulación (2026 aplicado a 2027) cuando corresponda. No
  inventes datos "oficiales" ni fuentes. No edites a mano los ficheros
  generados del dataset (`scripts/datos/generate.mjs` → `src/lib/data/`):
  modifica las fuentes en `scripts/data/` y regenera/valida. Los snapshots
  publicados viven en `public/data/temporada/2027` (ignorado por git) y los
  gestiona el panel; no los sustituyas a mano.
- **Determinismo**: nada de `Math.random()` ni `Date.now()` en render. Usa el
  reloj de simulación (`useSimClock`/`useSyncExternalStore`), `hashString` y
  PRNG con semilla (`src/lib/demo-clock.ts`). Los tests fijan
  `TZ=Europe/Madrid`.
- **Fechas y hora**: horarios en `HH:MM` de pared (Europe/Madrid), días
  `DayId` (`domingo-ramos` … `domingo-resurreccion`). La Semana Santa 2027 es
  del 21 al 28 de marzo (cambio de hora el 28-mar-2027: hay test específico).
- **Sin claves obligatorias**: la app funciona completa en modo demo. La 3D no
  usa servicios externos (modelos GLB locales sobre MapLibre). Sin
  `ORS_API_KEY` se usa Valhalla y, si falla, el grafo local. No añadas
  dependencias ni servicios de pago sin justificarlo.
- **Mapa y 3D**: MapLibre y todo lo que use `window` va en cliente
  (`"use client"`) e importado con `dynamic(..., { ssr: false })` cuando
  aplique. Respeta los estilos en cascada y el fallback si fallan las teselas.
- **Accesibilidad**: objetivo WCAG 2.2 AA. Usa componentes de
  `src/components/ui/` y clases/tokens de `globals.css`; foco visible,
  `aria-label` en controles, no depender solo del color, contraste correcto.
  Los e2e de axe-core y móvil no deben romperse.
- **Móvil primero**: la app se usa en la calle, con una mano y a pleno sol.
  No rompas la barra inferior, el modo calle, los chips de hora ni «Ahora».
- **Panel y persistencia**: el panel usa PGlite (un solo escritor; no escales
  la réplica) y publicación versionada `latest.json`/`vN.json` + `/api/estado`.
  Los directorios `PGLITE_DATA_DIR` y `CARRERA_DATA_DIR` son volúmenes
  persistentes en producción. Sigue el runbook y las reglas de `/api/salud`.
- **Seguridad y secretos**: `AUTH_SECRET`, `ADMIN_PASSWORD_HASH`,
  `ADMIN_PUBLISH_SECRET`, claves VAPID y tokens de API solo en entorno; nunca
  en `NEXT_PUBLIC_*` (se exponen al navegador). Respeta `TRUST_PROXY_HOPS`,
  límites por minuto, CORS de mismo origen por defecto y la validación de
  SSRF/URLs en rutas de importación. No debilites CSP, cabeceras ni
  redirecciones de `next.config.ts` sin motivo.
- **Privacidad**: analítica anónima agregada; los datos de ubicación no salen
  del dispositivo salvo uso explícito. No añadas rastreadores ni telemetría.
- **Tipos, lint y estilo**: TypeScript estricto; nada de `any` sin justificar
  (solo queda 1 warning heredado). Biome debe terminar sin errores; no subas el
  ruido existente de warnings. Comentarios en castellano que expliquen *el por
  qué*, no el cambio ni lo obvio.
- **Legales y atribuciones**: mantén las acreditaciones de fotos/OSM y las
  páginas `/aviso-legal`, `/privacidad`, `/cookies`; cualquier foto o modelo
  nuevo debe tener licencia compatible y quedar acreditado.

## Documentación: qué es fuente de verdad

- `AGENTS.md` (este archivo) y las specs OpenSpec: contrato operativo y
  comportamiento actual. Si una doc histórica contradice el código o una spec,
  prevalecen código + specs.
- `docs/ARQUITECTURA.md`, `docs/DATOS.md`, `docs/DISENO.md`,
  `docs/DESPLIEGUE.md`, `docs/RUNBOOK-SEMANA-SANTA.md`,
  `docs/API-POSICIONES.md`: referencia por área.
- `docs/ROADMAP.md`, `docs/FUNCIONALIDADES.md`, `docs/PLAN-TECNICO.md`:
  planificación y estado, pueden estar desfasados en detalles.
- `docs/CONTRATO-DESARROLLO.md`: **histórico** (contrato de la construcción
  inicial en paralelo; sus reglas de scope/“no compiles” y modelos descritos
  ya no aplican). No lo sigas; usa este `AGENTS.md`.

## Cambios y revisión

- Para un cambio no trivial (comportamiento de dominio, API, datos, panel,
  UI relevante), crea antes un cambio OpenSpec en
  `openspec/changes/<nombre>/` con `proposal.md`, delta de `specs/`,
  `design.md` y `tasks.md` verificables. Implementa contra él, revisa y
  archívalo con `npx openspec archive` para actualizar `openspec/specs/`.
- Un cambio = una sesión/rama o worktree. No mezcles refactors masivos con
  funcionalidad; los archivos grandes (`src/app/mapa/page.tsx`,
  `src/components/plan/PlanView.tsx`, `src/lib/api/openapi.ts`) se tocan con
  tests que congelen el comportamiento.
- Arreglos triviales y acotados pueden ir directos con su test.

## Servidor de desarrollo remoto

- Para previsualizar desde OpenCode mobile sin VPN, arranca
  `npm run dev:tunnel` desde la raíz. Elige puerto libre (o `PORT=...`),
  arranca Next, publica por OpenTunnel e imprime la URL; al parar con
  `Ctrl+C`/`SIGTERM`/`SIGHUP` limpia la ruta y mata el servidor.
- La URL no tiene autenticación y es solo para previsualización temporal: no
  la compartas fuera del equipo ni la dejes publicada.
- `next.config.ts` permite `**.opentunnel.xyz` solo en desarrollo
  (`NODE_ENV !== "production"`) en `allowedDevOrigins` y
  `experimental.serverActions.allowedOrigins`. No lo actives en producción.

## Definition of Done

- [ ] Criterios de aceptación cumplidos (tareas OpenSpec marcadas si existe).
- [ ] Tests nuevos o actualizados que cubren el comportamiento.
- [ ] `npm run check` ejecutado y en verde (typecheck + lint 0 errores + tests).
- [ ] `npm run build` ejecutado si el cambio puede afectar al build.
- [ ] Si toca datos: `npm run datos:validate` en verde. Si toca UI/API: e2e
      relevantes ejecutados o motivo documentado si no se pudieron correr.
- [ ] Sin archivos ajenos ni generados modificados a mano sin justificar.
- [ ] Revisión independiente (o auto-revisión del diff) resuelta.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
