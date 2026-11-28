# Catálogo de funcionalidades y propuestas

**Proyecto:** Carrera Oficial · Semana Santa de Jerez de la Frontera
**Versión del documento:** 1.0
**Fecha:** 20 de noviembre de 2026
**Código de referencia:** prototipo `0.1.0`
**Ámbito:** inventario histórico y backlog priorizado. Algunas rutas citadas
(`/llegar`, `/reportes`, `/3d/ar`) ya están retiradas y redirigen; consulta
`next.config.ts` y `docs/DISENO.md` para el mapa de rutas vigente.

---

## Índice

1. [Cómo leer esta matriz](#1-cómo-leer-esta-matriz)
2. [Inventario: funcionalidades implementadas](#2-inventario-funcionalidades-implementadas)
3. [Qué queda pendiente de integración](#3-qué-queda-pendiente-de-integración)
4. [Resumen de propuestas](#4-resumen-de-propuestas)
5. [Fichas de las propuestas](#5-fichas-de-las-propuestas)
6. [Matriz impacto / complejidad](#6-matriz-impacto--complejidad)
7. [Lo que NO se va a hacer (por ahora)](#7-lo-que-no-se-va-a-hacer-por-ahora)
8. [Criterios de aceptación transversales](#8-criterios-de-aceptación-transversales)

---

## 1. Cómo leer esta matriz

### Estados

| Estado | Significado |
|---|---|
| ✅ **Implementada** | Existe código funcional en el repositorio (con su fichero indicado). |
| 🟡 **En construcción** | Asignada a un agente/equipo; puede no estar todavía en la rama. |
| 💡 **Propuesta** | Diseñada en este documento; no hay código. |
| ⛔ **Descartada** | Evaluada y descartada para las fases actuales (ver §7). |

### Prioridad (MoSCoW, referida al alcance de la Semana Santa 2027)

| Letra | Significado |
|---|---|
| **M** — Must | Sin esto el producto no es creíble para la SS2027. |
| **S** — Should | Importante; entra si el calendario lo permite. |
| **C** — Could | Diferencial; se puede posponer a 2028. |
| **W** — Won't (for now) | Explícitamente fuera de alcance esta temporada. |

### Complejidad

| Talla | Esfuerzo orientativo (1 persona) | Ejemplos |
|---|---|---|
| **S** | ≤ 1 semana | Un panel, un ajuste de UI, una capa de mapa |
| **M** | 2–4 semanas | Push, multi-idioma, una integración con API externa |
| **L** | 5–10+ semanas | Backend GPS completo, AR, panel del Consejo con permisos, multi-ciudad |

---

## 2. Inventario: funcionalidades implementadas

Lo que ya funciona en el repositorio a 20/11/2026, con su evidencia en código.

| # | Funcionalidad | Evidencia | Notas |
|---|---|---|---|
| 1 | **Reloj de la Semana Santa con viaje en el tiempo** (día + hora, ±15/30 min, volver a "ahora") | `src/components/shell/ClockBar.tsx`, `src/lib/sim-clock.tsx` | Es la pieza que permite recorrer la semana desde cualquier fecha. Modo `real` / `simulado`. |
| 2 | **Calendario litúrgico calculado** (Pascua, Domingo de Ramos, 9 días, madrugada compartiendo fecha con Viernes Santo) | `src/lib/demo-clock.ts` (`easterDate`, `palmSunday`, `DEMO_DAYS`) | Sin tablas de fechas: se calcula con el algoritmo de Meeus/Jones/Butcher. Test en `__tests__/demo-clock.test.ts`. |
| 3 | **Portada con estado en vivo** ("Ahora en la calle", progreso, próximo hito) | `src/app/page.tsx`, `src/components/home/NowPanel.tsx` | Muestra hasta 3 cofradías en la calle o, si no hay ninguna, la cuenta atrás al próximo hito. |
| 4 | **Cuenta atrás al próximo Domingo de Ramos** | `src/components/home/Countdown.tsx` | Calculada en cliente para no romper la hidratación. |
| 5 | **Meteorología de Jerez** (actual, próximas horas y 3 días) | `src/lib/weather.ts`, `src/app/api/weather/route.ts`, `WeatherCard.tsx` | Open-Meteo, sin clave, `revalidate: 900`, fallback si falla. |
| 6 | **Listado de hermandades por día** con cifras de la semana | `src/app/cofradias/page.tsx`, `src/lib/data/cofradias.ts` | 46 cofradías, resumen de nazarenos/hermanos por día. |
| 7 | **Ficha de hermandad** (titulares, pasos, horarios, recorrido, historia, curiosidades, puntos recomendados) | `src/app/cofradias/[slug]/page.tsx`, `src/components/cofradias/` | Incluye timeline y estado en vivo. |
| 8 | **Simulación de posiciones** (cabeza, cola, progreso, hito actual/siguiente, nazarenos y pasos) | `src/lib/simulator.ts` | Interpolación entre hitos; `getNazarenoPositions` limita a 240 para no reventar el render. |
| 9 | **Estados de cofradía** (`antes` / `en-la-calle` / `en-carrera` / `volviendo` / `recogida`) con textos y tonos | `src/lib/status.ts`, `src/components/cofradias/StatusChip.tsx` | Incluye "Sale en 45 min", "Recogida en 20 min". |
| 10 | **Línea temporal del día** (salidas, carrera, recogidas ordenadas) | `src/lib/data/timeline.ts`, `src/components/cofradias/CofradiaTimeline.tsx` | Próximo hito y resumen momentáneo. |
| 11 | **Cortes de calle** fijos (carrera oficial toda la jornada con huecos en pasos de peatones) y dinámicos (tramo real que ocupa cada cortejo, margen editable desde el panel, 10 min por defecto) | `src/lib/data/streets.ts` (`getCortesActivos`), `src/lib/config/cortes.ts`, `src/lib/db/ajustes.ts`, `src/lib/routing/closures.ts` | La carrera oficial se construye con el trazado KML real; los dinámicos se calculan sobre los hitos del recorrido. El margen se guarda en PGlite y se edita en `/admin/ajustes`. |
| 12 | **Planificador de rutas sin cortes** con Dijkstra ponderado | `src/lib/routing.ts` | Evita aristas cortadas; reintenta cruzando cortes con aviso si no hay alternativa. |
| 13 | **Modo silla de ruedas** (excluye tramos con escalones) | `src/lib/routing.ts`, `GraphEdge.escalones` | 6 aristas marcadas como no accesibles. |
| 14 | **Mi plan**: guardar cofradías favoritas en el dispositivo | `src/lib/plan-store.ts`, `src/components/plan/PlanToggle.tsx` | `localStorage` + `useSyncExternalStore`; sin cuenta. |
| 15 | **PWA instalable + offline avanzado** | `src/app/manifest.ts`, `public/sw.js`, `src/components/shell/{PwaRegister,PwaUpdateNotice,OfflineNotice}.tsx`, `src/lib/pwa-update.ts`, `src/components/plan/PlanView.tsx` | Precarga del shell; cachea geometría de `/api/mapa`, configuración y última meteo solo si la respuesta es correcta. Cada build registra `/sw.js?v=<id>` para forzar la actualización, comprueba cambios al volver la conexión/recuperar la pestaña y avisa antes de recargar: el worker nuevo no toma el control a mitad de sesión. En «Mi plan», **Guardar offline** descarga las fichas de las favoritas. `/api/positions` y avisos nunca se cachean. |
| 16 | **SEO técnico**: metadata, Open Graph, `robots.txt`, `sitemap.xml` con fichas, página 404 temática | `src/app/layout.tsx`, `robots.ts`, `sitemap.ts`, `not-found.tsx` | Pendiente unificar dominio (§8 de [ARQUITECTURA.md](./ARQUITECTURA.md)). |
| 17 | **API pública simulada** de posiciones, cortes, hermandades y clima | `src/app/api/{positions,closures,cofradias,weather}/route.ts` | CORS abierto en lectura; base del contrato `/v1`. |
| 18 | **Diseño responsive "noche cofrade"** con navegación simplificada | `src/app/globals.css`, `src/components/shell/{TopNav,BottomNav,MoreMenu,nav-mas,Footer}.tsx` | Cuatro destinos principales (Inicio, En vivo, Hermandades, Mi plan) y un menú «Herramientas» agrupado en escritorio y móvil; pie reducido a enlaces secundarios. Foco visible, `prefers-reduced-motion` y contraste cuidado. |
| 19 | **Tests unitarios** de calendario, simulador y rutas | `src/lib/__tests__/{demo-clock,simulator,routing}.test.ts` | Vitest, entorno Node, `pool: "threads"`. |
| 20 | **Aviso de datos de demostración** en todas las vistas con horarios | `DemoNotice` en `src/components/ui/index.tsx` | Regla del proyecto: obligatorio mientras la temporada no sea oficial. |
| 21 | **Mapa 2D en vivo** con MapLibre: posiciones, cortes, puntos recomendados, leyenda, capas, *time scrubber* y ficha rápida | `src/app/mapa/page.tsx`, `src/app/api/mapa/route.ts`, `src/components/map/{LiveMap,MapLegend,LiveFeed,ClosureList,TimeScrubber,CofradiaQuickCard}.tsx`, `src/lib/cortes.ts` | Panel lateral en escritorio y hoja inferior en móvil; sigue el reloj de la app. La geometría se carga por día desde `/api/mapa` y los cortes se calculan en cliente sin el dataset completo. |
| 22 | **Guía práctica** (cómo llegar, dónde colocarte, vocabulario, tiempo, accesibilidad, preguntas frecuentes, activación de la 3D) | `src/app/guia/page.tsx` | Contenido editorial + datos de puntos y clima. |
| 23 | **Página "Mi plan"** con la agenda de las cofradías guardadas | `src/app/plan/page.tsx`, `src/components/plan/PlanView.tsx` | Usa `plan-store.ts` (localStorage). Ordena por días y salidas, muestra el próximo hito de cada cofradía y propone un itinerario con los tramos a pie (distancia, minutos y margen) y enlace a la ruta real. |
| 24 | **Snapshot del día** como capa de datos única para mapa y rutas | `src/lib/live/snapshot.ts` (`getDiaSnapshot`) | Punto preparado para sustituir el simulador por GPS real. |
| 25 | **Planificador de rutas interactivo**: origen/destino (punto del catálogo o coordenada del mapa), modo peatonal/silla, mapa con la ruta y resultado con calles, minutos y avisos | `src/app/rutas/page.tsx`, `src/components/routes/{PointSelect,RouteMap,RouteResult}.tsx`, `src/lib/live/endpoints.ts` | La hora de salida es la del reloj de la app (real o simulado). |
| 26 | **Mapa y vista 3D unificados** en `/mapa`: estilo propio «Noche cofrade» sobre teselas de OpenFreeMap, edificios reales de OSM extruidos a su altura, cortejos/cortes/puntos y reloj en el mismo sitio. `/3d` redirige a `/mapa?vista=3d` | `src/app/mapa/page.tsx`, `src/components/map/estilo-noche.ts`, `src/components/map/LiveMap.tsx`, `src/app/3d/page.tsx` | Sin claves ni geometría inventada; antes el modo 3D generaba cajas falsas junto al recorrido. El visor Cesium queda como legado documentado. |
| 27 | **Panel de administración MVP** con PGlite + Drizzle: login de un administrador, edición de horario, controles, cortejo, itinerario y trazado, ajustes de cortes, auditoría y publicación versionada | `src/app/admin/`, `src/components/admin/`, `src/lib/db/`, `src/lib/auth/` | PGlite necesita volumen persistente en producción (incluido en Docker). Importa JSON completo o CSV parcial por `slug`. Publica `latest.json` versionado y la app lo lee en cada petición, sin rebuild; en desarrollo también actualiza `cofradias.ts` como semilla. El margen de cortes se edita en `/admin/ajustes`. |
| 28 | **Trazados KML del Diario de Jerez** integrados con los controles oficiales y respaldo Valhalla para tramos incompletos | `scripts/ddj-kml.mjs`, `scripts/datos/kml-merge.mjs`, `public/kml/` | 46/46 cofradías con KML; los tiempos se anclan a los hitos del diario y el templo se alinea con el inicio real. |
| 29 | **Rutas peatonales reales con ORS o Valhalla** (`foot-walking`/`wheelchair`), polígonos de exclusión para carrera y corredores de cortejo, y fallback al grafo local | `src/app/api/rutas/route.ts`, `src/lib/routing/` | Con `ORS_API_KEY` usa ORS; sin clave usa Valhalla sobre el callejero de OSM. El grafo simplificado solo aparece si ambos fallan. |
| 30 | **Riesgo de lluvia por cofradía, avisos in-app y Web Push real** para favoritas | `src/lib/weather-risk.ts`, `src/lib/notifications/`, `src/lib/push/`, `src/app/api/push/prueba/`, `src/components/notifications/` | VAPID + tabla `suscripciones` + planificador cada minuto o cron externo; `envios` evita duplicados. Antelación (15 min–2 h) y franja de no molestar configurables. **Enviar prueba** valida el cifrado y la entrega. La UI distingue simulación y avisa de que no sustituye a los avisos oficiales. |
| 31 | **«Llegar a tiempo»** (P23): hora de paso de la cabeza y del último paso por el destino, y recomendación de cuándo salir combinando la ruta a pie | `src/lib/live/tiempo-paso.ts`, `src/components/routes/LlegarATiempo.tsx` | Cruza el trazado de cada cofradía del día con el destino (radio de 55 m) e interpola el minuto de paso. La UI lo etiqueta como estimación y remite a los avisos oficiales. |
| 32 | **Exportación a calendario (.ics)** por cofradía, día, «Mi plan» o semana completa | `src/lib/calendar.ts`, `src/app/api/calendario/route.ts` | Evento con salida y recogida, hora de pared de Jerez (`Europe/Madrid` + VTIMEZONE), aviso 45 min antes, descripción con todos los hitos y enlace a la ficha. Vista previa probada en Google Calendar y Apple Calendar (formato RFC 5545 con plegado a 75 octetos). |
| 33 | **Tests E2E del panel, mapa, portada, offline, teclado, kiosco, publicación, versiones, CSV, API, rutas temáticas, pasaporte, familia, avisos, proximidad, accesibilidad, calendario, QR, visitantes, llegar, programa, analítica, auditoría, itinerario a pie, enlaces del plan, radar de calle, tokens de API, ajustes de lectura, lectura fácil, búsqueda global, visor 3D, AR y flujos** con Playwright | `e2e/panel.spec.ts`, `e2e/flujos.spec.ts`, `e2e/api.spec.ts`, `e2e/tematicas.spec.ts`, `e2e/pasaporte.spec.ts`, `e2e/familia.spec.ts`, `e2e/reportes.spec.ts`, `e2e/cerca.spec.ts`, `e2e/accesible.spec.ts`, `e2e/calendario.spec.ts`, `e2e/qr.spec.ts`, `e2e/visitantes.spec.ts`, `e2e/llegar.spec.ts`, `e2e/programa.spec.ts`, `e2e/analitica.spec.ts`, `e2e/publicaciones.spec.ts`, `e2e/itinerario.spec.ts`, `e2e/auditoria.spec.ts`, `e2e/enlace-plan.spec.ts`, `e2e/cerca-radar.spec.ts`, `e2e/tokens.spec.ts`, `e2e/lectura.spec.ts`, `e2e/facil.spec.ts`, `e2e/buscar.spec.ts`, `e2e/tres-d.spec.ts`, `e2e/tres-d-enlace.spec.ts`, `e2e/ar.spec.ts`, `playwright.config.ts`, `.github/workflows/ci.yml` | 45 pruebas funcionales en CI: panel, mapa, portada, offline, teclado, kiosco, publicación, historial de versiones con restauración, auditoría con filtros, CSV, API/OpenAPI, tokens con revocación, rutas temáticas, pasaporte, guía familiar, avisos ciudadanos, proximidad, accesibilidad PMR, calendario suscribible, QR, guías EN/FR, cómo llegar, programa imprimible, analítica anónima, tramos a pie, enlaces compartidos de Mi plan, radar de calle, ajustes de lectura, lectura fácil y búsqueda global, visor 3D y AR. |
| 34 | **Validación zod del dataset y del guardado del panel** | `src/lib/data/schema.ts`, `src/lib/__tests__/schema-datos.test.ts`, `src/app/admin/actions.ts` | 46/46 fichas válidas; el panel rechaza horas, coordenadas o recorridos inválidos con un mensaje legible antes de escribir en PGlite. |
| 35 | **Accesibilidad de navegación** | `src/app/layout.tsx`, `src/components/shell/TopNav.tsx`, `e2e/panel.spec.ts` | Enlace «Saltar al contenido», `aria-current` en la navegación principal, `data-scroll-behavior` para Next y prueba E2E de navegación con teclado. |
| 36 | **Modo kiosco para bares y hoteles** (`/kiosco`) | `src/app/kiosco/page.tsx`, `src/components/kiosco/KioscoBoard.tsx` | Pantalla a página completa con cofradías en la calle, próximas salidas, reloj y meteo. Sin navegación, con botón Salir y enlace desde el pie. |
| 37 | **Importación JSON de cofradías desde el panel** | `src/lib/data/import.ts`, `src/app/admin/(protected)/importar/`, `src/app/admin/actions.ts` | Valida el lote completo con zod y guarda en PGlite; si una ficha falla no importa ninguna. Acepta archivo o texto pegado. |
| 38 | **Publicación en vivo sin reconstruir** | `src/lib/data/runtime.ts`, `src/lib/data/paths.ts`, `src/lib/db/publish.ts`, `src/app/api/admin/publicar/route.ts`, `src/app/api/estado/route.ts` | La app lee `latest.json` en cada petición; publicar desde el panel aplica los cambios al instante. API protegida por sesión o `x-carrera-secret` y endpoint público de estado. |
| 39 | **Auditoría automática WCAG 2.2 AA** con axe-core en Playwright | `e2e/accesibilidad.spec.ts`, `@axe-core/playwright` | 21 páginas auditadas en CI (portada, listado, ficha, mapa, avisos, rutas, llegar, rutas temáticas, 3D, plan, pasaporte, guía, familia, accesible, lectura fácil, QR, programa, inglés, francés, API y kiosco). Se corrigieron nombres accesibles, barras de progreso, listas de definición, encabezado de la vista 3D, scroll de código y contrastes bajos. |
| 40 | **Modo ahorro de batería** | `src/lib/save-mode.tsx`, `src/lib/sim-clock.tsx`, `src/components/shell/ClockBar.tsx`, `src/app/globals.css` | Automático por debajo del 20 % (si el navegador expone la batería) o manual desde el reloj. Espacia el reloj a 15 s, lo pausa con la pestaña oculta, desactiva animaciones y quita el fondo decorativo. La preferencia se guarda en el dispositivo. |
| 41 | **Despliegue Docker de producción** | `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.production.example`, `docs/DESPLIEGUE.md` | Imagen multi-etapa Node 22, usuario sin privilegios, volumen `/data` para PGlite y publicaciones, healthcheck contra `/api/estado`, secretos por entorno y guía de backups/TLS/actualización. |
| 42 | **Importación y exportación CSV de cofradías** | `src/lib/data/csv.ts`, `src/app/admin/actions.ts`, `src/app/api/admin/exportar/route.ts`, `src/app/admin/(protected)/importar/page.tsx` | CSV parcial por `slug` para censos, nombres y tiempo de paso; conserva recorrido y controles. Parser con `;`/`,`, comillas y BOM, validación zod de la ficha fusionada y todo o nada. Exportación descargable para editar en Excel. |
| 43 | **API pública documentada** | `src/app/api/page.tsx`, `src/app/api/openapi/route.ts`, `src/lib/api/catalog.ts`, `src/lib/api/openapi.ts`, `src/proxy.ts` | Página `/api` con ejemplos y parámetros, OpenAPI 3.1 en `/api/openapi` y CORS abierto para la API pública (sin administración ni push). Tests de catálogo, referencias y preflight. |
| 44 | **Rutas temáticas a pie** (`/rutas/tematicas`) | `src/lib/data/rutas-tematicas.ts`, `src/app/rutas/tematicas/page.tsx`, `src/app/rutas/page.tsx` | Cinco rutas editoriales (carrera oficial, barrios, tapeo, fotografía y madrugada) con paradas, consejos, enlace al mapa y tramos precargados en el planificador (`?from=&to=&modo=`). Tests de integridad de paradas y E2E. |
| 45 | **Pasaporte cofrade** (`/pasaporte`) | `src/lib/passport.ts`, `src/lib/passport/image.ts`, `src/components/passport/`, `src/app/pasaporte/page.tsx`, `src/components/cofradias/CofradiaActions.tsx` | Sellos por hermandad guardados en el dispositivo, progreso por día, pasos vistos, siete logros, compartir, borrar y **tarjeta PNG** generada con Canvas (Web Share o descarga). Se puede sellar desde la lista o desde la ficha; sincronización entre pestañas. Tests unitarios y E2E. |
| 46 | **Guía familiar y juego del cortejo** (`/familia`) | `src/lib/familia.ts`, `src/components/familia/QuizCortejo.tsx`, `src/app/familia/page.tsx` | Quién es quién en un cortejo, juego accesible de verdadero o falso con explicaciones, puntos tranquilos del catálogo y consejos prácticos para ir con niños. Tests del contenido y E2E del juego. |
| 47 | **Avisos ciudadanos con moderación** (`/reportes`) | `src/app/reportes/page.tsx`, `src/components/reportes/ReportForm.tsx`, `src/app/api/reportes/route.ts`, `src/lib/db/reportes.ts`, `src/app/admin/(protected)/reportes/page.tsx` | Formulario anónimo con punto del mapa o geolocalización, límite por IP, cola de moderación en el panel, publicación durante 6 horas y retirada. CORS y OpenAPI incluidos. Tests de validación, rate limit y E2E completo. |
| 48 | **Aviso de proximidad «Cerca de mí»** | `src/lib/proximity.ts`, `src/components/plan/CercaDeMi.tsx`, `src/components/plan/PlanView.tsx` | Vibración y aviso visual cuando una cofradía del plan pasa a menos de 150 m. Geolocalización local, sondeo de `/api/positions`, espera de 15 min por cofradía y pausa con la pestaña oculta. Tests puros y E2E con geolocalización simulada. |
| 49 | **Semana Santa accesible** (`/accesible`) | `src/lib/data/accesibilidad.ts`, `src/app/accesible/page.tsx` | Zonas reservadas PMR, 71 plazas de aparcamiento adaptado, aseos con cabina PMR y 7 pasos de peatones para cruzar la carrera oficial, con enlaces al mapa y al planificador en silla de ruedas. Datos municipales 2026 con aviso de verificación. |
| 50 | **Calendario suscribible de Mi plan** | `src/lib/calendar-subscription.ts`, `src/components/plan/CalendarSubscribe.tsx`, `src/app/api/calendario/route.ts`, `src/lib/calendar.ts` | URL `https` y `webcal` para añadir el plan a Google/Apple Calendar. El `.ics` se sirve inline con `REFRESH-INTERVAL` de 6 horas y UIDs estables; la descarga manual sigue funcionando. |
| 51 | **Carteles y códigos QR** (`/qr`) | `src/lib/qr.ts`, `src/app/api/qr/route.ts`, `src/components/qr/QrStudio.tsx`, `src/app/qr/page.tsx` | QR SVG para mapa, ficha, punto, Mi plan o pasaporte; temas claro/oscuro, descarga y copia de URL. Solo rutas internas, con tests de validación y E2E. Enlace desde cada ficha. |
| 52 | **Guías para visitantes EN/FR** (`/en`, `/fr`) | `src/lib/i18n/guia-visitante.ts`, `src/components/i18n/VisitorGuidePage.tsx`, `src/app/en/page.tsx`, `src/app/fr/page.tsx` | Guía breve en inglés y francés: carrera oficial, saetas, madrugada, etiqueta, moverse, meteo y accesibilidad, con enlaces a las herramientas en español. Metadatos `hreflang` y selector de idioma. |
| 53 | **Cómo llegar y aparcar** (`/llegar`) | `src/lib/data/llegar.ts`, `src/app/llegar/page.tsx` | Tiempos a pie estimados desde Alameda y Casinos al Arenal y la Catedral, rutas precargadas en el planificador, taxi del Arenal, tren, plazas PMR y consejos de llegada. Sin ocupación en tiempo real. |
| 54 | **Programa de mano imprimible** (`/programa`) | `src/app/programa/page.tsx`, `src/components/programa/PrintButton.tsx`, `src/app/globals.css` | Programa blanco por días con salida, carrera, recogida y pasos; QR al mapa en vivo, botón de impresión y CSS `@media print` que oculta la shell y separa días en páginas. |
| 55 | **Analítica anónima de avisos** (`/admin/analitica`) | `src/lib/reportes-analitica.ts`, `src/app/admin/(protected)/analitica/page.tsx` | Recuentos por tipo, estado, punto, hora y día de los avisos de los últimos 7 días. Sin nombres, IP ni datos personales; tasa de aprobación y barras simples. |
| 56 | **Lighthouse en CI** | `lighthouserc.json`, `.github/workflows/ci.yml`, `package.json` | Audita portada, mapa, rutas, programa y guía EN con umbrales de accesibilidad, SEO, buenas prácticas y rendimiento. Informe en `.lighthouseci` si falla. |
| 57 | **Historial y restauración de publicaciones** (`/admin/publicaciones`) | `src/lib/db/publicaciones.ts`, `src/lib/db/publish.ts`, `src/lib/temporada-diff.ts`, `src/app/admin/(protected)/publicaciones/` | Lista cada versión con fecha, autor, nota y nº de hermandades; compara dos versiones campo a campo (añadidas, eliminadas, modificadas) y restaura una anterior creando una **versión nueva** con auditoría, sin borrar el historial, y devuelve el borrador del panel al contenido restaurado. |
| 58 | **Tramos a pie de Mi plan** (`/plan`) | `src/lib/plan-itinerario.ts`, `src/lib/data/resumen.ts`, `src/components/plan/PlanView.tsx` | Ordena las salidas del día (incluida la madrugada), estima distancia por calle, minutos de paseo y margen entre templos, avisa de los tramos que no llegan y enlaza a la ruta real con cortes. |
| 59 | **Registro de auditoría visible** (`/admin/auditoria`) | `src/lib/db/auditoria.ts`, `src/lib/auditoria.ts`, `src/app/admin/(protected)/auditoria/` | Lista paginada con filtros por acción y entidad, resumen legible de cada cambio, autor, fecha y detalle JSON. Solo lectura: no se puede borrar desde la interfaz. |
| 60 | **Enlaces para compartir Mi plan** (`/plan?cofradias=…`) | `src/lib/plan-link.ts`, `src/components/plan/PlanView.tsx` | Codifica las hermandades del plan en la URL, filtra slugs desconocidos y pide confirmación antes de añadirlas. Botón «Copiar enlace», integración con Web Share y limpieza del parámetro tras aceptar o descartar. |
| 61 | **Radar de calle** (`/cerca`) | `src/lib/cerca.ts`, `src/components/cerca/CercaView.tsx`, `src/app/cerca/page.tsx` | Ordena las cofradías en la calle por distancia y rumbo desde la ubicación del dispositivo (o la Plaza del Arenal), con radio configurable, siguiente hito, enlaces a ficha y mapa y actualización cada 30 s. La ubicación no sale del navegador. |
| 62 | **Tokens de API para medios y hostelería** (`/admin/tokens`) | `src/lib/api/token-format.ts`, `src/lib/api/acceso.ts`, `src/lib/db/tokens.ts`, `src/app/admin/(protected)/tokens/` | Tokens de solo lectura con hash SHA-256, prefijo visible, límite por minuto, contador de usos y revocación inmediata auditada. La API sigue abierta sin token con 120 peticiones/min por IP y endpoint. |
| 63 | **Ajustes de lectura** (texto grande y alto contraste) | `src/lib/display-prefs.ts`, `src/components/shell/AjustesLectura.tsx`, `src/app/globals.css`, `src/app/layout.tsx` | Escala la raíz al 118,75 % y aplica un tema de alto contraste con fondos sólidos y textos secundarios más brillantes. Se guarda en el dispositivo y se aplica antes del primer pintado; accesible desde `/accesible` y el panel del reloj. |
| 64 | **Guía en lectura fácil** (`/facil`) | `src/app/facil/page.tsx`, `src/components/accesibilidad/EscucharPagina.tsx` | Explicación con frases cortas: qué es la Semana Santa, qué se ve, cómo evitar agobios, glosario, qué hacer si te pierdes y accesibilidad. Botón para escuchar la página con la voz del navegador, sin enviar texto a ningún servidor. |
| 65 | **Búsqueda global** (`/buscar` y Ctrl/Cmd+K) | `src/app/buscar/page.tsx`, `src/lib/search.ts`, `src/components/shell/AtajoBusqueda.tsx` | Busca hermandades por nombre, templo, día o paso, y páginas por título y palabras clave. Ignora tildes, exige todas las palabras y ordena por coincidencia. Resultados accesibles y página no indexada. |
| 66 | **Fase 3: pipeline glTF y cámara de vuelo** (`/3d`) | `public/models/paso-demo.gltf`, `public/models/paso-cristo-demo.gltf`, `scripts/3d/generar-paso-demo.mjs`, `src/lib/three-d/models.ts`, `src/components/three-d/scene-models.ts`, `src/lib/three-d/camera.ts` | El paso se carga como glTF (dos demos CC0: palio y cruz, según el tipo) con variante de bajo detalle y respaldo procedural; la cámara añade el modo Vuelo detrás del cortejo. Incluye registro de modelos reales y guía de permisos/licencias. |
| 67 | **Prototipo de AR WebXR** (`/3d/ar`) | `src/app/3d/ar/page.tsx`, `src/components/ar/ArExperience.tsx`, `src/components/ar/PasoPreview.tsx`, `src/lib/ar/webxr.ts`, `src/lib/ar/support.ts` | Detecta `immersive-ar`, lanza una sesión WebXR con hit-test y coloca el paso glTF a tamaño real; acepta `?cofradia=slug&paso=N` para elegir paso y modelo, muestra nombre y créditos y conserva el enlace al visor 3D de esa hermandad, e incluye previsualización 3D con three.js, instrucciones, QR y alternativa completa sin AR. |
| 68 | **Calidad adaptativa del 3D** (`/3d`) | `src/lib/three-d/calidad.ts`, `src/lib/three-d/preferencias.ts`, `src/components/three-d/CesiumScene.tsx`, `src/components/three-d/SceneOverlay.tsx` | Mide FPS, ofrece perfiles auto/alta/baja y baja la resolución al 70 % si se mantienen menos de 24 fps; recupera calidad cuando el rendimiento vuelve. Ajusta el tope de nazarenos, recuerda la preferencia y arranca en baja con ahorro de batería. |
| 69 | **Cámara de espectador** (`/3d`) | `src/lib/three-d/camera.ts`, `src/components/three-d/CesiumScene.tsx` | El modo «Guiado» coloca la cámara en la calle, 11 m por detrás y 3 m a un lado del cortejo, a la altura de los ojos, y lo mira pasar: la vista de quien está en la acera. Es estable en los giros del itinerario, a diferencia de una cámara situada por delante sobre el trazado. |
| 70 | **Validación de glTF y resumen textual 3D** | `src/lib/three-d/validacion.ts`, `src/components/three-d/SceneOverlay.tsx` | Valida versión 2.0, mallas, buffers embebidos, ausencia de URLs externas, tamaño ≤ 8 MB y copyright/materiales con avisos. Añade un resumen textual de la escena para lectores de pantalla y muestra la autoría/licencia de los modelos cargados. |
| 71 | **Luces de cirio y caserío continuo** (`/3d`) | `src/components/three-d/scene-luces.ts`, `src/lib/three-d/plan.ts`, `src/components/three-d/scene-primitives.ts` | A más de 240 m los nazarenos se dibujan como puntos de luz mutables (sin reconstruir primitivas) y al acercarse aparece la geometría. Las fachadas se generan como manzanas continuas alineadas a la calle, con huecos para bocacalles y sin invadir el corredor del recorrido. Los nazarenos y pasos van sin sombreado para no quedar en negro con la luz nocturna. |
| 72 | **Hitos 3D y carrera oficial** (`/3d`) | `src/components/three-d/CesiumScene.tsx`, `src/lib/data/carrera-oficial.ts` | La escena rotula el templo de salida y la Catedral y dibuja el corredor de la carrera oficial, para que el visor diga dónde está cada cosa. |
| 73 | **Momento compartible del mapa** (`/mapa`) | `src/app/mapa/page.tsx` | Comparte por enlace (o copia al portapapeles) el día y la hora simulados — `/mapa?dia=sabado-santo&hora=21:10` — y, si hay una hermandad seleccionada, su ficha. Al abrirlo se aplica una sola vez y respeta la hora recibida. |
| 74 | **Mi ubicación en el mapa** (`/mapa`) | `src/app/mapa/page.tsx`, `src/components/map/LiveMap.tsx`, `src/lib/proximity.ts` | Botón de geolocalización que centra el mapa, marca la posición con un halo y anuncia la cofradía en la calle más cercana y su distancia. La ubicación se queda en el dispositivo. |
| 75 | **Carrera oficial y lectura del mapa** (`/mapa`) | `src/components/map/LiveMap.tsx`, `src/components/map/MapLegend.tsx`, `src/components/map/BaseMap.tsx` | La carrera oficial es una capa propia (dorada, discontinua) separada de los cortes rojos; hay zonas de toque anchas para seleccionar recorridos y cortes, escala métrica, instrucciones de teclado y aviso claro si el navegador no puede dibujar el mapa. |
| 76 | **Pantalla encendida** (reloj) | `src/lib/wake-lock.ts`, `src/components/shell/ClockBar.tsx` | Interruptor de Screen Wake Lock para que el móvil no se apague mientras esperas el paso; se reactiva al volver a la pestaña y avisa si el navegador lo deniega. |
| 77 | **Endurecimiento de API y PWA** | `src/lib/rate-limit.ts`, `src/lib/push/endpoint.ts`, `src/app/api/notificaciones/route.ts`, `src/app/api/push/*`, `public/sw.js`, `Dockerfile` | Límite por IP con proxy de confianza (`TRUST_PROXY_HOPS`) y barrido de cubos; lista blanca de endpoints push (anti-SSRF) y validación de claves; tope de cuerpo y deduplicación en avisos; cerrojo del planificador push y `TTL`; `TZ=Europe/Madrid` en la imagen; una sola versión de caché compartida entre app y service worker y `/admin` fuera de caché. |
| 78 | **Ciudad 3D real gratis** (`/3d`) | `src/components/three-d/CesiumScene.tsx`, `src/components/three-d/ThreeDExperience.tsx`, `src/components/three-d/SceneOverlay.tsx` | Cadena de carga con Cesium ion (`NEXT_PUBLIC_CESIUM_ION_TOKEN`, plan Community sin tarjeta): Google Photorealistic 3D Tiles (1.000 root tiles/mes) → OSM Buildings → escena estilizada. Indicadores «Google 3D · ion», «OSM Buildings» y avisos de cuota/token. Guía: `docs/GOOGLE-3D-TILES.md`. |
| 79 | **Ciudad 3D del mapa sin clave** (`/mapa`) | `src/components/map/LiveMap.tsx`, `src/components/map/MapLegend.tsx` | Interruptor «Ciudad en 3D» que extruye las huellas `building` de las teselas vectoriales del estilo (Carto/OpenFreeMap) con cámara a 50°: la versión 2,5D tipo OSM Buildings, sin cuenta ni clave. Avisa si el estilo activo no trae edificios. |
| 80 | **«¿Qué pasa en mi calle?»** (`/calle`) | `src/lib/calle.ts`, `src/app/calle/page.tsx`, `src/components/calle/StreetBoard.tsx` | Buscador de calles del itinerario (con normalización de abreviaturas y tildes) que muestra, para el reloj efectivo, las cofradías que pasan o van a pasar, con hora de cabeza y cola, estado, salto al siguiente paso y enlaces a ficha y mapa. |
| 81 | **Ficha de bolsillo imprimible** (`/cofradias/[slug]/imprimir`) | `src/app/cofradias/[slug]/imprimir/page.tsx`, `src/components/cofradias/FichaBolsillo.tsx` | Una hoja A4 con emblema, horario (cruz, último paso, recogida, recogida), itinerario resumido con la carrera destacada, puntos recomendados, QR al mapa en vivo y QR/aviso de demostración. Texto en `pt` y sin shell en impresión. |
| 82 | **Punto de encuentro familiar** (`/familia`) | `src/lib/meeting-point.ts`, `src/components/familia/PuntoEncuentro.tsx` | Punto, hora y etiqueta codificados en un enlace base64url (`/familia?punto=…`) con validación, copiar/compartir y tarjeta del acuerdo recibido que enlaza al mapa. |
| 83 | **Auto-sello del pasaporte por cercanía** (`/pasaporte`) | `src/lib/passport.ts`, `src/components/passport/PassportBoard.tsx` | Detecta cofradías en la calle a menos de 120 m (pide los recorridos del día a `/api/mapa`, la ubicación no sale del dispositivo) y ofrece sellarlas con confirmación. |
| 84 | **Operación y contratos de API** | `src/app/api/salud/route.ts`, `src/lib/salud.ts`, `src/lib/api/contracts.ts`, `src/app/api/mapa/route.ts`, `src/lib/db/publish.ts`, `src/lib/db/tokens.ts` | `/api/salud` (200/503 con PGlite, esquema, snapshot y push), ETag y `stale-while-revalidate` en `/api/mapa`, índice único y transacción al publicar versiones, contador de usos de token con volcado diferido y esquemas zod por respuesta usados por los handlers y por OpenAPI. |
| 85 | **Tipografía escalable** (toda la app) | `src/**/*.tsx`, `src/app/globals.css` | Los tamaños de texto pequeños pasan de `px` a `rem` (423 usos en 76 ficheros), de modo que «Texto más grande» y el zoom del navegador escalan también las etiquetas de 9–12 px. |

---

## 3. Qué queda pendiente de integración

A 24/11/2026 **todas las rutas de la navegación están integradas** (`/`, `/mapa`, `/cerca`, `/reportes`, `/cofradias`, `/cofradias/[slug]`, `/rutas`, `/llegar`, `/rutas/tematicas`, `/3d`, `/guia`, `/familia`, `/accesible`, `/qr`, `/programa`, `/plan`, `/pasaporte`, `/kiosco`, `/api`, `/en`, `/fr`) y `npm run typecheck` + `npm test` (337 tests) + `npm run test:e2e` (94 pruebas Playwright: 71 funcionales y 23 de accesibilidad) + `npm run datos:validate` pasan. Se ha corregido la carrera oficial al eje real **Plaza Aladro → Asunción → Catedral**, se distinguen la cruz de guía y el último paso y se ha hecho reproducible el generador en `scripts/datos/`. Lo que queda por hacer no es UI, sino producto: **datos oficiales, GPS real, multiusuario y despliegue con ORS/Push**, que corresponden a las fases 1–4 del [ROADMAP.md](./ROADMAP.md) y a las propuestas de §5. El panel de administración con publicación en vivo, las rutas ORS con fallback local, la meteo por cofradía y los avisos in-app + Web Push ya tienen un MVP funcional.

El contrato de desarrollo en paralelo que se usó para construir la app está en `docs/CONTRATO-DESARROLLO.md`.

---

## 4. Resumen de propuestas

Prioridad referida a la temporada 2027; las propuestas marcadas con fase posterior se posponen deliberadamente. Las 24 propuestas están desarrolladas en §5.

| ID | Propuesta | Valor principal | MoSCoW | Talla | Fase |
|---|---|---|---|---|---|
| P01 | **Avisos push por cofradía favorita** (salida, carrera, recogida, retrasos) | No perderse a "tu" cofradía | **M** | M | 2 |
| P02 | **Pasaporte cofrade** con sellos y logros | Enganche y memoria de la semana | **S** | M | 4 |
| P03 | **Reportes ciudadanos de incidencias** con moderación | Información en tiempo real desde la calle | **S** | L | 4 |
| P04 | **Capa de aforo y aglomeración** | Evitar atascos, elegir dónde colocarse | **S** | L | 3 |
| P05 | **Rutas temáticas** (barrios, saetas, gastronomía, fotografía) | Descubrimiento para locales y visitantes | **S** | M | 3 |
| P06 | **Realidad aumentada del paso** | Diferenciación, prensa, "wow" | **C** | L | 4 |
| P07 | **Accesibilidad: modo silla de ruedas, plazas reservadas y avisos auditivos** | Inclusión real; obligación ética y legal | **M** | M | 1 |
| P08 | **Multi-idioma ES/EN/FR** | Visitantes internacionales | **S** | M | 3 |
| P09 | **Panel del Consejo y de hermandades** para publicar datos | Escalabilidad operativa sin depender del equipo técnico | **M** | L | 1 |
| P10 | **API pública para medios y hostelería** (con tokens) | Ecosistema, prensa, integraciones | **S** | M | 2 |
| P11 | **Integración con transporte y aparcamientos** | Llegar y aparcar sin drama | **S** | M | 2 |
| P12 | **Modo ahorro de batería y offline avanzado** | La batería es el recurso escaso en la calle | **M** | M | 1 |
| P13 | **Agenda de bandas y retransmisión de audio** | El sonido es la mitad de la Semana Santa | **C** | M | 3 |
| P14 | **Sección infantil / familiar** | Familias con niños: el público más agradecido | **S** | S | 2 |
| P15 | **Accesibilidad auditiva** (avisos visuales, subtítulos de saetas) | Inclusión de personas sordas | **S** | M | 3 |
| P16 | **Analítica de afluencia** para el Consejo (anonimizada) | Valor institucional; justifica el proyecto | **C** | L | 4 |
| P17 | **Integración con Google Calendar / ICS** | "Añadir a mi calendario" en un clic | **S** | S | 1 |
| P18 | **Códigos QR en palcos y carteles** | Puente físico→digital, bajo coste | **C** | S | 3 |
| P19 | **Gamificación de rutas** (retos, insignias por calles) | Descubrir la ciudad caminando | **C** | M | 4 |
| P20 | **Comercio local**: sellos en bares y ofertas | Sostenibilidad económica del proyecto | **C** | L | 4 |
| P21 | **Modo "no molestar" durante las saetas** | Respeto a la tradición; detalle que la ciudad valora | **S** | S | 1 |
| P22 | **Avisos de lluvia y riesgo de suspensión** | La lluvia decide la Semana Santa | **M** | S | 1 |
| P23 | **"Llegar a tiempo"**: ETA del cortejo a tu punto y aviso "sal ahora" | Uso real: no correr sin saber | **M** | M | 2 |
| P24 | **Modo kiosco / pantalla para bares y hoteles** | Difusión pasiva en locales | **C** | S | 3 |

> Además de las 24 propuestas, el backlog incluye mejoras menores que no llegan a ficha propia: favoritos en el mapa, compartir una cofradía por WhatsApp con imagen OG dinámica, enlace "cómo llegar" a Google/Apple Maps, historial de años anteriores, y aviso de "tu cofradía se ha recogido".

---

## 5. Fichas de las propuestas

Cada ficha indica **qué es**, **por qué merece la pena**, **qué riesgo tiene** y **cuándo entra**.

### P01 · Avisos push por cofradía favorita

- **Qué:** notificaciones (Web Push) cuando una cofradía guardada en "Mi plan" sale del templo, entra en carrera oficial, sale de la Catedral o se recoge, con margen configurable (p. ej. 30 min antes de la salida). También aviso de retraso si el backend detecta desviación > 15 min.
- **Valor:** es la funcionalidad que convierte la app en algo que se abre **sin pensar**. El usuario no quiere mirar el móvil: quiere que le avisen.
- **Riesgo:** permisos de notificación denegados (hay que diseñar el *onboarding* y no pedir el permiso al cargar); iOS requiere PWA instalada (16.4+); el envío masivo en la noche grande exige colas y control de duplicados. Si se abusa, el usuario desinstala.
- **Esfuerzo:** M. **MoSCoW:** M. **Fase:** 2. **Depende de:** service worker, backend de suscripciones, panel de datos.

### P02 · Pasaporte cofrade con sellos y logros

- **Qué:** cada cofradía vista (geolocalización del usuario o marcado manual) sella el pasaporte; logros por completar días ("Madrugada completa", "12 de 12"), por barrios, por saetas escuchadas. Compartible como imagen.
- **Valor:** memoria emocional y viralidad orgánica; la gente comparte logros. Refuerza la asistencia a cofradías de barrio.
- **Riesgo:** la geolocalización del usuario es dato personal sensible: hay que pedir consentimiento, no almacenar el histórico de ubicación (solo el sello), y permitir marcar a mano para quien no quiera compartir ubicación. Riesgo de "gamificación vacía" si los logros son triviales.
- **Esfuerzo:** M. **MoSCoW:** S. **Fase:** 4. **Depende de:** cuenta opcional o almacenamiento local, diseño de logros.

### P03 · Reportes ciudadanos de incidencias con moderación

- **Qué:** cualquier usuario puede reportar "calle cortada sin señalizar", "paso detenido", "aglomeración peligrosa", "contenedor en el itinerario", "barra libre en la acera". Los reportes se agrupan por proximidad y aparecen en el mapa con confirmaciones ("a mí también me pasa").
- **Valor:** información hiperlocal que ni el Ayuntamiento ni el Consejo pueden tener en tiempo real. Convierte a la ciudadanía en sensores.
- **Riesgo:** **vandalismo y bulos** (el mayor riesgo del proyecto). Necesita moderación (previa o posterior), límites por usuario/IP, reputación, y una política clara de qué se publica. Nunca debe sustituir a los canales de emergencia (112): hay que decirlo en la UI.
- **Esfuerzo:** L. **MoSCoW:** S. **Fase:** 4. **Depende de:** backend, autenticación ligera, panel de moderación.

### P04 · Capa de aforo y aglomeración

- **Qué:** estimación de ocupación por zona (bajo/medio/alto) combinando aforo histórico del punto (`PuntoRecomendado.aforo`), datos agregados de operadores móviles (si se consiguen), cámaras con conteo (con permiso) y reportes ciudadanos. Semáforo verde/ámbar/rojo en el mapa.
- **Valor:** el problema real del usuario no es "dónde está la cofradía" sino "dónde me pongo sin morir de calor y sin perderla". Ayuda también al Ayuntamiento a gestionar flujos.
- **Riesgo:** sin datos reales, una capa de aforo es una opinión disfrazada de dato. Debe etiquetarse como **estimación** y no usarse para seguridad. Los datos de operadores son caros y tienen restricciones de privacidad.
- **Esfuerzo:** L. **MoSCoW:** S. **Fase:** 3. **Depende de:** backend, datos históricos, acuerdos institucionales.

### P05 · Rutas temáticas

- **Qué:** itinerarios curados: "barrios con encanto" (San Miguel, Santiago, San Lucas), "ruta de las saetas" (plazas donde cantan), "ruta gastronómica" (tapas entre cofradías), "ruta fotográfica" (contraluz, rampas, naranjos), "ruta con niños". Cada ruta con paradas, tiempos y consejo de hora.
- **Valor:** convierte la app en guía turística y no solo en panel de estado. Diferenciador frente a programas de mano en PDF.
- **Riesgo:** contenido editorial que hay que mantener y validar (no inventar "la mejor saeta"). Solapamiento con la guía existente.
- **Esfuerzo:** M. **MoSCoW:** S. **Fase:** 3. **Depende de:** puntos recomendados, contenido editorial.

### P06 · Realidad aumentada del paso

- **Qué:** apuntar con la cámara a un punto del recorrido y ver el paso en 3D (glTF) a tamaño real, con información (autor, año, curiosidades). O ver el cortejo virtual pasar por la calle en el momento actual.
- **Valor:** gran impacto mediático y de patrocinio. Útil para quien no puede acudir o para explicar la semana a los niños.
- **Riesgo:** coste de modelado (cada paso es una pieza artística), licencias de imagen, consumo de batería alto, precisión de AR en exterior. **No es prioritario para 2027.**
- **Esfuerzo:** L. **MoSCoW:** C. **Fase:** 4. **Depende de:** glTF de pasos, WebXR.

### P07 · Accesibilidad: silla de ruedas, plazas reservadas y avisos auditivos

- **Qué:** además del modo `silla-ruedas` ya implementado en rutas: capa de **plazas reservadas para personas con movilidad reducida** (con el Ayuntamiento), itinerarios sin escalones verificados, puntos con aseos adaptados, y avisos visuales (no solo sonoros) de salidas y cortes.
- **Valor:** inclusión real. La Semana Santa es multitudinaria y las personas con movilidad reducida lo pasan mal. Es también un argumento institucional potente: ningún programa oficial lo resuelve bien.
- **Riesgo:** los datos de plazas reservadas cambian y hay que actualizarlos; publicar una plaza que ya no existe es peor que no publicarla. Requiere acuerdo con el Ayuntamiento.
- **Esfuerzo:** M. **MoSCoW:** M. **Fase:** 1. **Depende de:** datos municipales, validación de campo.

### P08 · Multi-idioma ES/EN/FR

- **Qué:** interfaz y fichas en español, inglés y francés (los tres idiomas del visitante tipo en Jerez: británico, francés y alemán). Rutas y avisos traducidos; nombres propios de cofradías se mantienen en español.
- **Valor:** el visitante internacional es un público creciente y de mayor gasto. SEO en inglés ("Holy Week Jerez") con mucho menos competencia.
- **Riesgo:** traducir 46 fichas + guía es contenido editorial; una traducción mala resta credibilidad. Hay que elegir qué se traduce (UI y guía sí; historia de hermandades, revisar).
- **Esfuerzo:** M. **MoSCoW:** S. **Fase:** 3. **Depende de:** i18n en Next.js (rutas `/[locale]`), contenido traducido.

### P09 · Panel del Consejo y de hermandades

- **Qué:** backoffice con roles: el Consejo publica temporada, horarios e itinerarios; cada hermandad edita su ficha y marca retrasos en directo; los cambios se propagan a la app y a la API. Auditoría de quién cambió qué y cuándo.
- **Valor:** **sin esto el proyecto no escala**: hoy cualquier cambio requiere un programador. Es la condición para que el Consejo lo adopte como herramienta propia.
- **Riesgo:** es el mayor esfuerzo de ingeniería (autenticación, permisos, auditoría, validación, formación). Adopción: si el Consejo no lo usa, es deuda. Empezar por importación de CSV y edición de horarios, no por un CMS completo.
- **Esfuerzo:** L. **MoSCoW:** M. **Fase:** 1 (versión mínima) / 2 (completo). **Depende de:** backend, base de datos, validación de datos.

### P10 · API pública para medios y hostelería

- **Qué:** API REST documentada con tokens: posiciones, horarios, cortes, histórico. Para que un medio incruste el estado en su web o un bar muestre la cofradía que viene. Límites por token y atribución obligatoria.
- **Valor:** distribución del proyecto sin coste de marketing; prensa local y provincial lo agradece; refuerza la marca como fuente de datos.
- **Riesgo:** abuso y scraping; hay que definir términos de uso, límites y atribución. El contrato ya está diseñado en [API-POSICIONES.md](./API-POSICIONES.md).
- **Esfuerzo:** M. **MoSCoW:** S. **Fase:** 2. **Depende de:** backend `/v1`, documentación (OpenAPI), tokens.

### P11 · Integración con transporte y aparcamientos

- **Qué:** aparcamientos disuasorios con ocupación estimada, paradas de taxi, autobuses urbanos con horario, y "cómo llegar" con la ruta sin cortes. Los puntos `p-parking-*` y `p-taxi-arenal` ya existen en el modelo; falta la capa real.
- **Valor:** el día grande llegar al centro es el mayor dolor de cabeza. Es un servicio práctico inmediato.
- **Riesgo:** datos de ocupación de parkings no siempre públicos; horarios de bus pueden cambiar. Si el dato es estático, envejece.
- **Esfuerzo:** M. **MoSCoW:** S. **Fase:** 2. **Depende de:** datos municipales/operadores, o integración manual.

### P12 · Modo ahorro de batería y offline avanzado

- **Qué:** modo explícito que reduce refresco, desactiva animaciones y mapa en 3D, y guarda la agenda del día y los recorridos para consultar sin red. Detección de batería baja (`navigator.getBattery`) y de `saveData`.
- **Valor:** en la calle, entre las 20:00 y las 04:00, la batería y la cobertura son el límite real. Una app que no funciona sin red es inútil justo cuando más se necesita.
- **Riesgo:** cachear mal puede mostrar horarios viejos; hay que versionar la caché y avisar de la antigüedad del dato. El service worker propio hay que mantenerlo.
- **Esfuerzo:** M. **MoSCoW:** M. **Fase:** 1. **Depende de:** service worker (existe), estrategia de caché por tipo de contenido.

### P13 · Agenda de bandas y retransmisión de audio

- **Qué:** qué banda acompaña a cada paso, dónde toca, y retransmisión de audio en directo (o diferido) de marchas procesionales desde puntos estratégicos. Agenda de conciertos y actos de la semana.
- **Valor:** la música es la mitad de la experiencia. Un visitante no sabe qué banda toca ni cuándo. Es contenido muy compartible.
- **Riesgo:** derechos de autor de las marchas interpretadas (SGAE/AIE) para retransmitir; acuerdos con bandas; ancho de banda. La agenda es contenido a mantener.
- **Esfuerzo:** M. **MoSCoW:** C. **Fase:** 3. **Depende de:** datos de bandas, acuerdos de derechos.

### P14 · Sección infantil / familiar

- **Qué:** explicación de la Semana Santa para niños (quién es quién en un cortejo, qué es un paso, qué significa el capirote), mapa con "busca el paso" y actividades, y consejos para ir con niños (aseos, agua, puntos tranquilos, horarios recomendados).
- **Valor:** las familias con niños son el público más fiel y agradecido; un contenido infantil bien hecho convierte a la app en recurso educativo (colegios).
- **Riesgo:** contenido educativo requiere revisión (nada de frivolizar ni de errores históricos). Fotos de pasos con licencia.
- **Esfuerzo:** S. **MoSCoW:** S. **Fase:** 2. **Depende de:** contenido editorial.

### P15 · Accesibilidad auditiva

- **Qué:** avisos visuales de saetas y marchas ("está sonando una saeta en X"), subtítulos de las retransmisiones, vibración en el móvil cuando pasa una cofradía guardada cerca, y transcripción de pregones.
- **Valor:** la Semana Santa es sonido y silencio; sin avisos visuales, una persona sorda se pierde lo que organiza la multitud (por qué se para la calle, cuándo empieza una saeta).
- **Riesgo:** dependencia de la retransmisión; subtitulado en directo es caro. Se puede empezar por avisos basados en datos estructurados (banda + punto + hora) sin transcripción.
- **Esfuerzo:** M. **MoSCoW:** S. **Fase:** 3. **Depende de:** agenda de bandas, datos de saetas.

### P16 · Analítica de afluencia para el Consejo

- **Qué:** informes anonimizados y agregados de afluencia por calle y hora (a partir de datos propios, reportes o acuerdos), con series históricas comparables. Panel privado para el Consejo y el Ayuntamiento.
- **Valor:** es el argumento para que las instituciones se impliquen: les das información que hoy no tienen. Puede justificar subvención o convenio.
- **Riesgo:** privacidad (nunca datos individuales), calidad de los datos, expectativas infladas. Requiere base de datos y proceso de agregación.
- **Esfuerzo:** L. **MoSCoW:** C. **Fase:** 4. **Depende de:** backend, datos, acuerdo institucional.

### P17 · Integración con Google Calendar / ICS

- **Qué:** botón "Añadir a mi calendario" por cofradía o por día; feed ICS suscribible con los horarios de las cofradías guardadas.
- **Valor:** integrar la app en el flujo real de planificación de la semana (la gente se organiza con el calendario del móvil). Muy barato.
- **Riesgo:** si los horarios cambian, el calendario del usuario se queda obsoleto (mitigar con "actualizado el…" y recordatorio).
- **Esfuerzo:** S. **MoSCoW:** S. **Fase:** 1. **Depende de:** nada (generar ICS en servidor).

### P18 · Códigos QR en palcos y carteles

- **Qué:** QR en palcos, carteles y programas de mano que abre la ficha de la cofradía que está pasando o el mapa en vivo en ese punto. Enlaces profundos con parámetros (`/mapa?cofradia=la-esperanza&punto=p-arenal`).
- **Valor:** puente físico→digital a coste casi cero; permite al Consejo y a los patrocinadores incluir la app en material impreso.
- **Riesgo:** un QR impreso que apunta a una URL que cambia es papel muerto. Hay que garantizar URLs estables y redirecciones.
- **Esfuerzo:** S. **MoSCoW:** C. **Fase:** 3. **Depende de:** mapa y fichas estables, generador de QR.

### P19 · Gamificación de rutas

- **Qué:** retos de caminata ("recorre las 6 plazas de la carrera oficial", "sube a Santiago en la Madrugada"), insignias por calles visitadas y un ranking **opcional y privado** (no competitivo agresivo). Complementa al pasaporte.
- **Valor:** incentiva caminar y descubrir barrios, descongestiona el centro y reparte público.
- **Riesgo:** la Semana Santa es recogimiento; una gamificación frívola puede ofender a la ciudad. Debe ser discreta, opcional y respetuosa (nada de puntos por "ver saetas").
- **Esfuerzo:** M. **MoSCoW:** C. **Fase:** 4. **Depende de:** pasaporte, ubicación consentida.

### P20 · Comercio local: sellos en bares y ofertas

- **Qué:** los locales adheridos ofrecen un sello o un descuento al usuario que muestra su plan o su pasaporte; el proyecto cobra una cuota de adhesión o patrocinio. Mapa de bares con terraza y punto de paso de cortejos.
- **Valor:** modelo de sostenibilidad económica del proyecto sin publicidad invasiva. Beneficia a la hostelería jerezana.
- **Riesgo:** conflicto de interés (que la app recomiende solo a los que pagan), gestión comercial, y que el usuario perciba publicidad encubierta. Necesita transparencia ("local adherido") y reglas claras.
- **Esfuerzo:** L. **MoSCoW:** C. **Fase:** 4. **Depende de:** entidad jurídica, acuerdos, pasaporte.

### P21 · Modo "no molestar" durante las saetas

- **Qué:** la app detecta (por agenda o por aviso ciudadano) que hay una saeta o un momento de silencio y silencia notificaciones/sonidos, cambia la UI a un modo sobrio y muestra "respeto: saeta en curso".
- **Valor:** detalle cultural que la ciudad valora. Ninguna app lo hace. Refuerza la identidad del proyecto.
- **Riesgo:** detección fiable (difícil) y riesgo de frustrar al usuario si silencia algo que no debía. Debe ser opcional y fácil de desactivar.
- **Esfuerzo:** S. **MoSCoW:** S. **Fase:** 1. **Depende de:** notificaciones, agenda.

### P22 · Avisos de lluvia y riesgo de suspensión

- **Qué:** aviso destacado cuando la previsión de lluvia en la franja de salida supera un umbral, con mensaje "las hermandades pueden suspender la estación de penitencia; consulta fuentes oficiales". Enlaza al tiempo detallado.
- **Valor:** la lluvia decide la Semana Santa; es la consulta número uno del cofrade y del visitante.
- **Riesgo:** **no se debe especular** con suspensiones: la app informa del tiempo, no de la decisión (que es de cada hermandad). Hay que ser muy cuidadoso con el lenguaje.
- **Esfuerzo:** S. **MoSCoW:** M. **Fase:** 1. **Depende de:** `weather.ts` (ya existe), umbrales acordados.

### P23 · "Llegar a tiempo": ETA del cortejo a tu punto y aviso "sal ahora"

- **Qué:** el usuario elige un punto del recorrido; la app calcula a qué hora llegará la cabeza del cortejo (con el simulador o con el GPS real) y cuánto tarda él en llegar andando. Si va justo, aviso "sal ahora, llegas 5 min antes".
- **Valor:** es la utilidad más concreta de todas: "¿me da tiempo a ver a la Esperanza en Larga?". Combina simulación + rutas + notificaciones.
- **Riesgo:** si el cortejo se retrasa, la ETA falla; debe mostrar rango ("20:45–21:05") y actualizarse. En modo demo hay que etiquetarlo como estimación.
- **Esfuerzo:** M. **MoSCoW:** M. **Fase:** 2. **Depende de:** rutas (existe), simulador (existe), GPS real (fase 2).

### P24 · Modo kiosco / pantalla para bares y hoteles

- **Qué:** una vista a pantalla completa (sin navegación) pensada para una TV en un bar u hotel: próximas salidas, cofradías en la calle, cuenta atrás, tiempo. Se activa con `?kiosk=1` y se refresca sola.
- **Valor:** difusión pasiva en locales con mucha clientela; refuerza la marca y ayuda a la hostelería.
- **Riesgo:** bajo. Consumo de recursos si hay muchas pantallas; hay que limitar el refresco y no usar 3D.
- **Esfuerzo:** S. **MoSCoW:** C. **Fase:** 3. **Depende de:** portada en vivo (existe), ruta dedicada.

---

## 6. Matriz impacto / complejidad

```mermaid
quadrantChart
    title Impacto para el usuario vs complejidad de implementación
    x-axis Baja complejidad --> Alta complejidad
    y-axis Bajo impacto --> Alto impacto
    quadrant-1 Hacer con cuidado (alto impacto, alta complejidad)
    quadrant-2 Prioridad inmediata (alto impacto, baja complejidad)
    quadrant-3 Relleno (bajo impacto, baja complejidad)
    quadrant-4 Reevaluar (bajo impacto, alta complejidad)
    P22 Avisos lluvia: [0.2, 0.85]
    P21 No molestar saetas: [0.25, 0.7]
    P17 Calendar: [0.2, 0.65]
    P14 Niños: [0.3, 0.6]
    P07 Accesibilidad: [0.55, 0.9]
    P01 Push: [0.6, 0.95]
    P23 Llegar a tiempo: [0.6, 0.85]
    P09 Panel Consejo: [0.9, 0.8]
    P04 Aforo: [0.85, 0.75]
    P03 Reportes: [0.8, 0.7]
    P08 Idiomas: [0.55, 0.6]
    P11 Transporte: [0.55, 0.55]
    P12 Offline: [0.45, 0.7]
    P10 API pública: [0.5, 0.5]
    P02 Pasaporte: [0.5, 0.55]
    P18 QR: [0.2, 0.3]
    P24 Kiosco: [0.25, 0.35]
    P06 AR: [0.95, 0.5]
    P20 Comercio: [0.9, 0.4]
    P16 Analítica: [0.9, 0.45]
```

**Lectura:** para la Semana Santa 2027 el foco debe estar en el cuadrante superior izquierdo (P22, P21, P17, P14) y en las dos piezas de alto impacto que requieren backend (P01 push, P07 accesibilidad, P09 panel). Las propuestas del cuadrante superior derecho se planifican para 2027–2028.

---

## 7. Lo que NO se va a hacer (por ahora)

| Idea | Por qué no |
|---|---|
| **Marketplace de abonos o reserva de sillas en palcos** | Requiere acuerdo con el Consejo y gestión de pagos; alto riesgo reputacional. |
| **Venta de entradas / merchandising en la app** | Fuera del foco ciudadano; complica lo fiscal y lo legal. |
| **Vídeo en directo de todos los pasos** | Coste de producción y ancho de banda enorme; los medios locales ya lo cubren. |
| **Chat o comentarios públicos** | Moderación en una semana de máxima tensión; alto riesgo de conflicto. |
| **Ranking público competitivo de usuarios** | Contradice el tono de la Semana Santa. |
| **Reconocimiento facial de nazarenos o del público** | Inaceptable por privacidad. |
| **Sustituir los canales oficiales de emergencia** | La app jamás debe ser el canal del 112; solo puede informar. |
| **App nativa en tiendas** | La PWA cubre el caso de uso; se reevalúa en 2028 si las push/offline son críticas. |

---

## 8. Criterios de aceptación transversales

Toda funcionalidad nueva debe cumplir, independientemente de su prioridad:

1. **Accesibilidad:** navegación por teclado, foco visible, `aria-label` en controles, contraste AA, no depender solo del color, `prefers-reduced-motion` respetado. Objetivo: **WCAG 2.2 AA**.
2. **Rendimiento:** la portada y el mapa deben cargar en < 2,5 s en 4G; el 3D solo bajo interacción; presupuesto de JS por ruta.
3. **Offline:** la agenda del día y el plan deben funcionar sin red; el estado en vivo debe marcar claramente su antigüedad.
4. **Privacidad:** consentimiento explícito para ubicación y notificaciones; sin datos personales en el backend de posiciones; sin terceros de analítica que rastreen sin consentimiento.
5. **Honestidad del dato:** toda estimación (aforo, ETA, retraso) se etiqueta como estimación; los datos demo llevan `DemoNotice`; las decisiones de suspensión nunca se especulan.
6. **Español de Jerez:** microcopy cuidado, sin anglicismos innecesarios. "Salida", "carrera oficial", "recogida", "madrugada", "estación de penitencia".
7. **Trazabilidad:** cada funcionalidad aprobada tiene su ticket, su criterio de aceptación y su medición de éxito (ver KPIs en [PLAN-TECNICO.md](./PLAN-TECNICO.md)).

---

### Documentos relacionados

- [PLAN-TECNICO.md](./PLAN-TECNICO.md) — plan técnico y KPIs.
- [ARQUITECTURA.md](./ARQUITECTURA.md) — cómo encajan las piezas.
- [ROADMAP.md](./ROADMAP.md) — cuándo entra cada propuesta.
- [DATOS.md](./DATOS.md) — requisitos de datos de cada funcionalidad.
- [API-POSICIONES.md](./API-POSICIONES.md) — contrato para P01, P03, P04, P10 y P23.
