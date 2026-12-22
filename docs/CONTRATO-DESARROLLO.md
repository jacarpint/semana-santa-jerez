# Contrato de desarrollo — Carrera Oficial Jerez

> **Documento histórico.** Este contrato se usó durante la construcción inicial en paralelo y ha quedado desfasado (modelos, rutas y reglas de verificación). El contrato operativo vigente está en [`AGENTS.md`](../AGENTS.md) y el comportamiento actual en `openspec/specs/`. Cuando haya conflicto, mandan el código y esas specs.

Documento de coordinación para los agentes que trabajan en paralelo. **Lee esto antes de escribir código.**

## Visión

App web ciudadana para la Semana Santa de Jerez: información de hermandades, horarios,
seguimiento en vivo (simulado o GPS real), rutas evitando cortes, puntos recomendados y
experiencia 3D sobre MapLibre + modelos GLB locales.

- **Stack**: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · MapLibre GL 6 · Three.js.
- **Idioma de UI**: castellano (es-ES). Código en inglés para APIs, comentarios en castellano.
- **Datos**: mock realistas de Jerez, marcados como demostración. Ver `src/lib/types.ts` y `src/lib/data/`.
- **Tema**: noche cofrade. Fondo casi negro violáceo, oro de cirio, morado nazareno, crema.

## Reglas de oro

1. **No edites archivos fuera de tu scope**. Si necesitas un cambio en `src/lib/`, `src/components/ui/`, `src/app/layout.tsx` o `globals.css`, pide el cambio al lead en vez de tocarlo.
2. Todo componente con MapLibre o `window` va en cliente (`"use client"`) y el visor se importa con `dynamic(..., { ssr: false })` desde la página.
3. Sin claves ni tokens obligatorios: la app funciona completa en modo demo. La 3D no usa servicios externos.
4. Nada de `any` sin justificar. `npm run typecheck` debe pasar en tu scope.
5. No añadas dependencias nuevas: usa las ya instaladas (`lucide-react`, `maplibre-gl`, `three`, `clsx`). Si crees que falta algo, propónlo al lead.
6. Respeta el diseño: usa los componentes de `src/components/ui/` y las clases utilitarias de `src/app/globals.css` antes de inventar estilos.
7. Datos 100 % deterministas (sin `Math.random()` en render): usa `hashString`/PRNG con semilla de `src/lib/demo-clock.ts`.
8. Accesibilidad: foco visible, `aria-label` en controles, no depender solo del color.
9. Responsive: móvil primero. La app se usa en la calle, con una mano.

## API del núcleo (`src/lib/`)

### `types.ts`
- `DayId`: `domingo-ramos | lunes-santo | martes-santo | miercoles-santo | jueves-santo | madrugada | viernes-santo | sabado-santo | domingo-resurreccion`
- `LatLng = { lat: number; lon: number }`
- `Cofradia`: `id, slug, nombre, nombreCorto, dia: DayId, templo: string, temploId: string, colores: { tunica, capirote, capa?, boton?, escudo? }, hermanos: number, nazarenos: number, pasos: Paso[], horario: Horario, recorrido: Recorrido, historia: string, curiosidades: string[], puntosRecomendados: string[]` (ids de `POINTS`)
- `Paso`: `id, nombre, tipo: "cristo" | "virgen" | "misterio" | "palio", autor?, año?, descripcion`
- `Horario`: `salida, salidaUltimoPaso, carreraInicio, carreraAsuncion?, estacion, carreraFin, recogidaCruz, recogida, estimado?` (`HH:MM` del día de la cofradía; `estimado` marca las carreras no publicadas en los controles)
- `Recorrido`: `{ puntos: LatLng[], nombresCalles: string[], duracionTotalMin: number }` (el simulador reparte el tiempo entre segmentos)
- `CofradiaEnVivo`: `{ cofradia, estado, posicion, cabeza, cola, progreso, minutosParaSalida, minutosParaRecogida, posicionPaso? }`

### `simulator.ts`
- `getEstadoEnVivo(cofradia, when: Date): CofradiaEnVivo`
- `getPosicionEnRecorrido(cofradia, when)` → `{ lat, lon, segmento, angulo } | null`
- `getCofradiaEnLaCalle(when: Date): CofradiaEnVivo[]`
- `getSiguienteHito(when: Date)` → próximo paso/salida/recogida con su hora.
- `estado`: `"antes" | "en-la-calle" | "en-carrera" | "volviendo" | "recogida"`.
- `carreraOficial` recorre Plaza Aladro → Plaza de la Asunción → Catedral (estación de penitencia).

### `sim-clock.tsx` (contexto de reloj)
- `SimClockProvider` (en `layout.tsx`) + `useSimClock()`.
- Devuelve `{ now: Date, mode: "real" | "simulado", setMode, simulated: { day: DayId | null, time: string }, setSimulated, isDemo }`.
- Cuando `mode === "real"` y la fecha real no cae en Semana Santa, se usa igualmente la fecha real (las cofradías saldrán en estado "antes"/"recogida"). El modo simulado permite fijar día y hora de la Semana Santa demo (2027).
- **Componentes nuevos**: usa `useSimClock()` para todo lo que dependa de "ahora". No llames a `Date.now()` en render (rompe la hidratación): usa el hook.

### `demo-clock.ts`
- `SEMANA_SANTA_2027` (constantes de fechas), `DEMO_DAYS` (metadatos de cada día: nombre, fecha, color), `easterDate(year)`, `nextSemanaSanta(from)`, `hashString(str)`, `mulberry32(seed)`, `clockLabel(date)`, `toHHMM(date)`.

### `data/cofradias.ts`
- `COFRADIAS: Cofradia[]` (46), ordenadas por día.
- Helpers: `getCofradia(slug)`, `getCofradiasByDay(day)`, `COFRADIA_DAYS` (días con cofradías).
- `COLOR_NAMES` map opcional.

### `data/points.ts`
- `POINTS: Punto[]` con `{ id, nombre, tipo: "plaza" | "templo" | "mirador" | "servicio" | "barrio", lat, lon, descripcion, icono? }`
- `PUNTOS_RECOMENDADOS: PuntoRecomendado[]` con `{ id, pointId, cofradias: string[], porque, consejo, aforo: "alto" | "medio" | "bajo" }`.
- Helpers: `getPoint(id)`.

### `data/streets.ts`
- `STREET_GRAPH: { nodes: GraphNode[], edges: GraphEdge[] }`; `GraphNode = { id, nombre, lat, lon }`; `GraphEdge = { id, from, to, calle, minutos, cortable }`.
- `CORTES: Corte[]` = `{ id, calle, edgeIds, inicio: "HH:MM", fin: "HH:MM", motivo, cofradiaIds }` (cortes fijos de la carrera oficial, sábado y domingo).
- Helper `getCortesActivos(when: Date)`, `getCortesDeCofradia(cofradiaId)`.

### `routing.ts`
- `planificarRuta({ from, to, when, modo }): RutaPlan | null`
- `RutaPlan = { puntos: LatLng[], distanceM, minutos, calles: string[], cortesEvitados: number, alternativa?: ... }`
- Dijkstra ponderado por minutos, respetando `CORTES` activos (cortables) y penalizando cortes dinámicos de cofradías en la calle.
- `modo: "peatonal" | "silla-ruedas"` (el segundo penaliza/banea edges con `escalones: true`).

### `geo.ts`
- `distanceM(a,b)`, `interpolate(a,b,t)`, `bearing(a,b)`, `pathLengthM(puntos)`, `bbox(puntos)`, `nearestPoint(puntos, p)`.

### `format.ts`
- `fmtMinutos(n)` (`"12 min"`, `"1 h 05 min"`), `fmtHora("21:05")`, `fmtDistancia(m)`.

### `status.ts`
- `getCofradiaStatus(cofradia, when)` → `{ label, tone: "pendiente" | "activa" | "carrera" | "finalizada", descripcion }`.

### `weather.ts`
- `getWeather()` (server-side, `fetch` a Open-Meteo con `next: { revalidate: 900 }`, `cached`/fallback).

### `data/timeline.ts`
- `getTimelineDelDia(day, when)` → hitos ordenados (`salida`, `carrera`, `recogida`) por hora.
- `getAhoraEnLaCalle(day, when)`.

## Componentes compartidos (`src/components/`)

### `ui/` (los crea el lead; NO se editan)
- `Card`, `Badge` (props `tone`), `Button` (`variant: primary | ghost | outline`, `size`), `SectionTitle` (`eyebrow`, `title`, `description`), `Stat` (`label`, `value`, `hint`), `Progress` (`value`), `Skeleton`, `Disclosure` (acordeón `title`, `children`, `defaultOpen`), `Tabs` (`items: {id,label,icon?}[]`, `value`, `onChange`), `EmptyState`.
- `cn(...)` en `src/lib/cn.ts`.

### `shell/` (lead)
- `TopNav` (desktop), `BottomNav` (móvil), `Footer`, `PageHeader` (`eyebrow`, `title`, `description`, `children` = acciones).
- Rutas de nav: `/` Inicio · `/mapa` En vivo · `/cofradias` Hermandades · `/rutas` Rutas · `/3d` 3D · `/guia` Guía.

### `map/` (agente A)
- `LiveMap` (MapLibre, `cofradias`, `points`, `cortes`, `onSelect`), `MapLegend`, `MapQuickLegend`, `CofradiaLegend`, `StatusDot`, `TimeScrubber`.

## Escala visual (Tailwind)

Tokens en `globals.css` (`@theme`): `--color-night-950/900/800`, `--color-plum-500/400`, `--color-gold-400/300`, `--color-cream`, `--color-wine`.
Clases: `.card`, `.card-hover`, `.eyebrow`, `.display`, `.text-muted`, `.chip`, `.btn-primary`, `.btn-outline`, `.divider`, `.glass`, `.map-shell`, `.focus-ring`.
Tipografías: `font-display` (serif), `font-sans` (sistema).

## Datos y honestidad

- Toda página debe incluir el aviso de "datos de demostración" cuando muestre horarios/recorridos (`DemoNotice`).
- Los recorridos son aproximaciones con coordenadas reales de Jerez; los horarios son verosímiles pero **no oficiales**.
- No inventes datos "oficiales" en textos legales/fuentes: usa `Consejo Local de Hermandades` como fuente prevista.

## Verificación

- **No ejecutes `next build` ni `next dev`**: el directorio `.next` es compartido entre agentes y se
  corrompe. El lead hace la compilación integrada.
- Para verificar tu trabajo usa solo: `npx tsc --noEmit` (desde la raíz del proyecto) y revisión
  manual del código. Si `tsc` señala errores fuera de tu scope, avisa al lead con el mensaje exacto.
- Gestor de paquetes: **npm** (no pnpm). No modifiques `package.json` ni instales dependencias.
