# Carrera Oficial · Semana Santa de Jerez

**Guía ciudadana, programa en vivo y seguimiento de las cofradías de la Semana Santa de Jerez de la Frontera.**

Aplicación web (PWA) para saber **dónde está cada cofradía ahora**, **a qué hora pasa por los puntos de control** (Salida, Plaza Aladro, Asunción, Catedral y Recogida) y **cuánto tarda en desfilar**. Pensada para el móvil, para la calle y para una mano. Funciona **sin backend y sin claves** y se construye sobre el **programa oficial de la Semana Santa de Jerez 2026** (Unión de Hermandades) y el mapa de servicios del Ayuntamiento, aplicado al calendario de 2027.

> **Aviso.** Los horarios, calles y controles horarios parten del **programa oficial de 2026** publicado por la Unión de Hermandades de Jerez; se aplican al calendario de 2027. Los tiempos intermedios, los colores, la información artística y las cifras de nazarenos están interpolados o estimados. Antes de usar la información en la calle, consulta el programa oficial de 2027. Ver [Limitaciones y aviso legal](#limitaciones-y-aviso-legal).

---

## Índice

- [Qué es](#qué-es)
- [Capturas](#capturas)
- [Funcionalidades clave](#funcionalidades-clave)
- [Stack](#stack)
- [Arranque rápido](#arranque-rápido)
- [API pública](#api-pública)
- [Despliegue con Docker](#despliegue-con-docker)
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

1. **¿Dónde está ahora mi cofradía y cuándo llega al siguiente control?** La portada «Ahora» muestra los cortejos en la calle, la calle por la que van, el próximo punto de control con su hora y el tiempo que tardan en pasar.
2. **¿A qué hora pasa por Aladro, la Asunción o la Catedral?** Horarios por punto con la ventana completa de cada cortejo (cruz de guía → último paso) y el **tablón de la jornada**: la tabla del programa oficial, en vivo, con la hora actual marcada.
3. **¿Por dónde voy sin cruzarme con un corte?** Planificador de rutas peatonales que evita las calles cortadas por la carrera oficial y por el paso de los cortejos, con modo específico para silla de ruedas.
4. **¿Cómo se ve esto en 3D?** El mapa en vivo levanta los edificios reales y muestra nazarenos y pasos modelados en tres dimensiones, sin claves ni descargas externas.

Y una idea de fondo: **la app debe ser útil sin GPS**. El seguimiento se calcula hoy con un simulador determinista a partir de los horarios y el tiempo de paso oficial; el modelo ya contempla el retraso (`retrasoMin`) para sustituirlo por posiciones GPS reales sin tocar la interfaz (contrato en [docs/API-POSICIONES.md](docs/API-POSICIONES.md)).

La app tiene un "reloj de la Semana Santa" para viajar a cualquier día y hora de la semana de demostración (2027). En la calle abre siempre en **«Ahora»**; fuera de la semana real, el mismo control permite ver una **vista previa** de cualquier momento.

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

| Mapa en móvil | Horarios en móvil |
|---|---|
| ![Mapa móvil](docs/capturas/07-mapa-movil.png) | ![Horarios de paso en móvil](docs/capturas/08-horarios.png) |

| Lluvia y viento | Viento sobre el mapa |
|---|---|
| ![Meteo real](docs/capturas/09-meteo.png) | ![Viento animado](docs/capturas/10-mapa-viento.png) |

> Capturas reales del prototipo (Chrome headless, 7/12/2026). El reloj arranca en «Vista previa» sobre la Semana Santa 2027 y los recorridos se dibujan con geometría real de calle (OpenStreetMap + Valhalla). El tema claro apareció automáticamente por la hora; el mapa y el 3D se capturaron con el tema de noche. La meteo es real y no se mezcla con la simulación.
## Funcionalidades clave

| Funcionalidad | Estado |
|---|---|
| **Portada «Ahora en la calle»**: cortejos en la calle, calle actual, próximo punto de control con hora y cuenta atrás, tiempo de paso y línea de control por cofradía | ✅ |
| **Horarios por punto** con línea de tiempo del día (cruz de guía → último paso) y **tablón de la jornada** (cofradías × controles) con la hora actual marcada | ✅ |
| **Ficha con «Dónde está ahora»**: posición en palabras, próximo control y horarios de paso por todos los controles | ✅ |
| **Tema automático por hora** («Día de cal» de día, «Noche de cirios» de noche) en la app y en el mapa, con preferencia manual | ✅ |
| **Mi Semana y Guía con la misma línea de control**: cada tarjeta guardada muestra la posición y el próximo control; cada punto recomendado de la guía enlaza con sus horarios de paso | ✅ |
| **Mapa legible**: hoja inferior con arrastre real (sigue al dedo y encaja por velocidad), acceso rápido «Capas N» sobre el mapa, todas las capas agrupadas en un panel con interruptores, contador y reset (cortejos, carrera oficial, cortes, puntos, templos, servicios, PMR, radar y viento), visibilidad por cofradía, color asignado por día desde el atuendo, solo el tramo activo clicable y selección sin vuelo de cámara | ✅ |
| **Tiempo a mano**: play/pausa y velocidad en la barra del mapa; chips de velocidad (x1–x16) en el reloj | ✅ |
| **Meteo real embebida**: radar observado (AEMET), partículas de viento (Open-Meteo), nowcast de 15 minutos, aviso de lluvia en portada y campana y página `/meteo` | ✅ |
| Reloj de la Semana Santa con viaje en el tiempo (día + hora, ±15/30 min) | ✅ |
| Calendario litúrgico calculado (Pascua → Domingo de Ramos → Resurrección) | ✅ |
| Listado y ficha de las **46 hermandades** del programa 2026 (pasos, horarios, recorridos, historia) | ✅ |
| Trazados con la geometría KML del Diario de Jerez y respaldo Valhalla | ✅ |
| Simulación de posiciones: cruz de guía, último paso, progreso, nazarenos y pasos | ✅ |
| Cortes fijos (carrera oficial toda la jornada, con pasos de peatones) y dinámicos (tramo real de cada cortejo, margen configurable) | ✅ |
| Planificador de rutas peatonales con ORS/Valhalla (callejero real) y fallback local | ✅ |
| «Llegar a tiempo»: hora de paso del cortejo por el destino y recomendación de salida | ✅ |
| Exportación a calendario `.ics` por cofradía, día, plan o semana completa | ✅ |
| Calendario suscribible de Mi Semana (URL `https`/`webcal` y refresco cada 6 h) | ✅ |
| Modo silla de ruedas con perfil `wheelchair` y avisos de accesibilidad | ✅ |
| Riesgo de lluvia por cofradía, ventana seca y semáforo diario | ✅ |
| Avisos in-app y Web Push por cofradía favorita | ✅ |
| "Mi Semana": guardar cofradías favoritas en el dispositivo, con tramos a pie, enlace para compartir y aviso si no llegas | ✅ |
| Aviso «Cerca de mí»: vibración y aviso visual cuando una cofradía del plan pasa cerca | ✅ |
| Semana Santa accesible (`/accesible`): zonas PMR, aparcamientos, aseos, pasos de peatones y ajustes de lectura | ✅ |
| Búsqueda global (`/buscar`, Ctrl/Cmd+K): hermandades por nombre, templo, día o paso y páginas de la app | ✅ |
| Ficha de bolsillo imprimible por hermandad (`/cofradias/[slug]/imprimir`) con horario, itinerario, puntos y QR | ✅ |
| Guías para visitantes en inglés (`/en`) y francés (`/fr`) | ✅ |
| Programa de mano imprimible (`/programa`) con horarios por día y QR al mapa | ✅ |
| Analítica anónima de avisos en el panel (`/admin/analitica`) | ✅ |
| Auditoría del panel (`/admin/auditoria`) con filtros y detalle de cada cambio | ✅ |
| Historial de publicaciones con comparación y restauración (`/admin/publicaciones`) | ✅ |
| Meteorología de Jerez (Open-Meteo) con pronóstico por horas y 10 días, y riesgo de lluvia por cofradía | ✅ |
| PWA instalable con service worker y offline avanzado: agenda y recorridos guardables; cada build registra el SW con una versión nueva y avisa al usuario antes de recargar (nunca mezcla builds) | ✅ |
| **Navegación enfocada**: cuatro destinos (Ahora, Horarios, Mi Semana, Guía), buscador y un único panel de herramientas en la cabecera con rutas, programa, meteo, accesibilidad, idiomas y créditos. **Ahora** es la portada en vivo; el mapa es un modo de esa misma pantalla y conserva su ruta para enlaces profundos. Barra inferior solo en móvil | ✅ |
| **Horarios de paso por puntos**: vista rápida «Puntos» dentro del mapa y destino `/horarios` con tres vistas: «por punto» (Aladro, Asunción, Catedral, Arenal y Larga, más estación y salida de la Catedral en la línea de cada cofradía), «tablón» (cofradías × controles) y «por día». Distingue controles oficiales de tiempos estimados; API en `/api/horarios` | ✅ |
| **Interfaz preparada para GPS**: insignia única de procedencia (`simulado`, `en directo`, `dato antiguo`, `sin conexión`) y fuente de posiciones desacoplada del mapa | ✅ |
| **Poda de funcionalidades secundarias**: pasaporte, QR, kiosco, AR, radar, avisos, calle, familia, lectura fácil, cómo llegar y KML se retiraron con redirección permanente (ver `next.config.ts`); quedan 14 rutas públicas frente a 28 | ✅ |
| Modo calle: un solo interruptor que mantiene la pantalla encendida, espacia el reloj y quita animaciones; el ahorro automático sigue activándose al 20 % | ✅ |
| SEO técnico: metadata, Open Graph, `robots.txt`, `sitemap.xml`, 404 temática | ✅ |
| API de posiciones simuladas, cortes, mapa por día, hermandades, clima, rutas, calendario, configuración, avisos y estado | ✅ |
| API pública documentada: página `/api`, OpenAPI 3.1 y CORS de mismo origen por defecto | ✅ |
| Tokens de API para medios y hostelería (`/admin/tokens`) con límite propio, caducidad, uso y revocación | ✅ |
| Tests unitarios de calendario, simulador, rutas, búsqueda y API | ✅ |
| Auditoría automática WCAG 2.2 AA con axe-core en las páginas públicas, integrada en CI | ✅ |
| Mapa 2D en vivo con MapLibre (`/mapa`) | ✅ |
| Guía práctica (`/guia`) y vista de "Mi Semana" (`/plan`) | ✅ |
| Planificador de rutas interactivo con mapa y resultado (`/rutas`) | ✅ |
| Cinco rutas temáticas a pie con paradas, consejos y enlaces al mapa y al planificador (`/rutas/tematicas`) | ✅ |
| Mapa y ciudad 3D unificados en `/mapa`: estilo «Noche cofrade» sobre OpenFreeMap con edificios reales de OpenStreetMap, botón «3D» que extruye las huellas a su altura real, inclina la cámara y dibuja los cortejos en tres dimensiones con los colores documentados de cada hermandad y sus cirios; barras de tiempo, cortejos, cortes y puntos en el mismo sitio. En esa vista los nazarenos son una maqueta CC0 del proyecto, marchan en dos filas paralelas y se pintan con los colores documentados de túnica y capirote de cada hermandad; los pasos son maquetas a escala real (`paso-palio.glb`, `paso-cristo.glb`) según el tipo de cada paso. El mapa permite acercarse hasta zoom 21 y girar, orientar al norte o inclinar la cámara desde sus controles. `/3d` redirige a `/mapa?vista=3d` | ✅ |
| Panel de administración con PGlite: edición de horarios, controles, cortejo, itinerario, trazado, ajustes de cortes, importación JSON/CSV y publicación versionada | ✅ MVP |
| Exportación CSV editable para revisar censos y nombres en Excel | ✅ |
| Publicación en vivo: los cambios del panel se sirven sin reconstruir la app (`latest.json`, `/api/estado`) | ✅ |
| GPS real y backend multiusuario | 💡 siguiente |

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
| [Three.js](https://threejs.org/) | 0.187.0 | Modelos GLB del cortejo sobre la misma instancia de MapLibre |
| [lucide-react](https://lucide.dev/) | 1.77.0 | Iconografía |
| [Vitest](https://vitest.dev/) | 5.1.1 | Tests unitarios |
| Estado | — | `Context` para el reloj (`useSyncExternalStore`/contextos separados) y `useReducer` puro para la vista del mapa; sin Zustand |

Fuentes: Cormorant Garamond (títulos) y Manrope (texto), autoalojadas con `next/font` (sin peticiones a Google, también offline).
Tema visual: **«Dos luces»** — «Noche de cirios» (fondo nocturno cálido, oro de cirio, morado nazareno y crema de papel) y «Día de cal» (papel cálido, tinta oscura y oro rebajado para leer a pleno sol), **automático según la hora** y con preferencia manual. Al cambiar el tema, el mapa cambia con él. La guía completa está en [docs/DISENO.md](docs/DISENO.md) y las fotos se acreditan en `/creditos`.

---

## Arranque rápido

**Requisitos:** Node.js **22.20 o superior** (probado con 22.23; CI usa 22), npm 10+.

```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) Configurar el entorno
cp .env.example .env.local      # en PowerShell: Copy-Item .env.example .env.local

# 3. Arrancar en desarrollo
npm run dev                     # http://localhost:3000
```

**Comprobaciones:**

```bash
npm run typecheck      # tsc --noEmit (sin emitir ficheros)
npm test               # vitest run (366 tests del núcleo)
npm run datos:validate # valida la semilla y el snapshot publicado
npm run carga          # humo de carga (requiere la app arrancada)
SALUD_URL=https://tu-dominio/api/salud npm run salud  # verificación operativa
npm run build          # build de producción
npm start              # servir el build

# E2E del panel y del mapa (requiere la app arrancada)
npx playwright install chromium
npm run test:e2e
```

CI: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) ejecuta `typecheck`, `npm test`, `datos:validate`, `build`, los E2E y la construcción y arranque de la imagen Docker en cada push/PR. Lighthouse está disponible como script manual (`npm run lighthouse`), pero todavía no bloquea el merge.

Notas:

- **No hace falta ninguna clave** para arrancar. La vista 3D usa MapLibre (edificios de OpenStreetMap extruidos) y modelos GLB locales; sin backend de posiciones, el mapa usa el simulador.
- Los modelos 3D viven en `public/models` y se cargan en el cliente. No hay `postinstall` que copie assets de terceros.
- No ejecutes `next dev` y `next build` a la vez sobre el mismo directorio: comparten `.next` y pueden corromperse.
- El gestor de paquetes de referencia del proyecto es **npm** (hay `package-lock.json`).

### Ver la app desde el móvil con OpenTunnel

Si trabajas en remoto con OpenCode mobile y no quieres montar una VPN:

```bash
npm run dev:tunnel
```

Elige un puerto libre (3000 por defecto), arranca Next, crea una ruta temporal
de OpenTunnel y la destruye al pulsar `Ctrl+C` o al terminar el servidor. La
primera vez descarga el CLI con `npx` y crea el perfil `dev-preview`; puede
tardar un poco en validar el certificado. Para preferir otro puerto:

```bash
PORT=4000 npm run dev:tunnel
```

La URL es aleatoria y **no tiene autenticación**: mientras el túnel está activo,
cualquiera que la conozca puede abrir la app. Es para previsualización, no para
dejarla publicada. El `next.config.ts` permite los orígenes `**.opentunnel.xyz`
solo en desarrollo para que funcionen los assets y el HMR.

---

## API pública

La app expone sus datos en **`/api`** (página con parámetros y ejemplos) y publica un
documento **OpenAPI 3.1** en `/api/openapi`, listo para Postman o generadores de
clientes. La API pública permite CORS solo desde los orígenes que el operador
liste en `API_CORS_ORIGINS` (el comodín `*` se ignora); administración y push quedan
fuera y requieren sesión o secreto.

```bash
curl "http://localhost:3000/api/estado"
curl "http://localhost:3000/api/mapa?day=sabado-santo"
curl -X POST "http://localhost:3000/api/rutas" \
  -H "Content-Type: application/json" \
  -d '{"from":{"lat":36.6815,"lon":-6.1302},"to":{"lat":36.6852,"lon":-6.1265},"modo":"peatonal"}'
```

Los datos son de demostración hasta que exista el programa oficial 2027: cita la
fuente y consulta el programa antes de usarlos en la calle.

---

## Panel de administración

El panel vive en **`/admin`** y usa **PGlite** (Postgres embebido) + Drizzle. Está pensado para un único administrador y funciona sin backend externo.

```bash
# 1. Genera el hash de la contraseña
npm run auth:hash -- "mi contraseña"

# 2. Configura .env.local
# AUTH_SECRET=...
# ADMIN_EMAIL=admin@carrera-oficial.local
# ADMIN_PASSWORD_HASH=scrypt:...
# PGLITE_DATA_DIR=.data/pglite

# 3. Arranca la app y entra en /admin
npm run dev
```

En desarrollo, si no hay `ADMIN_PASSWORD_HASH`, la contraseña por defecto es `admin` (solo fuera de producción).

**Qué se puede editar hoy:** horario de cruz y último paso, controles cabeza/cola, nazarenos y tiempo de paso, orden de los pasos, itinerario oficial y trazado georreferenciado (mapa con puntos arrastrables). En **`/admin/ajustes`** se configura el margen de los cortes dinámicos (0–60 min, 10 por defecto), que se guarda en la tabla `ajustes` y queda auditado. En **`/admin/importar`** se carga un JSON completo de la temporada o un **CSV parcial por `slug`** (censos, nombres, tiempo de paso y emblema) validado con zod; el CSV actual se descarga para editarlo en Excel. Al publicar se genera:

- `public/data/temporada/2027/latest.json` y `vN.json` (snapshot inmutable).
- En desarrollo, `src/lib/data/cofradias.ts` como semilla del dataset compilado.
- Una fila en `publicaciones` y otra en `auditoria`.

**Publicar sin reconstruir:** las páginas y APIs leen `latest.json` en cada petición (caché de 5 s). Al pulsar Publicar, los cambios se sirven en la siguiente petición. También se puede automatizar:

```bash
curl -X POST http://localhost:3000/api/admin/publicar \
  -H "x-carrera-secret: $ADMIN_PUBLISH_SECRET" \
  -H "content-type: application/json" \
  -d '{"nota":"horarios revisados"}'
```

El estado que está sirviendo la app se consulta en `GET /api/estado`. En **`/admin/publicaciones`** está el historial completo: cada versión con su autor y nota, comparación campo a campo entre dos versiones y restauración de una anterior como versión nueva, sin borrar nada. En **`/admin/auditoria`** se consulta el registro de cada cambio, con filtros por acción y entidad, autor, fecha y detalle JSON.

> **Producción:** PGlite necesita un volumen persistente (VPS/Fly.io). No lo despliegues en un filesystem efímero tipo Vercel serverless. Define `PGLITE_DATA_DIR` y, si `public/` es de solo lectura, `CARRERA_DATA_DIR` apuntando a un volumen escribible. Para una **demo en Vercel Hobby** hay un build específico que excluye el panel y consolida la API en una sola función: ver [docs/DESPLIEGUE.md § 0](docs/DESPLIEGUE.md#0-vercel-hobby-demo-pública).

Después de regenerar los datos con `npm run datos`, sincroniza el panel para que vea los nuevos trazados KML:

```bash
npm run datos:seed-admin
```

> ⚠️ `datos:seed-admin` sobrescribe las cofradías guardadas en la base de datos del panel. Úsalo antes de empezar a editar o cuando quieras partir del dataset generado. Las publicaciones y la auditoría se conservan.

---

## Rutas reales, meteo y avisos

- **Rutas:** con `ORS_API_KEY` (o `ORS_BASE_URL` para una instancia propia), `/api/rutas` usa ORS con perfiles `foot-walking` y `wheelchair`. Sin clave, usa **Valhalla** (servidor público o `VALHALLA_URL`) con perfil peatonal/silla. El grafo local solo aparece si ambos motores fallan, marcado como "ruta simplificada". El navegador no descarga las geometrías: el servidor devuelve los cortes con su trazado y las cofradías que pasan cerca del destino.
- **Cortes:** el tramo real de cada cortejo y la carrera oficial (con huecos en pasos de peatones) se convierten en polígonos de exclusión. El margen antes/después se edita en `/admin/ajustes`.
- **Meteo:** Open-Meteo (sin clave) para ahora, bloques de 15 minutos, previsión horaria y 10 días. `/meteo` resume si llueve en las próximas dos horas, cuándo llega, cuánto puede caer y cómo sopla el viento; el mapa pinta el **radar observado de AEMET** (con su propio proxy) y **partículas de viento** embebidas, sin salir de la app. Cada cofradía muestra su riesgo de lluvia, intensidad, rachas y ventana seca. En simulación no se mezcla la previsión real con el calendario de 2027: la meteo se etiqueta siempre como real.
- **Avisos:** campana in-app para las cofradías de "Mi Semana" (salida, carrera, estación, recogida y lluvia) y **aviso de lluvia próxima** con viento y rachas, independiente de las favoritas; además, **Web Push real** con VAPID. Con una suscripción activa, el botón **Enviar prueba** comprueba la entrega de extremo a extremo.
- **Rutas temáticas:** `/rutas/tematicas` reúne cinco recorridos editoriales (carrera oficial, barrios, tapeo, fotografía y madrugada). Cada parada enlaza con el mapa y cada tramo se precarga en el planificador con `?from=&to=&modo=`.
- **Cerca de mí:** desde Mi Semana se puede activar un aviso de proximidad. Con la app abierta y la ubicación activa, vibra y muestra un aviso cuando una cofradía guardada pasa a menos de 150 m. La ubicación no se envía al servidor y los avisos se espacian 15 minutos por cofradía.
- **Tramos a pie de Mi Semana:** el itinerario sugerido calcula la distancia estimada entre templos (línea recta × 1,3), los minutos de paseo a 4,2 km/h y el margen entre salidas. Marca cada tramo como **holgado**, **justo** o **no llega**, resume los conflictos del día y enlaza a la ruta real con cortes. Funciona sin red y ordena también las salidas de madrugada.
- **Compartir el plan:** «Copiar enlace» (o Compartir en el móvil) genera `/plan?cofradias=…`. Quien lo abre ve las hermandades y decide si las añade; el enlace no modifica su plan ni guarda nada hasta confirmarlo. Los slugs desconocidos se ignoran.
- **Semana Santa accesible:** `/accesible` reúne las zonas reservadas PMR, los aparcamientos adaptados, los aseos con cabina PMR y los pasos de peatones habilitados, con enlaces al mapa y al planificador en silla de ruedas. Son datos municipales de 2026 y se pide comprobarlos en la calle. Incluye **ajustes de lectura** (texto grande y alto contraste) que se guardan en el dispositivo y también están en el panel del reloj.
- **Búsqueda global:** `/buscar` encuentra hermandades por nombre, templo, día o paso y páginas por título o palabras clave. Ignora tildes («coronacion» encuentra La Coronación) y se abre con **Ctrl/Cmd+K** desde cualquier página.
- **Visitantes:** `/en` y `/fr` ofrecen una guía breve en inglés y francés con lo esencial (carrera oficial, saetas, madrugada, etiqueta, movilidad y accesibilidad) y enlaces a las herramientas detalladas, que siguen en español.
- **Programa de mano:** `/programa` genera un programa blanco por días con salida, carrera, recogida y pasos, un QR al mapa y un botón de impresión. El CSS `@media print` oculta la shell y separa cada día en una página; sirve para bares, hoteles y hermandades.
- **Analítica de avisos:** `/admin/analitica` resume los avisos de los últimos siete días por tipo, estado, punto, hora y día, con tasa de aprobación. Son recuentos anónimos, sin nombres ni IP.
- **Historial de versiones:** `/admin/publicaciones` lista cada publicación con fecha, autor, nota y número de hermandades. Permite comparar dos versiones campo a campo y **restaurar** una anterior creando una versión nueva (con auditoría), sin borrar el historial. Al restaurar, el borrador del panel también vuelve a ese contenido, para que una publicación posterior no recupere los cambios descartados.
- **Calendario:** `/api/calendario` genera un `.ics` por cofradía, día, plan o semana completa. En «Mi Semana» hay una **URL suscribible** (https y `webcal`) con refresco cada 6 horas, además de la descarga manual. Se enlaza desde la ficha de cada hermandad, el listado y "Mi Semana".

```bash
npm run push:keys
# Copia las variables a .env.local y vuelve a construir.
# VPS/Fly.io: PUSH_ENABLED=true (planificador interno cada minuto).
# Sin proceso persistente: cron cada minuto a
#   /api/push/enviar?secret=$PUSH_CRON_SECRET
```

La tabla `suscripciones` guarda endpoint, claves, favoritas, **antelación** y **franja de no molestar**; `envios` evita duplicados. En iOS hay que instalar la PWA. Tras activar los avisos en la campana, **Enviar prueba** lanza una notificación al dispositivo y valida VAPID, cifrado y entrega.

---

## Despliegue con Docker

Incluye `Dockerfile` de tres etapas (dependencias, build y runtime con el
servidor `standalone` de Next) y `docker-compose.yml` con volumen persistente,
usuario sin privilegios y `HEALTHCHECK` contra `/api/salud`.

```bash
cp .env.production.example .env.production
# Rellena AUTH_SECRET y ADMIN_PASSWORD_HASH (ver docs/DESPLIEGUE.md)
GITHUB_SHA=$(git rev-parse --short HEAD) docker compose --env-file .env.production up -d --build
curl -fsS http://localhost:3000/api/salud
```

- Estado persistente en el volumen `/data`: PGlite (`/data/pglite`) y las
  versiones publicadas (`/data/temporada/2027`).
- La primera vez sirve el dataset de demostración; publica desde `/admin`.
- Copia de seguridad:

  ```bash
  docker compose exec -T carrera tar czf - -C /data . > backups/carrera-$(date +%F).tgz
  ```

- Una sola réplica: PGlite no admite varios escritores. No lo despliegues en
  serverless ni con filesystem efímero (la demo de Vercel excluye el panel y
  usa PGlite efímera solo para push/reportes).
- Las variables `NEXT_PUBLIC_*` se incrustan al construir; reconstruye si
  cambias dominio o clave VAPID pública.

Guía completa, TLS, restauración y límites: [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md).

---

## Variables de entorno

Todas son opcionales. Plantilla en [`.env.example`](.env.example).

| Variable | Por defecto | Para qué sirve |
|---|---|---|
| `NEXT_PUBLIC_LIVE_POSITIONS_URL` | *(vacía)* | URL base del backend de posiciones GPS (futuro `/v1`). Vacía ⇒ simulador. |
| `NEXT_PUBLIC_LIVE_POSITIONS_MODE` | `simulated` | `simulated` \| `hybrid` \| `gps` (futuro selector de proveedor de posiciones). |
| `NEXT_PUBLIC_WEATHER_LAT` / `NEXT_PUBLIC_WEATHER_LON` | `36.6858` / `-6.1265` | Coordenadas para Open-Meteo (no requiere clave). |
| `NEXT_PUBLIC_SITE_URL` | *(sin definir)* | Dominio canónico usado por `robots.ts` y `sitemap.ts`. |
| `NEXT_PUBLIC_CORTE_MARGEN_MIN` | `10` | Valor inicial del margen de los cortes. Se puede cambiar en **/admin/ajustes**, que tiene prioridad y se guarda en PGlite. `0` = solo mientras pasa; máximo `60`. |
| `SEASON_YEAR` | `2027` | Año esperado por `datos:validate` y `/api/salud`. |
| `EXIGIR_DATOS_PUBLICADOS` | `false` | Si es `true`, `/api/salud` falla mientras se sirva el dataset de demostración. Recomendado en producción. |
| `RUTAS_LIMITE_GLOBAL_POR_MINUTO` | `600` | Tope agregado de peticiones a `/api/rutas` para proteger la cuota de ORS/Valhalla. |
| `RETENCION_VERSIONES` | `20` | Versiones `vN.json` que se conservan en disco (mínimo 5). El historial completo sigue en PGlite. |
| `PUSH_CONCURRENCIA` | `8` | Envíos push simultáneos por pasada del planificador. |
| `PUSH_MAX_POR_PASADA` | `1000` | Tope de avisos por pasada; el resto queda para el minuto siguiente. |
| `LIMITE_ANONIMO_POR_MINUTO` | `120` | Peticiones por IP y endpoint sin token. Súbelo solo para pruebas de carga. |
| `ERROR_WEBHOOK_URL` | *(vacía)* | Colector opcional de errores (webhook o Sentry-compatible). Sin ella, solo log local. |
| `ORS_API_KEY` | *(vacía)* | Clave de OpenRouteService. Sin ella, el planificador usa **Valhalla** (callejero real de OSM) y, si también falla, el grafo local. Con ella, usa ORS con perfiles `foot-walking`/`wheelchair` y `avoid_polygons`. |
| `ORS_BASE_URL` | `https://api.openrouteservice.org` | URL de una instancia propia de ORS. Si se define, puede funcionar sin clave. |
| `VALHALLA_URL` | `https://valhalla1.openstreetmap.de/route` | Servicio Valhalla para rutas reales sin clave. En producción conviene una instancia propia. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | *(vacía)* | Clave pública VAPID que usa el navegador para suscribirse a Web Push. |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | *(vacías)* | Par VAPID del servidor. Genera con `npm run push:keys`. |
| `VAPID_SUBJECT` | `mailto:admin@carrera-oficial.local` | Contacto obligatorio de VAPID. |
| `PUSH_ENABLED` | `false` | Activa el planificador interno cada minuto en un proceso Node persistente. |
| `PUSH_CRON_SECRET` | *(vacío)* | Secreto para llamar a `/api/push/enviar` desde un cron externo. |
| `PGLITE_DATA_DIR` | `.data/pglite` | Directorio del Postgres embebido del panel. En producción debe ser un **volumen persistente**. |
| `CARRERA_DATA_DIR` | `public/data/temporada/2027` | Directorio del snapshot publicado (`latest.json` y `vN.json`). Si `public/` es de solo lectura, apunta a un volumen escribible. |
| `ADMIN_PUBLISH_SECRET` | *(vacío)* | Secreto para publicar desde un cron o script con `POST /api/admin/publicar` sin cookie de sesión. |
| `AUTH_SECRET` | *(dev)* | Secreto para firmar la cookie del administrador. Obligatorio en producción. |
| `ADMIN_EMAIL` | `admin@carrera-oficial.local` | Único administrador del panel. |
| `ADMIN_PASSWORD_HASH` | *(dev: `admin`)* | Hash scrypt de la contraseña. Genera con `npm run auth:hash -- "tu contraseña"`. |
| `CONTACT_EMAIL` | *(vacía)* | Correo público de contacto, derechos y retirada de contenidos. |
| `LEGAL_RESPONSABLE` | *(vacía)* | Nombre o razón social del responsable legal. |
| `LEGAL_NIF` | *(vacía)* | NIF/CIF del responsable. |
| `LEGAL_DOMICILIO` | *(vacía)* | Domicilio legal publicado. |
| `LEGAL_CONSERVACION` | *(vacía)* | Plazo de conservación de push y avisos. |
| `LEGAL_HOSTING` | `Servidor propio en la UE (Docker)` | Alojamiento real declarado en `/aviso-legal`. |
| `TZ` | `Europe/Madrid` | Zona horaria del proceso. La imagen Docker ya la fija; fuera de Docker, defínela o los horarios y cortes se desplazan. |
| `TRUST_PROXY_HOPS` | `0` | Número de proxies de confianza delante de la app (1 con Caddy/Nginx). Hace que el límite por IP use la IP real y no una cabecera falsificable. |
| `PUSH_ENDPOINT_HOSTS` | *(vacía)* | Hosts push adicionales admitidos (separados por comas), además de Chrome/Firefox/Edge/Safari. |

La vista 3D **no usa claves ni tokens externos**: se construye con las huellas de OpenStreetMap del propio estilo y con modelos GLB locales.

⚠️ Las variables `NEXT_PUBLIC_*` se exponen en el bundle del navegador: nunca pongas secretos ahí.

---

## Estructura de carpetas

```text
carrera-oficial-jerez/
├── docs/                        Documentación del proyecto (ver abajo)
├── public/
│   ├── models/                  Modelos GLB del nazareno y de los pasos
│   ├── icon.svg                 Icono de la PWA
│   └── sw.js                    Service worker
├── scripts/
│   ├── datos/
│   │   ├── generate.mjs         Genera cofradías, templos, servicios y recomendados
│   │   ├── kml-merge.mjs        Fusiona el KML del diario con el dataset
│   │   └── validate.mjs         Valida horarios, controles y trazados
│   ├── ddj-kml.mjs              Descarga y reconstruye los KML del Diario de Jerez
│   └── data/                    JSON intermedio, KML y caché de Valhalla
├── src/
│   ├── app/                     Rutas (App Router)
│   │   ├── page.tsx             Portada en vivo («Ahora»): cortejos, próximo control y punto
│   │   ├── layout.tsx           Shell: reloj, navegación, footer, PWA, metadata
│   │   ├── admin/               Panel: login, dashboard, editor de ficha y trazado
│   │   ├── cofradias/           Listado, ficha [slug] y ficha de bolsillo [slug]/imprimir
│   │   ├── mapa/                Mapa en vivo (modo de «Ahora», 2D + «Ciudad en 3D»)
│   │   ├── horarios/            Por punto, tablón de la jornada y programa del día
│   │   ├── meteo/               Lluvia y viento: nowcast, radar, avisos y fuentes
│   │   ├── rutas/               Planificador de rutas
│   │   ├── guia/  plan/         Guía práctica y "mi plan"
│   │   ├── api/                 Route handlers: positions, closures, cofradias, mapa, salud…
│   │   ├── manifest.ts          Manifest de la PWA
│   │   ├── robots.ts            robots.txt
│   │   └── sitemap.ts           sitemap.xml
│   ├── components/
│   │   ├── ui/                  Card, Badge, Button, Progress, DemoNotice…
│   │   ├── admin/               CofradiaEditor y RouteEditor del panel
│   │   ├── shell/               TopNav, BottomNav, Footer, ClockBar, PwaRegister
│   │   ├── home/                AhoraPanel, Countdown, WeatherCard
│   │   ├── live/                EstadoTiempo, LiveCofradiaCard, ControlStepper
│   │   ├── horarios/            PuntoTimeline y Tablon
│   │   ├── cofradias/           Tarjetas, hero, timeline, explorador, ficha de bolsillo
│   │   ├── map/                 BaseMap, LiveMap, MapLegend, TimeScrubber…
│   │   ├── three-d/             Modelos GLB y escena 3D sobre MapLibre
│   │   └── plan/                PlanToggle, PlanView
│   └── lib/
│       ├── api/                 Acceso con tokens, contratos zod y OpenAPI
│       ├── auth/                Sesión y hash de contraseña del administrador
│       ├── db/                  PGlite + Drizzle: esquema, CRUD y publicación
│       ├── data/                Datos demo: cofradías, lugares, puntos, grafo, cortes
│       ├── live/                Snapshot, línea de control, horarios por punto y tiempo de paso
│       ├── three-d/             Plan de escena 3D (puro)
│       ├── control-points.ts    Puntos de control canónicos y columnas del tablón
│       ├── salud.ts             Sonda agregada de /api/salud
│       ├── __tests__/           Tests unitarios (366)
│       ├── types.ts             Contrato de datos del dominio
│       ├── demo-clock.ts        Calendario litúrgico y utilidades de tiempo
│       ├── sim-clock.tsx        Reloj de la aplicación (Context)
│       ├── simulator.ts         Posiciones, estados y cola del cortejo
│       ├── horario.ts           Ventanas temporales (salida, carrera, recogida)
│       ├── routing.ts           Dijkstra sobre el grafo peatonal (fallback)
│       ├── routing/             ORS, polígonos de cortes, caché y rate limit
│       ├── status.ts            Textos y tonos de estado
│       ├── weather.ts           Open-Meteo (servidor)
│       └── …                    geo, format, plan-store, cn
├── next.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.mts
```

---

## Datos oficiales 2026

El dataset se genera de forma reproducible a partir de fuentes oficiales y públicas:

| Fuente | Para qué |
|---|---|
| [Horarios e Itinerarios SS Jerez 2026](https://www.uniondehermandades.com/) (Unión de Hermandades) | 46 cofradías, templos, días, tiempos de paso, itinerarios de calles y controles horarios de **cruz de guía y último paso** |
| [Horarios Sincronizados 2026](https://www.uniondehermandades.com/) | Horas de paso de referencia por calles principales |
| [Mapa de Servicios del Ayuntamiento](https://www.jerez.es/semanasanta) (KML) | 43 puntos reales: sanitarios, desfibriladores, aseos, zonas PMR, pasos de peatones y puestos de comida |
| [Diario de Jerez](https://www.diariodejerez.es/semanasanta/) (KML de las fichas 2026) | Geometría publicada de ida, carrera oficial y vuelta, con hitos de cruz y último paso. Es la fuente principal del trazado. |
| OpenStreetMap + Valhalla | Georreferenciación de calles y geometría peatonal de respaldo |
| Open-Meteo | Meteorología y viento (sin clave) |
| [AEMET](https://www.aemet.es/es/eltiempo/observacion/radar) | Radar observado para el mapa (CC BY 4.0), servido por un proxy propio |

La cadena es: **parseo de los PDF → geocodificación contra OSM → geometría peatonal con Valhalla → fusión con el KML del Diario de Jerez → generación y validación de los ficheros TypeScript**. Los controles oficiales se interpretan así: `carreraInicio` es la entrada en **Plaza Aladro**, `estacion` es la llegada a la **Catedral**, `carreraFin` es la salida de la carrera y `recogida` es la entrada del **último paso**. La salida y la recogida de la **cruz de guía** se guardan aparte. El KML aporta la geometría publicada por el diario; Valhalla rellena los tramos que falten. El resultado está en:

- `src/lib/data/cofradias.ts` (generado)
- `src/lib/data/templos-2026.ts` y `servicios-2026.ts` (generados)
- `scripts/data/` (JSON intermedio y KML de origen)

Para actualizar a la temporada 2027 basta con sustituir los PDF de entrada y ejecutar:

```bash
npm run datos:todo     # descarga KML del diario, genera, fusiona y valida
npm run datos          # genera, fusiona el KML ya descargado y valida
npm run datos:validate # solo validación
npm run colores:mapa   # reasigna los colores del mapa desde el atuendo de cada cofradía
```

El generador y el validador viven en `scripts/datos/`. El modelo de datos y las reglas están en [docs/DATOS.md](docs/DATOS.md). Los colores del mapa se generan aparte para garantizar que dos hermandades del mismo día no compartan un tono demasiado parecido.

---

## Documentación

| Documento | Para qué |
|---|---|
| [docs/DISENO.md](docs/DISENO.md) | Sistema de diseño «Dos luces» (noche y día), componentes, tokens y licencias de fotografía. |
| [docs/PLAN-TECNICO.md](docs/PLAN-TECNICO.md) | Plan técnico completo: objetivos, personas, arquitectura, simulación, rutas, 3D, backend, riesgos y KPIs. **Empieza por aquí.** |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Diagramas de contexto, contenedores, flujos y decisiones técnicas. |
| [docs/DATOS.md](docs/DATOS.md) | Modelo de datos, reglas de negocio, validación y licencias. |
| [docs/DATOS-2026.md](docs/DATOS-2026.md) | Pipeline de datos oficiales 2026: fuentes, parseo, geocodificación y actualización a 2027. |
| [docs/FUNCIONALIDADES.md](docs/FUNCIONALIDADES.md) | Inventario de lo hecho y 24 propuestas priorizadas. |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Fases, esfuerzo, equipo, calendario a la SS2027 y plan de lanzamiento. |
| [docs/API-POSICIONES.md](docs/API-POSICIONES.md) | Contrato REST/WebSocket para conectar GPS real. |
| [docs/GOOGLE-3D-TILES.md](docs/GOOGLE-3D-TILES.md) | Nota histórica: por qué la vista 3D ya no usa Cesium ni teselas de Google. |
| [docs/CONTRATO-DESARROLLO.md](docs/CONTRATO-DESARROLLO.md) | Documento histórico del desarrollo paralelo inicial; hoy manda `AGENTS.md`. |
| [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md) | Producción con Docker: secretos, volumen, backups, TLS y límites. |
| [docs/RUNBOOK-SEMANA-SANTA.md](docs/RUNBOOK-SEMANA-SANTA.md) | Operación de la semana: guardia, publicación, rollback, backup y incidentes. |
| [presentacion/Carrera-Oficial-Jerez.pptx](presentacion/Carrera-Oficial-Jerez.pptx) | Presentación ejecutiva de 12 diapositivas (propuesta, demo, arquitectura, roadmap). |

Los modelos 3D de demostración se regeneran con `python scripts/3d/generar-pasos.py` (pasos) y están publicados como CC0. El script `scripts/3d/convertir-modelos.py` documenta la conversión del nazareno de MakerWorld, pero su salida no se distribuye mientras no haya permiso escrito. Los documentos viven en el directorio `docs/` del repositorio. Las capturas reales del prototipo están en `docs/capturas/` y la presentación se regenera con `python presentacion/build_deck.py`.

---

## Estado del proyecto

**Snapshot:** 7 de diciembre de 2026 · versión `0.1.0` · documentación v1.3.

| Área | Estado |
|---|---|
| **Portada «Ahora» y línea de control** | ✅ Cortejos en la calle con calle actual, próximo control, ETA, tiempo de paso y línea Salida → Aladro → Asunción → Catedral → Recogida, compartida por portada, mapa, ficha y tablón |
| **Horarios por punto y tablón de la jornada** | ✅ Línea de tiempo del día con la ventana de cada cortejo, matriz cofradías × controles con la hora actual marcada y programa por día |
| **Ficha «Dónde está ahora»** | ✅ Posición en palabras, próximo control con hora y cuenta atrás, stepper de controles y horarios de paso antes que la lectura editorial |
| **Tema automático** | ✅ «Día de cal» de 08:00 a 20:00 y «Noche de cirios» de noche, con preferencia manual; el mapa sigue al tema |
| Rediseño «Dos luces» | ✅ Sistema de diseño con tema noche/día, fotografía CC acreditada en `/creditos` y barrido de todas las rutas ([docs/DISENO.md](docs/DISENO.md)) |
| Núcleo de dominio, datos demo y simulación | ✅ Estable y testeado (366 tests) |
| Portada, hermandades, mapa en vivo, rutas, 3D, guía y Mi Semana | ✅ Implementado (3D con MapLibre y modelos GLB locales, sin claves externas) |
| Vista 3D | ✅ En `/mapa?vista=3d`: edificios reales extruidos, cortejos con nazarenos y pasos como huellas 3D coloreadas según cada cofradía y cirios dorados que los hacen visibles de noche; trazados suavizados y nazarenos fuera del hueco de los pasos |
| Mapa en vivo | ✅ Hoja inferior con tres alturas y arrastre con inercia, acceso rápido a capas sobre el mapa, panel de capas agrupado con contador y reset, visibilidad por cofradía, colores asignados por día desde el atuendo, carrera oficial y PMR como capas, solo el tramo activo clicable, radar/viento y acceso 3D visible |
| Panel de administración PGlite + Drizzle | ✅ MVP: edición, importación JSON, auditoría y publicación en vivo |
| Despliegue | ✅ Dockerfile multi-etapa, Compose con volumen persistente, healthcheck, `TZ` de Madrid y guía de producción |
| Rutas ORS/Valhalla + fallback local, «llegar a tiempo», meteo por cofradía, avisos in-app y Web Push | ✅ MVP |
| E2E y CI | ✅ Playwright funcional y axe en escritorio y móvil; CI con typecheck, tests, datos, build, E2E y arranque de la imagen Docker |
| Lighthouse | 🟡 Scripts `npm run lighthouse` y `lighthouse:mobile` con umbrales; todavía no bloquea el merge |
| Seguridad de API | ✅ Límite por IP con proxy de confianza, validación de endpoints push (anti-SSRF), límite de cuerpo y zona horaria fija |
| Ahorro de batería | ✅ Automático al 20 % o manual; reloj espaciado, sin animaciones y con la pestaña oculta en pausa |
| Aviso de proximidad | ✅ «Cerca de mí» vibra y avisa cuando una cofradía del plan pasa a menos de 150 m; ubicación solo local |
| Accesibilidad PMR | ✅ Zonas reservadas, 71 plazas adaptadas, aseos con cabina PMR y 7 pasos de peatones con enlaces al mapa |
| Lectura fácil | ✅ Texto grande (118,75 %) y alto contraste persistidos en el dispositivo; disponibles en `/accesible` y en el reloj |
| Internacional | ✅ Guías breves EN/FR con `hreflang`, etiqueta, saetas, madrugada, movilidad y accesibilidad |
| Programa impreso | ✅ `/programa` en blanco, por días, con QR al mapa y CSS de impresión que oculta la shell |
| Analítica de avisos | ✅ `/admin/analitica` con recuentos por tipo, estado, punto, hora y día; sin datos personales |
| Versiones publicadas | ✅ `/admin/publicaciones` con diff por campo, restauración como versión nueva y borrador alineado; sin perder historial |
| Auditoría | ✅ `/admin/auditoria` paginada y filtrable: acción, entidad, autor, fecha y antes/después; solo lectura |
| Plan compartido | ✅ `/plan?cofradias=…` con validación, confirmación, portapapeles y Web Share |
| API con tokens | ✅ `/admin/tokens`: solo lectura, hash SHA-256, límite por minuto, usos y revocación inmediata |
| Rendimiento: `CofradiaResumen` sin geometrías en portada, listado, plan y rutas; mapa por día | ✅ Portada 509 KB, listado 517 KB, rutas 564 KB, mapa 554 KB (antes ~1,07-1,12 MB) |
| Datos oficiales | ⏳ Depende del acuerdo con el Consejo (Fase 1) |
| GPS real y multiusuario | 💡 Siguiente fase |

Este repositorio se desarrolla por fases y en paralelo; es normal encontrar partes en integración. Antes de desplegar, ejecuta `npm run check` (typecheck + lint + tests); es la puerta de calidad de referencia. El estado detallado y las fechas están en [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Limitaciones y aviso legal

**Los datos no son oficiales.** Horarios, recorridos, cifras de hermanos y nazarenos, autores, textos históricos y puntos recomendados son **datos de demostración** inspirados en la Semana Santa de Jerez. No proceden del Consejo Local de Hermandades y Cofradías ni del Ayuntamiento de Jerez. No los uses para organizar tu Semana Santa: consulta siempre las fuentes oficiales.

**Otras limitaciones honestas:**

- **No hay GPS.** Las posiciones se interpolan entre hitos del recorrido según los horarios. La app lo indica con el aviso de "datos de demostración" y el reloj en modo simulación.
- **Los cortes son estimaciones**: la carrera oficial se modela como un corredor cerrado toda la jornada, con huecos en los pasos de peatones; cada cortejo corta solo el tramo que ocupa, con un margen configurable desde **/admin/ajustes** (`NEXT_PUBLIC_CORTE_MARGEN_MIN` como valor inicial, 10 minutos por defecto). No sustituyen a la señalización ni a las indicaciones de la Policía Local.
- **El planificador de rutas** usa ORS (`foot-walking`/`wheelchair`, `avoid_polygons`) cuando hay `ORS_API_KEY`; sin clave usa **Valhalla** con el callejero de OpenStreetMap y, solo si ambos fallan, el grafo peatonal simplificado de 45 nodos. La carrera oficial se ha corregido al eje real **Plaza Aladro → Asunción → Catedral**.
- **«Llegar a tiempo»** cruza el recorrido de cada cofradía con el destino elegido y muestra la hora de paso de la cabeza y del último paso. La recomendación de salida es una estimación sobre los horarios oficiales: el cortejo puede retrasarse.
- **El cortejo** se modela con la cruz de guía en la cabeza y el último paso en la cola. La salida y la recogida de la cruz son las de la cabeza; la recogida completa es la del último paso.
- **El 3D** se construye sobre la misma instancia de MapLibre: «Ciudad en 3D» extruye las huellas de OpenStreetMap del estilo base y los cortejos se dibujan con modelos GLB locales (Three.js). No usa Cesium, ni teselas de Google, ni claves externas. Es una versión 2,5D tipo OSM Buildings, no fotogrametría ni un levantamiento del Ayuntamiento.
- **El mapa en vivo** permite compartir el «momento» (día y hora simulados) por enlace: `/mapa?dia=sabado-santo&hora=21:10`. La ubicación del usuario no sale del dispositivo salvo que la comparta con el formulario de avisos.
- **No es un canal de emergencia.** Ante cualquier incidencia, llama al **112** o sigue las indicaciones de los servicios municipales.
- **Licencias y atribuciones:** la geometría de calles y los edificios extruidos se basan en © colaboradores de OpenStreetMap (ODbL). Las fotografías son ilustraciones de ambiente con licencia Creative Commons de Wikimedia Commons, acreditadas en `/creditos` y detalladas en [docs/DISENO.md](docs/DISENO.md). Los escudos son blasones vectoriales generados con los colores y el motivo de cada hermandad; si se dispone del escudo oficial, se puede colocar en `public/escudos/<slug>.svg`. Detalle en [docs/DATOS.md §10](docs/DATOS.md). Las páginas `/aviso-legal`, `/privacidad`, `/cookies` y `/api/terminos` recogen las condiciones de uso.

---

## Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `spawn EPERM` al ejecutar `next dev` o `next build` | El proceso se lanza dentro de un sandbox que bloquea procesos hijos (p. ej. un agente o CI restringido). | Ejecuta el comando en una terminal normal. Como alternativa, `npm run build && npm run start` funciona sin el paso de tipos. |
| El mapa aparece en negro | No se pudieron descargar el estilo o las teselas de CARTO/OpenFreeMap (red corporativa o sin conexión). | La app prueba tres estilos en cascada y termina con un fondo nocturno propio; comprueba la consola y la red. |
| La vista 3D avisa «Modelos 3D no disponibles» | No se pudieron cargar los GLB de `public/models` (red o despliegue incompleto). | La app sigue mostrando las huellas extruidas del cortejo; revisa la consola y que `public/models` esté desplegado. |

## Cómo contribuir

- **Desarrollo:** lee primero [`AGENTS.md`](AGENTS.md) (comandos, mapa del código, invariantes y definición de hecho) y [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md). `docs/CONTRATO-DESARROLLO.md` es histórico.
- **Flujo de cambios:** `npm run check` (typecheck + lint con Biome + tests) debe estar en verde; la CI ejecuta además el build y los e2e con Playwright/axe. Los cambios no triviales se especifican antes con OpenSpec (`openspec/changes/<nombre>/` → implementar → verificar → `npx openspec archive`), y las specs vivas quedan en `openspec/specs/`.
- **Datos:** si representas a una hermandad, al Consejo o al Ayuntamiento y quieres aportar datos oficiales, el proceso está en [docs/DATOS.md](docs/DATOS.md).
- **Diseño y accesibilidad:** el objetivo es **WCAG 2.2 AA**; cualquier aportación en ese sentido es bienvenida.
- **Antes de un PR:** `npm run check` en verde (y `npm run build` si aplica); nada de `any` sin justificar; sin dependencias nuevas sin acordarlo.

**Licencia:** código bajo MIT (`LICENSE`) y datos/textos bajo CC BY-SA 4.0 (`LICENSE-DATOS.md`), excluyendo expresamente las imágenes de terceros. Antes de publicar, completa los marcadores de identidad del responsable en `/aviso-legal` y `/privacidad`.

---

Hecho con respeto por la tradición jerezana · Sin ánimo de lucro · Proyecto ciudadano de demostración.
