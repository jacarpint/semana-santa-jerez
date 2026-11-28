# Modelo de datos y datos de demostración

**Proyecto:** Carrera Oficial · Semana Santa de Jerez de la Frontera
**Versión del documento:** 1.0
**Fecha:** 20 de noviembre de 2026
**Código de referencia:** prototipo `0.1.0`
**Ámbito:** esquema de datos, reglas de negocio, sustitución de datos demo por datos oficiales, validación, versionado y licencias.

> **Aviso esencial.** Todos los horarios, recorridos, cifras de hermanos y nazarenos, autores, textos históricos y puntos recomendados que contiene el repositorio son **datos de demostración**. No proceden del Consejo Local de Hermandades y Cofradías de Jerez, no están validados por ninguna institución y **no deben usarse para organizar la Semana Santa real**. Este documento explica cómo reemplazarlos por datos oficiales sin tocar la interfaz.

---

## Índice

1. [Qué contiene este documento](#1-qué-contiene-este-documento)
2. [Estado y métricas del dataset actual](#2-estado-y-métricas-del-dataset-actual)
3. [Mapa de ficheros de datos](#3-mapa-de-ficheros-de-datos)
4. [Modelo de datos (tipos TypeScript)](#4-modelo-de-datos-tipos-typescript)
5. [Ejemplos JSON reales del prototipo](#5-ejemplos-json-reales-del-prototipo)
6. [Reglas de negocio](#6-reglas-de-negocio)
7. [Cómo sustituir los datos demo por datos oficiales](#7-cómo-sustituir-los-datos-demo-por-datos-oficiales)
8. [Validación con zod (propuesta)](#8-validación-con-zod-propuesta)
9. [Versionado de los datos](#9-versionado-de-los-datos)
10. [Permisos, licencias y atribuciones](#10-permisos-licencias-y-atribuciones)
11. [Qué no se puede afirmar](#11-qué-no-se-puede-afirmar)
12. [Incoherencias y deuda de datos detectadas](#12-incoherencias-y-deuda-de-datos-detectadas)
13. [Glosario](#13-glosario)
14. [Historial de este documento](#14-historial-de-este-documento)

---

## 1. Qué contiene este documento

Este documento describe **el contrato de datos** del proyecto:

- La forma exacta de cada entidad que consume la aplicación (`Cofradia`, `Recorrido`, `Corte`, `RutaPlan`…).
- Las **reglas de negocio** que el código ya aplica de facto y las que debería aplicar cuando los datos sean oficiales.
- El procedimiento para **sustituir los datos de demostración** por un dataset del Consejo Local de Hermandades o del Ayuntamiento sin reescribir la interfaz.
- Cómo **validar**, **versionar** y **licenciar** esos datos.

No es un manual de usuario ni un documento de arquitectura; para eso están [PLAN-TECNICO.md](./PLAN-TECNICO.md) y [ARQUITECTURA.md](./ARQUITECTURA.md).

---

## 2. Estado y métricas del dataset actual

Snapshot del repositorio a 20/11/2026. Los números se obtienen de los módulos de `src/lib/data/` y son reproducibles.

| Métrica | Valor | Origen |
|---|---:|---|
| Días litúrgicos modelados (`DayId`) | 10 (incluye Sábado de Pasión) | `src/lib/types.ts` |
| Hermandades | 46 | `COFRADIAS` en `src/lib/data/cofradias.ts` |
| Pasos | 79 | `Cofradia.pasos` |
| Hermanos estimados (suma) | 16.078 | `Cofradia.hermanos` |
| Nazarenos estimados (suma) | 7.168 | `Cofradia.nazarenos` |
| Lugares georreferenciados | 59 (25 aproximados) | `LUGARES` en `src/lib/data/lugares.ts` |
| Puntos de interés | 104 (15 editoriales + 46 templos + 43 servicios) | `POINTS` en `src/lib/data/places.ts` |
| Puntos recomendados | 10 | `PUNTOS_RECOMENDADOS` |
| Nodos del grafo peatonal | 45 | `GRAPH_NODES` en `src/lib/data/streets.ts` |
| Aristas del grafo peatonal | 58 (6 con escalones) | `GRAPH_EDGES` |
| Cortes fijos declarados | 2 | `CORTES` |
| Año de demostración | 2027 (Domingo de Ramos 21/03, Resurrección 28/03) | `DEMO_YEAR` en `src/lib/demo-clock.ts` |

Los 79 pasos se reparten en 25 de tipo `cristo`, 22 `misterio` y 32 `palio`; el tipo `virgen` está definido en el modelo pero **no se usa** en el dataset actual.

---

## 3. Mapa de ficheros de datos

| Fichero | Exporta | Contenido |
|---|---|---|
| `src/lib/types.ts` | todos los tipos | Contrato de datos del dominio. Sin datos. |
| `src/lib/demo-clock.ts` | `DEMO_YEAR`, `DEMO_DAYS`, `SEMANA_SANTA_2027`, `DAY_ORDER`, `easterDate`, `palmSunday`, `nextSemanaSanta`, `daysUntilNextSemanaSanta`, `isoDate`, `minutesOfDay`, `timeFromMinutes`, `toHHMM`, `hashString`, `mulberry32`, `seededRandom` | Calendario litúrgico calculado (algoritmo de Meeus/Jones/Butcher) y utilidades de tiempo deterministas. |
| `src/lib/data/lugares.ts` | `LUGARES`, `lugar(id)`, `coord(id)` | 59 vértices geográficos de Jerez (templos, plazas, calles, esquinas) con coordenadas reales de OpenStreetMap y marca `aprox` cuando son estimadas. |
| `src/lib/data/cofradias.ts` | `COFRADIAS`, `getCofradia`, `getCofradiasByDay`, `COFRADIA_DAYS`, `getResumenSemana`, `TOTAL_COFRADIAS`, `TOTAL_NAZARENOS` | Fichas completas de las **46 hermandades** (fichero generado) y helpers síncronos. Es la semilla y el respaldo del panel. |
| `src/lib/data/runtime.ts` | `getCofradiasRuntime`, `getCofradiaRuntime`, `getCofradiasByDayRuntime`, `getResumenSemanaRuntime`, `getRuntimeInfo`, `invalidarDatosRuntime` | Lee `latest.json` publicado por el panel (caché de 5 s) con validación zod y respaldo al dataset generado. Es la vía que usan páginas y APIs. |
| `src/lib/data/paths.ts` | `dataDir`, `latestFile`, `versionFile` | Rutas del snapshot de temporada, configurables con `CARRERA_DATA_DIR` / `CARRERA_DATA_FILE`. |
| `src/lib/data/route-builder.ts` | `construirRecorrido`, `minutosEntre`, `RutaSpec` | Convierte una lista de lugares (`ida` + `carrera` + `vuelta`) y un `Horario` en un `Recorrido` con hitos y minutos de paso coherentes. |
| `src/lib/data/places.ts` | `POINTS`, `PUNTOS_RECOMENDADOS`, `getPoint`, `getPuntoRecomendado`, `getRecomendadosDeCofradia` | Puntos de interés (catedral, plazas, miradores, aparcamientos, gastronomía) y recomendaciones editoriales con aforo estimado. |
| `src/lib/data/streets.ts` | `GRAPH_NODES`, `GRAPH_EDGES`, `ADJACENCY`, `CORTES`, `getCortesActivos`, `getCortesFijos`, `getEdgesBloqueados`, `nearestNode`, `edgeMidpoint`, `horaEnVentana` | Grafo peatonal del centro y cortes de calle (fijos y dinámicos). |
| `src/lib/data/timeline.ts` | `getTimelineDelDia`, `getResumenMomentaneo`, `getSiguienteHitoGlobal` | Vistas derivadas de la línea temporal del día. No contiene datos propios. |
| `src/lib/live/snapshot.ts` | `getDiaSnapshot`, `getRecomendadosDelDia` | **Vista derivada** que agrupa cofradías del día, cortejos en la calle, cortes activos, puntos recomendados y próximo hito. Es el punto único donde se sustituirá el simulador por datos reales. Tolerante a ids editoriales huérfanos (`try/catch` por recomendado). |
| `src/app/api/positions/route.ts` | `GET /api/positions` | Expone el estado simulado en el formato que en producción servirá el backend GPS (ver [API-POSICIONES.md](./API-POSICIONES.md)). |

**Regla de dependencia:** `src/lib/data/*` no importa nunca de `src/app/` ni de `src/components/`. Los datos son agnósticos de la interfaz y pueden moverse a JSON o a una base de datos sin tocar los componentes.

---

## 4. Modelo de datos (tipos TypeScript)

El contrato canónico es `src/lib/types.ts`. Se reproduce aquí para que este documento sea autosuficiente.

### 4.1 Calendario

```ts
export type DayId =
  | "domingo-ramos" | "lunes-santo" | "martes-santo" | "miercoles-santo"
  | "jueves-santo"  | "madrugada"    | "viernes-santo" | "sabado-santo"
  | "domingo-resurreccion";

export interface DayInfo {
  id: DayId;
  nombre: string;
  nombreCorto: string;
  /** Fecha de la Semana Santa de demostración (2027). ISO (YYYY-MM-DD). */
  fecha: string;
  descripcion: string;
  color: string;
}
```

`DayInfo` se extiende en `demo-clock.ts` como `DemoDay` añadiendo `horaSugerida`, la hora a la que salta el modo simulado al seleccionar ese día.

### 4.2 Hermandad

```ts
export type TipoPaso = "cristo" | "virgen" | "misterio" | "palio";

export interface Paso {
  id: string; nombre: string; tipo: TipoPaso;
  autor: string; año: number; descripcion: string;
}

export interface ColoresCofradia {
  tunica: string;   // color principal de la túnica (hex)
  capirote: string; // color del capirote (puede repetir túnica)
  acento: string;   // escudo/cíngulo y acentos
}

export interface Horario {
  salida: string;           // salida de la cruz de guía
  salidaUltimoPaso: string; // salida del último paso
  carreraInicio: string;    // entrada en la carrera oficial (Plaza Aladro)
  carreraAsuncion?: string; // paso por la Plaza de la Asunción
  estacion: string;         // estación de penitencia (Catedral o San Marcos)
  carreraFin: string;       // salida de la cabeza de la carrera oficial
  recogidaCruz: string;     // recogida de la cruz de guía
  recogida: string;         // entrada del último paso
  estimado?: boolean;       // true si la carrera no venía en los controles
}

export interface HitoRecorrido extends LatLng {
  nombre: string;
  /** Minutos transcurridos desde la salida. */
  minuto: number;
}

export interface Recorrido {
  hitos: HitoRecorrido[];
  nombresCalles: string[];    // etiquetas del trazado georreferenciado
  callesOficiales: string[];  // itinerario publicado, completo
  duracionTotalMin: number;
}

export interface Cofradia {
  id: string; slug: string; nombre: string; nombreCorto: string;
  dia: DayId; templo: string; temploId: string;
  colores: ColoresCofradia;
  hermanos: number; nazarenos: number;
  pasos: Paso[];
  horario: Horario;
  recorrido: Recorrido;
  historia: string; curiosidades: string[];
  puntosRecomendados: string[]; // ids de PUNTOS_RECOMENDADOS
  emblema: string;              // emoji usado en listas y leyendas
}
```

**Diferencia respecto al contrato de desarrollo original** (`docs/CONTRATO-DESARROLLO.md`): el contrato describía `Recorrido` como `{ puntos: LatLng[]; nombresCalles: string[]; duracionTotalMin: number }` y `ColoresCofradia` con `capa`/`boton`/`escudo`. La implementación real usa **hitos con minuto** (necesarios para el simulador) y colores `tunica`/`capirote`/`acento`. Manda el código: `types.ts` es la fuente de verdad.

### 4.3 Estado en vivo (derivado, no almacenado)

```ts
export type EstadoCofradia = "antes" | "en-la-calle" | "en-carrera" | "volviendo" | "recogida";

export interface CofradiaEnVivo {
  cofradia: Cofradia;
  estado: EstadoCofradia;
  posicion: LatLng | null; // cabeza del cortejo
  cola: LatLng | null;     // cola del cortejo
  minuto: number;          // minutos desde la salida (negativo si no ha salido)
  progreso: number;        // 0..1
  minutosParaSalida: number;
  minutosParaRecogida: number;
  hitoActual: string | null;
  hitoSiguiente: string | null;
}
```

`CofradiaEnVivo` **no se persiste**: se calcula en cada render con `getEstadoEnVivo(cofradia, when)` a partir del reloj de la aplicación (`useSimClock()`).

### 4.4 Puntos, grafo y cortes

```ts
export type TipoPunto = "plaza" | "templo" | "mirador" | "servicio" | "barrio" | "gastronomia";

export interface Punto extends LatLng {
  id: string; nombre: string; tipo: TipoPunto; descripcion: string; icono?: string;
}

export type Aforo = "alto" | "medio" | "bajo";

export interface PuntoRecomendado {
  id: string; pointId: string; cofradias: string[];
  porque: string; consejo: string; aforo: Aforo;
}

export interface GraphNode extends LatLng { id: string; nombre: string; }

export interface GraphEdge {
  id: string; from: string; to: string; calle: string;
  minutos: number;      // minutos andando a paso normal
  cortable: boolean;    // puede quedar cortada por el paso de una cofradía
  escalones?: boolean;  // tramo no apto para silla de ruedas
}

export interface Corte {
  id: string; calle: string; edgeIds: string[];
  inicio: string; fin: string;       // HH:MM, admiten salto de medianoche
  motivo: string; cofradiaIds: string[];
  fijo?: boolean;                    // corte permanente de la carrera oficial
}
```

### 4.5 Rutas

```ts
export type ModoRuta = "peatonal" | "silla-ruedas";

export interface RutaPlan {
  from: LatLng; to: LatLng; puntos: LatLng[];
  distanciaM: number; minutos: number; calles: string[];
  cortesEvitados: number;
  cruzaCortes: boolean;  // true si no hubo alternativa y el camino cruza un corte
  avisos: string[];
}
```

### 4.6 Meteorología

```ts
export interface WeatherNow {
  temperatura: number; sensacion: number; codigo: number; descripcion: string;
  viento: number; humedad: number; lluviaProb: number; actualizado: string;
  horas: { hora: string; temperatura: number; codigo: number; lluviaProb: number }[];
  dias:  { fecha: string; max: number; min: number; codigo: number; lluviaProb: number }[];
}
```

`WeatherNow` es el único dato que **no es demostración**: viene de la API pública [Open-Meteo](https://open-meteo.com/) sin clave, consultada en servidor con revalidación de 900 s (`src/lib/weather.ts`).

---

## 5. Ejemplos JSON reales del prototipo

Los siguientes objetos se han obtenido ejecutando los módulos reales del repositorio (no son inventados). Sirven como contrato de referencia para el backend y para los ficheros que sustituyan a los datos demo.

### 5.1 Hermandad completa (`la-amargura`)

```json
{
  "id": "la-amargura",
  "slug": "la-amargura",
  "nombre": "Hermandad de la Amargura",
  "nombreCorto": "La Amargura",
  "dia": "madrugada",
  "templo": "Iglesia de San Lucas",
  "temploId": "p-templo-san-lucas",
  "colores": { "tunica": "#1c1a24", "capirote": "#1c1a24", "acento": "#cfd3dc" },
  "hermanos": 550,
  "nazarenos": 220,
  "pasos": [
    {
      "id": "amargura-cristo",
      "nombre": "Santísimo Cristo de la Amargura",
      "tipo": "cristo",
      "autor": "Anónimo, siglo XVII (demo)",
      "año": 1690,
      "descripcion": "Crucificado de la madrugada, de gran recogimiento y devoción."
    },
    {
      "id": "amargura-virgen",
      "nombre": "Nuestra Señora de la Amargura",
      "tipo": "palio",
      "autor": "Anónimo, siglo XIX (demo)",
      "año": 1850,
      "descripcion": "Palio negro de la Amargura, con manto de terciopelo y bordados en plata."
    }
  ],
  "horario": { "salida": "01:30", "carreraInicio": "03:00", "carreraFin": "03:40", "recogida": "06:00" },
  "recorrido": {
    "hitos": [
      { "nombre": "Iglesia de San Lucas",    "lat": 36.685027, "lon": -6.142802, "minuto": 0 },
      { "nombre": "Plaza de San Lucas",      "lat": 36.6849,   "lon": -6.1427,   "minuto": 1 },
      { "nombre": "Plaza del Arroyo",        "lat": 36.683041, "lon": -6.140395, "minuto": 21 },
      { "nombre": "Plaza de San Juan",       "lat": 36.686,    "lon": -6.1421,   "minuto": 46 },
      { "nombre": "Plaza de la Asunción",    "lat": 36.683335, "lon": -6.138764, "minuto": 74 },
      { "nombre": "Plaza de la Yerba",       "lat": 36.683044, "lon": -6.138247, "minuto": 78 },
      { "nombre": "Plaza del Arenal",        "lat": 36.681525, "lon": -6.13829,  "minuto": 90 },
      { "nombre": "Calle Consistorio",       "lat": 36.682179, "lon": -6.137785, "minuto": 99 },
      { "nombre": "Plaza de la Encarnación", "lat": 36.682322, "lon": -6.141115, "minuto": 130 },
      { "nombre": "Plaza de Belén",          "lat": 36.684334, "lon": -6.141984, "minuto": 227 },
      { "nombre": "Iglesia de San Lucas",    "lat": 36.685027, "lon": -6.142802, "minuto": 270 }
    ],
    "nombresCalles": [
      "Iglesia de San Lucas", "Plaza de San Lucas", "Plaza del Arroyo", "Plaza de San Juan",
      "Plaza de la Asunción", "Plaza de la Yerba", "Plaza del Arenal", "Calle Consistorio",
      "Plaza de la Encarnación", "Plaza de Belén", "Iglesia de San Lucas"
    ],
    "duracionTotalMin": 270
  },
  "historia": "Es la cofradía del silencio y la madrugada…",
  "curiosidades": [
    "La hermandad pide silencio absoluto a su paso y no lleva banda, solo tambor destemplado.",
    "La recogida en San Lucas, al amanecer, reúne a los vecinos del barrio en la plaza."
  ],
  "puntosRecomendados": ["r-belen", "r-arroyo"],
  "emblema": "🌑"
}
```

Observaciones sobre este ejemplo:

- El **último hito** cierra el recorrido en el mismo lugar que el primero (el templo) y su `minuto` coincide con `duracionTotalMin` (270 min = 06:00 − 01:30). Esto lo verifica el test `src/lib/__tests__/simulator.test.ts`.
- Los nombres de `nombresCalles` son en realidad **nombres de lugares** (incluyen templos y plazas). El campo se conserva por compatibilidad con la UI, pero su nombre es engañoso (ver §12).
- El reparto de minutos es **proporcional a la distancia** de cada tramo, con un mínimo de un minuto por tramo (`repartirMinutos` en `route-builder.ts`). Por eso el tramo Encarnación → Belén concentra 97 minutos: la vuelta completa dura 140 min y ese tramo es el más largo.

### 5.2 Punto de interés y punto recomendado

```json
{
  "punto": {
    "id": "p-catedral",
    "nombre": "Catedral de Jerez",
    "tipo": "templo",
    "lat": 36.682322,
    "lon": -6.141115,
    "descripcion": "Estación de penitencia de todas las cofradías en carrera oficial…",
    "icono": "Church"
  },
  "recomendado": {
    "id": "r-catedral",
    "pointId": "p-catedral",
    "cofradias": ["la-borriquita", "sagrada-cena", "nazareno", "soledad", "resucitado"],
    "porque": "La estación de penitencia frente a la Catedral es el momento culminante…",
    "consejo": "Llega con una hora de antelación y colócate en la cuesta…",
    "aforo": "alto"
  }
}
```

✅ Corregido en la integración final: `PuntoRecomendado.cofradias` usa los `id` reales de las cofradías (`el-nazareno`, `la-soledad`, `el-resucitado`…). Ver §12.

### 5.3 Grafo peatonal y corte

```json
{
  "nodo": { "id": "arenal", "nombre": "Plaza del Arenal", "lat": 36.681525, "lon": -6.13829 },
  "aristas": [
    { "id": "e-arenal-consistorio", "from": "arenal", "to": "consistorio",
      "calle": "Calle Consistorio", "minutos": 1, "cortable": true },
    { "id": "e-consistorio-encarnacion", "from": "consistorio", "to": "encarnacion",
      "calle": "Cuesta de la Encarnación", "minutos": 4, "cortable": true, "escalones": true }
  ],
  "corte_fijo": {
    "id": "corte-carrera-oficial",
    "calle": "Carrera oficial (Plaza Aladro–Catedral)",
    "edgeIds": ["e-arenal-consistorio", "e-consistorio-encarnacion"],
    "inicio": "17:00",
    "fin": "02:30",
    "motivo": "Carrera oficial: paso de cofradías y palcos",
    "cofradiaIds": [],
    "fijo": true
  }
}
```

Los **cortes dinámicos** no están declarados en `CORTES`: se generan en tiempo de cálculo con `getCortesActivos(when)`. Cada cofradía en la calle corta el tramo de recorrido que ocupa, desde `MARGEN_CORTE_MIN` minutos antes de que llegue su cabeza hasta `MARGEN_CORTE_MIN` minutos después de que pase su cola, sobre los hitos KML reales (ver §6, R7). La carrera oficial es un corte fijo de toda la jornada y se bufferiza con huecos en los pasos de peatones.

### 5.4 Payload de `GET /api/positions` (implementado)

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

Este endpoint es el **contrato base** de [API-POSICIONES.md](./API-POSICIONES.md): en producción el mismo frontend consumirá la misma forma desde un backend con GPS real, cambiando `source` a `"gps"`.

---

## 6. Reglas de negocio

Las reglas marcadas como **aplicada** están garantizadas por el código actual. Las marcadas como **pendiente** las aplica hoy solo editorialmente (el dato está bien, pero nada impide escribir uno mal) o no existen.

| # | Regla | Dónde se aplica | Estado |
|---|---|---|---|
| R1 | `salida < salidaUltimoPaso`, `carreraInicio < estacion <= carreraFin < recogidaCruz < recogida`, admitiendo que la recogida cruce medianoche | `getVentana()` (`horario.ts`) y `scripts/datos/validate.mjs` | Aplicada y validada |
| R2 | Una cofradía no puede estar más de una jornada en la calle: la duración total nunca supera las 24 h | `getVentana()` | Pendiente de validación |
| R3 | `duracionTotalMin === recogida − salida` | `construirRecorrido()` toma la duración del horario | Aplicada |
| R4 | Los hitos tienen `minuto` monótono creciente, el primero vale 0 y el último `duracionTotalMin` | `construirRecorrido()` + test | Aplicada |
| R5 | El reparto de tiempo entre hitos es proporcional a la distancia, mínimo 1 min por tramo | `repartirMinutos()` | Aplicada |
| R6 | La carrera oficial va de **Plaza Aladro** a la **Catedral**, con paso por la **Plaza de la Asunción** | `scripts/datos/generate.mjs` (`aladro-cruz`, `asuncion-cruz`, `catedral-cruz`, `fueraCatedral-cruz`) y `CARRERA_OFICIAL` en `streets.ts` | Aplicada y validada |
| R7 | Un cortejo corta el tramo de calle que ocupa, con `MARGEN_CORTE_MIN` minutos de margen antes de la cabeza y después de la cola (10 por defecto; editable en `/admin/ajustes`, con `NEXT_PUBLIC_CORTE_MARGEN_MIN` como respaldo), desde ese mismo margen antes de salir hasta la recogida | `getCortesActivos()` (`streets.ts`), `src/lib/config/cortes.ts`, `src/lib/db/ajustes.ts` | Aplicada |
| R8 | La cola del cortejo tarda el `TIEMPO DE PASO` oficial (cruz → último paso); si falta, `max(6, round(nazarenos / 40) + 4)` | `duracionCortejoMin()` (`horario.ts`) | Aplicada |
| R9 | `nazarenos < hermanos` | Datos actuales; ningún validador lo impone | Pendiente |
| R10 | `temploId` debe ser un `POINTS.id` que represente el templo | Datos actuales; ninguna validación | Resuelto en la integración: un `Punto` por templo (`p-templo-*`), §12 |
| R11 | `puntosRecomendados` debe referenciar ids existentes de `PUNTOS_RECOMENDADOS` | Sin validación | Pendiente |
| R12 | `PuntoRecomendado.cofradias` debe referenciar `slug` existentes | Sin validación | Resuelto en la integración (ids normalizados) |
| R13 | Las coordenadas deben caer dentro de la caja envolvente de Jerez (≈ 36.65–36.72 N, −6.18–−6.09 O) | Sin validación | Pendiente |
| R14 | Un corte fijo de carrera oficial solo puede declararse si su ventana cae dentro del día de salida de alguna cofradía | Sin validación | Pendiente |

### Por qué R5 importa

El reparto proporcional a la distancia es una **aproximación deliberada**: no se dispone de los tiempos reales de paso entre calles. Cuando el Consejo publique el itinerario oficial con horarios de paso, `Recorrido` deberá rellenarse con los minutos reales y `construirRecorrido` quedará como herramienta de importación, no como fuente de verdad. El simulador no cambia: solo consume `hitos`.

### Por qué R8 importa

`duracionCortejoMin` no mide el cortejo real: es una regla de tres sobre el número de nazarenos. Sirve para que la cola no vaya pegada a la cabeza y para que el tramo de corte (R7) tenga un tamaño plausible. En producción debe venir del **tiempo real de paso** estimado por el Consejo (habitualmente 25–45 min para un cortejo grande).

---

## 7. Cómo sustituir los datos demo por datos oficiales

### 7.1 Requisito previo: autorización y fuente

Antes de tocar una línea de código:

1. **Fuente primaria:** Consejo Local de Hermandades y Cofradías de Jerez (itinerarios oficiales, horarios de paso, orden de cortejos, número de nazarenos).
2. **Fuente municipal:** Ayuntamiento de Jerez (cortes de tráfico, dispositivo de seguridad, aforos, puntos de asistencia sanitaria, transporte público).
3. **Geometría:** itinerarios digitalizados sobre OpenStreetMap (u ortofoto municipal). No se debe usar Google Maps como fuente de geometría por sus condiciones de uso.
4. **Autorización por escrito** del Consejo para publicar horarios e itinerarios, y de cada hermandad para textos históricos, fotografías y escudos. Ver §10.

### 7.2 Las dos vías de sustitución

| Vía | Cuándo usarla | Cómo |
|---|---|---|
| **A. Editar los módulos TS** | Dataset pequeño, cambios puntuales, demo o piloto | Modificar `SPECS` en `cofradias.ts` y `places.ts`; `CORTES` y `EDGE_SPECS` en `streets.ts`. La app no cambia. |
| **B. Cargar JSON validado en build** (recomendada) | Dataset oficial, varias temporadas, varias ciudades | Guardar `data/season-2027/cofradias.json`, `cortes.json`, `itinerarios.geojson`; validar con zod en un script; cargar con `import` estático o lectura en servidor. |

La vía B es la que permite **versionar y auditar** los datos (§9). El contrato de importación recomendado es exactamente el JSON de §5.1 y §5.2, con dos campos añadidos de control:

```jsonc
{
  "season": "2027",
  "estado": "borrador" | "validado" | "oficial",
  "fuente": "Consejo Local de Hermandades y Cofradías de Jerez",
  "fechaValidacion": "2027-01-15",
  "revisadoPor": "nombre y cargo",
  "cofradias": [ /* … */ ]
}
```

### 7.3 Procedimiento recomendado (8 pasos)

1. **Congelar el dataset demo** y etiquetarlo (`data-demo-2026-11`). No se borra: sirve para tests y para la demo pública.
2. **Definir el esquema zod** (§8) y el script `npm run validate:data` (propuesto en `scripts/validate-data.mjs`).
3. **Recibir los datos oficiales** en la plantilla acordada (CSV/Excel → JSON; itinerarios → GeoJSON LineString con orden de paso).
4. **Georreferenciar**: convertir cada calle del itinerario en hitos con `lat`/`lon` de `lugares.ts` (ampliando el catálogo de lugares si hace falta) o con un GeoJSON de itinerario completo.
5. **Validar**: zod + reglas R1–R14 + revisión humana de una persona del Consejo (firma del `estado: "validado"`).
6. **Cargar en el entorno de preproducción** y comparar visualmente contra el mapa oficial. Revisar los 12 recorridos y los cortes.
7. **Publicar con `season` y aviso de fuente** en la UI (`DemoNotice` deja de mostrarse; en su lugar, "Datos oficiales · Consejo Local de Hermandades · temporada 2027").
8. **Monitorizar** el día grande: incidencias, retrasos, cambios de última hora. Tener un procedimiento para editar un horario en caliente (ver [API-POSICIONES.md](./API-POSICIONES.md), panel de hermandades en [ROADMAP.md](./ROADMAP.md)).

### 7.4 Impacto en el código

| Componente | Cambio necesario |
|---|---|
| `src/lib/data/cofradias.ts` | Pasa de `SPECS` a importar el JSON de la temporada activa. |
| `src/lib/data/route-builder.ts` | Se mantiene para generar hitos si el JSON solo trae itinerarios; se ignora si el JSON trae `hitos`. |
| `src/lib/data/streets.ts` | `CORTES` pasa a leerse del JSON de cortes oficiales; el grafo se sustituye por uno derivado de OSM. |
| `src/components/ui/index.tsx` (`DemoNotice`) | Se condiciona a `season.estado !== "oficial"`. |
| `src/app/api/positions/route.ts` | Añade `source: "official"` y la fuente de datos. |
| Tests | Los tests actuales asumen 12 cofradías y fechas 2027: parametrizar por temporada. |

---

## 8. Validación con zod (implementada)

`zod` está instalado y `src/lib/data/schema.ts` contiene el esquema canónico. Se usa en `saveCofradiaAction` antes de guardar y en `src/lib/__tests__/schema-datos.test.ts`, que valida las 46 fichas. Las reglas de negocio (coherencia de horas, controles oficiales, velocidad del cortejo) siguen en `scripts/datos/validate.mjs`.

El esquema real es más completo que este resumen:

```ts
// src/lib/data/schema.ts (propuesta, no existe todavía)
import { z } from "zod";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora HH:MM");

export const latLngSchema = z.object({
  lat: z.number().min(36.6).max(36.8),
  lon: z.number().min(-6.25).max(-6.0),
});

export const horarioSchema = z.object({
  salida: hhmm,
  carreraInicio: hhmm,
  carreraFin: hhmm,
  recogida: hhmm,
});

export const hitoSchema = latLngSchema.extend({
  nombre: z.string().min(2),
  minuto: z.number().int().nonnegative(),
});

export const recorridoSchema = z.object({
  hitos: z.array(hitoSchema).min(2),
  nombresCalles: z.array(z.string().min(2)),
  duracionTotalMin: z.number().int().positive(),
});

export const cofradiaSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  nombre: z.string().min(5),
  nombreCorto: z.string().min(2),
  dia: z.enum(["domingo-ramos","lunes-santo","martes-santo","miercoles-santo",
               "jueves-santo","madrugada","viernes-santo","sabado-santo","domingo-resurreccion"]),
  templo: z.string().min(3),
  temploId: z.string().min(1),
  colores: z.object({ tunica: z.string(), capirote: z.string(), acento: z.string() }),
  hermanos: z.number().int().positive(),
  nazarenos: z.number().int().positive(),
  pasos: z.array(z.object({
    id: z.string(), nombre: z.string(),
    tipo: z.enum(["cristo","virgen","misterio","palio"]),
    autor: z.string(), año: z.number().int().positive(), descripcion: z.string(),
  })).min(1),
  horario: horarioSchema,
  recorrido: recorridoSchema,
  historia: z.string().min(20),
  curiosidades: z.array(z.string()),
  puntosRecomendados: z.array(z.string()),
  emblema: z.string().min(1),
});
```

Y las validaciones cruzadas en un `superRefine` sobre el dataset completo:

```ts
export const seasonSchema = z.object({
  season: z.string().regex(/^\d{4}$/),
  estado: z.enum(["borrador", "validado", "oficial"]),
  fuente: z.string().min(3),
  cofradias: z.array(cofradiaSchema).min(1),
}).superRefine((data, ctx) => {
  const slugs = new Set(data.cofradias.map((c) => c.slug));
  const recomendados = new Set<string>(); // cargados aparte

  for (const c of data.cofradias) {
    if (c.nazarenos >= c.hermanos) {
      ctx.addIssue({ code: "custom", path: [c.slug, "nazarenos"],
        message: "nazarenos debe ser menor que hermanos" });
    }
    const hitos = c.recorrido.hitos;
    if (hitos[0].minuto !== 0) {
      ctx.addIssue({ code: "custom", path: [c.slug, "recorrido"],
        message: "el primer hito debe estar en el minuto 0" });
    }
    for (let i = 1; i < hitos.length; i++) {
      if (hitos[i].minuto < hitos[i - 1].minuto) {
        ctx.addIssue({ code: "custom", path: [c.slug, "recorrido"],
          message: "los minutos de los hitos deben ser crecientes" });
      }
    }
    for (const id of c.puntosRecomendados) {
      if (!recomendados.has(id)) {
        ctx.addIssue({ code: "custom", path: [c.slug, "puntosRecomendados"],
          message: `punto recomendado desconocido: ${id}` });
      }
    }
  }
});
```

Script de validación propuesto:

```jsonc
// package.json (propuesta)
"scripts": {
  "validate:data": "node scripts/validate-data.mjs",
  "test": "vitest run"
}
```

`scripts/validate-data.mjs` leería `data/season-<año>/*.json`, ejecutaría `seasonSchema.safeParse`, imprimiría un informe legible y **saldría con código 1** si hay errores. Se integraría en CI antes del build.

**Alternativa sin dependencias:** el validador artesanal `scripts/datos/validate.mjs` sigue siendo la última palabra para reglas de negocio (horarios, controles, velocidades). zod cubre la forma del contrato; ambos se ejecutan en `npm test` / `npm run datos:validate`.

---

## 9. Versionado de los datos

### 9.1 Identificador de temporada

Añadir `season` (año litúrgico, p. ej. `"2027"`) a todos los datos. La temporada es la unidad de versionado: la Semana Santa cambia cada año (fechas, itinerarios, número de cofradías). Regla: **la UI nunca mezcla datos de dos temporadas**.

### 9.2 Estados del dataset

| Estado | Significado | UI |
|---|---|---|
| `borrador` | Datos en carga o revisión interna | Aviso de "datos provisionales" |
| `validado` | Revisados por el Consejo, pendientes de publicación | Aviso de "datos validados" |
| `oficial` | Publicados oficialmente | Sin aviso de demo; atribución de fuente |

### 9.3 Inmutabilidad y changelog

- Cada temporada se guarda en `data/season-2027/` y **no se modifica** una vez publicada la Semana Santa. Las correcciones de última hora se hacen con un `patch` fechado: `data/season-2027/patch-2027-03-25.json` aplicado en carga.
- Cada dataset lleva un **hash** (SHA-256 del JSON canónico) publicado en `/api/positions` (`datasetHash`) para que terceros verifiquen que ven lo mismo que la app.
- `CHANGELOG-DATOS.md` (propuesto) con una línea por cambio: fecha, campo, valor anterior → nuevo, fuente y quién lo aprueba.

### 9.4 Relación entre versión de código y de datos

| Componente | Versionado |
|---|---|
| Código | `package.json` (`0.1.0`), tags de Git |
| Esquema de datos | propiedad `schemaVersion` en el JSON (semver propio) |
| Temporada | `season` (año) |
| Dataset | hash + `fechaValidacion` |
| API | prefijo `/v1` (ver API-POSICIONES.md) |

El frontend debe rechazar (o degradar a demo) un dataset cuyo `schemaVersion` no soporte. Es la única forma de que una actualización de datos no rompa la app en mitad de la Madrugada.

---

## 10. Permisos, licencias y atribuciones

| Recurso | Licencia / permiso | Obligación |
|---|---|---|
| Coordenadas de `lugares.ts` | Fundadas en OpenStreetMap (© colaboradores de OpenStreetMap, **ODbL 1.0**) | Atribución visible "© OpenStreetMap" en el mapa y en la guía. Si se deriva una base de datos pública, la ODbL obliga a compartirla igual. |
| Grafo peatonal y cortes | Obra derivada de OSM + datos propios | Mantener atribución; documentar transformaciones (calles simplificadas, no callejero completo). |
| Google Photorealistic 3D Tiles | **Google Maps Platform / Map Tiles API** (términos de Google, no ODbL) | Requiere clave y facturación; atribución "Google" en la escena 3D; **prohibido** cachear o redistribuir las teselas. Ver [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md). |
| Itinerarios y horarios oficiales | Titularidad del Consejo / hermandades | Autorización escrita antes de publicar. |
| Textos históricos y curiosidades | Redacción propia (demo) o cesión de las hermandades | Si se cita a un autor, citarlo; no copiar de programas de mano sin permiso. |
| Fotografías de pasos | Copyright de cada fotógrafo / hermandad | Licencia explícita por imagen; sin licencia, no se publican. |
| Escudos y emblemas | Marcas de las hermandades | Hoy se usan **emojis** (`Cofradia.emblema`) precisamente para evitar este problema. Sustituirlos por escudos requiere permiso. |
| Imágenes de mapas 2D (MapLibre) | Estilo vectorial propio + fuentes de teselas (pendiente de decidir: OSM raster/MapTiler) | Atribuir la fuente de teselas elegida. |
| Meteorología | Open-Meteo (CC BY 4.0 para uso no comercial; condiciones propias para comercial) | Atribuir "Fuente: Open-Meteo". Revisar condiciones si el proyecto se monetiza. |
| Código del proyecto | Pendiente de decidir (MIT/Apache-2.0 recomendada para el código; CC BY-SA 4.0 para textos) | Añadir `LICENSE` y un aviso en el README. |

**Recomendación:** separar licencia de **código** (MIT o Apache-2.0) de licencia de **datos y textos** (CC BY-SA 4.0 o similar), y **excluir expresamente** las imágenes de terceros y las teselas de Google. Sin esa separación, ni el Ayuntamiento ni el Consejo podrán reutilizar el trabajo con tranquilidad.

---

## 11. Qué no se puede afirmar

> **Actualización (20/11/2026).** El dataset ya incorpora el programa oficial de 2026 (46 hermandades y sus controles horarios) y el mapa de servicios del Ayuntamiento; ver [DATOS-2026.md](./DATOS-2026.md). Las afirmaciones de esta sección se mantienen como aviso: no deben presentarse como «horarios oficiales de 2027», y los tiempos intermedios, colores y aforos siguen siendo estimaciones.

Lista de afirmaciones que **no** deben aparecer en la web, en notas de prensa ni en conversaciones con instituciones mientras no se valide el programa de 2027:

1. ❌ "Horarios oficiales de la Semana Santa de Jerez". Los horarios actuales son verosímiles, no oficiales.
2. ❌ "Itinerarios oficiales". Los recorridos son aproximaciones sobre coordenadas reales, no los itinerarios aprobados.
3. ❌ "Número de nazarenos/hermanos real". Las cifras son de ejemplo (7.168 nazarenos y 16.078 hermanos en total).
4. ❌ "Colaboración con el Consejo Local de Hermandades". No existe convenio.
5. ❌ "Datos del Ayuntamiento de Jerez". Los servicios y zonas PMR proceden del KML municipal 2026, pero los cortes dinámicos son estimados y la carrera oficial se modela como corredor.
6. ❌ "Los recorridos evitan todos los cortes reales". El grafo es parcial (45 nodos) y los cortes dinámicos se estiman con un radio de 130 m.
7. ❌ "3D oficial de Jerez". La escena usa Google Photorealistic 3D Tiles (teselas de Google) y modelos propios; no es un levantamiento municipal.
8. ❌ "Precisión GPS". En modo demo no hay GPS: las posiciones se interpolan entre hitos.
9. ❌ Cualquier dato de aforo como medición real. `PuntoRecomendado.aforo` es una **estimación editorial** (`alto`/`medio`/`bajo`).

La UI ya incorpora `DemoNotice` (`src/components/ui/index.tsx`) y el pie de página lo recuerda. La regla del proyecto es: **todo lo que se muestre con horarios o recorridos debe llevar el aviso mientras `season.estado !== "oficial"`**.

---

## 12. Incoherencias y deuda de datos detectadas

Detectadas al revisar el código a 20/11/2026. **Estado a la entrega del prototipo: D1, D2, D3 y D9 corregidos durante la integración final**; el resto sigue como deuda menor para la Fase 1.

| # | Incoherencia | Impacto | Propuesta |
|---|---|---|---|
| D1 | `Cofradia.temploId` no representaba al templo (8 cofradías apuntaban a `p-sanitaria`) | Alto | ✅ Resuelto: se crearon 11 puntos `p-templo-*` y cada cofradía apunta al suyo |
| D2 | `la-borriquita` apuntaba a `p-sanjuan`, `la-paz` a `p-parking-casinos` | Alto | ✅ Resuelto junto con D1 |
| D3 | `PuntoRecomendado.cofradias` usaba ids inexistentes (`nazareno`, `soledad`, `coronacion`…) | Medio | ✅ Resuelto: ids normalizados a `la-*` / `el-*` |
| D4 | `Recorrido.nombresCalles` contiene nombres de plazas y templos, no solo calles | Bajo (cosmético/UX) | Renombrar a `nombresLugares` o filtrar por `TipoLugar === "calle"` |
| D5 | `GraphEdge.cortable` es `true` en las 58 aristas | Bajo: la función `isEdgeCortable()` no discrimina | Marcar `false` en calles que nunca se cortan |
| D6 | `Corte.cofradiaIds` está vacío en los dos cortes fijos | Bajo | Documentar que un corte fijo no depende de una cofradía |
| D7 | `Paso.tipo = "virgen"` definido pero sin uso | Bajo | Usar el tipo o retirarlo del enum |
| D8 | `TipoPunto = "barrio"` definido pero sin puntos de ese tipo | Bajo | Añadir puntos de barrio o retirar el tipo |
| D9 | Coordenadas duplicadas entre plaza y templo (`sanMarcosPlaza` = `sanMarcos`, `sanJuanPlaza` = `sanAsunción`) | Bajo: tramos de 0 m resueltos con el mínimo de 1 min | ✅ Resuelto: nodos separados con coordenadas propias |
| D10 | Los textos de `historia`/`curiosidades` llevan el sufijo "(demo)" en autores, pero no en los textos | Bajo | Revisión editorial antes de publicar |

Queda deuda menor (D4–D8, D10) que no rompe la demo, pero conviene cerrar con un validador de datos (`npm run validate:data`) en la Fase 1 del [ROADMAP.md](./ROADMAP.md).

---

## 13. Glosario

| Término | Significado en este proyecto |
|---|---|
| **Carrera oficial** | Recorrido común obligatorio de todas las cofradías por el centro (Arenal → Consistorio → Encarnación/Catedral). En el modelo, `RutaSpec.carrera` y el corte `corte-carrera-oficial`. |
| **Cortejo** | Conjunto ordenado de nazarenos y pasos de una cofradía. Su longitud temporal la estima `duracionCortejoMin`. |
| **Hito** | Punto del itinerario con un minuto de paso asociado (`HitoRecorrido`). Es la unidad de interpolación del simulador. |
| **Estación de penitencia** | Detención del paso ante la Catedral durante la carrera oficial. |
| **Recogida** | Entrada del cortejo en su templo al final del recorrido. |
| **Madrugada** | Franja de la noche del Jueves al Viernes Santo. En el modelo es un `DayId` propio que comparte fecha con `viernes-santo` (se distingue por la hora: antes de las 07:00 es madrugada). |
| **Corte fijo** | Corte de calle declarado a mano con ventana horaria (la carrera oficial). |
| **Corte dinámico** | Tramo de recorrido ocupado por el cortejo, con un margen configurable antes de la cabeza y después de la cola. |
| **Season / temporada** | Año litúrgico del dataset (`2027`). Unidad de versionado de datos. |
| **Snapshot demo** | Copia congelada del dataset de demostración, usada para tests y para la demo pública. |

---

## 14. Historial de este documento

| Versión | Fecha | Cambios |
|---|---|---|
| 1.0 | 20/11/2026 | Versión inicial: esquema real del prototipo, ejemplos extraídos del código, reglas R1–R14, proceso de sustitución, validación zod propuesta, licencias y deuda de datos. |

---

### Documentos relacionados

- [PLAN-TECNICO.md](./PLAN-TECNICO.md) — plan técnico completo (arquitectura, simulación, backend, riesgos).
- [ARQUITECTURA.md](./ARQUITECTURA.md) — diagramas de contexto, contenedores y flujos.
- [API-POSICIONES.md](./API-POSICIONES.md) — contrato del backend de posiciones GPS.
- [FUNCIONALIDADES.md](./FUNCIONALIDADES.md) — catálogo de funcionalidades y propuestas.
- [ROADMAP.md](./ROADMAP.md) — fases, esfuerzo y calendario.
- [GOOGLE-3D-TILES.md](./GOOGLE-3D-TILES.md) — licencias y puesta en marcha de las 3D Tiles.
- [CONTRATO-DESARROLLO.md](./CONTRATO-DESARROLLO.md) — contrato interno de los agentes de desarrollo.
