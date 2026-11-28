# Contrato de posiciones en vivo (GPS real)

**Proyecto:** Carrera Oficial · Semana Santa de Jerez de la Frontera
**Versión del documento:** 1.0
**Fecha:** 20 de noviembre de 2026
**Código de referencia:** prototipo `0.1.0`
**Ámbito:** contrato REST + WebSocket para sustituir el simulador por posiciones GPS reales, e implementación del proveedor `GPS remoto` en el frontend.

> **API pública implementada:** la app documenta el contrato actual en [`/api`](../src/app/api/page.tsx) y publica OpenAPI 3.1 en `/api/openapi`. Este documento describe el contrato objetivo con GPS real, no solo la demo.

---

## Índice

1. [Objetivo y alcance](#1-objetivo-y-alcance)
2. [Estado actual: lo que ya existe](#2-estado-actual-lo-que-ya-existe)
3. [Principios del contrato v1](#3-principios-del-contrato-v1)
4. [API REST](#4-api-rest)
5. [API WebSocket](#5-api-websocket)
6. [Modelo de posición](#6-modelo-de-posición)
7. [Autenticación y autorización](#7-autenticación-y-autorización)
8. [Frecuencia, precisión y suavizado](#8-frecuencia-precisión-y-suavizado)
9. [Tolerancia a fallos](#9-tolerancia-a-fallos)
10. [Implementación del proveedor `GPS remoto` en el frontend](#10-implementación-del-proveedor-gps-remoto-en-el-frontend)
11. [Versionado y compatibilidad](#11-versionado-y-compatibilidad)
12. [Semántica de errores](#12-semántica-de-errores)
13. [Seguridad y privacidad](#13-seguridad-y-privacidad)
14. [Observabilidad y SLO](#14-observabilidad-y-slo)
15. [Plan de adopción y pruebas de contrato](#15-plan-de-adopción-y-pruebas-de-contrato)
16. [Apéndice A. Filtro de Kalman ligero](#apéndice-a-filtro-de-kalman-ligero)
17. [Apéndice B. Checklist de integración](#apéndice-b-checklist-de-integración)

---

## 1. Objetivo y alcance

Hoy las posiciones de los cortejos **se calculan**, no se reciben: `getEstadoEnVivo(cofradia, when)` interpola entre los hitos del recorrido usando el reloj de la app. El objetivo de este documento es definir el contrato que permitirá alimentar la misma interfaz con **posiciones reales** enviadas por los dispositivos GPS de los pasos (o por los servicios municipales), sin reescribir los componentes.

Dos piezas:

1. **Contrato servidor** (REST + WebSocket) que publicará el backend propio. Es la especificación de `/v1` descrita aquí.
2. **Contrato cliente** (`PositionProvider`) que permite intercambiar simulador y GPS remoto sin que las páginas se enteren.

**Fuera de alcance:** hardware GPS, instalación de balizas, firmware de los trackers y el procedimiento operativo de las hermandades. Se mencionan solo como dependencias.

> **Honestidad sobre el estado.** Lo implementado en el prototipo son tres endpoints *simulados* (`/api/positions`, `/api/closures`, `/api/cofradias`) con la forma que el backend real deberá respetar, y dos variables de entorno reservadas (`NEXT_PUBLIC_LIVE_POSITIONS_URL`, `NEXT_PUBLIC_LIVE_POSITIONS_MODE`). **No existe todavía** ni backend, ni WebSocket, ni `PositionProvider`. Todo lo marcado como `/v1` es especificación, no código.

---

## 2. Estado actual: lo que ya existe

### 2.1 Endpoints simulados (implementados)

| Endpoint | Fichero | Semántica |
|---|---|---|
| `GET /api/positions?day=<DayId>&time=HH:MM` | `src/app/api/positions/route.ts` | Estado de las 12 cofradías en el instante indicado. También acepta `?at=<ISO-8601>`. `dynamic = "force-dynamic"`, `Cache-Control: no-store`, `Access-Control-Allow-Origin: *`. |
| `GET /api/closures?day=<DayId>&time=HH:MM` | `src/app/api/closures/route.ts` | Cortes activos (fijos + dinámicos) en ese instante. Mismo esquema de parámetros. |
| `GET /api/cofradias` · `GET /api/cofradias?id=<slug>` | `src/app/api/cofradias/route.ts` | Listado y detalle de hermandades con `horasDePaso`. `revalidate = 3600`, caché `s-maxage=3600`. |

### 2.2 Forma de `GET /api/positions` (contrato base)

```json
{
  "source": "simulated",
  "mode": "demo",
  "generatedAt": "2026-11-20T16:30:00.000Z",
  "at": "2027-03-27T20:10:00.000Z",
  "dia": "sabado-santo",
  "hora": "21:10",
  "resumen": { "total": 12, "enLaCalle": 1, "enCarrera": 0 },
  "cofradias": [
    {
      "id": "la-esperanza",
      "slug": "la-esperanza",
      "nombre": "La Esperanza",
      "dia": "sabado-santo",
      "estado": "en-la-calle",
      "posicion": { "lat": 36.6869, "lon": -6.1373 },
      "cola": { "lat": 36.6841, "lon": -6.1372 },
      "progreso": 0.412,
      "hitoSiguiente": "Calle Larga",
      "minutosParaSalida": 0,
      "minutosParaRecogida": 290,
      "horario": { "salida": "20:30", "carreraInicio": "22:15", "carreraFin": "23:00", "recogida": "02:00" },
      "ventana": {
        "salida": "2027-03-27T19:30:00.000Z",
        "recogida": "2027-03-28T01:00:00.000Z"
      }
    }
  ]
}
```

Decisiones de esta forma que el backend real **debe conservar**:

- `source` distingue `"simulated"` de `"gps"` (y `"official"` si los datos son oficiales).
- Las fechas absolutas van en **ISO-8601 UTC**; `hora` es el HH:MM local de Jerez (Europe/Madrid).
- `estado` usa exactamente el enum `EstadoCofradia` de `src/lib/types.ts`.
- `posicion`/`cola` son `null` cuando la cofradía no está en la calle, nunca se omiten.
- `progreso` va redondeado a 3 decimales (evita ruido en la UI y en las respuestas).

### 2.3 Capa de datos que ya prepara la sustitución

`src/lib/live/snapshot.ts` expone `getDiaSnapshot(day, when): DiaSnapshot`, que agrupa en **una sola llamada** todo lo que necesitan el mapa y las rutas: cofradías del día, cortejos en la calle, cortes activos, puntos recomendados del día y próximo hito. Las páginas (`/mapa`) consumen ese snapshot, no el simulador directamente. Cuando exista el backend GPS, la sustitución se hace **en esta capa** (o detrás de una interfaz `PositionProvider` equivalente), no en los componentes.

`src/lib/live/endpoints.ts` resuelve además la conversión entre un punto de interés/coordenada del mapa y los extremos del planificador de rutas (`ExtremoRuta`), que es la entrada natural de P23 ("llegar a tiempo").

### 2.4 Variables de entorno reservadas

```dotenv
# .env.example — ya presentes, aún sin código que las lea
NEXT_PUBLIC_LIVE_POSITIONS_URL=
NEXT_PUBLIC_LIVE_POSITIONS_MODE=simulated
```

| Variable | Valores | Uso previsto |
|---|---|---|
| `NEXT_PUBLIC_LIVE_POSITIONS_MODE` | `simulated` \| `hybrid` \| `gps` | Selecciona el `PositionProvider` activo. |
| `NEXT_PUBLIC_LIVE_POSITIONS_URL` | URL base (https/wss) | Base del backend `/v1`. Vacío ⇒ simulador. |

Al ser `NEXT_PUBLIC_*`, la URL y el modo quedan expuestos en el bundle del cliente. Es aceptable para una URL pública de lectura; **nunca** debe contener tokens. Los secretos de escritura (ingesta GPS) viven solo en el backend.

---

## 3. Principios del contrato v1

1. **Lectura pública, escritura autenticada.** Cualquiera puede leer posiciones; solo los dispositivos autorizados pueden publicarlas.
2. **La app funciona sin backend.** Si `/v1` no responde, el frontend cae al simulador y lo indica en la UI (`source: "simulated"`).
3. **Un solo modelo de posición para todas las fuentes.** Simulador, GPS e histórico comparten el mismo objeto. La UI no distingue por origen.
4. **Aditivo, nunca rupturista.** Añadir campos es compatible; quitarlos o cambiar tipos requiere `/v2`.
5. **Idempotencia y reloj.** Cada posición lleva `timestamp` del dispositivo y `receivedAt` del servidor. El servidor manda; el cliente corrige deriva.
6. **Sin datos personales.** Se publica la posición del **paso**, nunca la del portador ni datos de los costaleros.

---

## 4. API REST

Base: `https://api.carrera-oficial-jerez.es/v1` (propuesta). Todas las respuestas son `application/json; charset=utf-8`.

### 4.1 `GET /v1/positions`

Estado actual de todos los cortejos.

**Parámetros**

| Parámetro | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `at` | ISO-8601 | No | Instante de consulta (histórico o simulación). Sin `at`, se usa "ahora". |
| `day` | `DayId` | No | Atajo de demo: día de la temporada. Solo válido si `season` está activa. |
| `time` | `HH:MM` | No | Hora local junto a `day`. |
| `season` | `YYYY` | No | Temporada. Por defecto, la activa. |
| `states` | CSV | No | Filtra por estado: `en-la-calle,en-carrera,volviendo`. |
| `include` | CSV | No | Datos extra: `track` (últimos N puntos), `closures` (cortes asociados). |

**Respuesta 200**

```json
{
  "source": "gps",
  "mode": "live",
  "season": "2027",
  "datasetHash": "sha256:9f2c…",
  "generatedAt": "2027-03-27T20:10:04.512Z",
  "at": "2027-03-27T20:10:00.000Z",
  "resumen": { "total": 12, "enLaCalle": 3, "enCarrera": 1, "sinSenal": 0 },
  "cofradias": [
    {
      "id": "la-esperanza",
      "slug": "la-esperanza",
      "nombre": "La Esperanza",
      "dia": "sabado-santo",
      "estado": "en-la-calle",
      "posicion": { "lat": 36.68689, "lon": -6.13731, "accuracyM": 8, "heading": 214, "speedMps": 0.9 },
      "cola": { "lat": 36.68412, "lon": -6.13722, "accuracyM": 11 },
      "progreso": 0.412,
      "hitoSiguiente": "Calle Larga",
      "minutosParaSalida": 0,
      "minutosParaRecogida": 290,
      "calidad": "buena",
      "ultimaActualizacion": "2027-03-27T20:09:51.000Z",
      "horario": { "salida": "20:30", "carreraInicio": "22:15", "carreraFin": "23:00", "recogida": "02:00" }
    }
  ]
}
```

**Errores:** `400 invalid_parameter`, `404 season_not_found`, `410 season_closed` (temporada pasada sin histórico habilitado), `429 rate_limited`, `503 upstream_unavailable`.

**Caché:** `Cache-Control: no-store` para `source: "gps"`; `public, s-maxage=5, stale-while-revalidate=10` para `source: "simulated"`.

### 4.2 `GET /v1/cofradias/:id/track`

Trazado recorrido por una cofradía en una ventana temporal. Es la base del "rastro" del mapa y de la auditoría posterior.

| Parámetro | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `from` | ISO-8601 | No | Inicio del track. Por defecto, la salida. |
| `to` | ISO-8601 | No | Fin del track. Por defecto, ahora (o la recogida). |
| `maxPoints` | int (≤ 2000) | No | Decimación por distancia (mínimo 10 m). Por defecto 500. |
| `format` | `json` \| `geojson` | No | `geojson` devuelve `LineString` con propiedades por punto. |

**Respuesta 200 (`format=json`)**

```json
{
  "cofradiaId": "la-esperanza",
  "slug": "la-esperanza",
  "season": "2027",
  "from": "2027-03-27T19:30:00.000Z",
  "to": "2027-03-27T20:10:00.000Z",
  "points": [
    { "lat": 36.68672, "lon": -6.13518, "timestamp": "2027-03-27T19:30:12.000Z", "heading": 195, "accuracyM": 7 },
    { "lat": 36.68655, "lon": -6.13531, "timestamp": "2027-03-27T19:30:42.000Z", "heading": 201, "accuracyM": 9 }
  ],
  "distanciaM": 1240,
  "puntos": 84,
  "decimado": true
}
```

**Errores:** `404 cofradia_not_found`, `416 range_not_satisfiable` (rango invertido), `400 too_many_points`.

### 4.3 `GET /v1/closures`

Cortes activos, fijos y dinámicos.

| Parámetro | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `at` | ISO-8601 | No | Instante de consulta. |
| `cofradiaId` | string | No | Solo los cortes asociados a esa cofradía. |
| `fixed` | bool | No | `true` solo fijos, `false` solo dinámicos. |

**Respuesta 200**

```json
{
  "source": "gps",
  "season": "2027",
  "at": "2027-03-27T20:10:00.000Z",
  "total": 3,
  "closures": [
    {
      "id": "corte-carrera-oficial",
      "street": "Carrera oficial (Plaza Aladro–Catedral)",
      "edgeIds": ["e-arenal-consistorio", "e-consistorio-encarnacion"],
      "from": "17:00",
      "to": "02:30",
      "reason": "Carrera oficial: paso de cofradías y palcos",
      "cofradiaIds": [],
      "fixed": true,
      "reopenEta": "02:30"
    },
    {
      "id": "corte-la-esperanza",
      "street": "Calle Larga",
      "edgeIds": ["e-casinos-cruceLarga", "e-cruceLarga-larga"],
      "from": "20:09",
      "to": "02:00",
      "reason": "Paso de La Esperanza",
      "cofradiaIds": ["la-esperanza"],
      "fixed": false,
      "reopenEta": "20:34"
    }
  ]
}
```

**Nota:** `reopenEta` es una **estimación** (hoy `when + 25 min` en `getCortesActivos`). El backend real debe calcularla con la velocidad del cortejo y la longitud de la calle.

### 4.4 `GET /v1/health`

Sonda de vida y de frescura de datos.

```json
{
  "status": "ok",
  "version": "1.0.0",
  "uptimeSec": 86400,
  "season": "2027",
  "sources": {
    "gps": { "status": "ok", "ultimaPosicionHaceSec": 12, "dispositivosActivos": 9, "dispositivosEsperados": 12 },
    "simulator": { "status": "degraded", "motivo": "modo hybrid" }
  },
  "checks": [
    { "name": "postgres", "status": "ok", "latencyMs": 3 },
    { "name": "redis", "status": "ok", "latencyMs": 1 },
    { "name": "ingest-queue", "status": "ok", "depth": 0 }
  ]
}
```

`status` global: `ok` \| `degraded` \| `down`. Un `degraded` indica que hay datos pero no de todas las fuentes; la app debe seguir funcionando.

### 4.5 Endpoints de apoyo (fase 2, opcionales)

| Endpoint | Uso |
|---|---|
| `GET /v1/cofradias` | Catálogo con horarios (ya existe simulado en `/api/cofradias`). |
| `GET /v1/season/:year` | Metadata de temporada y `datasetHash`. |
| `GET /v1/events?since=` | Recuperación de eventos perdidos tras una reconexión (`Last-Event-ID`). |

---

## 5. API WebSocket

### 5.1 Conexión

```
wss://api.carrera-oficial-jerez.es/v1/stream?season=2027&token=<opcional>
```

- Protocolo: W3C WebSocket sobre TLS (obligatorio `wss` en producción).
- Autenticación de lectura **opcional** (token de API para medios); si no hay token, límite de conexiones por IP y sin histórico.
- Heartbeat: el servidor envía `ping` cada 25 s; el cliente responde `pong` en menos de 5 s. Sin respuesta en 2 ciclos, el servidor cierra con `4001`.
- Compresión `permessage-deflate` activada.

### 5.2 Mensajes del cliente

```json
{ "type": "subscribe", "topics": ["positions", "closures", "milestones"], "cofradias": ["la-esperanza", "el-nazareno"] }
```

```json
{ "type": "unsubscribe", "topics": ["milestones"] }
```

`cofradias` vacío u omitido = todas. `topics` admite `positions`, `closures`, `milestones`.

### 5.3 Eventos del servidor

Todos los eventos comparten envoltorio:

```json
{
  "id": "01HQ8Z3K9V2",
  "type": "position.updated",
  "ts": "2027-03-27T20:10:04.512Z",
  "seq": 18452,
  "data": { }
}
```

`id` es monotónico y **reanudable**: el cliente reconecta con `?since=<id>` y recibe los eventos perdidos (ventana de 10 min; si es más antiguo, recibe `resync.required` y hace un `GET /v1/positions`).

#### `position.updated`

```json
{
  "id": "01HQ8Z3K9V2",
  "type": "position.updated",
  "ts": "2027-03-27T20:10:04.512Z",
  "seq": 18452,
  "data": {
    "cofradiaId": "la-esperanza",
    "slug": "la-esperanza",
    "posicion": { "lat": 36.68689, "lon": -6.13731, "accuracyM": 8, "heading": 214, "speedMps": 0.9 },
    "cola": { "lat": 36.68412, "lon": -6.13722, "accuracyM": 11 },
    "progreso": 0.412,
    "hitoActual": "Calle Larga",
    "hitoSiguiente": "Rotonda de los Casinos",
    "timestamp": "2027-03-27T20:09:51.000Z",
    "receivedAt": "2027-03-27T20:10:04.480Z",
    "source": "gps",
    "calidad": "buena"
  }
}
```

#### `cofradia.salida`

```json
{
  "id": "01HQ8Z4A1B7",
  "type": "cofradia.salida",
  "ts": "2027-03-27T19:30:02.000Z",
  "seq": 18390,
  "data": {
    "cofradiaId": "la-esperanza",
    "slug": "la-esperanza",
    "horaProgramada": "20:30",
    "horaReal": "2027-03-27T19:30:02.000Z",
    "desviacionMin": 0
  }
}
```

#### `cofradia.recogida`

```json
{
  "id": "01HQ9A0C7D2",
  "type": "cofradia.recogida",
  "ts": "2027-03-28T01:02:41.000Z",
  "seq": 21503,
  "data": {
    "cofradiaId": "la-esperanza",
    "slug": "la-esperanza",
    "horaProgramada": "02:00",
    "horaReal": "2027-03-28T01:02:41.000Z",
    "desviacionMin": -57
  }
}
```

#### `closure.created`

```json
{
  "id": "01HQ8Z4B2C9",
  "type": "closure.created",
  "ts": "2027-03-27T20:09:30.000Z",
  "seq": 18400,
  "data": {
    "corte": {
      "id": "corte-la-esperanza",
      "calle": "Calle Larga",
      "edgeIds": ["e-casinos-cruceLarga", "e-cruceLarga-larga"],
      "motivo": "Paso de La Esperanza",
      "cofradiaIds": ["la-esperanza"],
      "fijo": false
    },
    "reopenEta": "2027-03-27T20:34:00.000Z"
  }
}
```

#### `closure.updated`

```json
{
  "id": "01HQ8Z4D3E1",
  "type": "closure.updated",
  "ts": "2027-03-27T20:31:12.000Z",
  "seq": 18490,
  "data": {
    "corteId": "corte-la-esperanza",
    "reopenEta": "2027-03-27T20:39:00.000Z",
    "motivoCambio": "El cortejo se ha detenido en la rotonda"
  }
}
```

#### Eventos de sistema

| Evento | Cuándo | Efecto en el cliente |
|---|---|---|
| `resync.required` | El `since` es demasiado antiguo | Hacer `GET /v1/positions` y reiniciar el stream |
| `degraded` | Se pierde la señal de una fuente | Mostrar aviso "posición estimada" en las cofradías afectadas |
| `session.revoked` | Token caducado o revocado | Cerrar y no reintentar con ese token |
| `ping`/`pong` | Cada 25 s | Mantener viva la conexión |

### 5.4 Códigos de cierre

| Código | Significado | Acción del cliente |
|---|---|---|
| `1000` | Cierre normal | No reconectar |
| `1001` | Servidor apagándose | Reconectar con backoff |
| `4001` | Heartbeat perdido | Reconectar |
| `4003` | No autorizado | No reconectar; pedir token nuevo |
| `4029` | Límite de conexiones | Reconectar con backoff largo (≥ 60 s) |
| `1011` | Error interno | Reconectar con backoff |

---

## 6. Modelo de posición

```ts
/** Posición de la cabeza del cortejo tal como la publica el backend. */
export interface PositionFix {
  lat: number;
  lon: number;
  /** Precisión horizontal estimada en metros. */
  accuracyM: number;
  /** Rumbo en grados (0 = norte), opcional. */
  heading?: number;
  /** Velocidad en m/s, opcional. */
  speedMps?: number;
  /** Instante del fix según el dispositivo (ISO-8601 UTC). */
  timestamp: string;
  /** Instante de recepción en el servidor (ISO-8601 UTC). */
  receivedAt?: string;
}

export type CalidadPosicion = "buena" | "regular" | "mala" | "estimada";

export interface LivePosition {
  cofradiaId: string;
  slug: string;
  posicion: PositionFix;
  cola: PositionFix | null;
  progreso: number;
  hitoActual: string | null;
  hitoSiguiente: string | null;
  calidad: CalidadPosicion;
  source: "gps" | "simulated" | "official";
}
```

Reglas del modelo:

- `accuracyM` **siempre** presente. Si el dispositivo no la da, el backend la estima (15 m por defecto) y marca `calidad: "regular"`.
- `heading` y `speedMps` son opcionales: el mapa puede orientar el icono con el rumbo del tramo si faltan (como hace el simulador con `angulo`).
- `timestamp` es del dispositivo; `receivedAt` del servidor. Si `receivedAt − timestamp > 60 s`, `calidad: "mala"` y se descarta para el progreso (pero se conserva para auditoría).
- La **cola** del cortejo no se mide con GPS: se deriva de la cabeza menos `duracionCortejoMin` (como en el simulador) o se estima con el último punto conocido del cierre. Debe indicarse en `calidad`.
- `progreso` es la proyección de la cabeza sobre el itinerario (distancia acumulada / distancia total), no el tiempo.

---

## 7. Autenticación y autorización

| Superficie | Autenticación | Autorización |
|---|---|---|
| `GET /v1/positions`, `/v1/closures`, `/v1/health` | Ninguna (público) | Límite por IP (p. ej. 120 req/min) |
| `GET /v1/cofradias/:id/track` | Ninguna para ventana < 6 h; token de API para histórico | Token de API para medios/analistas |
| **Ingesta** `POST /v1/ingest` (interno) | **OAuth2 client credentials** o mTLS por dispositivo | Scope `positions:write`, acotado a una cofradía |
| Panel de hermandad | OIDC (correo corporativo o invitación) | Rol `hermandad:<slug>` solo su ficha |
| Panel del Consejo | OIDC + 2FA | Rol `admin:consejo` publica temporada y datos |
| WebSocket | Token opcional para más de 1 conexión/IP | Scope `stream:read` |

### 7.1 Ingesta de posiciones (diseño propuesto, no implementado)

```
POST /v1/ingest
Authorization: Bearer <token de dispositivo>
Content-Type: application/json

{
  "deviceId": "gps-paso-014",
  "cofradiaId": "la-esperanza",
  "posicion": { "lat": 36.68689, "lon": -6.13731, "accuracyM": 8, "heading": 214, "timestamp": "2027-03-27T20:09:51.000Z" }
}
```

Respuesta `202 Accepted` con `{ "accepted": true, "seq": 18452 }`. El backend valida:

1. Token válido y `cofradiaId` permitido para ese token.
2. `timestamp` dentro de ±10 min del reloj del servidor.
3. Coordenadas dentro de la caja de Jerez y a menos de 300 m del itinerario publicado (si no, `422 off_route`).
4. `accuracyM ≤ 50`; si es peor, se acepta pero se marca `calidad: "mala"`.

### 7.2 CORS

- Lectura pública: `Access-Control-Allow-Origin: *` (como ya hacen los endpoints simulados).
- Ingesta: origen restringido a la red de dispositivos, nunca `*`.
- El panel de hermandades usa cookies `HttpOnly; Secure; SameSite=Lax` o bearer token, no `*`.

---

## 8. Frecuencia, precisión y suavizado

### 8.1 Frecuencias recomendadas

| Elemento | Valor | Razón |
|---|---|---|
| Publicación del dispositivo → servidor | **10–30 s** | Un paso avanza ~0,3–1,5 m/s entre multitud; 10 s da 3–15 m. Más frecuencia agota batería y datos. |
| Publicación servidor → clientes (WebSocket) | **inmediata** (fan-out) | No tiene sentido acumular latencia en el servidor. |
| Polling REST de respaldo | **15 s** (visible) / **60 s** (pestaña oculta) | La app usa WebSocket y el polling como *fallback*. |
| `GET /v1/positions` para arranque en frío | 1 llamada | Obtener el estado completo antes de suscribirse. |
| Heartbeat WebSocket | 25 s | Detecta conexiones zombis sin gastar batería. |
| Caducidad de una posición | **60 s** | Pasado ese tiempo, la posición se marca `estimada` y la UI lo dice. |

### 8.2 Suavizado: filtro de Kalman ligero

El GPS de un paso entre calles estrechas y con público puede oscilar 5–20 m. Un filtro de Kalman 1D por eje (proyectado localmente a metros) con modelo de velocidad constante es suficiente y barato (ver Apéndice A):

1. Proyectar `lat/lon` a un plano local (equirectangular centrado en Jerez: `x = (lon − lon0) · cos(lat0) · R`, `y = (lat − lat0) · R`).
2. Filtrar `x` e `y` con un Kalman de estado `[posición, velocidad]`, ruido de proceso `q ≈ 0,3 m²/s³`, ruido de medida `r = accuracyM²`.
3. Volver a `lat/lon`.
4. **Snap al itinerario**: proyectar el punto filtrado sobre el segmento del recorrido más cercano y limitar el desplazamiento lateral a ±12 m. Evita que el icono "flote" dentro de las manzanas.
5. **Histéresis de hito**: un hito se marca como superado cuando el progreso lo rebasa en > 15 m, no en el primer contacto (evita parpadeos en `hitoActual`).

### 8.3 Lo que **no** hay que hacer

- Suavizar con media móvil simple: introduce retardo visible en las curvas y en las entradas a carrera oficial.
- Interpolar entre fixes sin comprobar `accuracyM`: convierte un salto de 200 m en una animación absurda.
- Corregir el rumbo con el vector entre fixes de menos de 5 m: es puro ruido. Usar el rumbo del tramo del itinerario.
- Publicar la posición cruda del dispositivo a la UI: el filtro va en el backend (una vez) y no en cada cliente (N veces).

---

## 9. Tolerancia a fallos

### 9.1 Degradación en cascada

```
GPS real (dispositivo)  ──►  Ingesta  ──►  Servidor  ──►  WebSocket  ──►  Cliente
        │ fallo                │ fallo       │ fallo          │ fallo
        ▼                      ▼             ▼                ▼
  posición "estimada"    cola de reintento   caché 60 s   polling REST
        │                      │             │                │
        ▼                      ▼             ▼                ▼
  simulador por horario  …  simulador      simulador       simulador local
```

### 9.2 Reglas del cliente

| Situación | Comportamiento |
|---|---|
| WebSocket no conecta en 8 s | Arrancar polling REST cada 15 s y reintentar WS con backoff exponencial (1, 2, 4, 8, 16, 30 s, con jitter ±20 %). |
| REST devuelve `5xx` o timeout (5 s) | Usar la última respuesta válida (máximo 60 s de antigüedad) y marcarla como "actualizada hace X". |
| Sin red | Última posición cacheada + aviso "sin conexión"; el mapa sigue mostrando datos y el plan guardado. |
| `source: "gps"` pero `ultimaActualizacion` > 60 s | Marcar la cofradía como `calidad: "estimada"` y complementar con el simulador. |
| Backend caído más de 2 min | **Fallback total al simulador** (modo `hybrid`), mostrando "posiciones estimadas por horario". |
| `NEXT_PUBLIC_LIVE_POSITIONS_URL` vacía | Simulador puro, sin intentos de red. |

### 9.3 Reglas del servidor

- **Circuit breaker** por fuente: si una cofradía no envía en `2 × intervalo` (60 s), se emite `degraded` y se sirve su posición simulada hasta que vuelva.
- **Cola de ingesta** con reintentos y *dead-letter* para fixes inválidos (auditoría de dispositivos).
- **Escritura en Postgres** en serie por cofradía (evita carreras de `progreso`), lectura desde réplica.
- **Redis** para fan-out del WebSocket y caché de `positions` (TTL 10 s).
- **Idempotencia** por `(deviceId, timestamp)` para no duplicar puntos si el dispositivo reintenta.

---

## 10. Implementación del proveedor `GPS remoto` en el frontend

### 10.1 Interfaz `PositionProvider` (propuesta)

```ts
// src/lib/positions/provider.ts  (propuesta, no existe todavía)
import type { CofradiaEnVivo } from "@/lib/types";

export interface PositionSnapshot {
  at: Date;
  source: "simulated" | "gps" | "official";
  cofradias: CofradiaEnVivo[];
  resumen: { total: number; enLaCalle: number; enCarrera: number };
}

export interface PositionProvider {
  readonly source: PositionSnapshot["source"];
  /** Estado inicial (arranque en frío o cambio de hora simulada). */
  snapshot(when: Date): Promise<PositionSnapshot>;
  /** Suscripción en vivo; devuelve la función de baja. */
  subscribe(
    onUpdate: (snapshot: PositionSnapshot) => void,
    onError?: (error: Error) => void,
  ): () => void;
  /** ¿Este proveedor acepta una hora simulada? */
  readonly supportsTimeTravel: boolean;
  dispose(): void;
}
```

Dos implementaciones:

```ts
// simulated: delega en getEstadoEnVivo / getCofradiasEnLaCalle y en el reloj
export class SimulatedPositionProvider implements PositionProvider {
  readonly source = "simulated" as const;
  readonly supportsTimeTravel = true;
  constructor(private readonly when: () => Date) {}
  async snapshot(when: Date): Promise<PositionSnapshot> { /* … */ }
  subscribe(onUpdate: (s: PositionSnapshot) => void): () => void { /* setInterval 5 s */ }
  dispose(): void {}
}
```

```ts
// gps: WebSocket + polling de respaldo
export class RemotePositionProvider implements PositionProvider {
  readonly source = "gps" as const;
  readonly supportsTimeTravel = false;
  private socket: WebSocket | null = null;
  private latest: PositionSnapshot | null = null;
  private lastEventId: string | null = null;
  // …
}
```

### 10.2 Fábrica

```ts
// src/lib/positions/index.ts  (propuesta)
export function getPositionProvider(when: () => Date): PositionProvider {
  const mode = process.env.NEXT_PUBLIC_LIVE_POSITIONS_MODE ?? "simulated";
  const url = process.env.NEXT_PUBLIC_LIVE_POSITIONS_URL;
  if (mode !== "simulated" && url) {
    return new RemotePositionProvider({ baseUrl: url, fallback: new SimulatedPositionProvider(when) });
  }
  return new SimulatedPositionProvider(when);
}
```

`mode` puede ser:

- `simulated` (por defecto, hoy): todo local, sin red.
- `hybrid`: GPS cuando hay, simulador cuando no.
- `gps`: exige GPS; si no hay, muestra "sin señal" y el simulador como último recurso con etiqueta clara.

### 10.3 Flujo del `RemotePositionProvider`

1. **Arranque:** `GET {url}/v1/positions?season=2027` → `snapshot` inicial. Si falla, `fallback.snapshot(now)`.
2. **Suscripción:** abrir `wss://…/v1/stream?season=2027[&since=<lastEventId>]`.
3. **Mensajes:** aplicar `position.updated` sobre el snapshot en memoria (mutación inmutable por cofradía); emitir el snapshot completo a los suscriptores como máximo una vez cada 1 s (coalescer para no re-renderizar por cada mensaje).
4. **Reconexión:** backoff exponencial con jitter; al reconectar, `?since=lastEventId`; si el servidor responde `resync.required`, volver al paso 1.
5. **Polling de respaldo:** si el WS lleva caído > 20 s, `GET /v1/positions` cada 15 s (60 s si `document.hidden`).
6. **Caché:** `sessionStorage` con el último snapshot (máximo 5 min) para pintar algo al instante al volver a abrir la app.
7. **Batería:** pausar polling y WS si `document.hidden` durante más de 60 s; reanudar al volver (`visibilitychange`). En `navigator.connection.saveData`, polling cada 60 s y sin animaciones de nazarenos.
8. **Desmontaje:** `dispose()` cierra el socket, limpia timers y listeners.

### 10.4 Uso en componentes

Los componentes **no cambian**: siguen recibiendo `CofradiaEnVivo[]` por props o desde un contexto. El único cambio es que `NowPanel`, `LiveMap`, `Timeline` y la ficha de cofradía leen el snapshot del proveedor en lugar de llamar a `getEstadoEnVivo` directamente. Propuesta de contexto:

```tsx
// src/lib/positions/context.tsx  (propuesta)
<PositionsProvider initial={snapshot}>{children}</PositionsProvider>
// …
const { snapshot, source, stale } = usePositions();
```

**Compatibilidad con el reloj simulado:** cuando `useSimClock().mode === "simulado"`, el proveedor activo debe ser **siempre** el simulado (`supportsTimeTravel: false` obliga al selector a cambiar de proveedor al activar el modo simulado). Esto mantiene la demo y evita que "viajar al sábado" muestre el GPS de hoy.

### 10.5 Contratos de prueba

- **Contract tests** contra un servidor mock (MSW o `fetch` inyectado) con los fixtures de este documento: verificar que el parser acepta el JSON de §4.1 y que rechaza campos faltantes.
- **Test de reconexión:** forzar cierre `1011` y comprobar que el backoff respeta los tiempos y que el `since` se envía.
- **Test de degradación:** servidor caído ⇒ el provider devuelve `source: "simulated"` y `stale: true`.
- **Test de semántica de tiempo:** `at` simulada + proveedor GPS ⇒ se ignora `at` (o se usa el histórico si el backend lo permite).

---

## 11. Versionado y compatibilidad

| Cambio | Versión | Efecto |
|---|---|---|
| Añadir un campo opcional | `v1` (menor) | Compatible; los clientes lo ignoran |
| Añadir un endpoint | `v1` | Compatible |
| Añadir un valor a un enum existente | `v1` + nota | El cliente debe tener un `default` defensivo |
| Renombrar/cambiar tipo de campo | `v2` | Ruptura; se mantiene `v1` 90 días |
| Cambiar el significado de `source` | `v2` | Ruptura |
| Cambiar `posicion` a array de posiciones | `v2` | Ruptura |

Reglas:

- La URL lleva la versión (`/v1/`), no una cabecera. Así el CDN y los logs segmentan por versión.
- `GET /v1/health` publica `version` del build; el cliente lo registra en analítica para detectar desfases.
- El WebSocket puede cambiar la forma de un evento sin cambiar de versión **solo** si el campo nuevo es opcional.
- Cabecera `Deprecation` y `Sunset` en respuestas de endpoints a retirar (RFC 8594).
- Los datos llevan `season` y `schemaVersion` (ver [DATOS.md](./DATOS.md) §9): un cambio de esquema de datos no obliga a cambiar la API si la serialización se mantiene.

---

## 12. Semántica de errores

### 12.1 Formato

```json
{
  "error": {
    "code": "invalid_parameter",
    "message": "El parámetro 'at' no es una fecha ISO-8601 válida.",
    "field": "at",
    "requestId": "req_01HQ8Z…"
  }
}
```

### 12.2 Catálogo

| HTTP | `code` | Cuándo | Reintentable |
|---|---|---|---|
| 400 | `invalid_parameter` | Parámetro mal formado o fuera de rango | No |
| 401 | `missing_token` / `invalid_token` | Falta o caduca el token | No (renovar) |
| 403 | `insufficient_scope` | Token válido sin permiso para esa cofradía | No |
| 404 | `cofradia_not_found`, `season_not_found` | Recurso inexistente | No |
| 409 | `conflicting_fix` | Fix duplicado con distinto contenido | No |
| 416 | `range_not_satisfiable` | `from` > `to` | No |
| 422 | `off_route` | Coordenada a más de 300 m del itinerario | No (auditar) |
| 429 | `rate_limited` | Límite superado (incluye `Retry-After`) | Sí, con espera |
| 500 | `internal_error` | Fallo no controlado | Sí, con backoff |
| 502 | `upstream_error` | Fallo de una fuente (GPS, DB) | Sí |
| 503 | `upstream_unavailable` | Servicio en mantenimiento o sobrecarga | Sí |
| 504 | `gateway_timeout` | Timeout interno | Sí |

Todas las respuestas de error incluyen `requestId` para correlacionar con los logs y `Retry-After` cuando aplica. El cliente **nunca** reintenta `4xx` salvo `429`.

---

## 13. Seguridad y privacidad

- **TLS obligatorio** en REST y WSS. HSTS en el dominio de API.
- **Ingesta autenticada por dispositivo.** Un token por tracker, rotable, con scope a una sola cofradía. Si se pierde el dispositivo, se revoca sin afectar al resto.
- **Validación de entrada rígida:** coordenadas acotadas a Jerez, timestamps en ventana, payload máximo 4 KB, 1 fix/segundo por dispositivo.
- **Sin datos personales.** Se publica la posición del **paso**. El backend no debe almacenar nombres de costaleros ni identificadores personales junto a la posición. Si un tracker se identifica con un correo, seudonimizar (`deviceId` aleatorio).
- **GDPR:**
  - Base jurídica: interés legítimo / consentimiento de la hermandad para el dispositivo.
  - Minimización: solo posición del cortejo, sin datos del portador.
  - Conservación: posiciones crudas ≤ 30 días; agregados anonimizados (trazas del recorrido) pueden conservarse para estadísticas.
  - Derecho de supresión: los datos agregados no son personales; los crudos se purgan automáticamente.
  - Registro de actividades de tratamiento y contrato de encargado si el backend lo opera un tercero.
- **Panel de hermandades:** sesiones cortas (8 h), 2FA opcional, registro de auditoría de cambios de horario (`quién`, `cuándo`, `antes`/`después`).
- **Abuso:** rate limit por IP + token, bloqueo de scrapers masivos, `CORS` restrictivo en escritura, y límite de conexiones WS por token.
- **Cadena de suministro:** dependencias auditadas (`npm audit`), `postinstall` controlado (`scripts/copy-cesium.mjs`), sin secretos en el repo (`.env.local` ignorado).

---

## 14. Observabilidad y SLO

### 14.1 Métricas mínimas

| Métrica | Tipo | Objetivo |
|---|---|---|
| `positions_ingest_total{cofradia}` | contador | — |
| `positions_ingest_lag_seconds{cofradia}` | histograma | p95 < 5 s desde `timestamp` a disponibilidad |
| `positions_ingest_errors_total{code}` | contador | < 0,5 % de fixes |
| `ws_connections{state}` | gauge | — |
| `ws_event_fanout_seconds` | histograma | p95 < 1 s |
| `api_request_duration_seconds{route}` | histograma | p95 < 200 ms (lectura) |
| `api_errors_total{code}` | contador | < 1 % |
| `simulator_fallback_active` | gauge | 0 en modo `gps` estable |
| `cofradias_sin_senal` | gauge | 0 en días grandes |

### 14.2 Objetivos de servicio (SLO)

| SLO | Objetivo |
|---|---|
| Disponibilidad de `/v1/positions` en Semana Santa | 99,9 % (excluyendo mantenimientos anunciados) |
| Frescura de la posición de una cofradía con GPS activo | p95 ≤ 30 s |
| Latencia de fan-out WebSocket | p95 ≤ 2 s desde la recepción |
| Disponibilidad del WebSocket | 99,5 % |
| Tiempo de recuperación tras caída (RTO) | ≤ 5 min |
| Pérdida de datos aceptable (RPO) | ≤ 1 min de posiciones |

### 14.3 Logs y trazas

- Log estructurado JSON con `requestId`, `cofradiaId`, `deviceId` (seudonimizado), `latencyMs`.
- OpenTelemetry: traza desde la ingesta hasta el fan-out; una traza por fix para diagnosticar un cortejo "parado" en el mapa.
- Alertas: `cofradias_sin_senal > 0` durante 2 min en horario de cortejo; `ingest_errors > 5 %`; `ws_connections = 0` con tráfico.

---

## 15. Plan de adopción y pruebas de contrato

| Fase | Qué se hace | Criterio de salida |
|---|---|---|
| **F0. Simulador** (hoy) | `/api/positions`, `/api/closures`, `/api/cofradias` simulados | Contrato documentado y estable |
| **F1. Contrato congelado** | Publicar fixtures de este documento, tests de contrato en CI, `PositionProvider` en el frontend con solo `SimulatedPositionProvider` | La app usa el provider sin cambiar comportamiento |
| **F2. Piloto híbrido** | Backend mínimo (Fastify + Postgres + Redis), ingesta de 2–3 cofradías, WebSocket, `RemotePositionProvider` con fallback | Las 3 cofradías se ven en vivo; el resto simuladas |
| **F3. GPS completo** | Todos los pasos con tracker, panel de hermandades, histórico | Cobertura 100 % en carrera oficial |
| **F4. API pública** | Tokens para medios, track, `season` histórico | Contrato `/v1` publicado y versionado |

**Pruebas de contrato recomendadas:**

```ts
// src/lib/positions/__tests__/contract.test.ts (propuesta)
import { describe, it, expect } from "vitest";
import { parsePositionsResponse } from "../parse";
import fixture from "./fixtures/positions.v1.json";

describe("contrato /v1/positions", () => {
  it("acepta la respuesta canónica", () => {
    const parsed = parsePositionsResponse(fixture);
    expect(parsed.cofradias.length).toBe(fixture.cofradias.length);
    expect(parsed.source).toBe("gps");
  });

  it("rechaza una cofradía sin posición cuando está en la calle", () => {
    const roto = structuredClone(fixture);
    roto.cofradias[0].posicion = null;
    expect(() => parsePositionsResponse(roto)).toThrow();
  });
});
```

Los fixtures viven en `src/lib/positions/__tests__/fixtures/` y se versionan: son el contrato ejecutable entre frontend y backend.

---

## Apéndice A. Filtro de Kalman ligero

Implementación de referencia (sin dependencias). Se aplica en el **backend**, una vez por cofradía.

```ts
/** Filtro de Kalman 1D con estado [posición, velocidad]. */
class Kalman1D {
  private x = 0;
  private v = 0;
  private p00 = 1;
  private p01 = 0;
  private p11 = 1;

  constructor(
    private readonly q = 0.3, // ruido de proceso (m²/s³)
    private readonly h = 1,   // paso temporal (s)
  ) {}

  update(z: number, r: number, dt: number): { pos: number; vel: number } {
    const h = dt > 0 ? dt : this.h;
    // Predicción
    const xPred = this.x + this.v * h;
    const vPred = this.v;
    const p00 = this.p00 + h * (this.p01 + (this.p01 + h * this.p11)) + this.q * h;
    const p01 = this.p01 + h * this.p11;
    const p11 = this.p11 + this.q * h;

    // Corrección
    const s = p00 + r;
    const k0 = p00 / s;
    const k1 = p01 / s;
    const y = z - xPred;

    this.x = xPred + k0 * y;
    this.v = vPred + k1 * y;
    this.p00 = (1 - k0) * p00;
    this.p01 = (1 - k0) * p01;
    this.p11 = p11 - k1 * this.p01;
    return { pos: this.x, vel: this.v };
  }
}

/** Proyecta lat/lon a metros locales (equirectangular en Jerez). */
function toLocal(lat: number, lon: number, lat0 = 36.685, lon0 = -6.138) {
  const R = 6_371_008.8;
  const rad = Math.PI / 180;
  return {
    x: (lon - lon0) * rad * Math.cos(lat0 * rad) * R,
    y: (lat - lat0) * rad * R,
  };
}

function toLatLon(x: number, y: number, lat0 = 36.685, lon0 = -6.138) {
  const R = 6_371_008.8;
  const rad = Math.PI / 180;
  return {
    lat: lat0 + y / R / rad,
    lon: lon0 + x / (R * Math.cos(lat0 * rad)) / rad,
  };
}
```

Uso: un `Kalman1D` por eje y cofradía, alimentado cada fix con `r = accuracyM²`. El primer fix inicializa `x` y `v = 0`. Tras 5 fixes estables, `vel` converge y suaviza las paradas en las revueltas.

**Alternativas:** filtro α-β (más simple, 2 parámetros) o un `Kalman` de una librería pequeña. Para este caso de uso, 60 líneas propias bien probadas son preferibles a una dependencia más.

---

## Apéndice B. Checklist de integración

Antes de dar por buena una integración con GPS real:

- [ ] `GET /v1/positions` devuelve el JSON de §4.1 validado contra el fixture de §15.
- [ ] `source` cambia de `"simulated"` a `"gps"` sin tocar ningún componente.
- [ ] `posicion` y `cola` son `null` (no se omiten) cuando una cofradía no está en la calle.
- [ ] Un corte de WebSocket durante 2 min no rompe la UI y muestra "posiciones estimadas".
- [ ] El backoff tiene jitter y respeta `Retry-After` en `429`.
- [ ] El polling se pausa con la pestaña oculta y se reanuda al volver.
- [ ] El proveedor respeta el modo simulado del reloj (`useSimClock`).
- [ ] `GET /v1/health` se consulta antes de mostrar "en vivo" (si `degraded`, aviso).
- [ ] Los datos personales no aparecen en la respuesta ni en los logs.
- [ ] Los fixtures de contrato están en el repo y el CI los ejecuta.
- [ ] La UI muestra la atribución de la fuente (`source` + `ultimaActualizacion`).
- [ ] Los errores `4xx` se registran en analítica con `requestId` para poder escalar al backend.

---

### Documentos relacionados

- [ARQUITECTURA.md](./ARQUITECTURA.md) — flujo "simulado hoy → GPS mañana" y despliegue.
- [PLAN-TECNICO.md](./PLAN-TECNICO.md) §simulación y §backend propuesto.
- [DATOS.md](./DATOS.md) — esquema de datos y temporadas.
- [ROADMAP.md](./ROADMAP.md) — Fase 2 (GPS real + backend).
- [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md) — 3D, con su propio contrato de teselas.
