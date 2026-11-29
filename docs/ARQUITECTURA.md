# Arquitectura

**Proyecto:** Carrera Oficial · Semana Santa de Jerez de la Frontera
**Versión del documento:** 1.0
**Fecha:** 20 de noviembre de 2026
**Código de referencia:** prototipo `0.1.0`
**Ámbito:** contexto, contenedores, capas del frontend, flujos de posición y rutas, pipeline 3D, despliegue, decisiones y alternativas descartadas.

> Este documento describe la arquitectura **diseñada** y marca en cada apartado qué parte está **implementada hoy** en el prototipo. La arquitectura de producción (backend, GPS, panel) es una propuesta, no código existente.

---

## Índice

1. [Resumen y estado de implementación](#1-resumen-y-estado-de-implementación)
2. [Vista de contexto](#2-vista-de-contexto)
3. [Vista de contenedores](#3-vista-de-contenedores)
4. [Capas del frontend](#4-capas-del-frontend)
5. [Flujo de posición en vivo](#5-flujo-de-posición-en-vivo)
6. [Flujo de planificación de rutas](#6-flujo-de-planificación-de-rutas)
7. [Pipeline 3D](#7-pipeline-3d)
8. [Modelo de despliegue](#8-modelo-de-despliegue)
9. [Decisiones de arquitectura](#9-decisiones-de-arquitectura)
10. [Alternativas descartadas](#10-alternativas-descartadas)
11. [Riesgos y deuda arquitectónica](#11-riesgos-y-deuda-arquitectónica)
12. [Evolución prevista](#12-evolución-prevista)

---

## 1. Resumen y estado de implementación

La aplicación es una **PWA de una sola página por ruta** (Next.js App Router) que combina tres tipos de contenido:

1. **Contenido enriquecido** (fichas de hermandades, guía, horarios): se renderiza en servidor a partir del dataset publicado (`latest.json`) y se sirve con caché corta; al publicar desde el panel cambia sin reconstruir.
2. **Estado en vivo** (posición de cortejos, cortes, próximos hitos): se calcula en cliente a partir de un reloj compartido y, mañana, de un backend GPS.
3. **Mapas y 3D** (MapLibre para el 2D, Cesium para las 3D Tiles): solo en cliente, con carga diferida y degradación elegante si no hay red o clave.

El principio rector es **"sin backend obligatorio"**: todo funciona con datos de demostración y sin claves; el backend GPS y las 3D Tiles de Google son mejoras opcionales. Eso permite publicar la demo hoy, validar con el Consejo y crecer por fases.

| Capa | Estado a 20/11/2026 | Evidencia |
|---|---|---|
| Shell de la app (layout, navegación, reloj) | ✅ Implementado | `src/app/layout.tsx`, `src/components/shell/` |
| Portada | ✅ Implementado | `src/app/page.tsx`, `src/components/home/` |
| Dominio y simulación | ✅ Implementado | `src/lib/simulator.ts`, `horario.ts`, `sim-clock.tsx` |
| Datos demo | ✅ Implementado | `src/lib/data/` |
| Rutas sin cortes (Dijkstra) | ✅ Implementado | `src/lib/routing.ts`, `src/lib/data/streets.ts` |
| API pública simulada y documentada | ✅ Implementado | `src/app/api/{positions,closures,cofradias,mapa,weather,estado,openapi}`, `src/app/api/page.tsx`, `src/proxy.ts` |
| Panel de administración y publicación en vivo | ✅ MVP | `src/app/admin/`, `src/lib/db/`, `src/lib/data/runtime.ts` |
| Historial de publicaciones con comparación y restauración | ✅ MVP | `src/app/admin/(protected)/publicaciones/`, `src/lib/db/publicaciones.ts`, `src/lib/temporada-diff.ts` |
| Registro de auditoría visible y filtrable | ✅ MVP | `src/app/admin/(protected)/auditoria/`, `src/lib/db/auditoria.ts`, `src/lib/auditoria.ts` |
| Enlaces para compartir Mi plan | ✅ | `src/lib/plan-link.ts`, `src/components/plan/PlanView.tsx` |
| Radar de calle por distancia | ✅ | `src/lib/cerca.ts`, `src/components/cerca/CercaView.tsx`, `src/app/cerca/page.tsx` |
| Tokens de API con límites y revocación | ✅ | `src/lib/api/token-format.ts`, `src/lib/api/acceso.ts`, `src/lib/db/tokens.ts`, `src/app/admin/(protected)/tokens/` |
| Ajustes de lectura (texto grande y contraste) | ✅ | `src/lib/display-prefs.ts`, `src/components/shell/AjustesLectura.tsx`, `src/app/globals.css` |
| Guía en lectura fácil con voz | ✅ | `src/app/facil/page.tsx`, `src/components/accesibilidad/EscucharPagina.tsx` |
| Pasos glTF demo y cámara de vuelo | ✅ | `public/models/paso-demo.gltf`, `src/lib/three-d/models.ts`, `src/components/three-d/scene-models.ts`, `src/lib/three-d/camera.ts` |
| Prototipo de AR WebXR con three.js | ✅ | `src/app/3d/ar/`, `src/components/ar/`, `src/lib/ar/` |
| Búsqueda global tolerante a tildes | ✅ | `src/app/buscar/page.tsx`, `src/lib/search.ts`, `src/components/shell/AtajoBusqueda.tsx` |
| PWA (manifest + service worker) | ✅ Implementado | `src/app/manifest.ts`, `public/sw.js`, `PwaRegister.tsx` |
| SEO técnico (robots, sitemap, metadata) | ✅ Implementado | `src/app/robots.ts`, `sitemap.ts`, `layout.tsx` |
| Listado y ficha de hermandades | ✅ Implementado | `src/app/cofradias/` |
| Guía práctica y "Mi plan" | ✅ Implementado | `src/app/guia/`, `src/app/plan/` |
| Mapa 2D en vivo | ✅ Implementado | `src/app/mapa/page.tsx`, `src/components/map/LiveMap.tsx` |
| Rutas (página) | ✅ Implementado | `src/app/rutas/page.tsx`, `src/components/routes/` |
| 3D con Cesium + 3D Tiles | ✅ Implementado | `src/app/3d/page.tsx`, `src/components/three-d/`, `src/lib/three-d/plan.ts` |
| Backend GPS y WebSocket | ⛔ Propuesta | [API-POSICIONES.md](./API-POSICIONES.md), [ROADMAP.md](./ROADMAP.md) |

---

## 2. Vista de contexto

Quién usa el sistema y de qué fuentes se alimenta.

```mermaid
flowchart LR
    subgraph Personas
        C[Ciudadanía jerezana]
        V[Visitantes y turistas]
        H[Hostelería y comercio]
        P[Prensa y medios]
        HM[Hermandades]
        CJ[Consejo Local de<br/>Hermandades]
    end

    subgraph Sistema
        APP["Carrera Oficial<br/>(PWA Next.js)"]
        API["API de posiciones<br/>(propuesta)"]
        PANEL["Panel de datos<br/>(propuesta)"]
    end

    subgraph Fuentes
        DAT[Itinerarios y horarios<br/>oficiales]
        GPS[Trackers GPS<br/>de los pasos]
        OSM[OpenStreetMap]
        GT[Google Photorealistic<br/>3D Tiles]
        OM[Open-Meteo]
    end

    C --> APP
    V --> APP
    H --> APP
    P --> APP
    HM --> PANEL
    CJ --> PANEL

    PANEL --> DAT
    DAT --> API
    GPS --> API
    API --> APP

    OSM --> APP
    GT --> APP
    OM --> APP

    APP -. "lectura pública" .-> P
```

**Lectura del diagrama**

- La **app** es el único punto de entrada de la ciudadanía. No hay app nativa (decisión D5).
- Las **hermandades y el Consejo** no editan JSON: usarán un **panel** (fase 2) que escribe en la base de datos.
- **OpenStreetMap** es la fuente de geometría (calles, plazas, grafo peatonal) y de las teselas base del mapa 2D.
- **Google 3D Tiles** es una dependencia **opcional y de pago** solo para la vista 3D.
- **Open-Meteo** es la única fuente externa sin clave que ya está en producción técnica.

---

## 3. Vista de contenedores

Qué procesos y almacenes existen (hoy y en la propuesta de producción).

```mermaid
flowchart TB
    subgraph Cliente
        BROWSER["Navegador / PWA<br/>Next.js (React 19)"]
        SW["Service worker<br/>caché de app shell"]
    end

    subgraph Vercel["Vercel (o Node autocontenido)"]
        WEB["Next.js server<br/>RSC + /api/*"]
        EDGE["CDN / Edge cache"]
    end

    subgraph GCP["Cloud Run (propuesta)"]
        ING["Servicio de ingesta<br/>POST /v1/ingest"]
        LIVE["API en vivo<br/>REST /v1 + WebSocket"]
        JOBS["Jobs: snapshots,<br/>limpieza, métricas"]
    end

    subgraph Datos["Datos (propuesta)"]
        PG[("PostgreSQL<br/>eventos, temporadas,<br/>auditoría")]
        RD[("Redis<br/>fan-out WS,<br/>caché posiciones")]
        OBJ[("Object storage<br/>glTF, imágenes,<br/>trazas históricas")]
    end

    subgraph Externos
        GT2["Google Map Tiles API"]
        OM2["Open-Meteo"]
        TRACK["Trackers GPS<br/>de los pasos"]
    end

    BROWSER --> EDGE --> WEB
    BROWSER <-. "WebSocket" .-> LIVE
    BROWSER --> SW
    SW -. "app shell + estáticos" .-> BROWSER

    TRACK --> ING --> RD
    ING --> PG
    LIVE --> RD
    LIVE --> PG
    JOBS --> PG
    JOBS --> OBJ
    WEB --> OM2
    BROWSER --> GT2
```

**Estado actual:** solo existe el bloque de la izquierda (`BROWSER`) y `Vercel`-equivalente (`WEB`, con `/api/*` leyendo módulos en memoria). No hay Postgres, Redis, ingesta ni panel. El service worker es real y está en `public/sw.js`.

**Decisión clave:** el WebSocket **no** puede vivir en funciones serverless de Vercel; por eso la propuesta lo separa en Cloud Run (o Fly.io/Render). El frontend en Vercel y el backend de posiciones escalan por separado. Detalle en §8.

---

## 4. Capas del frontend

```mermaid
flowchart TB
    subgraph N1["1. Rutas (App Router)"]
        A1["src/app/**/page.tsx<br/>server components por defecto"]
        A2["src/app/api/**/route.ts<br/>route handlers GET"]
    end

    subgraph N2["2. Componentes"]
        B1["ui/ · shell/<br/>presentacionales, sin dominio"]
        B2["home/ · cofradias/ · map/ · routes/ · three-d/ · plan/"]
    end

    subgraph N3["3. Dominio (src/lib)"]
        C1["simulator · horario · status"]
        C2["routing · geo · format"]
        C3["demo-clock · sim-clock"]
    end

    subgraph N4["4. Datos"]
        D1["data/cofradias · places"]
        D2["data/streets · route-builder"]
        D3["types.ts (contrato)"]
    end

    subgraph N5["5. Servicios externos"]
        E1["weather (Open-Meteo)"]
        E2["posiciones (simuladas hoy)"]
        E3["3D Tiles (fase 3)"]
    end

    N1 --> N2 --> N3 --> N4
    N1 --> N5
    N2 -. "solo tipos" .-> N4
```

### Reglas de dependencia (verificadas en el código actual)

1. **`src/lib` no importa de `src/app` ni de `src/components`.** El dominio es puro y testeable en Node.
2. **`src/lib/data` no importa de `src/lib` salvo** utilidades puras: `data/cofradias` usa `route-builder` y `demo-clock`; `data/streets` usa `geo`, `lugares`, `cofradias`, `simulator` y `demo-clock`. No hay ciclos.
3. **Todo lo que usa `window`, MapLibre o Cesium va en cliente** (`"use client"`) y se importa desde la página con `next/dynamic` y `ssr: false`.
4. **El estado de "ahora" nunca se lee con `Date.now()` en render**: se usa `useSimClock()`. Romper esta regla provoca errores de hidratación (el HTML del servidor no coincide con el del cliente).

### Tabla de carpetas

| Carpeta | Responsabilidad | Notas |
|---|---|---|
| `src/app/layout.tsx` | Shell: fuentes, `SimClockProvider`, navs, footer, `PwaRegister`, metadata | Server component |
| `src/app/page.tsx` | Portada (hero, features, calendario, tiempo, "en el horizonte") | Server component + componentes cliente |
| `src/app/cofradias/` | Listado y ficha `[slug]` | Server components con metadata por ficha |
| `src/app/api/positions/` | Estado en vivo simulado | `force-dynamic`, CORS `*` |
| `src/app/api/closures/` | Cortes activos simulados | Igual |
| `src/app/api/cofradias/` | Catálogo y detalle | `revalidate = 3600` |
| `src/app/api/weather/` | Clima proxy | `revalidate = 900`, caché s-maxage |
| `src/components/ui/` | `Card`, `Badge`, `Button`, `Progress`, `DemoNotice`, `Disclosure`… | Sin lógica de dominio |
| `src/components/shell/` | `TopNav`, `BottomNav`, `Footer`, `ClockBar`, `PwaRegister` | `ClockBar` es el "viaje en el tiempo" |
| `src/components/home/` | `NowPanel`, `Countdown`, `WeatherCard` | Cliente para el reloj |
| `src/components/cofradias/` | Tarjetas, hero, timeline, explorador, toggle de plan | `PlanToggle` usa `localStorage` |
| `src/components/map/` | `BaseMap` (MapLibre con cascada de estilos y fallback nocturno), `LiveMap`, `MapLegend`, `LiveFeed`, `ClosureList`, `TimeScrubber`, `CofradiaQuickCard` | Capa 2D en vivo |
| `src/components/three-d/` | `ThreeDShell`, `ThreeDExperience`, `CesiumScene`, `SceneOverlay` y `scene-primitives`: montaje de la escena, cámara, capas y conversión del plan de piezas en primitivas de Cesium | Vista `/3d` |
| `src/components/routes/` | `PointSelect`, `RouteMap`, `RouteResult`: selección de extremos, mapa de la ruta y resultado con avisos | Vista `/rutas` |
| `src/components/plan/` | `PlanToggle`, `PlanView`: "Mi plan" | `src/lib/plan-store.ts` |
| `src/lib/live/` | `getDiaSnapshot(day, when)`: una sola llamada que agrupa cofradías del día, cortes, puntos y próximo hito para mapa y rutas | Punto único para sustituir el simulador por datos reales |
| `src/lib/three-d/` | `plan.ts`: descripción **pura** de la escena 3D (piezas procedurales deterministas), sin importar Cesium | Se testea sin navegador |
| `src/lib/` | Dominio puro | Ver §3 de [DATOS.md](./DATOS.md) |

### Gestión de estado

| Tipo de estado | Solución | Dónde |
|---|---|---|
| Reloj / "ahora" | React Context + `useMemo` | `src/lib/sim-clock.tsx` |
| Plan del usuario (favoritos) | Store externo + `useSyncExternalStore` sobre `localStorage` | `src/lib/plan-store.ts` |
| Estado de mapa/3D | Estado local del componente (`useState`/`useRef`) | componentes de mapa |
| Estado de servidor | Fetch en RSC + `revalidate` de Next | páginas y route handlers |

`zustand` está instalado y declarado en el contrato, pero **la implementación actual no lo usa**: el plan del usuario se resolvió con `useSyncExternalStore` para no añadir un provider. Es una dependencia que puede retirarse si no se adopta en el mapa/3D. Anotado como deuda (ver §11).

---

## 5. Flujo de posición en vivo

### 5.1 Hoy: simulación en cliente

```mermaid
sequenceDiagram
    autonumber
    participant U as Usuario
    participant CB as ClockBar
    participant SC as useSimClock()
    participant SIM as simulator.ts
    participant V as Vista (NowPanel / Mapa / Ficha)

    U->>CB: Elige día y hora (o "Hora real")
    CB->>SC: setSimulated({ day, time })
    SC-->>SC: now = buildSimulatedDate(...)
    SC-->>V: now (Date), label, isDemo
    V->>SIM: getEstadoEnVivo(cofradia, now)
    SIM->>SIM: getVentana() → salida, carrera, recogida
    SIM->>SIM: posicionEnMinuto(cofradia, minuto) → interpola hitos
    SIM-->>V: { estado, posicion, cola, progreso, hitoSiguiente… }
    V-->>U: Mapa + panel + timeline actualizados
```

**Por qué en cliente:** la demo tiene que funcionar en cualquier fecha y sin backend. El simulador es determinista (misma hora ⇒ misma posición), lo que permite tests estables y capturas reproducibles. El modo simulado se controla desde la UI (`ClockBar`), lo que también sirve de herramienta de validación con el Consejo: se puede "recorrer" la Semana Santa entera para revisar horarios.

**Punto único de sustitución:** las páginas de mapa y rutas no llaman al simulador por su cuenta: piden `getDiaSnapshot(day, when)` a `src/lib/live/snapshot.ts`, que agrupa cofradías del día, cortejos en la calle, cortes activos, puntos recomendados y próximo hito. Sustituir el simulador por GPS real implica cambiar **solo esa capa** (o su interior), no los componentes. Por eso el módulo se llama `live/` y no `simulator/`.

### 5.2 Mañana: GPS real con fallback

```mermaid
sequenceDiagram
    autonumber
    participant T as Tracker GPS
    participant ING as Ingesta /v1/ingest
    participant RD as Redis
    participant PG as PostgreSQL
    participant WS as /v1/stream
    participant PP as RemotePositionProvider
    participant UI as Componentes

    T->>ING: POST posición (lat, lon, accuracy, ts)
    ING->>ING: auth + validación + Kalman + snap al itinerario
    ING->>PG: INSERT evento (auditoría)
    ING->>RD: PUBLISH position.updated
    RD-->>WS: fan-out
    WS-->>PP: evento {position.updated}
    PP->>PP: merge en snapshot en memoria
    PP-->>UI: snapshot (coalescido 1/s)
    Note over ING,WS: Si no hay fix en 60 s<br/>→ evento degraded + posición simulada
    Note over PP: Si el WS cae → polling /v1/positions<br/>Si el backend cae → SimulatedPositionProvider
```

**Contrato entre las dos etapas:** el frontend consume **la misma forma** (`CofradiaEnVivo` / `PositionSnapshot`) venga de donde venga. La sustitución se hace con el patrón `PositionProvider` descrito en [API-POSICIONES.md](./API-POSICIONES.md) §10. Ningún componente de UI conoce la fuente.

**Modo híbrido:** es el estado natural de la Fase 2 del roadmap. Unas cofradías con GPS, otras simuladas. El snapshot indica `source` y `calidad` por cofradía; la UI muestra un distintivo (punto verde = directo, ámbar = estimado).

---

## 6. Flujo de planificación de rutas

```mermaid
flowchart TD
    A["Usuario elige origen, destino y modo<br/>(peatonal / silla de ruedas)"] --> B["planificarRuta({ from, to, when, modo })"]
    B --> C["nearestNode(from) y nearestNode(to)<br/>(45 nodos del grafo)"]
    C --> D["getEdgesBloqueados(when)"]
    D --> D1["getCortesFijos(when)<br/>CORTES con horaEnVentana"]
    D --> D2["getCortesActivos(when)<br/>+ cortes dinámicos a 130 m de cabeza/cola"]
    D1 --> E["Set de edgeIds bloqueadas"]
    D2 --> E
    E --> F["Dijkstra ponderado por minutos<br/>aprox. O(V·E) con cola por barrido"]
    F --> G{"¿Camino?"}
    G -- "sí" --> H["RutaPlan con avisos<br/>(cortesEvitados, escalones)"]
    G -- "no" --> I["Reintento sin bloqueos<br/>cruzaCortes = true"]
    I --> H
    H --> J["Mapa dibuja la polilínea<br/>+ lista de calles + minutos"]
```

### Complejidad y por qué no hay motor de rutas externo

El grafo local tiene **45 nodos y 58 aristas** y se usa como **fallback**. El camino principal es `POST /api/rutas`, con dos motores reales:

- **ORS** si hay `ORS_API_KEY`: `foot-walking` y `wheelchair`, `avoid_polygons`, elevación y restricciones de pendiente/bordillo/firme.
- **Valhalla** sin clave (servidor público o `VALHALLA_URL`): perfil `pedestrian`, con `type: "wheelchair"` para silla de ruedas y `exclude_polygons` para los cortes.
- Si ambos fallan, se usa el Dijkstra local y se etiqueta como “ruta simplificada”.

La demo sigue funcionando **sin backend obligatorio**: ORS es una mejora opcional y la clave se configura en el servidor.

**Consecuencia honesta:** no es un motor de rutas real. Aspectos que hoy no hace y debería hacer cuando haya OSM real:

- No respeta sentido de circulación peatonal ni aceras.
- Las distancias son haversine entre nodos, no longitud real de calle.
- El grafo está **desconectado de la realidad** en muchos tramos: solo cubre las calles de los itinerarios.
- Los minutos por arista se derivan de la distancia a 75 m/min (`VELOCIDAD_M_MIN`), sin pendiente ni aglomeración.
- El "rodeo" por cortes se hace sobre un grafo pequeño: puede proponer rutas poco naturales.

### Cómo escalar a OSM real

1. **Extraer** el centro de Jerez de OSM (Overpass o extracto Geofabrik) y filtrar `highway=footway|pedestrian|residential|…`.
2. **Construir** nodos/aristas con longitud real y atributos (`escalones` ← `highway=steps`, `cortable` ← categoría de calle).
3. **Servir** el grafo como JSON comprimido (o PMTiles + WASM) y cargarlo bajo demanda en el cliente.
4. **Mantener** el algoritmo: Dijkstra/A* sobre ese grafo, con el mismo `RutaPlan`.
5. **Validar** con rutas conocidas y con el Consejo (calles peatonales, pasos a nivel, obras).

El coste de la Fase 1 de este cambio está estimado en [ROADMAP.md](./ROADMAP.md). La interfaz `planificarRuta` no cambia: cambia el origen del grafo.

### Modo silla de ruedas

`modo: "silla-ruedas"` descarta aristas con `escalones: true` (hoy 6: Cuesta de la Encarnación, dos tramos de Calle Caballeros, Cuesta de San Mateo, Calle de la Victoria, Calle Angostillo). Si al descartarlas el destino queda inalcanzable, el planificador **reintenta con todas las aristas** y avisa (`cruzaCortes`/`avisos`). Es una decisión deliberada: es mejor dar una ruta imperfecta con aviso que no dar ninguna.

---

## 7. Pipeline 3D

La vista 3D combina el **mundo real** (Google Photorealistic 3D Tiles) con **elementos propios** (nazarenos, pasos, recorridos, cortes). El objetivo no es un videojuego: es entender el recorrido y la ciudad.

```mermaid
flowchart LR
    subgraph Cliente
        A["Ruta /3d<br/>(client, dynamic ssr:false)"] --> B["Cesium Viewer"]
        B --> C["Cesium3DTileset<br/>Google Photorealistic"]
        B --> D["Modelos glTF<br/>pasos y nazarenos"]
        B --> E["Entidades propias<br/>polilíneas, cortes, etiquetas"]
        B --> F["Cámara y UI<br/>vuelo, seguimiento"]
    end

    subgraph Externo
        G["Google Map Tiles API<br/>(clave + facturación)"]
    end

    C --> G
    B -. "sin clave" .-> H["Escena estilizada de respaldo<br/>(edificios procedurales)"]
```

### 7.1 Estado real

- `cesium@1.147.0` está instalado; `scripts/copy-cesium.mjs` copia `Workers`, `Assets`, `Widgets` y `ThirdParty` a `public/cesium` en `postinstall`.
- `next.config.ts` excluye los bundles de Cesium del bundler (`type: "javascript/auto"`) y sirve `/cesium/*` con caché inmutable de 1 año.
- `src/lib/three-d/plan.ts` es el plan de escena **puro y determinista** (sin Cesium): describe nazarenos, pasos y recorridos con `seededRandom`.
- `src/components/three-d/` monta la escena: `ThreeDShell` → `ThreeDExperience` → `CesiumScene` (+ `SceneOverlay` para la UI y `scene-primitives` para convertir el plan en primitivas).
- La ruta `/3d` (`src/app/3d/page.tsx`) existe y es accesible desde la navegación. Con `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` carga el Jerez fotorrealista; sin clave funciona en **modo estilizado**.
- Guía de puesta en marcha y licencias: [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md).

### 7.2 Modelos: procedurales hoy, glTF mañana

| Elemento | Hoy (objetivo de la demo) | Producción |
|---|---|---|
| Edificios | Teselas de Google si hay clave; si no, cajas procedurales con el color de la app | Igual (Google) |
| Nazarenos | Instancias de una geometría simple (cilindro + capirote), color por hermandad, `Entity`/primitive batch | glTF con 2–3 LOD y *instancing* |
| Pasos | Caja/oro con etiqueta y emblema | glTF de los pasos reales (con permiso de las hermandades) |
| Recorrido | Polilínea dorada sobre el terreno | Igual + animación de progreso |
| Cortes | Polígonos/segmentos en rojo | Igual + datos del backend |

**Por qué procedurales primero:** los glTF reales de pasos exigen modelado, licencias y peso (cada paso puede ser 5–30 MB). Un cubo con el color correcto comunica "aquí va el paso" y permite validar la idea con el Consejo sin invertir en 3D artístico.

### 7.3 Rendimiento esperado

| Escenario | Presupuesto |
|---|---|
| Carga inicial de Cesium | ~3-6 MB de JS + assets; primera escena 2-5 s en 4G |
| Portada, hermandades, plan y rutas | ~510-565 KB de JS: reciben `CofradiaResumen` (sin hitos). |
| Mapa en vivo | ~554 KB de JS (antes 1,1 MB): pide por `/api/mapa?day=` solo la geometría de la jornada; posiciones y cortes se calculan en cliente. |
| Teselas de Google en el centro de Jerez | 30–80 MB de descarga la primera vez (depende del encuadre); caché del navegador después |
| Frame rate objetivo | 30 fps en móvil de gama media, 60 fps en escritorio |
| Número de nazarenos animados | ≤ 300 instancias (el simulador limita a 240 posiciones por defecto con `getNazarenoPositions`) |
| Memoria | < 500 MB en móvil; cerrar la escena al salir de la ruta |

Medidas obligatorias: `requestRenderMode` con render bajo demanda, `maximumScreenSpaceError` alto en móvil, desactivar sombras y `MSAA` en gama baja, `resolutionScale` reducido, y un botón explícito "cargar 3D" en lugar de cargarlo al entrar (para no gastar datos a quien solo quiere los horarios).

### 7.4 Costes y licencias

Google Photorealistic 3D Tiles se factura por sesión de teselas (Map Tiles API). No se publican aquí cifras exactas porque cambian; ver [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md) y la calculadora oficial. Consecuencias de diseño:

- **Nunca** precargar la escena 3D en la portada: solo tras interacción explícita.
- Cachear el HTML/JS de Cesium (estático), no las teselas (prohibido por los términos de Google).
- Ofrecer siempre una alternativa 2D (MapLibre) que no cueste nada.
- Presupuestar un tope mensual de gasto en la consola de Google y una alerta.

---

## 8. Modelo de despliegue

### 8.1 Entornos

| Entorno | URL | Datos | Propósito |
|---|---|---|---|
| Local | `http://localhost:3000` | Demo TS | Desarrollo |
| Preview | `*.vercel.app` (por PR) | Demo TS | Revisión de cambios |
| Preproducción | `pre.carrera-oficial-jerez.es` | Temporada en `borrador` | Validación con el Consejo |
| Producción | `carrera-oficial-jerez.es` | Temporada `oficial` + GPS | Semana Santa |

### 8.2 Topología propuesta

```mermaid
flowchart TB
    DNS["DNS + TLS<br/>(Cloudflare / Vercel)"] --> CDN["CDN estático<br/>_next, cesium, iconos"]
    DNS --> NEXT["Next.js en Vercel<br/>RSC + /api/*"]
    DNS --> API2["API /v1 en Cloud Run<br/>REST + WebSocket"]
    API2 --> PG2[("Cloud SQL Postgres")]
    API2 --> RD2[("Memorystore Redis")]
    API2 --> OBJ2[("Cloud Storage<br/>trazas, glTF")]
    NEXT --> OMC["Open-Meteo"]
    NEXT -. "proxy opcional /api/positions" .-> API2
    MON["Sentry + OpenTelemetry +<br/>Uptime checks"] --- NEXT
    MON --- API2
```

**Dos despliegues, un dominio:**

- `www` / raíz → Next.js (Vercel). Es la app.
- `api.` → Cloud Run (o Fly.io). Es REST + WS. El frontend usa `NEXT_PUBLIC_LIVE_POSITIONS_URL` para apuntar ahí.

**Por qué no todo en Vercel:** las funciones serverless no mantienen conexiones WebSocket largas ni un fan-out eficiente. El endpoint `/api/positions` actual vale para la demo (lee módulos en memoria), pero el backend real necesita proceso persistente.

### 8.3 CI/CD

```mermaid
flowchart LR
    PR[Pull request] --> LINT["typecheck<br/>(tsc --noEmit)"]
    LINT --> TEST["vitest run"]
    TEST --> SCHEMA["validate:data"]
    SCHEMA --> E2E["next build + Playwright"]
    E2E --> PREV["Preview deploy"]
    PREV --> REVIEW[Revisión manual]
    REVIEW --> PROD[Promote a producción]
```

Notas del repositorio actual:

- `package.json` define `dev`, `build`, `start`, `typecheck`, `test` y `postinstall`.
- `next.config.ts` tiene `typescript.ignoreBuildErrors: true` y `eslint.ignoreDuringBuilds: true` para que el build no dependa de procesos hijos en entornos de agente con sandbox. **En CI real debe ponerse a `false`**: el typecheck es el principal control de calidad del proyecto.
- `vitest.config.mts` usa `environment: "node"` y `pool: "threads"` (compatible con sandboxes restrictivos).
- `.next/` y `public/cesium/` están en `.gitignore` (generados).

### 8.4 Secretos y configuración

| Variable | Dónde | Secreto |
|---|---|---|
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Cliente (bundle) | No, pero **restringir por referrer y por API** |
| `NEXT_PUBLIC_LIVE_POSITIONS_URL` | Cliente | No |
| `NEXT_PUBLIC_LIVE_POSITIONS_MODE` | Cliente | No |
| `NEXT_PUBLIC_WEATHER_LAT` / `_LON` | Servidor (leídas en `weather.ts`) | No |
| `NEXT_PUBLIC_SITE_URL` | Servidor (`layout.tsx`, `robots.ts`, `sitemap.ts`) | No (documentada en `.env.example`) |
| `DATABASE_URL`, `REDIS_URL` | Solo backend | **Sí** |
| Token de ingesta por dispositivo | Solo backend | **Sí** |

✅ Unificado en la integración final: `layout.tsx`, `sitemap.ts` y `robots.ts` leen `NEXT_PUBLIC_SITE_URL` con el mismo fallback (`https://carrera-oficial-jerez.es`), y la variable está en `.env.example`.

---

## 9. Decisiones de arquitectura

Formato ADR resumido. "Alternativa" se desarrolla en §10.

| ID | Decisión | Motivo | Consecuencias |
|---|---|---|---|
| D1 | **Next.js 16 App Router** en lugar de SPA con Vite | Contenido SEO (fichas, guía), RSC para datos estáticos, route handlers para la API demo, un solo despliegue | Ataduras al framework; el `build` depende de Turbopack/Webpack |
| D2 | **MapLibre GL** para el 2D **y** Cesium para el 3D | MapLibre es ligero, gratuito y vectorial (estilos propios, capas, leyenda); Cesium es el único que renderiza 3D Tiles de forma madura | Dos librerías de mapa, dos modelos mentales, dos bundles. Se cargan por separado y solo cuando se usan |
| D3 | **Simulación en cliente**, no en servidor | La demo funciona sin backend y sin latencia; el reloj simulado es instantáneo; los tests son deterministas | La lógica de simulación se duplica si el backend también la necesita (para `/api/positions`): hoy la API reutiliza el mismo módulo, así que no hay duplicación real |
| D4 | **Datos en TypeScript** en `src/lib/data`, no CMS al principio | Velocidad de iteración, tipado, revisión en PR, cero infraestructura | Sustituir por datos oficiales exige un proceso (ver [DATOS.md](./DATOS.md) §7); el CMS llega con el panel del Consejo |
| D5 | **PWA web**, no app nativa | Instalación sin tiendas, actualización instantánea, un solo código, compartir por WhatsApp (canal real de la Semana Santa) | Sin notificaciones push en iOS antiguos (hoy iOS 16.4+ las soporta para PWA), sin acceso a hardware avanzado; la batería en 3D es peor |
| D6 | **Sin backend obligatorio** (modo demo) | Publicable ya, evaluable por el Consejo, cero coste de infraestructura | El GPS real es una mejora, no un requisito; hay que mantener dos caminos y probarlos |
| D7 | **ORS/Valhalla como motores reales + Dijkstra local como fallback** | ORS aporta perfiles peatonal/silla y `avoid_polygons`; Valhalla cubre el caso sin clave con el callejero de OSM; el fallback mantiene la app operativa si ambos fallan | ORS hosted tiene cuotas y requiere clave; Valhalla público limita `exclude_polygons` a 100 vértices; el fallback de 45 nodos es orientativo |
| D8 | **Tailwind v4 + tokens CSS** con tema "noche cofrade" | Diseño rápido y coherente, sin CSS-in-JS, con utilidades propias (`.card`, `.glass`, `.btn-*`) | Dependencia de Tailwind; los estilos viven en `globals.css` |
| D9 | **`useSyncExternalStore`** para "Mi plan" en lugar de Zustand | Evita un provider y funciona con SSR; es el patrón idiomático de React 19 | Zustand queda instalado sin usar (deuda) |
| D10 | **Service worker propio mínimo** en `public/sw.js` | Offline básico sin dependencias ni plugin de PWA; control total de la estrategia | Hay que mantenerlo a mano; sin *workbox* ni precache automático del build |
| D11 | **Reloj centralizado** (`useSimClock`) | Evita hidratación inconsistente y permite viajar en el tiempo con una sola fuente | Todo componente que necesite "ahora" debe usar el hook; es una regla fácil de romper |
| D12 | **TypeScript estricto** (`strict: true`) | Datos y dominio complejos; el tipado es la documentación ejecutable | Más fricción al escribir datos demo; sin `any` injustificados |

---

## 10. Alternativas descartadas

| Alternativa | Por qué se descartó |
|---|---|
| **CMS headless (Contentful, Sanity)** para los datos de cofradías | Coste y latencia para 46 fichas; el Consejo no va a editar en un CMS externo sin formación. El panel propio (fase 2) es más adecuado. |
| **Firebase / Supabase** como backend completo | El modelo es geoespacial + temporal con auditoría; Postgres con PostGIS encaja mejor. Supabase sigue siendo una opción válida para la Fase 2 si se quiere acelerar. |
| **App nativa (React Native / Flutter)** | Duplica el equipo y la publicación; la PWA cubre el caso de uso (consultar, mapa, plan). Se puede valorar en 2028 si las push y el offline son críticos. |
| **Three.js en lugar de Cesium** | No renderiza 3D Tiles de Google; habría que construir el terreno y la ciudad. Cesium es la vía directa a las teselas fotogramétricas. |
| **Google Maps JS API para el 2D** | Coste por carga de mapa, menos control de estilos, y las teselas no son compatibles con la filosofía abierta del proyecto. MapLibre + OSM es gratis y personalizable. |
| **OSRM / GraphHopper autoalojados** para rutas | Exigen servidor y datos OSM procesados. Se prefirió **ORS** (open source y también autoalojable) por su perfil `wheelchair` y `avoid_polygons`; el fallback local cubre la demo sin clave. |
| **Server Actions** para posiciones en vivo | Son peticiones request/response; no sirven para un flujo de actualización continua. WebSocket o polling. |
| **WebSocket en Vercel Functions** | No soportado de forma persistente. Backend separado en Cloud Run. |
| **SQLite WASM en el cliente** para todas las cofradías | Los datos caben en el bundle (46 fichas); añadir una base de datos al cliente complica sin beneficio. |
| **Zustand para todo el estado** | Solo hay dos estados globales (reloj y plan); Context + store externo bastan. |
| **`next-pwa` / Workbox** | El service worker propio es pequeño y suficiente; menos dependencias y control explícito de qué se cachea (no cachear `/api`). |
| **GraphQL** para la API | El consumo es acotado y conocido; REST versionado es más simple de cachear y de explicar a terceros. |

---

## 11. Riesgos y deuda arquitectónica

| # | Deuda / riesgo | Impacto | Mitigación |
|---|---|---|---|
| A1 | `typescript.ignoreBuildErrors: true` en `next.config.ts` | Un error de tipos no rompe el build; puede llegar a producción | Ejecutar `npm run typecheck` en CI y cambiarlo a `false` en entornos reales |
| A2 | Directorio `.next` compartido entre agentes/procesos | Builds corruptos, bloqueos | Un solo proceso de build (el lead/CI); nunca `next dev` concurrente |
| A3 | Datos en módulos TS con `construirRecorrido` en tiempo de import | Un dato mal escrito lanza en el *import* de toda la app (pasó con un id de lugar inexistente) | Validación zod en CI + tests de datos (ver [DATOS.md](./DATOS.md) §8) |
| A4 | Duplicación potencial de la lógica de estado entre `/api/positions` y el cliente | Divergencia de estados entre API y UI | Hoy ambos usan `simulator.ts`; mantener esa única fuente |
| A5 | `zustand` instalado sin uso | Peso y confusión en el `package.json` | Retirarlo o adoptarlo explícitamente en el mapa/3D |
| A6 | Dominio inconsistente (`metadataBase` .local vs sitemap .es) y `NEXT_PUBLIC_SITE_URL` sin documentar | SEO y enlaces canónicos erróneos | Unificar en una constante y en `.env.example` |
| A7 | Sin tests E2E ni de componentes | Regresiones visuales y de flujo | Añadir Playwright en Fase 1 |
| A8 | Cesium bundle grande | Móvil lento en la calle | Carga bajo interacción, presupuesto de rendimiento, 3D opcional |
| A9 | La API simula "ahora" con `force-dynamic` | Coste por petición si se hace polling masivo | Caché corta (`s-maxage=5`) y WebSocket en producción |
| A10 | Grafo peatonal parcial | Rutas poco naturales | Migración a OSM en Fase 1 |
| A11 | Sin CMS ni panel | El Consejo depende del equipo técnico para cualquier cambio | Panel de hermandades en Fase 2 |
| A12 | Licencias de imágenes/escudos sin resolver | Riesgo legal si se publican fotos de terceros | Emojis como marcador; licencias explícitas antes de publicar |

---

## 12. Evolución prevista

```mermaid
flowchart LR
    F0["F0 · Demo<br/>(actual)<br/>cliente + datos TS"]
    F1["F1 · Datos oficiales<br/>+ OSM + tests + panel básico"]
    F2["F2 · GPS real<br/>+ backend + WebSocket"]
    F3["F3 · 3D real<br/>glTF + AR"]
    F4["F4 · Comunidad<br/>pasaporte, reportes, API pública"]
    F5["F5 · Multi-ciudad<br/>otras Semanas Santas"]

    F0 --> F1 --> F2 --> F3 --> F4 --> F5
```

Cada fase añade contenedores sin romper los anteriores: el `PositionProvider` de F2 sustituye al simulador sin tocar componentes; el panel de F1 escribe en JSON primero y en Postgres después; el 3D de F3 consume el mismo `/api/positions`. Detalle de esfuerzos y fechas en [ROADMAP.md](./ROADMAP.md).

---

### Documentos relacionados

- [PLAN-TECNICO.md](./PLAN-TECNICO.md) — plan técnico completo, simulación, backend y riesgos.
- [DATOS.md](./DATOS.md) — esquema y proceso de datos oficiales.
- [API-POSICIONES.md](./API-POSICIONES.md) — contrato REST/WS y `PositionProvider`.
- [FUNCIONALIDADES.md](./FUNCIONALIDADES.md) — catálogo funcional.
- [ROADMAP.md](./ROADMAP.md) — fases y calendario.
- [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md) — puesta en marcha de las 3D Tiles.
- [CONTRATO-DESARROLLO.md](./CONTRATO-DESARROLLO.md) — contrato interno de desarrollo paralelo.
