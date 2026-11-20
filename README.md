# Carrera Oficial · Semana Santa de Jerez

**Guía ciudadana, seguimiento en vivo y experiencia 3D de la Semana Santa de Jerez de la Frontera.**

Aplicación web (PWA) para saber qué cofradía sale, cuándo, por dónde va y cómo llegar sin cruzarte con un corte. Pensada para el móvil, para la calle y para una mano. Funciona **sin backend y sin claves** y se construye sobre el **programa oficial de la Semana Santa de Jerez 2026** (Unión de Hermandades) y el mapa de servicios del Ayuntamiento, aplicado al calendario de 2027.

> **Aviso.** Los horarios, calles y controles horarios parten del **programa oficial de 2026** publicado por la Unión de Hermandades de Jerez; se aplican al calendario de 2027. Los tiempos intermedios, los colores, la información artística y las cifras de nazarenos están interpolados o estimados. Antes de usar la información en la calle, consulta el programa oficial de 2027. Ver [Limitaciones y aviso legal](#limitaciones-y-aviso-legal).

---

## Índice

- [Qué es](#qué-es)
- [Capturas](#capturas)
- [Funcionalidades clave](#funcionalidades-clave)
- [Stack](#stack)
- [Arranque rápido](#arranque-rápido)
- [Variables de entorno](#variables-de-entorno)
- [Estructura de carpetas](#estructura-de-carpetas)
- [Datos oficiales 2026](#datos-oficiales-2026)
- [Documentación](#documentación)
- [Estado del proyecto](#estado-del-proyecto)
- [Limitaciones y aviso legal](#limitaciones-y-aviso-legal)
- [Cómo contribuir](#cómo-contribuir)

---

## Qué es

**Carrera Oficial** responde a cuatro preguntas que todo el mundo se hace en Semana Santa:

1. **¿Dónde está ahora mi cofradía?** Mapa en vivo con la posición de cada cortejo, su progreso y el próximo hito (calle o plaza por la que va a pasar).
2. **¿Cuándo sale y cuándo encierra?** Ficha completa de cada hermandad: titulares, pasos, horarios, recorrido, historia, curiosidades y puntos recomendados.
3. **¿Por dónde voy sin cruzarme con un corte?** Planificador de rutas peatonales que evita las calles cortadas por la carrera oficial y por el paso de los cortejos, con modo específico para silla de ruedas.
4. **¿Cómo se ve esto en 3D?** Vista del centro de Jerez con los cortejos sobre las Photorealistic 3D Tiles de Google, con alternativa estilizada si no hay clave.

Y una idea de fondo: **la app debe ser útil sin GPS**. El seguimiento en vivo se calcula hoy con un simulador determinista a partir de los horarios; mañana se sustituirá por posiciones GPS reales sin tocar la interfaz (contrato en [docs/API-POSICIONES.md](docs/API-POSICIONES.md)).

La app tiene un "reloj de la Semana Santa" que permite viajar a cualquier día y hora de la semana de demostración (2027). Es la pieza que hace posible enseñar y validar todo el producto en noviembre.

---

## Capturas

| Inicio | Mapa en vivo |
|---|---|
| ![Inicio](docs/capturas/01-inicio.png) | ![Mapa en vivo](docs/capturas/02-mapa-en-vivo.png) |

| Rutas sin cortes | Experiencia 3D |
|---|---|
| ![Rutas](docs/capturas/03-rutas-sin-cortes.png) | ![3D](docs/capturas/04-experiencia-3d.png) |

| Ficha de hermandad | Listado de hermandades |
|---|---|
| ![Ficha](docs/capturas/05-ficha-cofradia.png) | ![Hermandades](docs/capturas/06-hermandades.png) |

| Mapa en móvil |
|---|
| ![Mapa móvil](docs/capturas/07-mapa-movil.png) |

> Capturas reales del prototipo (Chrome headless, 20/11/2026). El reloj arranca en modo simulación sobre la Semana Santa 2027 y los recorridos se dibujan con geometría real de calle (OpenStreetMap + Valhalla).
## Funcionalidades clave

| Funcionalidad | Estado |
|---|---|
| Portada con "Ahora en la calle", progreso y próximo hito | ✅ |
| Reloj de la Semana Santa con viaje en el tiempo (día + hora, ±15/30 min) | ✅ |
| Calendario litúrgico calculado (Pascua → Domingo de Ramos → Resurrección) | ✅ |
| Listado y ficha de las **46 hermandades** del programa 2026 (pasos, horarios, recorridos, historia) | ✅ |
| Simulación de posiciones: cabeza, cola, progreso, nazarenos y pasos | ✅ |
| Cortes de calle fijos y dinámicos (radio de 130 m alrededor de cada cortejo) | ✅ |
| Planificador de rutas peatonales con Dijkstra y modo silla de ruedas | ✅ |
| "Mi plan": guardar cofradías favoritas en el dispositivo | ✅ |
| Meteorología de Jerez (Open-Meteo) con pronóstico por horas y 3 días | ✅ |
| PWA instalable con service worker y funcionamiento offline básico | ✅ |
| SEO técnico: metadata, Open Graph, `robots.txt`, `sitemap.xml`, 404 temática | ✅ |
| API pública simulada de posiciones, cortes, hermandades y clima | ✅ |
| Tests unitarios de calendario, simulador y rutas | ✅ |
| Mapa 2D en vivo con MapLibre (`/mapa`) | ✅ |
| Guía práctica (`/guia`) y vista de "Mi plan" (`/plan`) | ✅ |
| Planificador de rutas interactivo con mapa y resultado (`/rutas`) | ✅ |
| Vista 3D con Cesium sobre Google Photorealistic 3D Tiles (`/3d`), con escena estilizada sin clave | ✅ |
| GPS real, backend, panel del Consejo, avisos push | 💡 propuesta |

La lista completa y las 24 propuestas priorizadas están en [docs/FUNCIONALIDADES.md](docs/FUNCIONALIDADES.md).

---

## Stack

| Pieza | Versión | Uso |
|---|---|---|
| [Next.js](https://nextjs.org/) | 16.4.6 (App Router) | Framework: RSC, rutas, API handlers |
| [React](https://react.dev/) | 19.3.1 | UI |
| [TypeScript](https://www.typescriptlang.org/) | 5.9.3 (`strict`) | Tipado del dominio y de los datos |
| [Tailwind CSS](https://tailwindcss.com/) | 4.3.5 | Estilos, con tokens propios en `globals.css` |
| [MapLibre GL](https://maplibre.org/) | 6.19.0 | Mapa 2D vectorial |
| [Cesium](https://cesium.com/) | 1.147.0 | Vista 3D sobre Google Photorealistic 3D Tiles |
| [lucide-react](https://lucide.dev/) | 1.77.0 | Iconografía |
| [Vitest](https://vitest.dev/) | 5.1.1 | Tests unitarios |
| [Zustand](https://zustand.docs.pmnd.rs/) | 5.1.0 | Declarado por el contrato; **no se usa** actualmente (ver deuda en la documentación) |

Fuentes: Cormorant Garamond (títulos) y Manrope (texto), cargadas desde Google Fonts.
Tema visual: "noche cofrade" — fondo nocturno violáceo, oro de cirio, morado nazareno y crema.

---

## Arranque rápido

**Requisitos:** Node.js **20.9 o superior** (recomendado 22 LTS o 24), npm 10+.

```bash
# 1. Instalar dependencias (el postinstall copia los assets de Cesium a public/cesium)
npm install

# 2. (Opcional) Configurar el entorno
cp .env.example .env.local      # en PowerShell: Copy-Item .env.example .env.local

# 3. Arrancar en desarrollo
npm run dev                     # http://localhost:3000
```

**Comprobaciones:**

```bash
npm run typecheck   # tsc --noEmit (sin emitir ficheros)
npm test            # vitest run (28 tests del núcleo)
npm run build       # build de producción
npm start           # servir el build
```

Notas:

- **No hace falta ninguna clave** para arrancar. Sin `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, la vista 3D usa una escena estilizada; sin backend de posiciones, el mapa usa el simulador.
- El `postinstall` ejecuta `scripts/copy-cesium.mjs`, que copia `Workers`, `Assets`, `Widgets` y `ThirdParty` de Cesium a `public/cesium`. Si borras `node_modules`, se vuelve a ejecutar.
- No ejecutes `next dev` y `next build` a la vez sobre el mismo directorio: comparten `.next` y pueden corromperse.
- El gestor de paquetes de referencia del proyecto es **npm** (hay `package-lock.json`).

---

## Variables de entorno

Todas son opcionales. Plantilla en [`.env.example`](.env.example).

| Variable | Por defecto | Para qué sirve |
|---|---|---|
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | *(vacía)* | Activa las Photorealistic 3D Tiles en la vista 3D. Sin clave, escena estilizada. Guía: [docs/GOOGLE-3D-TILES.md](docs/GOOGLE-3D-TILES.md). |
| `NEXT_PUBLIC_LIVE_POSITIONS_URL` | *(vacía)* | URL base del backend de posiciones GPS (futuro `/v1`). Vacía ⇒ simulador. |
| `NEXT_PUBLIC_LIVE_POSITIONS_MODE` | `simulated` | `simulated` \| `hybrid` \| `gps` (futuro selector de proveedor de posiciones). |
| `NEXT_PUBLIC_WEATHER_LAT` / `NEXT_PUBLIC_WEATHER_LON` | `36.6858` / `-6.1265` | Coordenadas para Open-Meteo (no requiere clave). |
| `NEXT_PUBLIC_SITE_URL` | *(sin definir)* | Dominio canónico usado por `robots.ts` y `sitemap.ts`. **Pendiente de añadir a `.env.example`.** |

⚠️ Las variables `NEXT_PUBLIC_*` se exponen en el bundle del navegador: nunca pongas secretos ahí. La clave de Google, además, debe restringirse por *referrer* y por API en la consola de Google Cloud.

---

## Estructura de carpetas

```text
carrera-oficial-jerez/
├── docs/                        Documentación del proyecto (ver abajo)
├── public/
│   ├── cesium/                  Assets de Cesium (generados por postinstall, no versionados)
│   ├── icon.svg                 Icono de la PWA
│   └── sw.js                    Service worker
├── scripts/
│   └── copy-cesium.mjs          Copia los assets estáticos de Cesium
├── src/
│   ├── app/                     Rutas (App Router)
│   │   ├── page.tsx             Portada
│   │   ├── layout.tsx           Shell: reloj, navegación, footer, PWA, metadata
│   │   ├── cofradias/           Listado y ficha [slug]
│   │   ├── mapa/                Mapa en vivo
│   │   ├── rutas/               3d/  Planificador de rutas y experiencia 3D
│   │   ├── guia/  plan/         Guía práctica y "mi plan"
│   │   ├── docs/                Sirve los .md de docs/ para enlazarlos desde la app
│   │   ├── api/                 Route handlers: positions, closures, cofradias, weather
│   │   ├── manifest.ts          Manifest de la PWA
│   │   ├── robots.ts            robots.txt
│   │   └── sitemap.ts           sitemap.xml
│   ├── components/
│   │   ├── ui/                  Card, Badge, Button, Progress, DemoNotice…
│   │   ├── shell/               TopNav, BottomNav, Footer, ClockBar, PwaRegister
│   │   ├── home/                NowPanel, Countdown, WeatherCard
│   │   ├── cofradias/           Tarjetas, hero, timeline, explorador
│   │   ├── map/                 BaseMap, LiveMap, MapLegend, LiveFeed, TimeScrubber…
│   │   ├── three-d/             Escena Cesium (3D)
│   │   └── plan/                PlanToggle, PlanView
│   └── lib/
│       ├── data/                Datos demo: cofradías, lugares, puntos, grafo, cortes
│       ├── live/                Snapshot del día para mapa y rutas
│       ├── three-d/             Plan de escena 3D (puro, sin Cesium)
│       ├── __tests__/           Tests de calendario, simulador y rutas
│       ├── types.ts             Contrato de datos del dominio
│       ├── demo-clock.ts        Calendario litúrgico y utilidades de tiempo
│       ├── sim-clock.tsx        Reloj de la aplicación (Context)
│       ├── simulator.ts         Posiciones, estados y cola del cortejo
│       ├── horario.ts           Ventanas temporales (salida, carrera, encierro)
│       ├── routing.ts           Dijkstra sobre el grafo peatonal
│       ├── status.ts            Textos y tonos de estado
│       ├── weather.ts           Open-Meteo (servidor)
│       └── …                    geo, format, plan-store, cn
├── next.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## Datos oficiales 2026

El dataset se genera de forma reproducible a partir de fuentes oficiales y públicas:

| Fuente | Para qué |
|---|---|
| [Horarios e Itinerarios SS Jerez 2026](https://www.uniondehermandades.com/) (Unión de Hermandades) | 46 cofradías, templos, días, tiempos de paso, itinerarios de calles y controles horarios |
| [Horarios Sincronizados 2026](https://www.uniondehermandades.com/) | Horas de paso de referencia por calles principales |
| [Mapa de Servicios del Ayuntamiento](https://www.jerez.es/semanasanta) (KML) | 43 puntos reales: sanitarios, desfibriladores, aseos, zonas PMR, pasos de peatones y puestos de comida |
| OpenStreetMap + Valhalla | Georreferenciación de calles y geometría peatonal de cada recorrido |
| Open-Meteo | Meteorología (sin clave) |

La cadena es: **parseo de los PDF → geocodificación contra OSM → geometría peatonal con Valhalla → generación de los ficheros TypeScript**. El resultado está en:

- `src/lib/data/cofradias.ts` (generado)
- `src/lib/data/templos-2026.ts` y `servicios-2026.ts` (generados)
- `scripts/data/` (JSON intermedio y KML de origen)

Para actualizar a la temporada 2027 basta con sustituir los PDF de entrada y ejecutar el generador (ver [docs/DATOS-2026.md](docs/DATOS-2026.md)). El modelo de datos y las reglas están en [docs/DATOS.md](docs/DATOS.md).

---

## Documentación

| Documento | Para qué |
|---|---|
| [docs/PLAN-TECNICO.md](docs/PLAN-TECNICO.md) | Plan técnico completo: objetivos, personas, arquitectura, simulación, rutas, 3D, backend, riesgos y KPIs. **Empieza por aquí.** |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Diagramas de contexto, contenedores, flujos y decisiones técnicas. |
| [docs/DATOS.md](docs/DATOS.md) | Modelo de datos, reglas de negocio, validación y licencias. |
| [docs/DATOS-2026.md](docs/DATOS-2026.md) | Pipeline de datos oficiales 2026: fuentes, parseo, geocodificación y actualización a 2027. |
| [docs/FUNCIONALIDADES.md](docs/FUNCIONALIDADES.md) | Inventario de lo hecho y 24 propuestas priorizadas. |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Fases, esfuerzo, equipo, calendario a la SS2027 y plan de lanzamiento. |
| [docs/API-POSICIONES.md](docs/API-POSICIONES.md) | Contrato REST/WebSocket para conectar GPS real. |
| [docs/GOOGLE-3D-TILES.md](docs/GOOGLE-3D-TILES.md) | Cómo activar las 3D Tiles de Google, costes y licencias. |
| [docs/CONTRATO-DESARROLLO.md](docs/CONTRATO-DESARROLLO.md) | Contrato interno para desarrollo paralelo (aperos, reglas y verificación). |
| [presentacion/Carrera-Oficial-Jerez.pptx](presentacion/Carrera-Oficial-Jerez.pptx) | Presentación ejecutiva de 12 diapositivas (propuesta, demo, arquitectura, roadmap). |

Los mismos documentos se pueden leer desde la propia app en `/docs/<nombre>.md` (route handler `src/app/docs/[file]/route.ts`, que solo sirve ficheros `.md` del directorio `docs/`). Las capturas reales del prototipo están en `docs/capturas/` y la presentación se regenera con `python presentacion/build_deck.py`.

---

## Estado del proyecto

**Snapshot:** 20 de noviembre de 2026 · versión `0.1.0` · documentación v1.0.

| Área | Estado |
|---|---|
| Núcleo de dominio, datos demo y simulación | ✅ Estable y testeado (28 tests) |
| Portada, hermandades, mapa en vivo, rutas, 3D, guía y plan | ✅ Implementado (la vista 3D usa teselas de Google si hay clave; si no, escena estilizada) |
| Datos oficiales | ⏳ Depende del acuerdo con el Consejo (Fase 1) |
| GPS real, backend, panel, push | 💡 Propuesto (Fases 2–4) |

Este repositorio se desarrolla por fases y en paralelo; es normal encontrar partes en integración. Antes de desplegar, ejecuta `npm run typecheck` y `npm test`: son los dos controles de calidad de referencia. El estado detallado y las fechas están en [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Limitaciones y aviso legal

**Los datos no son oficiales.** Horarios, recorridos, cifras de hermanos y nazarenos, autores, textos históricos y puntos recomendados son **datos de demostración** inspirados en la Semana Santa de Jerez. No proceden del Consejo Local de Hermandades y Cofradías ni del Ayuntamiento de Jerez. No los uses para organizar tu Semana Santa: consulta siempre las fuentes oficiales.

**Otras limitaciones honestas:**

- **No hay GPS.** Las posiciones se interpolan entre hitos del recorrido según los horarios. La app lo indica con el aviso de "datos de demostración" y el reloj en modo simulación.
- **Los cortes son estimaciones** (carrera oficial y obras de ejemplo, más un radio de 130 m alrededor de cada cortejo). No sustituyen a la señalización ni a las indicaciones de la Policía Local.
- **El planificador de rutas** usa un grafo peatonal simplificado de 45 nodos, no el callejero completo de Jerez. Las rutas son orientativas.
- **El 3D** usa teselas de Google (si hay clave) o una escena estilizada. No es un levantamiento del Ayuntamiento.
- **No es un canal de emergencia.** Ante cualquier incidencia, llama al **112** o sigue las indicaciones de los servicios municipales.
- **Licencias y atribuciones:** la geometría de calles se basa en © colaboradores de OpenStreetMap (ODbL); las Photorealistic 3D Tiles están sujetas a los términos de Google Maps Platform. Los emojis de las hermandades sustituyen provisionalmente a escudos e imágenes con derechos. Detalle en [docs/DATOS.md §10](docs/DATOS.md).

---

## Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `spawn EPERM` al ejecutar `next dev` o `next build` | El proceso se lanza dentro de un sandbox que bloquea procesos hijos (p. ej. un agente o CI restringido). | Ejecuta el comando en una terminal normal. Como alternativa, `npm run build && npm run start` funciona sin el paso de tipos. |
| El mapa aparece en negro | No se pudieron descargar el estilo o las teselas de CARTO/OpenFreeMap (red corporativa o sin conexión). | La app prueba tres estilos en cascada y termina con un fondo nocturno propio; comprueba la consola y la red. |
| La vista 3D dice «Modo estilizado» | No hay `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` o la clave no es válida. | Es el comportamiento esperado. Sigue `docs/GOOGLE-3D-TILES.md`; la app funciona igual en modo demostración. |
| `public/cesium` o `public/maplibre` vacíos | El `postinstall` no se ejecutó (p. ej. instalación con `--ignore-scripts`). | `node scripts/copy-cesium.mjs`. |
| Los tipos no se comprueban en `next build` | El build tiene `typescript.ignoreBuildErrors` por compatibilidad con sandboxes. | `npm run typecheck` (o elimina esa opción en un CI normal). |

## Cómo contribuir

- **Desarrollo:** lee primero [docs/CONTRATO-DESARROLLO.md](docs/CONTRATO-DESARROLLO.md) (reglas de scope, verificación y estilo) y [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).
- **Datos:** si representas a una hermandad, al Consejo o al Ayuntamiento y quieres aportar datos oficiales, el proceso está en [docs/DATOS.md](docs/DATOS.md).
- **Diseño y accesibilidad:** el objetivo es **WCAG 2.2 AA**; cualquier aportación en ese sentido es bienvenida.
- **Antes de un PR:** `npm run typecheck` y `npm test` en verde; nada de `any` sin justificar; sin dependencias nuevas sin acordarlo.

**Licencia:** pendiente de definir. Se recomienda código con licencia permisiva (MIT o Apache-2.0) y datos/textos con una licencia abierta separada, excluyendo expresamente imágenes de terceros y teselas de Google. Mientras no exista `LICENSE`, el código es "todos los derechos reservados" a efectos legales.

---

Hecho con respeto por la tradición jerezana · Sin ánimo de lucro · Proyecto ciudadano de demostración.
