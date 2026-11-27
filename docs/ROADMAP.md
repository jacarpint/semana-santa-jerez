# Roadmap

**Proyecto:** Carrera Oficial · Semana Santa de Jerez de la Frontera
**Versión del documento:** 1.0
**Fecha:** 20 de noviembre de 2026
**Código de referencia:** prototipo `0.1.0`
**Horizonte:** Semana Santa 2027 (21–28 de marzo de 2027) y temporadas siguientes.

---

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Línea de tiempo hasta la Semana Santa 2027](#2-línea-de-tiempo-hasta-la-semana-santa-2027)
3. [Fase 0 — Demo (hecho)](#3-fase-0--demo-hecho)
4. [Fase 1 — Datos oficiales y pilotos](#4-fase-1--datos-oficiales-y-pilotos)
5. [Fase 2 — GPS real y backend](#5-fase-2--gps-real-y-backend)
6. [Fase 3 — 3D con glTF y AR](#6-fase-3--3d-con-gltf-y-ar)
7. [Fase 4 — Comunidad y sostenibilidad](#7-fase-4--comunidad-y-sostenibilidad)
8. [Fase 5 — Multi-ciudad](#8-fase-5--multi-ciudad)
9. [Dependencias entre fases](#9-dependencias-entre-fases)
10. [Equipo mínimo recomendado](#10-equipo-mínimo-recomendado)
11. [Hitos de validación con el Consejo](#11-hitos-de-validación-con-el-consejo)
12. [Plan de comunicación y lanzamiento](#12-plan-de-comunicación-y-lanzamiento)
13. [Plan B: si las fechas no llegan](#13-plan-b-si-las-fechas-no-llegan)
14. [Qué se mide cada fase](#14-qué-se-mide-cada-fase)

---

## 1. Resumen ejecutivo

El prototipo está terminado y es público: funciona sin backend, sin claves y sin datos oficiales. El objetivo de 2027 no es "terminar la app", es **llegar a la Semana Santa con datos oficiales y un piloto de seguimiento en vivo creíble**, y dejar preparado el camino para que la temporada 2028 sea ya un producto de referencia.

| Fase | Objetivo | Estado | Esfuerzo orientativo | Ventana |
|---|---|---|---|---|
| **F0 · Demo** | Prototipo funcional y publicable | ✅ Hecho | 6–8 semanas/persona (consumidas) | oct–nov 2026 |
| **F1 · Datos oficiales y pilotos** | Sustituir la demo por datos validados + accesibilidad + panel mínimo | ⏳ Siguiente | 8–12 semanas/persona | dic 2026 – feb 2027 |
| **F2 · GPS real y backend** | Seguimiento en vivo de 3–6 cofradías con GPS, resto simulado | 💡 Propuesta | 10–16 semanas/persona | feb – mar 2027 |
| **F3 · 3D real y AR** | glTF de pasos, escena 3D optimizada, primer prototipo de AR | 🟡 En curso (MVP técnico) | 12–20 semanas/persona | abr 2027 – ene 2028 |
| **F4 · Comunidad y sostenibilidad** | Push, reportes moderados, pasaporte, API pública, patrocinios | 💡 Propuesta | 16–26 semanas/persona | 2027–2028 |
| **F5 · Multi-ciudad** | Reutilizar la plataforma para otras Semanas Santas | 💡 Propuesta | 10–20 semanas/persona | 2028+ |

**Lectura honesta:** con el calendario actual (17 semanas hasta el Domingo de Ramos de 2027), **F1 es alcanzable y F2 solo como piloto parcial**. Prometer GPS real para las 12 cofradías en 2027 es irresponsable; prometer 3 cofradías con GPS + el resto simulado es factible si las autorizaciones llegan en enero. Las fases 3–5 son hoja de ruta, no compromiso.

---

## 2. Línea de tiempo hasta la Semana Santa 2027

```mermaid
gantt
    title Calendario orientativo (2026-11 → 2027-04)
    dateFormat  YYYY-MM-DD
    axisFormat  %d %b

    section Fase 1
    Validación de datos con el Consejo      :f1a, 2026-12-01, 2027-01-31
    Migración a datos oficiales            :f1b, 2027-01-10, 2027-02-15
    Accesibilidad + offline + ICS          :f1c, 2027-01-10, 2027-02-28
    Panel mínimo del Consejo               :f1d, 2027-01-20, 2027-02-28
    Ensayo general y preproducción         :f1e, 2027-02-20, 2027-03-10

    section Fase 2
    Backend + ingesta + WebSocket          :f2a, 2027-02-01, 2027-03-15
    Instalación y prueba de trackers       :f2b, 2027-03-01, 2027-03-18
    Piloto en vivo (3-6 cofradías)         :f2c, 2027-03-21, 2027-03-28

    section Semana Santa
    SS 2027 (21-28 marzo)                  :milestone, 2027-03-21, 2027-03-28

    section Post-temporada
    Retrospectiva + datos de uso           :f3a, 2027-04-01, 2027-04-30
```

**Hitos duros del calendario:**

| Fecha | Hito | Consecuencia si se retrasa |
|---|---|---|
| **15 dic 2026** | Acuerdo de datos con el Consejo (o carta de intención) | F1 se reduce a "demo mejorada" |
| **31 ene 2027** | Dataset oficial validado (horarios + itinerarios) | Se publica con aviso de "datos provisionales" |
| **15 feb 2027** | Versión congelada para SS2027 (feature freeze) | Solo correcciones críticas |
| **10 mar 2027** | Ensayo general en preproducción con el Consejo | Riesgo alto de incidencias en directo |
| **18 mar 2027** | Trackers instalados y probados | GPS se limita a las cofradías que lo tengan |
| **21–28 mar 2027** | Semana Santa | — |

---

## 3. Fase 0 — Demo (hecho)

**Objetivo:** demostrar que la idea es viable y que se puede enseñar a una institución sin pedirle nada.

**Entregables (todos en el repositorio):**

- App Next.js 16 + React 19 + TypeScript con portada, hermandades, fichas, mapa en vivo, rutas, guía, "mi plan" y vista 3D.
- Simulador determinista basado en horarios e hitos.
- Cortes fijos y dinámicos, planificador de rutas con Dijkstra y modo silla de ruedas.
- Programa oficial 2026 integrado: 46 hermandades, 79 pasos, recorridos con geometría real, 43 servicios municipales y 10 puntos recomendados.
- PWA instalable, service worker, SEO técnico, API simulada.
- Vista 3D con Cesium sobre Google Photorealistic 3D Tiles y fallback estilizado sin clave.
- Tests unitarios de calendario, dataset, simulador y rutas (251 tests) y validación de datos (`npm run datos:validate`).
- Documentación (este conjunto de documentos).

**Definición de hecho:** `npm run typecheck` pasa, los tests pasan, la app se instala como PWA y recorre la semana entera con el reloj simulado sin errores.

**Deuda asumida y traspasada a F1:** datos no oficiales, `ignoreBuildErrors` activo, sin E2E, sin panel, grafo parcial, 3D pendiente.

**Esfuerzo consumido:** 6–8 semanas/persona (referencia para estimar lo que viene; un equipo de 3 personas lo hizo en 3 semanas de calendario).

---

## 4. Fase 1 — Datos oficiales y pilotos

**Objetivo:** que la app deje de ser una demo y sea una herramienta en la que el Consejo se vea reflejado.

**Ventana:** diciembre 2026 – febrero 2027 (10–11 semanas de calendario).

**Entregables:**

| # | Entregable | Esfuerzo | Criterio de aceptación |
|---|---|---|---|
| 1.1 | **Acuerdo con el Consejo Local de Hermandades** (datos, uso de marca, cesión de textos) | 2–3 sem (producto/legal) | Documento firmado o carta de intención |
| 1.2 | **Dataset oficial 2027** validado (horarios, itinerarios, pasos, nazarenos) | 3–4 sem | Informe de validación zod + firma del Consejo |
| 1.3 | **Migración del modelo de datos** a temporada (`season`) y carga desde JSON | 2 sem | Los datos demo quedan como `data-demo-2026-11`. **MVP:** JSON versionado leído en tiempo de ejecución, con PGlite como fuente y respaldo al dataset compilado. |
| 1.4 | **Validación automática** (`npm test` + `npm run datos:validate` + zod) en CI | 1 sem | El build falla si el dataset es incoherente |
| 1.5 | **Grafo peatonal real desde OSM** (centro ampliado) | 2–3 sem | Rutas validadas a mano en 10 trayectos conocidos |
| 1.6 | **Accesibilidad WCAG 2.2 AA** (auditoría + correcciones + PMR) | 2 sem | Informe con 0 bloqueantes; navegación con teclado y lector de pantalla. **MVP:** 21 páginas con 0 violaciones axe (WCAG 2.2 AA) en CI, página `/accesible` con zonas PMR, aparcamientos, aseos, pasos de peatones y ajustes de lectura, guía en lectura fácil y correcciones de nombres accesibles, progreso y contraste; falta prueba manual con lector de pantalla. |
| 1.7 | **Offline avanzado y ahorro de batería** (agenda y recorridos descargables) | 1–2 sem | La app abre y muestra la agenda del día sin red. **MVP:** service worker v7, «Guardar offline» en Mi plan, aviso sin conexión y modo ahorro automático/manual (reloj a 15 s, pausa al ocultar la pestaña, sin animaciones); faltan teselas de mapa/3D offline. |
| 1.8 | **Exportación ICS / "añadir al calendario"** | 3–5 días | Un enlace genera un `.ics` válido. **MVP:** descarga por cofradía/día/plan/semana y URL suscribible de Mi plan con `REFRESH-INTERVAL` de 6 h. |
| 1.9 | **Modo "no molestar" y avisos de lluvia** | 1 sem | Probado con datos de Open-Meteo reales |
| 1.10 | **Panel mínimo del Consejo** (importar CSV/JSON, editar horarios, publicar) | 3-4 sem | El Consejo cambia un horario sin tocar código. **MVP:** edición, importación JSON completa, CSV parcial por `slug`, exportación CSV, publicación versionada con cambios en vivo sin rebuild, **historial con comparación y restauración** y **registro de auditoría visible** con filtros. |
| 1.11 | **Aviso de fuente y estado de la temporada** en la UI | 2–3 días | `DemoNotice` desaparece cuando `estado: "oficial"` |
| 1.12 | **Tests E2E (Playwright)** y calidad en CI | 2 sem | Portada → mapa → ficha → plan → rutas en CI. **MVP:** 70 pruebas (49 funcionales + 21 de accesibilidad con axe), Lighthouse con umbrales y workflow de CI con build + E2E + Docker. |

> **Estado 21/11/2026:** 1.4 (validación automática), 1.10 (panel mínimo), las rutas ORS con fallback local, el riesgo de lluvia por cofradía y los avisos in-app + Web Push ya tienen un MVP. Falta la validación con zod, el E2E, la clave/host de ORS, las claves VAPID en producción y la adopción real por parte del Consejo.

**Riesgos de la fase:**

- **La autorización del Consejo es el camino crítico.** Sin datos no hay fase. Mitigación: empezar la conversación en noviembre con el prototipo como demo, no con una petición abstracta.
- Los datos oficiales llegan en formatos diversos (papel, PDF, Excel). Hay que presupuestar **tiempo de digitalización**.
- El grafo de OSM puede introducir calles peatonales mal clasificadas; validar con el Ayuntamiento.

**Equipo:** 1 full-stack, 1 frontend, 0.5 datos/GIS, 0.5 diseño, 0.3 producto, 0.2 legal.

**Esfuerzo total:** **8–12 semanas/persona**.

---

## 5. Fase 2 — GPS real y backend

**Objetivo:** que el mapa diga la verdad. Al menos, la verdad de 3–6 cofradías; el resto siguen simuladas y la UI lo dice.

**Ventana:** febrero – marzo 2027 (6–7 semanas, solapando con el final de F1). Es una fase **de piloto**, no de producto completo.

**Entregables:**

| # | Entregable | Esfuerzo | Criterio de aceptación |
|---|---|---|---|
| 2.1 | **Backend `/v1`**: Fastify (o NestJS) + PostgreSQL + Redis | 3–4 sem | Contrato de [API-POSICIONES.md](./API-POSICIONES.md) §4 implementado y versionado |
| 2.2 | **Ingesta autenticada** con filtro de Kalman y *snap* al itinerario | 2 sem | Fixes de prueba procesados; < 0,5 % de errores |
| 2.3 | **WebSocket** con fan-out y reanudación (`since`) | 2 sem | 500 clientes concurrentes en prueba de carga sin degradación |
| 2.4 | **`RemotePositionProvider`** en el frontend con fallback al simulador | 1–2 sem | Cambiar `NEXT_PUBLIC_LIVE_POSITIONS_MODE=gps` no rompe ninguna vista |
| 2.5 | **Trackers GPS** instalados en 3–6 pasos (piloto) | 1–2 sem (campo) | Cobertura de la carrera oficial de esas cofradías |
| 2.6 | **Modo híbrido** con distintivo por cofradía (directo/estimado) | 1 sem | La UI distingue fuente y antigüedad del dato |
| 2.7 | **Panel de hermandad** para marcar salida/retraso/encierro | 2 sem | Una hermandad del piloto lo usa en directo |
| 2.8 | **Observabilidad** (métricas, alertas, Sentry) | 1 sem | Alertas de "cofradía sin señal" funcionando |
| 2.9 | **Ensayo general** con los trackers y el Consejo | 1 sem | Simulacro completo en preproducción |
| 2.10 | **Guía de contingencia** (qué hacer si falla el GPS en directo) | 3 días | Documento aprobado y probado |

**Decisiones que hay que tomar en enero:**

1. **Hardware:** trackers comerciales (Teltonika, Queclink) vs móviles de los nazarenos con una app de emisión. Los primeros son más fiables; los segundos, más baratos. Recomendación: **trackers dedicados en los pasos**, no móviles.
2. **Quién los instala:** la propia hermandad con guía, o un equipo del proyecto. Recomendación: equipo del proyecto con la hermandad, y protocolo de devolución.
3. **Qué NO se mide:** la posición individual de los costaleros o nazarenos. Solo el paso.

**Riesgos:**

- **El hardware llega tarde.** Mitigación: el modo simulado es el *fallback* permanente; la app es útil sin GPS.
- **Cobertura móvil en el centro** (callejones, aglomeración). Mitigación: trackers con buffer local y envío en cuanto hay red; el backend tolera huecos.
- **Expectativa institucional:** si se promete GPS a las 12 y solo hay 3, hay que comunicarlo antes, no el día 21.

**Esfuerzo total:** **10–16 semanas/persona** (incluye backend, campo y ensayos).

---

## 6. Fase 3 — 3D con glTF y AR

**Objetivo:** que la vista 3D pase de "idea" a experiencia que la gente comparta, sin cargarla de peso ni de licencias.

**Ventana:** abril 2027 – enero 2028 (intersemanal; hay 12 meses por delante).

**Entregables:**

| # | Entregable | Esfuerzo | Criterio de aceptación |
|---|---|---|---|
| 3.1 | **Escena 3D estable** con Google Photorealistic 3D Tiles + fallback sin clave | 3–4 sem | 30 fps en móvil gama media; sin clave, escena estilizada. **MVP hecho:** escena, capas, pausa, créditos, resumen textual y apertura por hermandad (`/3d?cofradia=`). |
| 3.2 | **Modelos glTF de 2–3 pasos** (con permiso de las hermandades) | 4–8 sem (modelado) | Presupuesto < 8 MB por modelo, 2 LOD. **MVP:** pipeline glTF con dos demos CC0 (Cristo y Virgen), variante de bajo detalle, selección por tipo, validación automática (versión, buffers, tamaño y copyright) y respaldo procedural; faltan los modelos reales con permiso. |
| 3.3 | **Nazarenos instanciados** eficientes y animación del cortejo | 2–3 sem | 300 instancias a 30 fps. **MVP:** agrupación por forma y tope adaptativo (320 en escritorio, 170 en móvil). |
| 3.4 | **Seguimiento de cámara** ("seguir a esta cofradía") y vuelo guiado por el recorrido | 2 sem | Suave, sin marear, cancelable. **MVP:** modos libre, seguir, vuelo, guiado por el trazado y aéreo; pendiente de pulir transiciones y probarlo en dispositivos reales. |
| 3.5 | **Optimización y presupuesto de rendimiento** | 2 sem | Métricas medidas en dispositivos reales. **MVP:** instancing, tope de nazarenos, pausa fuera de pantalla, FXAA, medidor de FPS, perfiles auto/alta/baja, descenso automático de resolución, LOD bajo en los glTF, preferencia persistida y arranque en baja con ahorro; falta medir en gama media real. |
| 3.6 | **Prototipo de AR** (WebXR): ver el paso a tamaño real en un punto del recorrido | 3–5 sem | Demostrable en Android; iOS según soporte. **MVP:** `/3d/ar` con detección de WebXR, sesión inmersiva con hit-test, colocación del glTF, enlace por hermandad y paso (`?cofradia=&paso=`), previsualización 3D y fallback; falta probar en dispositivos reales y validar permisos de cámara. |
| 3.7 | **Guía de licencias y costes de teselas** ([GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md)) | 1 sem | Documento revisado por legal. **MVP:** [3D-LICENCIAS.md](./3D-LICENCIAS.md) con plantilla de permiso, registro técnico y checklist. |

**Riesgos:** coste de las 3D Tiles si hay mucho tráfico (poner tope de gasto y carga bajo interacción), derechos de imagen de los pasos, y que el 3D no aporte lo suficiente como para justificar su coste. **Criterio de cancelación:** si al terminar 3.2 la experiencia no mejora la comprensión del recorrido, se limita a la escena con un solo paso destacado y se invierte en F4.

**Esfuerzo total:** **12–20 semanas/persona**.

---

## 7. Fase 4 — Comunidad y sostenibilidad

**Objetivo:** convertirlo en un producto que la ciudad usa y que se puede mantener sin depender de voluntarismo.

**Ventana:** 2027–2028.

**Entregables:**

| # | Entregable | Esfuerzo | Criterio de aceptación |
|---|---|---|---|
| 4.1 | **Avisos push** por cofradía favorita (P01) | 3–4 sem | Notificación enviada y medida; opt-in > 30 % de usuarios con plan |
| 4.2 | **Pasaporte cofrade y logros** (P02) | 3–4 sem | Sellos verificables; compartir imagen. **MVP hecho:** sellos locales, progreso por día, 7 logros, compartir texto/URL y tarjeta PNG generada con Canvas. |
| 4.3 | **Reportes ciudadanos con moderación** (P03) | 5–6 sem | Cola de moderación, límites, política publicada. **MVP hecho:** formulario anónimo, rate limit por IP, moderación en el panel, publicación 6 h y retirada; falta histórico y política de uso publicada. |
| 4.4 | **API pública con tokens** (P10) | 3 sem | Documentación OpenAPI, 2 integraciones piloto (medio + bar). **MVP hecho:** OpenAPI 3.1, página `/api` y CORS; faltan tokens y las integraciones piloto. |
| 4.5 | **Multi-idioma ES/EN/FR** (P08) | 3–4 sem | UI y guía traducidas y revisadas. **MVP:** guías de visitante EN/FR con `hreflang` y enlaces a la app; falta traducir la interfaz completa y revisar el contenido. |
| 4.6 | **Rutas temáticas** (P05) | 3 sem | 4 rutas publicadas y probadas. **MVP hecho:** 5 rutas editoriales, paradas enlazadas al mapa y tramos precargados en el planificador. |
| 4.7 | **Modo hijos y accesibilidad auditiva** (P14, P15) | 4 sem | Contenido validado por una asociación. **MVP hecho:** guía familiar y aviso de proximidad con vibración; faltan avisos de saetas/bandas, subtítulos y revisión externa. |
| 4.8 | **Modelo de sostenibilidad**: patrocinios, comercio local, subvención | Continuo | Al menos una fuente de ingresos recurrente |
| 4.9 | **Gobernanza del dato**: quién publica, cómo se corrige, cómo se audita | 2 sem | Documento de gobernanza firmado |
| 4.10 | **Códigos QR en palcos y carteles** (P18) | 3 días | **MVP hecho:** generador `/qr` con rutas internas, temas claro/oscuro, descarga SVG y acceso desde cada ficha. |
| 4.11 | **Cómo llegar y aparcar** (P11) | 3 días | **MVP hecho:** `/llegar` con aparcamientos, tiempos a pie, rutas precargadas, taxi, tren y PMR; faltan ocupación y horarios de bus en tiempo real. |
| 4.12 | **Programa de mano imprimible** | 2 días | **MVP hecho:** `/programa` con horarios por día, QR y CSS de impresión; pendiente de maquetación PDF editorial. |
| 4.13 | **Analítica anónima de avisos** (P16, parcial) | 2 días | **MVP hecho:** `/admin/analitica` con recuentos por tipo, estado, punto, hora y día; faltan datos de afluencia reales y series históricas. |
| 4.14 | **Historial y restauración de publicaciones** | 2 días | **MVP hecho:** `/admin/publicaciones` con lista de versiones, comparación por campo y restauración como versión nueva auditada que también alinea el borrador; pendiente de diff visual de recorridos sobre el mapa. |
| 4.15 | **Tramos a pie de Mi plan** | 2 días | **MVP hecho:** distancia estimada, minutos de paseo y margen entre salidas con veredicto por tramo y enlace a la ruta real; pendiente de usar el grafo peatonal para el cálculo exacto sin abrir el planificador. |
| 4.16 | **Auditoría visible del panel** | 2 días | **MVP hecho:** `/admin/auditoria` paginada, filtros por acción y entidad, resumen legible y detalle JSON. Pendiente de exportación firmada para el Consejo. |
| 4.17 | **Enlaces para compartir Mi plan** | 1 día | **MVP hecho:** `/plan?cofradias=…` con validación de slugs, confirmación antes de modificar el plan, copia al portapapeles y Web Share; pendiente de acortador y vista previa social. |
| 4.18 | **Radar de calle** (`/cerca`) | 2 días | **MVP hecho:** distancia y rumbo a las cofradías en la calle, radio configurable, referencia del Arenal y actualización automática; pendiente de brújula del dispositivo y GPS real. |
| 4.19 | **Tokens de API (P10, parcial)** | 2 días | **MVP hecho:** `/admin/tokens` con hash SHA-256, prefijo visible, límite por minuto, contador de usos y revocación inmediata; la API acepta `Authorization: Bearer` y mantiene el acceso anónimo limitado. Pendiente de scopes por endpoint y facturación. |
| 4.20 | **Ajustes de lectura** | 1 día | **MVP hecho:** texto grande y alto contraste persistidos, aplicados antes del primer pintado y accesibles desde `/accesible` y el reloj. Pendiente de más niveles de zoom y prueba con lectores de pantalla. |
| 4.21 | **Guía en lectura fácil** (`/facil`) | 2 días | **MVP hecho:** contenido con frases cortas, glosario, consejos y lectura en voz alta con la voz del navegador. Pendiente de validación con asociaciones de personas con discapacidad intelectual. |
| 4.22 | **Búsqueda global** | 1 día | **MVP hecho:** `/buscar` con hermandades y páginas, tolerante a tildes, atajo Ctrl/Cmd+K y resultados accesibles; pendiente de búsqueda de calles y puntos del mapa. |

**Riesgos:** los reportes ciudadanos pueden desbordar la moderación (empezar con reportes **solo lectura** y moderación posterior, nunca publicación automática); el modelo comercial puede erosionar la credibilidad (transparencia total sobre locales adheridos); la sostenibilidad depende de un patrocinador ancla (Consejo, Ayuntamiento, Diputación, caja de ahorros).

**Esfuerzo total:** **16–26 semanas/persona**.

---

## 8. Fase 5 — Multi-ciudad

**Objetivo:** reutilizar la plataforma para otras Semanas Santas (San Fernando, El Puerto, Arcos, Sevilla…) o para otros eventos con recorridos y multitudes (procesiones, romerías, carnavales).

**Ventajas:** el modelo de datos ya es genérico (`Cofradia`, `Recorrido`, `Corte`, temporada). El trabajo está en:
- Parametrizar la ciudad (coordenadas, grafo peatonal, conjunto de hermandades).
- Configuración por despliegue (`NEXT_PUBLIC_CITY=jerez`) y tema visual.
- Acuerdos con cada Consejo (uno por ciudad).
- Soporte y operación en varias semanas santas (equipos distintos).

**Ventana:** 2028+. **Esfuerzo:** **10–20 semanas/persona** para la primera ciudad extra; 4–6 por cada adicional. **Condición previa:** haber cerrado 2027 con datos de uso y una institución satisfecha.

---

## 9. Dependencias entre fases

```mermaid
flowchart LR
    F0["F0 Demo"] --> F1["F1 Datos oficiales"]
    F1 --> F2["F2 GPS + backend"]
    F1 --> F3["F3 3D glTF"]
    F2 --> F4["F4 Comunidad"]
    F3 --> F4
    F4 --> F5["F5 Multi-ciudad"]

    A["Acuerdo Consejo"] --> F1
    B["Datos oficiales"] --> F1
    C["Presupuesto hardware"] --> F2
    D["Licencias glTF"] --> F3
    E["Marco legal/moderación"] --> F4
```

**Camino crítico para 2027:** acuerdo con el Consejo → datos oficiales → migración → ensayo → SS2027. El GPS es **paralelo** y no bloquea la publicación con datos oficiales.

---

## 10. Equipo mínimo recomendado

### Para llegar a SS2027 (F1 + piloto F2)

| Rol | Dedicación | Responsabilidad |
|---|---|---|
| **Tech lead / full-stack** | 1,0 | Arquitectura, backend incipiente, decisiones, revisión |
| **Frontend** | 1,0 | Páginas, accesibilidad, offline, panel |
| **Datos / GIS** | 0,5 | Dataset oficial, OSM, validación, georreferenciación |
| **Diseño UX/UI** | 0,5 | Accesibilidad, mobile-first, contenido visual |
| **Producto / comunidad** | 0,5 | Relación con el Consejo, priorización, contenidos, difusión |
| **Legal / privacidad** | 0,2 | Licencias, GDPR, términos de la API, acuerdos |
| **Operación de campo (SS)** | 0,5 (temporal) | Instalación de trackers, incidencias en directo |

**Total:** ~3,5–4 personas equivalentes a tiempo completo durante 4 meses (≈ **50–65 semanas/persona** entre F1 y el piloto de F2). Es realista con un equipo de 3–4 personas y 4 meses de calendario; no lo es con una sola persona.

### Perfil de 2028 en adelante

Añadir **backend engineer** a tiempo completo, **community manager**, y un **operador de datos** durante la Semana Santa. Valorar un **becario** de periodismo/comunicación para contenidos si hay financiación.

---

## 11. Hitos de validación con el Consejo

La validación no puede ser un trámite al final; tiene que ser un proceso con cuatro puertas.

| Puerta | Cuándo | Qué se valida | Quién firma | Si no se pasa |
|---|---|---|---|---|
| **V1 · Interés** | nov–dic 2026 | Que el proyecto les representa y quieren colaborar | Presidencia del Consejo | Se sigue como proyecto ciudadano no oficial |
| **V2 · Datos** | ene 2027 | Exactitud de horarios, itinerarios, pasos y textos | Secretaría + hermandades | Se publica con aviso de "provisional" |
| **V3 · Producto** | feb–mar 2027 | Que la app no dice nada incorrecto ni ofensivo; tono y estética | Comisión de la Semana Santa | Feature freeze y correcciones |
| **V4 · Directo** | mar 2027 (ensayo) | Que los cambios en vivo funcionan y quién los hace | Consejo + equipo | GPS solo en cofradías piloto |

**Buenas prácticas con la institución:**

- Enseñar el prototipo **antes** de pedir datos (ya está hecho).
- Nunca publicar un dato sin fuente; si el Consejo no lo confirma, se marca como provisional.
- Darles **acceso de lectura al panel** y una persona de contacto única.
- Ofrecerles la analítica de afluencia como contrapartida (P16).
- Dejar claro por escrito qué parte es de la app y qué parte es de cada hermandad (imágenes, escudos, textos).

---

## 12. Plan de comunicación y lanzamiento

### Antes de la Semana Santa

| Cuándo | Acción | Canal |
|---|---|---|
| Dic 2026 | Reunión con el Consejo y el Ayuntamiento; demo en vivo | Presencial |
| Ene 2027 | Nota de prensa local: "una app ciudadana para seguir la Semana Santa" | Medios locales (Diario de Jerez, La Voz, Onda Jerez) |
| Feb 2027 | Publicación de la web con datos oficiales y aviso de fuente | Web y redes |
| Mar 2027 (semana previa) | Vídeo de 60 s: "la Semana Santa en tu móvil"; QR en carteles | Instagram/TikTok/WhatsApp |
| 15–20 mar 2027 | Contacto con hostelería y hoteles; cartel con QR; modo kiosco | Presencial + digital |

### Durante la Semana Santa

- **Cuenta de incidencias:** una persona de guardia con el equipo técnico y el Consejo.
- **Comunicación diaria:** un post al día con la cofradía destacada y el resumen de uso (sin datos personales).
- **Escucha activa:** monitorizar redes y reportes; corregir datos en caliente con el panel.
- **No prometer** lo que no funciona; si el GPS falla, se comunica y se sigue con el simulador.

### Después

- **Retrospectiva** con métricas (§14), encuesta a usuarios y reunión con el Consejo.
- **Memoria** pública del proyecto (qué funcionó, qué no) — genera confianza para 2028.
- **Artículo técnico** para la comunidad (Next.js + Cesium + GPS en una Semana Santa) — atrae colaboradores.

---

## 13. Plan B: si las fechas no llegan

| Escenario | Qué se publica en SS2027 |
|---|---|
| **Sin acuerdo con el Consejo** (dic 2026) | Demo pulida con aviso claro de "datos de demostración", enfocada en la experiencia (mapa, rutas, 3D estilizado). Sin GPS. |
| **Con datos pero sin backend** (feb 2027) | Datos oficiales + simulación. Es una guía oficial-like muy buena; el "en vivo" se etiqueta como estimación por horario. |
| **Con backend pero sin trackers** (mar 2027) | API y WebSocket listos; el mapa en vivo usa el simulador. El piloto se traslada a 2028. |
| **Con 3 cofradías y no 12** | Se publica el modo híbrido y se comunica: "seguimiento GPS disponible en las cofradías X, Y, Z". |
| **Con todo a medias** | Se congela en F1: es mejor una app honesta y estable que una promesa rota en la noche grande. |

**Regla de oro:** es mejor **no** publicar una funcionalidad que publicarla mal. La credibilidad con el Consejo y con la ciudad es el activo más valioso del proyecto.

---

## 14. Qué se mide cada fase

| Fase | Métricas de salida |
|---|---|
| F0 | La demo funciona en 3 dispositivos; tiempo de carga < 3 s; 0 errores de consola |
| F1 | Dataset con 0 errores de validación; Lighthouse accesibilidad ≥ 95; 10 rutas validadas a mano; panel usado por 2 personas del Consejo |
| F2 | p95 de frescura de posición ≤ 30 s; 0 caídas en el ensayo; 3–6 cofradías con GPS; tasa de fallback < 20 % |
| F3 | 30 fps en móvil gama media; 2–3 glTF < 8 MB; 0 quejas de mareo en pruebas |
| F4 | DAU/MAU, notificaciones opt-in > 30 %, reportes moderados < 2 h, 2 integraciones de API, 1 fuente de ingresos |
| F5 | Una ciudad extra operativa en una Semana Santa completa |

Los KPIs de producto completos están en [PLAN-TECNICO.md](./PLAN-TECNICO.md) (§éxito y métricas).

---

### Documentos relacionados

- [PLAN-TECNICO.md](./PLAN-TECNICO.md) — plan técnico y KPIs.
- [FUNCIONALIDADES.md](./FUNCIONALIDADES.md) — qué significa P01, P02, etc.
- [ARQUITECTURA.md](./ARQUITECTURA.md) — arquitectura por fases.
- [API-POSICIONES.md](./API-POSICIONES.md) — contrato del backend de F2.
- [DATOS.md](./DATOS.md) — proceso de datos oficiales de F1.
- [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md) — requisitos de F3.
