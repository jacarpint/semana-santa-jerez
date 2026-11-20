# Catálogo de funcionalidades y propuestas

**Proyecto:** Carrera Oficial · Semana Santa de Jerez de la Frontera
**Versión del documento:** 1.0
**Fecha:** 20 de noviembre de 2026
**Código de referencia:** prototipo `0.1.0`
**Ámbito:** inventario de lo implementado y backlog priorizado de funcionalidades nuevas..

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
| 9 | **Estados de cofradía** (`antes` / `en-la-calle` / `en-carrera` / `volviendo` / `recogida`) con textos y tonos | `src/lib/status.ts`, `src/components/cofradias/StatusChip.tsx` | Incluye "Sale en 45 min", "Encierro en 20 min". |
| 10 | **Línea temporal del día** (salidas, carrera, encierros ordenados) | `src/lib/data/timeline.ts`, `src/components/cofradias/CofradiaTimeline.tsx` | Próximo hito y resumen momentáneo. |
| 11 | **Cortes de calle** fijos (carrera oficial, obras) y dinámicos (radio de 130 m alrededor de cabeza/cola) | `src/lib/data/streets.ts` (`getCortesActivos`) | Los dinámicos se recalculan en cada consulta. |
| 12 | **Planificador de rutas sin cortes** con Dijkstra ponderado | `src/lib/routing.ts` | Evita aristas cortadas; reintenta cruzando cortes con aviso si no hay alternativa. |
| 13 | **Modo silla de ruedas** (excluye tramos con escalones) | `src/lib/routing.ts`, `GraphEdge.escalones` | 6 aristas marcadas como no accesibles. |
| 14 | **Mi plan**: guardar cofradías favoritas en el dispositivo | `src/lib/plan-store.ts`, `src/components/plan/PlanToggle.tsx` | `localStorage` + `useSyncExternalStore`; sin cuenta. |
| 15 | **PWA instalable + funcionamiento offline básico** | `src/app/manifest.ts`, `public/sw.js`, `src/components/shell/PwaRegister.tsx` | Navegación *network-first* con caché de respaldo; estáticos *cache-first*; `/api` nunca se cachea. |
| 16 | **SEO técnico**: metadata, Open Graph, `robots.txt`, `sitemap.xml` con fichas, página 404 temática | `src/app/layout.tsx`, `robots.ts`, `sitemap.ts`, `not-found.tsx` | Pendiente unificar dominio (§8 de [ARQUITECTURA.md](./ARQUITECTURA.md)). |
| 17 | **API pública simulada** de posiciones, cortes, hermandades y clima | `src/app/api/{positions,closures,cofradias,weather}/route.ts` | CORS abierto en lectura; base del contrato `/v1`. |
| 18 | **Diseño responsive "noche cofrade"** con navegación inferior en móvil | `src/app/globals.css`, `TopNav`, `BottomNav` | Foco visible, `prefers-reduced-motion`, `aria-label`, contraste cuidado. |
| 19 | **Tests unitarios** de calendario, simulador y rutas | `src/lib/__tests__/{demo-clock,simulator,routing}.test.ts` | Vitest, entorno Node, `pool: "threads"`. |
| 20 | **Aviso de datos de demostración** en todas las vistas con horarios | `DemoNotice` en `src/components/ui/index.tsx` | Regla del proyecto: obligatorio mientras la temporada no sea oficial. |
| 21 | **Mapa 2D en vivo** con MapLibre: posiciones, cortes, puntos recomendados, leyenda, capas, *time scrubber* y ficha rápida | `src/app/mapa/page.tsx`, `src/components/map/{LiveMap,MapLegend,LiveFeed,ClosureList,TimeScrubber,CofradiaQuickCard}.tsx`, `src/lib/live/snapshot.ts` | Panel lateral en escritorio y hoja inferior en móvil; sigue el reloj de la app. |
| 22 | **Guía práctica** (cómo llegar, dónde colocarte, vocabulario, tiempo, accesibilidad, preguntas frecuentes, activación de la 3D) | `src/app/guia/page.tsx` | Contenido editorial + datos de puntos y clima. |
| 23 | **Página "Mi plan"** con la agenda de las cofradías guardadas | `src/app/plan/page.tsx`, `src/components/plan/PlanView.tsx` | Usa `plan-store.ts` (localStorage). |
| 24 | **Snapshot del día** como capa de datos única para mapa y rutas | `src/lib/live/snapshot.ts` (`getDiaSnapshot`) | Punto preparado para sustituir el simulador por GPS real. |
| 25 | **Planificador de rutas interactivo**: origen/destino (punto del catálogo o coordenada del mapa), modo peatonal/silla, mapa con la ruta y resultado con calles, minutos y avisos | `src/app/rutas/page.tsx`, `src/components/routes/{PointSelect,RouteMap,RouteResult}.tsx`, `src/lib/live/endpoints.ts` | La hora de salida es la del reloj de la app (real o simulado). |
| 26 | **Vista 3D** con Cesium sobre Google Photorealistic 3D Tiles y fallback estilizado sin clave; nazarenos y pasos procedurales, recorridos y cortes sobre la escena | `src/app/3d/page.tsx`, `src/components/three-d/`, `src/lib/three-d/plan.ts` | Con clave carga el Jerez fotorrealista; sin clave funciona el modo estilizado. |

---

## 3. Qué queda pendiente de integración

A 20/11/2026 **todas las rutas de la navegación están integradas** (`/`, `/mapa`, `/cofradias`, `/cofradias/[slug]`, `/rutas`, `/3d`, `/guia`, `/plan`) y `npm run typecheck` + `npm test` (28 tests) pasan. Lo que queda por hacer no es UI, sino producto: **datos oficiales, GPS real, backend, panel y push**, que corresponden a las fases 1–4 del [ROADMAP.md](./ROADMAP.md) y a las propuestas de §5.

El contrato de desarrollo en paralelo que se usó para construir la app está en `docs/CONTRATO-DESARROLLO.md`.

---

## 4. Resumen de propuestas

Prioridad referida a la temporada 2027; las propuestas marcadas con fase posterior se posponen deliberadamente. Las 24 propuestas están desarrolladas en §5.

| ID | Propuesta | Valor principal | MoSCoW | Talla | Fase |
|---|---|---|---|---|---|
| P01 | **Avisos push por cofradía favorita** (salida, carrera, encierro, retrasos) | No perderse a "tu" cofradía | **M** | M | 2 |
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

> Además de las 24 propuestas, el backlog incluye mejoras menores que no llegan a ficha propia: favoritos en el mapa, compartir una cofradía por WhatsApp con imagen OG dinámica, enlace "cómo llegar" a Google/Apple Maps, historial de años anteriores, y aviso de "tu cofradía ha encerrado".

---

## 5. Fichas de las propuestas

Cada ficha indica **qué es**, **por qué merece la pena**, **qué riesgo tiene** y **cuándo entra**.

### P01 · Avisos push por cofradía favorita

- **Qué:** notificaciones (Web Push) cuando una cofradía guardada en "Mi plan" sale del templo, entra en carrera oficial, sale de la Catedral o encierra, con margen configurable (p. ej. 30 min antes de la salida). También aviso de retraso si el backend detecta desviación > 15 min.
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
- **Riesgo:** traducir 12 fichas + guía es contenido editorial; una traducción mala resta credibilidad. Hay que elegir qué se traduce (UI y guía sí; historia de hermandades, revisar).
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
6. **Español de Jerez:** microcopy cuidado, sin anglicismos innecesarios. "Salida", "carrera oficial", "encierro", "madrugada", "estación de penitencia".
7. **Trazabilidad:** cada funcionalidad aprobada tiene su ticket, su criterio de aceptación y su medición de éxito (ver KPIs en [PLAN-TECNICO.md](./PLAN-TECNICO.md)).

---

### Documentos relacionados

- [PLAN-TECNICO.md](./PLAN-TECNICO.md) — plan técnico y KPIs.
- [ARQUITECTURA.md](./ARQUITECTURA.md) — cómo encajan las piezas.
- [ROADMAP.md](./ROADMAP.md) — cuándo entra cada propuesta.
- [DATOS.md](./DATOS.md) — requisitos de datos de cada funcionalidad.
- [API-POSICIONES.md](./API-POSICIONES.md) — contrato para P01, P03, P04, P10 y P23.
