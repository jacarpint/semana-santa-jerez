# Datos oficiales de la Semana Santa de Jerez 2026

Este documento describe cómo se construye el dataset de la aplicación a partir de
las fuentes oficiales de 2026 y cómo actualizarlo para 2027.

> La app usa el programa de 2026 como **base** para simular 2027 (el calendario de
> 2027 es el 20–28 de marzo, con el Sábado de Pasión el día 20). No es el programa
> oficial de 2027: antes de publicar hay que sustituir las fuentes y regenerar.

## 1. Fuentes utilizadas

| Fuente | Contenido | Uso |
|---|---|---|
| *Horarios e Itinerarios de la Semana Santa de Jerez 2026* (Unión de Hermandades) | 46 fichas: nombre completo, templo, orden de paso, tiempo de paso, número de pasos, itinerario completo de calles y tabla de controles horarios (salida, Aladro, Asunción, Catedral, fuera Catedral y entrada, con paso de la cruz y del último paso) | Estructura de cofradías, recorridos y horarios |
| *Horarios Sincronizados SS Jerez 2026* | Tabla horaria por calles principales para cada día | Referencia y contraste de los controles |
| [Mapa de Servicios del Ayuntamiento de Jerez](https://www.jerez.es/semanasanta) | KML con servicios sanitarios, desfibriladores, pasos de peatones, zonas PMR, aseos públicos y puestos de comida | Puntos de interés de tipo servicio |
| [Ayuntamiento de Jerez · Semana Santa](https://www.jerez.es/semanasanta) | Información práctica, accesibilidad, movilidad y enlaces a la app municipal | Contenido de la guía |
| OpenStreetMap (Overpass) | Callejero y plazas del término municipal de Jerez | Georreferenciación de calles y templos |
| Diario de Jerez (KML de las fichas 2026) | Geometría publicada de ida, carrera oficial y vuelta, con hitos de cruz y último paso | Trazado principal de cada recorrido |
| Valhalla (servidor público de rutas) | Rutas peatonales | Geometría de respaldo y relleno de tramos que falten en el KML |
| Open-Meteo | Meteorología | Tarjeta del tiempo |

## 2. Cadena de generación

```
PDF oficial 2026 ──► extracción de texto (pdf-parse)
                        └─► parseo de fichas: día, nombre, templo, pasos,
                            tiempo de paso, itinerario y controles horarios
                                └─► geocodificación contra OSM (matching difuso)
                                        └─► geometría peatonal (Valhalla, tramos de 10 puntos)
                                                └─► fusión con KML del Diario de Jerez
                                                        └─► reparto de tiempos entre controles
                                                                └─► src/lib/data/*.ts
```

- Los **controles horarios oficiales** (cruz de guía y último paso) son las anclas
  temporales: la cabeza del cortejo llega a cada control a la hora de la cruz y
  la cola a la hora del último paso.
- La carrera oficial se interpreta como **Plaza Aladro → Plaza de la Asunción →
  Catedral**. `carreraInicio` es Aladro, `estacion` es la Catedral, `carreraFin`
  es la salida de la cabeza y `encierro` es la entrada del último paso. La salida
  y la recogida de la cruz se guardan por separado.
- Entre controles, el tiempo se reparte **en proporción a la distancia real** de la
  geometría; por eso las horas de paso intermedias son una interpolación, no un
  dato oficial punto a punto.
- La geometría se simplifica (~170 puntos por cofradía) para que el mapa y el
  bundle sigan siendo ligeros. Se cachea en `scripts/data/valhalla/` y se indexa
  por un hash de los waypoints: si cambia la geocodificación, no se reutiliza una
  geometría antigua.

## 3. Ficheros generados

| Fichero | Contenido |
|---|---|
| `src/lib/data/cofradias.ts` | 46 cofradías con horario, recorrido (hitos con lat/lon/minuto), pasos, colores, emblema y textos |
| `src/lib/data/templos-2026.ts` | 46 puntos de templos de salida |
| `src/lib/data/servicios-2026.ts` | 43 servicios municipales del KML |
| `src/lib/data/recomendados.ts` | 10 puntos recomendados con las hermandades que pasan cerca (calculado por proximidad) |
| `scripts/data/` | JSON intermedio: fichas parseadas, calles geocodificadas, templos y KML |

Los ficheros llevan la cabecera `FICHERO GENERADO: no editar a mano`.

## 4. Decisiones y límites

- **Horarios**: se aplican las horas de 2026 al calendario de 2027 tal cual; si en
  2027 cambia el orden de paso o algún horario, hay que actualizarlo.
- **Colores y arte**: los colores son una aproximación editorial (el programa no
  los incluye) y la autoría de los pasos está pendiente de validar. La app lo
  indica en la ficha.
- **Hermandades y nazarenos**: el programa no publica cifras de hermanos; se
  estiman a partir del tiempo de paso (≈6 nazarenos/minuto) y se marcan como
  estimación. El 3D usa esas cifras para dimensionar el cortejo.
- **Geocodificación**: OSM no tiene todas las calles con el nombre del programa
  (Plaza del Mamelón, Santo Ángel, algunos pasajes…). Esos puntos se resuelven con
  alias manuales o se omiten; la geometría se apoya en Valhalla, así que el trazado
  sigue siendo coherente aunque falte un punto intermedio.
- **Templos**: si el geocoder encuentra una iglesia homónima lejana, el templo se
  ancla al inicio real del itinerario.
- **Cortes de tráfico**: los cortes fijos y dinámicos son una capa de simulación
  sobre el grafo peatonal de centro; no son los cortes reales del Ayuntamiento.

## 5. Cómo actualizar a 2027

1. Descargar los PDF de *Horarios e Itinerarios* y *Horarios Sincronizados* de 2027
   y el KML de servicios del Ayuntamiento.
2. Sustituirlos en `.tmp/sources/` y ajustar `DEMO_YEAR`/`DEMO_DAYS` en
   `src/lib/demo-clock.ts` si cambia el calendario.
3. Ejecutar la cadena: extracción de PDF → `parse-final.mjs` → geocodificación
   (`fetch-osm-area.mjs`, `geo-final.mjs`) → `npm run datos:todo` (descarga los
   KML del diario, genera, fusiona y valida). Si los KML ya están descargados,
   basta `npm run datos`.
4. Revisar los avisos de `npm run datos:validate` (templos ajustados, calles sin
   resolver, saltos de trazado, velocidades fuera de rango) y `npm test`.
5. Regenerar capturas y la presentación si se publican.

El generador (`scripts/datos/generate.mjs`) y el validador
(`scripts/datos/validate.mjs`) ya están versionados. La caché de Valhalla y los
JSON intermedios viven en `scripts/data/`.

## 6. Edición desde el panel

Además de la cadena de scripts, la app incluye un panel en `/admin` con
**PGlite + Drizzle** para un único administrador. Permite editar horarios,
controles, cortejo, itinerario y trazado sin tocar TypeScript. En
`/admin/importar` acepta un **JSON completo** o un **CSV parcial por `slug`**
(censos, nombres, tiempo de paso y emblema); el CSV se puede descargar desde el
mismo panel para editarlo en Excel. Al publicar:

- escribe `public/data/temporada/2027/latest.json` y `vN.json`;
- en desarrollo, reescribe `src/lib/data/cofradias.ts` como semilla;
- registra la publicación y la auditoría en la base de datos.

La app pública lee `latest.json` en cada petición (caché de 5 s): los cambios se
sirven **sin reconstruir ni redesplegar**. `GET /api/estado` indica la versión
activa y `POST /api/admin/publicar` permite publicar desde un cron o script con
la cabecera `x-carrera-secret`.

En producción, PGlite necesita un volumen persistente. Define `PGLITE_DATA_DIR`
y, si `public/` es de solo lectura, `CARRERA_DATA_DIR` apuntando a un volumen
escribible. La validación sigue siendo la misma: `npm run datos:validate`.
