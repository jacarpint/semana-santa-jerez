# Plan técnico

**Proyecto:** Carrera Oficial · Semana Santa de Jerez de la Frontera
**Versión del documento:** 1.1
**Fecha:** 20 de noviembre de 2026
**Código de referencia:** prototipo `0.1.0` (Next.js 16.4.6 · React 19.3.1 · TypeScript 5.9.3)
**Uso:** documento de trabajo para el dueño del proyecto, colaboradores e instituciones (Consejo Local de Hermandades, Ayuntamiento).

---

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Objetivos](#2-objetivos)
3. [Personas y casos de uso](#3-personas-y-casos-de-uso)
4. [Alcance: implementado frente a propuesto](#4-alcance-implementado-frente-a-propuesto)
5. [Arquitectura técnica](#5-arquitectura-técnica)
6. [Modelo de simulación](#6-modelo-de-simulación)
7. [Modelo de cortes y rutas](#7-modelo-de-cortes-y-rutas)
8. [3D](#8-3d)
9. [Datos](#9-datos)
10. [Backend propuesto para producción](#10-backend-propuesto-para-producción)
11. [Seguridad, privacidad, accesibilidad, idiomas y offline](#11-seguridad-privacidad-accesibilidad-idiomas-y-offline)
12. [Testing](#12-testing)
13. [Riesgos y mitigaciones](#13-riesgos-y-mitigaciones)
14. [Métricas de éxito](#14-métricas-de-éxito)
15. [Conclusión y próximos pasos](#15-conclusión-y-próximos-pasos)

---

## 1. Resumen ejecutivo

**Carrera Oficial** es una PWA para vivir la Semana Santa de Jerez desde el móvil: fichas de hermandades, horarios, seguimiento en vivo de los cortejos, rutas que esquivan las calles cortadas y una experiencia 3D del centro. Sirve a la ciudadanía, a los visitantes, a la hostelería y a los medios, y ofrece al Consejo una herramienta de información pública.

**Qué hay hoy.** Un prototipo completo construido sobre el **programa oficial de la Semana Santa de Jerez 2026** (Unión de Hermandades): 46 hermandades, 79 pasos, 46 templos y 43 servicios municipales georreferenciados, itinerarios completos de calles con geometría peatonal real (OpenStreetMap + Valhalla), un grafo peatonal de 45 nodos para rutas, un simulador determinista basado en los controles horarios oficiales (cruz de guía y último paso), planificador de rutas con Dijkstra, PWA instalable, SEO técnico, API pública simulada y 251 tests unitarios. Funciona **sin backend y sin claves**: se puede recorrer la Semana Santa entera con el reloj simulado y enseñarla a una institución sin pedirle nada.

**Qué no hay.** Programa oficial de 2027, GPS real, backend de producción, panel de hermandades, 3D con modelos escaneados y multi-idioma. Está diseñado en este documento y en los documentos enlazados, pero **no implementado**.

**Tesis técnica:** la parte difícil no es el mapa, es la **coherencia temporal** entre horarios, recorridos, cortes y estado de los cortejos. Por eso el núcleo es un simulador determinista que interpola hitos con minutos, y la arquitectura está preparada para sustituirlo por GPS real sin tocar la interfaz.

**Tesis de producto:** la app debe ser útil **sin GPS**. Con 17 semanas hasta el Domingo de Ramos de 2027, el objetivo realista es publicar datos oficiales + simulador y un piloto de GPS en 3–6 cofradías.

---

## 2. Objetivos

| Colectivo | Necesidad | Qué le da la app | Cómo se mide |
|---|---|---|---|
| **Ciudadanía** | Dónde está su cofradía, cuándo sale, cómo llegar sin cortes | Mapa en vivo, ficha con timeline, rutas sin cortes, "Mi plan" | Usuarios recurrentes; uso del plan; tiempo de sesión |
| **Visitantes** | Entender la semana y dónde colocarse | Guía práctica, puntos recomendados, rutas temáticas, idiomas | Sesiones externas; consultas a la guía; instalaciones |
| **Hostelería** | Qué cofradía pasa y a qué hora | Mapa por puntos, "próximo paso por mi zona", modo kiosco | Locales que la muestran; adhesiones |
| **Medios** | Datos fiables en tiempo real | API `/v1` con tokens, histórico, cortes | Integraciones; peticiones |
| **Consejo y hermandades** | Un canal correcto, propio y gratuito | Panel de publicación, auditoría, informes de afluencia | Datos publicados; incidencias corregidas |
| **Ayuntamiento** | Gestionar flujos e informar | Capa de cortes, aforo, servicios, datos agregados | Acuerdos; uso de informes |

**Objetivos técnicos:** funcionar en la calle con una mano y cobertura irregular; cargar en < 2,5 s en 4G; no depender de una sola fuente; no mentir sobre el estado del dato; accesible (WCAG 2.2 AA); privacidad por diseño.

---

## 3. Personas y casos de uso

**El jerezano que quiere ver a su cofradía.** *"La Esperanza sale a las 20:30. Quiero verla en Larga sin llegar dos horas antes ni quedarme atrapado en un corte."* Abre la ficha, ve el timeline y el estado en vivo, comprueba que Larga estará cortada de 21:20 a 21:45 y la app le sugiere la rotonda de los Casinos. Guarda la cofradía en "Mi plan". Combina `getEstadoEnVivo`, `getCortesActivos`, `planificarRuta` y `plan-store`.

**La familia con niños.** *"Sin agobios, con baño y sitio para el carrito."* La guía recomienda puntos de aforo bajo/medio con servicios cerca (Mamelón, Alameda Cristina), avisa de la hora de paso y da una ruta sin escalones. La sección infantil (P14) explica el cortejo a los niños.

**El visitante.** *"Dos días en Jerez en Semana Santa: ¿qué no me pierdo y cómo me muevo?"* Calendario de 9 días con el carácter de cada jornada, guía de la carrera oficial, rutas temáticas (P05) y multi-idioma (P08). El service worker le deja la agenda descargada.

**La persona con movilidad reducida.** *"Voy en silla. ¿Qué calles tienen escalones, dónde hay plazas reservadas y la ruta es practicable?"* El modo `silla-ruedas` descarta las 6 aristas con escalones y avisa si no hay alternativa. P07 añade plazas reservadas validadas con el Ayuntamiento. Si no hay dato, la app lo dice.

**El hostelero.** *"Saber qué cofradía me pasa por delante y a qué hora."* Modo kiosco (P24) en una pantalla del local y, a futuro, comercio local (P20) con transparencia de "local adherido".

**El periodista.** *"Publicar en tiempo real sin llamar a nadie."* API `/v1` con posiciones, cortes e histórico; la app como fuente citable con atribución.

---

## 4. Alcance: implementado frente a propuesto

**Implementado:** portada con estado en vivo · reloj simulado con viaje en el tiempo · calendario litúrgico calculado · meteorología (Open-Meteo) · listado y ficha de hermandades · mapa 2D en vivo (MapLibre) · guía práctica y "Mi plan" · simulación de posiciones (cruz de guía, último paso, nazarenos y pasos) · estados y timeline · cortes fijos y dinámicos · carrera oficial corregida a Plaza Aladro → Asunción → Catedral · rutas reales con ORS o Valhalla (callejero de OSM, perfiles peatonal/silla, exclusión de cortes) y fallback local · rutas temáticas con paradas y tramos precargados en el planificador · pasaporte cofrade con sellos, logros y tarjeta PNG compartible · guía familiar con juego del cortejo · avisos ciudadanos con moderación · aviso de proximidad con vibración · página accesible con zonas PMR, aparcamientos, aseos y pasos de peatones · calendario ICS suscribible · generador de QR para carteles · guías de visitante EN/FR · guía de llegada y aparcamiento · programa de mano imprimible · tramos a pie de Mi plan · enlaces para compartir Mi plan · radar de calle · ajustes de lectura · lectura fácil · búsqueda global · tokens de API con límites y auditoría · analítica anónima de avisos · auditoría visible del panel · «llegar a tiempo» (P23) con la hora de paso del cortejo por el destino y recomendación de salida · riesgo de lluvia por cofradía · avisos in-app y Web Push con VAPID · PWA con service worker · modo kiosco · pasos glTF demo · cámaras de vuelo y vuelo guiado · calidad adaptativa 3D · validación de modelos y resumen textual · prototipo de AR WebXR · panel con PGlite, importación JSON/CSV, exportación CSV, publicación en vivo sin rebuild e historial de versiones con comparación y restauración · SEO técnico · API (`/api/rutas`, `/api/positions`, `/api/closures`, `/api/cofradias`, `/api/mapa`, `/api/weather`, `/api/calendario`, `/api/estado`) documentada en `/api` con OpenAPI 3.1 y CORS · 251 tests. Evidencia en [FUNCIONALIDADES.md](./FUNCIONALIDADES.md) §2.

**Implementado también:** planificador interactivo (`/rutas`, con selección de extremos, mapa de la ruta y avisos) y vista 3D (`/3d`, escena Cesium con teselas de Google si hay clave o modo estilizado si no, pasos glTF de demostración con respaldo procedural y cámara libre/seguir/vuelo/aéreo). **Propuesto:** GPS real, backend, panel, push, comunidad, modelos 3D reales y AR (Fases 2–4 del [ROADMAP.md](./ROADMAP.md)).

Las 24 propuestas están priorizadas (MoSCoW y talla) en [FUNCIONALIDADES.md](./FUNCIONALIDADES.md). Para la SS2027 son **Must**: datos oficiales, accesibilidad (P07), offline/batería (P12), panel mínimo (P09), avisos de lluvia (P22), "llegar a tiempo" (P23) y push por cofradía (P01).

---

## 5. Arquitectura técnica

```
UI (App Router: RSC + client components)
 └── componentes (ui/, shell/, home/, cofradias/, map/, three-d/, plan/)
     └── dominio puro (src/lib: simulator, horario, routing, geo, status, format)
         └── datos (src/lib/data: cofradías, lugares, puntos, grafo, cortes)
             └── externos (Open-Meteo; a futuro GPS y 3D Tiles)
```

Reglas: `src/lib` no importa de `src/app` ni de `src/components`; los datos no importan componentes; todo lo que usa `window`, MapLibre o Cesium va en cliente con `dynamic(..., { ssr: false })`. Los diagramas completos, contenedores y decisiones están en [ARQUITECTURA.md](./ARQUITECTURA.md).

**Flujo de datos.** Las páginas y APIs leen el dataset publicado (`latest.json`) en servidor con caché de 5 s y respaldo al fichero generado; al publicar desde el panel, los cambios se sirven sin reconstruir. El clima se pide con `revalidate: 900`. El cliente mantiene "ahora" en `SimClockProvider`; mapa y rutas piden un único `getDiaSnapshot(day, when, cofradias)` (`src/lib/live/snapshot.ts`) con cofradías, cortes, puntos y próximo hito. Las rutas `/api/*` reutilizan **el mismo** dominio: no hay dos verdades.

**Rendimiento y PWA.** Server components por defecto; cliente solo donde hay reloj, mapa o interacción. MapLibre y Cesium bajo demanda. `manifest.ts` + `public/sw.js` propio (navegación *network-first* con caché; estáticos *cache-first*; `/api` nunca se cachea). Presupuesto: portada < 2,5 s en 4G; 3D solo tras pulsación.

**SEO y accesibilidad.** Metadata por página, Open Graph, `sitemap.xml` con las 46 fichas leídas del dataset activo, `robots.txt` que excluye `/api/`, 404 temática. Foco visible, `aria-label`, `role="progressbar"`, `aria-pressed`/`aria-current`, `prefers-reduced-motion`. **Verificación:** axe-core en 21 páginas y **Lighthouse CI** sobre portada, mapa, rutas, programa y guía EN con 100 en accesibilidad, SEO y buenas prácticas. Pendiente: unificar dominio canónico y documentar `NEXT_PUBLIC_SITE_URL`.

---

## 6. Modelo de simulación

Cada cofradía tiene un `Horario` (salida, entrada en carrera, salida de la Catedral, recogida) y un `Recorrido` con **hitos**: puntos con el minuto en que pasa la cabeza del cortejo. Dado un instante:

```
minuto   = (when − salida) / 60 000 ms     // negativo antes de salir
estado   = antes | en-la-calle | en-carrera | volviendo | recogida
posición = interpolación lineal entre el hito anterior y el siguiente
cola     = posición en (minuto − duracionCortejoMin)
```

`posicionEnMinuto` devuelve además el rumbo del tramo (`bearing`) para orientar el icono. El progreso es `minuto / duracionTotalMin` acotado a `[0,1]`.

**Generación de hitos.** `construirRecorrido(spec, horario)` recibe los lugares de ida, carrera y vuelta, y reparte el tiempo de cada fase **proporcional a la distancia**, con mínimo de 1 minuto por tramo y ajuste de redondeo para que la suma cuadre. Así los horarios y los tiempos de paso son siempre coherentes (reglas R3–R5 de [DATOS.md](./DATOS.md) §6). Ejemplo real (`la-amargura`): 11 hitos, 270 minutos, salida 01:30 y recogida 06:00.

**Estados.** `antes` (`when < salida`) · `en-la-calle` (camino de la carrera oficial) · `en-carrera` (Plaza Aladro → Asunción → Catedral) · `volviendo` (de vuelta al templo) · `recogida` (recogida del último paso completado). Las cofradías que cruzan medianoche se resuelven en `getVentana()` sumando 1.440 minutos cuando la hora es menor que la salida.

**Cola del cortejo.** `max(6, round(nazarenos / 40) + 4)` minutos. Es una aproximación: un cortejo de 480 nazarenos tarda en la realidad 30–50 min en pasar, no 16. Se usa para dibujar la longitud del cortejo y para calcular cortes dinámicos; mejora cuando el tiempo de paso sea un dato oficial.

**Precisión y límites.** La posición es exacta *respecto al modelo* (determinista), pero el tiempo de paso es aproximado (±5–15 min), la longitud del cortejo es una regla de tres y no se modelan paradas, aglomeración ni retrasos. **Es suficientemente buena para una guía y una demo institucional, no para seguridad ni logística.**

**GPS real.** El proveedor remoto implementa la misma interfaz que el simulador (`PositionProvider`, [API-POSICIONES.md](./API-POSICIONES.md) §10): el backend recibe fixes cada 10–30 s, los filtra (Kalman ligero), los ajusta al itinerario y los publica por WebSocket. El frontend cambia de proveedor con `NEXT_PUBLIC_LIVE_POSITIONS_MODE` (`simulated` / `hybrid` / `gps`), con **fallback permanente** al simulador. Ningún componente de UI cambia; el modo simulado del reloj obliga a usar el proveedor simulado.

---

## 7. Modelo de cortes y rutas

**Grafo.** `src/lib/data/streets.ts` construye un grafo de **45 nodos y 58 aristas** con las calles de los itinerarios y la carrera oficial. Cada arista tiene minutos (distancia haversine a 75 m/min ≈ 4,5 km/h), calle, `cortable` y `escalones` opcional (6 aristas: Cuesta de la Encarnación, Caballeros, Cuesta de San Mateo, Victoria, Angostillo). Es un grafo de demostración, no el callejero de Jerez.

**Cortes fijos** (`CORTES`): declarados con ventana horaria; hoy solo la carrera oficial (06:30–03:00). Usa el trazado KML real **Plaza Aladro → Asunción → Catedral** y se bufferiza con huecos en los pasos de peatones. **Cortes dinámicos** (`getCortesActivos`): cada cofradía en la calle (o a ≤ `MARGEN_CORTE_MIN` de salir) corta el tramo de recorrido que ocupa, desde `MARGEN_CORTE_MIN` minutos antes de que llegue su cabeza hasta `MARGEN_CORTE_MIN` minutos después de que pase su cola. El margen se edita en **/admin/ajustes** (PGlite, prioridad sobre `NEXT_PUBLIC_CORTE_MARGEN_MIN`; 10 por defecto, 0–60). Se calcula sobre los hitos reales, no con un radio, y se recalcula en cada consulta.

**Planificador.** La ruta se pide a `POST /api/rutas`. El servidor calcula los cortes activos a la hora de salida, los convierte en polígonos de exclusión (carrera oficial con huecos en los cruces + tramo real de cada cortejo) y llama a **ORS** si hay clave; si no, a **Valhalla** (servidor público o `VALHALLA_URL`) con perfil peatonal/silla. Si el motor no encuentra ruta, se reintenta solo con los cortes fijos, luego sin cortes y, como último recurso, con el **Dijkstra local** sobre el grafo de 45 nodos, etiquetado como "ruta simplificada". El cliente muestra el proveedor y las indicaciones giro a giro; recibe además los cortes con su trazado y las cofradías que pasan cerca del destino, sin descargar el callejero.

**Límites actuales:** no respeta sentido ni aceras, las distancias son entre nodos, el grafo está desconectado de la ciudad real y no modela aglomeración. **Escalar a OSM real** (Fase 1, 2–3 sem/persona): extraer el centro de Jerez, construir nodos/aristas con longitud real y atributos, servirlo comprimido y validar 10–20 rutas con el Ayuntamiento. La interfaz `planificarRuta` y `RutaPlan` **no cambian**; cambia la fuente del grafo.

**Modo silla de ruedas.** Si al descartar escalones el destino queda inalcanzable, se reintenta con todas las aristas y se avisa. Es deliberado: mejor una ruta imperfecta con aviso que ninguna.

---

## 8. 3D

Cesium renderiza Google Photorealistic 3D Tiles (malla fotogramétrica de Jerez) y sobre ella se superponen recorrido, cortes, pasos y nazarenos. Sin clave, la vista cae a una escena estilizada.

**Estado real:** Cesium instalado; `scripts/copy-cesium.mjs` copia *workers* y *assets* a `public/cesium` en `postinstall`; `next.config.ts` excluye sus bundles del bundler y los sirve con caché inmutable. La cadena está completa: `src/lib/three-d/plan.ts` (plan de escena puro y determinista) → `src/components/three-d/` (`ThreeDShell`, `ThreeDExperience`, `CesiumScene`, `SceneOverlay`, `scene-primitives`) → página `/3d`, que carga las teselas de Google si hay clave y cae al modo estilizado si no. Lo que falta no es la vista, es el **contenido real** (glTF de los pasos) y la AR.

**Modelos.** En la demo, piezas procedurales (cilindro + capirote para nazarenos, caja con emblema para pasos, colores de la hermandad); en producción, glTF reales con 2–3 LOD e *instancing*. Los glTF exigen modelado (4–8 semanas por 2–3 pasos), licencias y peso (5–30 MB por modelo): primero lo procedural, que ya comunica la idea y permite validar con el Consejo.

**Rendimiento.** Carga de Cesium 3–6 MB (escena en 2–5 s en 4G); teselas 30–80 MB la primera vez (caché después); 30 fps en móvil gama media; ≤ 300 instancias de nazarenos; < 500 MB de memoria. Medidas: render bajo demanda, `maximumScreenSpaceError` alto en móvil, sin sombras/MSAA en gama baja y carga del 3D solo tras pulsación explícita.

**Costes y licencias.** Las 3D Tiles se facturan por sesiones en la Map Tiles API: rango orientativo de **decenas a cientos de euros** en una semana de tráfico ciudadano, a acotar con tope de gasto y alertas. Las teselas **no se pueden cachear ni redistribuir**; sí el código de Cesium. Detalle operativo en [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md). Alternativa sin coste: escena estilizada, que es el *fallback* obligatorio.

---

## 9. Datos

**Fuentes previstas:** itinerarios y horarios del **Consejo Local de Hermandades**; cortes, servicios y aforos del **Ayuntamiento**; geometría de **OpenStreetMap** (ODbL, en uso); clima de **Open-Meteo** (en uso); teselas de **Google** (opcional). Hoy **todo el contenido de hermandades es de demostración** (ver §12 de [DATOS.md](./DATOS.md) para las incoherencias conocidas).

**Proceso de sustitución** (8 pasos en [DATOS.md](./DATOS.md) §7): congelar demo → esquema zod → recibir datos → georreferenciar → validar → preproducción → publicar con fuente → monitorizar. Dos vías: editar los módulos TS (piloto) o cargar JSON validado por temporada (recomendada).

**Validación.** `zod` valida la forma del contrato en `src/lib/data/schema.ts`, se ejecuta en `npm test` (46/46 fichas) y en el panel antes de guardar. `npm run datos:validate` añade las reglas cruzadas de negocio (horarios coherentes, hitos monótonos, controles oficiales, velocidad del cortejo). Es el control de calidad más importante de la Fase 1.

**Versionado.** Unidad: temporada (`season: "2027"`). Estados `borrador` → `validado` → `oficial`. Dataset inmutable tras la semana; correcciones con *patch* fechado y `datasetHash` publicado en la API. Licencias y atribuciones en [DATOS.md](./DATOS.md) §10.

---

## 10. Backend propuesto para producción

> Nada de esta sección está implementado. Es la especificación de la Fase 2; el contrato concreto está en [API-POSICIONES.md](./API-POSICIONES.md).

| Servicio | Tecnología | Responsabilidad |
|---|---|---|
| App web | Next.js en Vercel | RSC, páginas, `/api/*` de lectura, proxy |
| API en vivo | Fastify (Node 22+) en Cloud Run | `/v1/*` REST + WebSocket, fan-out |
| Ingesta | Mismo servicio o worker | Auth de dispositivos, validación, Kalman, snap |
| Panel | Next.js (ruta protegida) | Publicación de datos y estados |
| Jobs | Scheduler + colas | Snapshots, limpieza, push, métricas |

**Base de datos (PostgreSQL + PostGIS):** `season`, `cofradia`, `paso`, `horario`, `itinerario` (LineString), `hito`, `corte`, `corte_evento`, `device`, `position_event` (particionada por día, retención 30 días), `closure_snapshot`, `user_role`, `audit_log`, `notification_subscription`. **Redis** para fan-out de WebSocket, caché de `/v1/positions` (TTL 5–10 s) y rate limit. **Colas** para push, snapshots de aforo e informes.

**Autenticación:** lectura pública con rate limit anónimo (120/min por IP y endpoint); tokens de lectura para medios emitidos desde `/admin/tokens` (hash SHA-256, límite propio, uso y revocación inmediata); ingesta con OAuth2 *client credentials* o mTLS por dispositivo (scope por cofradía); panel con OIDC + RBAC (`admin:consejo`, `hermandad:<slug>`, `moderador`, `lector`); auditoría de todo cambio.

**Observabilidad y despliegue:** OpenTelemetry + Sentry + métricas (`positions_ingest_lag_seconds`, `cofradias_sin_senal`, `ws_connections`) y alertas en la semana. GitHub Actions: `typecheck` → `vitest` → `validate:data` → `build` → preview → preproducción → producción. Entornos: local, preview por PR, preproducción (`borrador`) y producción.

**Costes orientativos** (orden de magnitud, a validar con proveedores): demo **≈ 0–30 €/mes**; producción con backend y Redis **≈ 200–1.200 €/mes en el pico de la semana**, más 3D Tiles (con tope), hardware GPS del piloto (3–6 trackers, cientos de euros por unidad según modelo) y equipo (ver [ROADMAP.md](./ROADMAP.md) §10). Cualquier cifra definitiva debe pedirse a los proveedores.

---

## 11. Seguridad, privacidad, accesibilidad, idiomas y offline

**Seguridad.** TLS y cabeceras (HSTS, CSP en producción); dependencias auditadas y lockfile; secretos fuera del repo; clave de Google restringida por referrer y API; ingesta autenticada y validada (coordenadas en Jerez, timestamps en ventana, payload máximo); TypeScript estricto y validación de entrada en la API.

**Privacidad (GDPR).** Sin cuentas en el núcleo: "Mi plan" vive en `localStorage`. No se publica ninguna posición individual de personas, solo la del cortejo. Si en el futuro se usa la geolocalización del usuario, consentimiento explícito y uso efímero (sin histórico) con alternativa manual. Push opt-in con baja en un clic. Posiciones crudas ≤ 30 días; agregados anonimizados. Analítica sin cookies de terceros por defecto.

**Accesibilidad (WCAG 2.2 AA).** Foco visible, contraste, `aria-label`, `aria-pressed`, `role="progressbar"` con nombre accesible y `prefers-reduced-motion`. La suite E2E incluye **axe-core sobre 9 páginas** y falla ante cualquier violación WCAG 2.2 AA, de modo que las correcciones no se pierden. Pendiente en Fase 1: auditoría con lector de pantalla, navegación por teclado del mapa (crítica: un mapa no es accesible por defecto), alternativa textual a cada mapa y blancos táctiles ≥ 44 px.

**Idiomas.** Hoy solo castellano (`lang="es"`) con microcopy de Jerez. P08 añade ES/EN/FR con rutas `/[locale]`, manteniendo los nombres propios en español y usando `Intl` para horas y fechas.

**Offline y batería.** El service worker v7 precarga la portada, plan, hermandades, rutas y guía; cachea la geometría de `/api/mapa`, la configuración y la última meteo. En «Mi plan», **Guardar offline** descarga las fichas y los recorridos de las favoritas. Las APIs de posiciones y avisos no se cachean, y la UI muestra un aviso cuando no hay conexión. Además, el **modo ahorro** espacia el reloj a 15 s, lo pausa con la pestaña oculta, desactiva animaciones y retira el fondo decorativo; se activa solo al 20 % de batería o a mano desde el reloj. Principio: sin red, la app sigue contando lo que sabe, con la antigüedad del dato a la vista.

---

## 12. Testing

**Hoy:** Vitest (entorno Node, `pool: "threads"` por compatibilidad con sandboxes) con **251 tests** en `src/lib/__tests__/`: calendario (Pascua 2024–2028, madrugada vs Viernes Santo, cuenta atrás), dataset (46 fichas, horarios de cruz y último paso, carrera de Las Angustias), simulador (12 cofradías, coherencia de recorridos y ventanas, estados, cola, interpolación, nazarenos y pasos, último paso en la cola) y rutas (grafo conexo, ventanas con salto de medianoche, cortes fijos y dinámicos, modo silla, nodo más cercano). Además, `npm run datos:validate` valida las 46 fichas contra los controles oficiales.

**Pirámide objetivo:** unitario (dominio, ya) → **datos** (zod sobre el dataset real, Fase 1) → **componentes** (Testing Library + jsdom) → **integración** (route handlers con casos de borde) → **contrato** (fixtures `/v1` contra el backend, Fase 2) → **E2E** (Playwright: portada → mapa → ficha → plan → rutas, PWA offline y modo accesible) → **carga** (k6: 500 clientes WebSocket) → **visual** (snapshots).

**Hoy:** Vitest cubre dominio, datos, simulador, rutas, calendario, configuración, ajustes, analítica y comparación de versiones (251 tests); Playwright cubre 70 flujos (49 funcionales y 21 de accesibilidad con axe), incluidos panel, publicación, historial con restauración, auditoría, tokens de API, ajustes de lectura, lectura fácil, búsqueda global, visor 3D, AR, mapa, planificador, itinerario a pie, enlaces del plan, radar de calle, offline, QR, programa y guías.

**Regla:** ningún cambio en `src/lib` se acepta sin tests; ningún cambio en `/v1` sin fixture de contrato.

---

## 13. Riesgos y mitigaciones

| # | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R1 | Horarios/recorridos inexactos o datos oficiales tardíos | Alta | Crítico | Acuerdo con el Consejo en diciembre; validación humana + zod; datos provisionales etiquetados; panel para corregir en caliente |
| R2 | Dependencia de Google (precio, términos, caída) | Media | Alto | 3D opcional con fallback estilizado; nunca cargar 3D por defecto; tope de gasto; MapLibre/OSM siempre disponible |
| R3 | Aforo y aglomeraciones (dato falso o peligroso) | Media | Alto | Etiquetar como estimación; no usarlo para seguridad; acuerdos con el Ayuntamiento; moderación |
| R4 | Sobrecarga los días grandes | Alta | Alto | CDN, caché corta, WebSocket dedicado, pruebas de carga, degradación a polling y a simulación |
| R5 | Vandalismo de datos (reportes falsos, correcciones maliciosas) | Media | Alto | Moderación, límites, reputación, auditoría; panel solo para usuarios verificados |
| R6 | El GPS falla en directo | Alta | Medio | Fallback al simulador permanente; buffer en trackers; aviso en la UI; runbook y guardia |
| R7 | Hardware del piloto no llega | Media | Medio | El piloto es prescindible: SS2027 se publica con datos oficiales + simulación |
| R8 | Equipo insuficiente o rotación | Media | Alto | Documentación, tests y fases acotadas; no depender de una persona |
| R9 | Licencias (imágenes, escudos, marchas, teselas) | Media | Alto | Emojis como marcador; permisos por escrito antes de publicar |
| R10 | Privacidad (geolocalización de personas) | Baja si se diseña bien | Crítico | No publicar posiciones individuales; consentimiento; minimización |
| R11 | Expectativa institucional desbordada | Media | Alto | Comunicar alcance por fases; plan B público; no llamar "oficial" a lo que no lo es |
| R12 | Deuda técnica temprana (`ignoreBuildErrors`, `.next` compartido, datos en TS) | Alta | Medio | Typecheck en CI, validación de datos, migración a JSON en Fase 1 |
| R13 | Batería y cobertura insuficientes | Alta | Medio | Offline, modo ahorro, PWA ligera, 3D opcional |
| R14 | Accesibilidad insuficiente (mapa no navegable) | Media | Alto | Alternativa textual, auditoría AA y pruebas con usuarios |

---

## 14. Métricas de éxito

| Ámbito | KPI | Objetivo SS2027 |
|---|---|---|
| Producto | Instalaciones de PWA | 1.500–3.000 |
| Producto | Usuarios activos diarios en la semana | 3.000–8.000 |
| Producto | Retención intra-semana | > 40 % |
| Producto | Uso de "Mi plan" | > 25 % de usuarios |
| Producto | Tiempo hasta "encontrar mi cofradía" | < 30 s (estudio con 8–10 personas) |
| Producto | Satisfacción (NPS informal) | > 40 |
| Técnico | Disponibilidad web | ≥ 99,9 % |
| Técnico | Frescura p95 de posición GPS (Fase 2) | ≤ 30 s |
| Técnico | Lighthouse rendimiento / accesibilidad | ≥ 85 portada / ≥ 95 accesibilidad |
| Técnico | Cobertura de tests del dominio | ≥ 80 % de líneas en `src/lib` |
| Técnico | Errores de validación del dataset | 0 |
| Institucional | Acuerdo con el Consejo | Firmado antes de febrero de 2027 |
| Institucional | Cofradías con datos oficiales / con GPS | 12/12 / 3–6 |
| Institucional | Integraciones de la API | ≥ 2 en 2027 |
| Institucional | Cobertura en medios locales | ≥ 3 piezas en la semana |

---

## 15. Conclusión y próximos pasos

El prototipo demuestra que la idea funciona y puede enseñarse sin pedir nada. Lo que falta no es "más app": es **verdad en los datos** (Consejo), **infraestructura para el directo** (backend) y **confianza institucional** (acuerdos, licencias, gobernanza).

**Próximos 120 días:**

1. **Ya:** publicar la demo con dominio propio y aviso de demostración bien visible; es la tarjeta de presentación.
2. **Semanas 1–4 (nov–dic 2026):** reuniones con Consejo y Ayuntamiento; cerrar deuda técnica (validación, E2E, dominio canónico, `ignoreBuildErrors` fuera del CI).
3. **Semanas 5–10 (dic 2026 – ene 2027):** esquema zod, migración a `season`, dataset oficial en `borrador`, auditoría de accesibilidad, ICS y offline avanzado.
4. **Semanas 11–16 (feb 2027):** backend mínimo, `RemotePositionProvider`, panel mínimo y ensayo general.
5. **Semanas 17–18 (mar 2027):** *feature freeze*, piloto GPS en 3–6 cofradías, guardia técnica y comunicación diaria.

El resto (3D real, AR, comunidad, multi-ciudad) está planificado pero **no debe competir** con la calidad de los datos y la estabilidad del directo. Una app que falla el Sábado Santo no se recupera en un año.

---

### Documentos relacionados

- [ARQUITECTURA.md](./ARQUITECTURA.md) — diagramas de contexto, contenedores, flujos y decisiones.
- [DATOS.md](./DATOS.md) — modelo de datos, reglas, validación y licencias.
- [FUNCIONALIDADES.md](./FUNCIONALIDADES.md) — inventario y 24 propuestas priorizadas.
- [ROADMAP.md](./ROADMAP.md) — fases, esfuerzo, equipo, calendario y lanzamiento.
- [API-POSICIONES.md](./API-POSICIONES.md) — contrato REST/WebSocket y `PositionProvider`.
- [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md) — puesta en marcha y licencias de las 3D Tiles.
- [CONTRATO-DESARROLLO.md](./CONTRATO-DESARROLLO.md) — contrato interno del desarrollo paralelo.
