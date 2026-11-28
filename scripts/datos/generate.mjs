/**
 * Genera los ficheros de datos de la app a partir de las fuentes oficiales 2026:
 *  - .tmp/sources/cofradias-2026.json  (Horarios e Itinerarios, Unión de Hermandades)
 *  - .tmp/sources/geo-streets.json     (calles georreferenciadas OSM/Nominatim)
 *  - .tmp/sources/geo-templos.json     (templos)
 *  - .tmp/sources/servicios-mymaps.kml (mapa de servicios del Ayuntamiento)
 *
 * Salidas: src/lib/data/{cofradias,templos-2026,servicios-2026,recomendados}.ts
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SRC = path.join(ROOT, "scripts", "data");
const OUT = path.join(ROOT, "src", "lib", "data");

const parsed = JSON.parse(fs.readFileSync(path.join(SRC, "cofradias-2026.json"), "utf8"));
const geo = JSON.parse(fs.readFileSync(path.join(SRC, "geo-streets.json"), "utf8"));
const geoTemplos = JSON.parse(fs.readFileSync(path.join(SRC, "geo-templos.json"), "utf8"));

/* ------------------------------------------------------------------ utilería */
const R = 6371008.8;
const rad = (d) => (d * Math.PI) / 180;
function dist(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const hhmm = (date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
const minutes = (a, b) => Math.round((b.getTime() - a.getTime()) / 60000);

/* --------------------------------------------------------- nombres y colores */
// [nombre corto, slug, colores (túnica, capirote, acento), emblema]
const META = {
  1: ["La Entrega", "la-entrega", ["#f3efe4", "#7fb3d5", "#d4af37"], "🌿"],
  2: ["La Borriquita", "la-borriquita", ["#f3efe4", "#7fb3d5", "#d4af37"], "🌿"],
  3: ["La Coronación", "la-coronacion", ["#5b2a86", "#5b2a86", "#f3efe4"], "👑"],
  4: ["La Pasión", "la-pasion", ["#f3efe4", "#5b2a86", "#7a2a2a"], "🕯️"],
  5: ["El Consuelo", "el-consuelo", ["#7a2a2a", "#7a2a2a", "#d4af37"], "🕯️"],
  6: ["El Perdón", "el-perdon", ["#5b2a86", "#4a2270", "#d4af37"], "✝️"],
  7: ["Las Angustias", "las-angustias", ["#1c1a24", "#1c1a24", "#cfd3dc"], "🌙"],
  8: ["La Trinidad", "la-trinidad", ["#f3efe4", "#2e6b4f", "#d4af37"], "✝️"],
  9: ["La Paz", "la-paz", ["#f3efe4", "#6a3d9a", "#7a2a2a"], "🕊️"],
  10: ["Las Misericordias", "las-misericordias", ["#5b2a86", "#4a2270", "#d4af37"], "🕯️"],
  11: ["Amor y Sacrificio", "amor-y-sacrificio", ["#f3efe4", "#7a2a2a", "#d4af37"], "❤️"],
  12: ["La Sagrada Cena", "la-sagrada-cena", ["#5b2a86", "#4a2270", "#d4af37"], "🍞"],
  13: ["La Santa Cruz", "la-santa-cruz", ["#2e6b4f", "#245741", "#d4af37"], "✝️"],
  14: ["El Lavatorio", "el-lavatorio", ["#f3efe4", "#7fb3d5", "#d4af37"], "🕊️"],
  15: ["La Clemencia", "la-clemencia", ["#5b2a86", "#5b2a86", "#f3efe4"], "🕯️"],
  16: ["La Salud", "la-salud", ["#f3efe4", "#2e6b4f", "#d4af37"], "🌿"],
  17: ["La Defensión", "la-defension", ["#f3efe4", "#5b2a86", "#d4af37"], "⚔️"],
  18: ["La Salvación", "la-salvacion", ["#5b2a86", "#4a2270", "#cfd3dc"], "✝️"],
  19: ["El Amor", "el-amor", ["#f3efe4", "#7a2a2a", "#d4af37"], "❤️"],
  20: ["El Silencio", "el-silencio", ["#1c1a24", "#1c1a24", "#cfd3dc"], "🌙"],
  21: ["El Soberano Poder", "el-soberano-poder", ["#5b2a86", "#5b2a86", "#d4af37"], "👑"],
  22: ["El Amparo", "el-amparo", ["#f3efe4", "#7fb3d5", "#d4af37"], "🕊️"],
  23: ["Las Tres Caídas", "las-tres-caidas", ["#5b2a86", "#f3efe4", "#d4af37"], "✝️"],
  24: ["La Flagelación", "la-flagelacion", ["#f3efe4", "#5b2a86", "#cfd3dc"], "🕯️"],
  25: ["El Prendimiento", "el-prendimiento", ["#7a2a2a", "#7a2a2a", "#d4af37"], "⚔️"],
  26: ["La Vera-Cruz", "la-vera-cruz", ["#2e6b4f", "#245741", "#d4af37"], "✝️"],
  27: ["La Redención", "la-redencion", ["#f3efe4", "#5b2a86", "#d4af37"], "🕊️"],
  28: ["La Oración", "la-oracion", ["#5b2a86", "#4a2270", "#d4af37"], "🌿"],
  29: ["La Lanzada", "la-lanzada", ["#f3efe4", "#2e6b4f", "#d4af37"], "⚔️"],
  30: ["La Humildad", "la-humildad", ["#5b2a86", "#5b2a86", "#cfd3dc"], "🕯️"],
  31: ["El Ecce-Homo", "el-ecce-homo", ["#5b2a86", "#4a2270", "#d4af37"], "👑"],
  32: ["El Santo Crucifijo", "el-santo-crucifijo", ["#5b2a86", "#5b2a86", "#d4af37"], "✝️"],
  33: ["Las Cinco Llagas", "las-cinco-llagas", ["#f3efe4", "#7a2a2a", "#d4af37"], "✝️"],
  34: ["El Nazareno", "el-nazareno", ["#5b2a86", "#5b2a86", "#d4af37"], "✝️"],
  35: ["La Buena Muerte", "la-buena-muerte", ["#1c1a24", "#1c1a24", "#d4af37"], "🌙"],
  36: ["La Yedra", "la-yedra", ["#2e6b4f", "#245741", "#d4af37"], "🌿"],
  37: ["La Misión Redentora", "la-mision-redentora", ["#f3efe4", "#7fb3d5", "#d4af37"], "🕊️"],
  38: ["El Loreto", "el-loreto", ["#f3efe4", "#2e6b4f", "#d4af37"], "🌿"],
  39: ["La Exaltación", "la-exaltacion", ["#5b2a86", "#4a2270", "#d4af37"], "✝️"],
  40: ["La Expiración", "la-expiracion", ["#5b2a86", "#5b2a86", "#cfd3dc"], "✝️"],
  41: ["La Soledad", "la-soledad", ["#1c1a24", "#1c1a24", "#d4af37"], "🌙"],
  42: ["Las Almas", "las-almas", ["#5b2a86", "#4a2270", "#cfd3dc"], "🕯️"],
  43: ["La Mortaja", "la-mortaja", ["#f3efe4", "#1c1a24", "#cfd3dc"], "🌑"],
  44: ["La Caridad", "la-caridad", ["#f3efe4", "#7a2a2a", "#d4af37"], "❤️"],
  45: ["La Piedad", "la-piedad", ["#1c1a24", "#1c1a24", "#cfd3dc"], "🌙"],
  46: ["La Resurrección", "la-resurreccion", ["#f3efe4", "#f3efe4", "#d4af37"], "🌅"],
};

// Los colores reales documentados sustituyen a la aproximación editorial del
// META. Se leen del mismo fichero que usa la capa 3D para que no divergan.
const coloresReales = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src", "lib", "data", "colores-reales.json"), "utf8"),
);
for (const [slug, entrada] of Object.entries(coloresReales)) {
  if (entrada.sinFuente) continue;
  const meta = Object.values(META).find((item) => item[1] === slug);
  if (meta) meta[2] = [entrada.tunica, entrada.capirote, entrada.acento];
}

const DAY_MAP = {
  "Sábado de Pasión": "sabado-pasion",
  "Domingo de Ramos": "domingo-ramos",
  "Lunes Santo": "lunes-santo",
  "Martes Santo": "martes-santo",
  "Miércoles Santo": "miercoles-santo",
  "Jueves Santo": "jueves-santo",
  "Viernes Santo Madrugada": "madrugada",
  "Viernes Santo": "viernes-santo",
  "Sábado Santo": "sabado-santo",
  "Domingo de Resurrección": "domingo-resurreccion",
};

/* --------------------------------------------------------------- textos pasos */
const CRISTO_RE = /(?:Nuestro (?:Padre|Señor)|Santísimo Cristo|Santo Crucifijo|Sagrado Descendimiento|Cristo|Jesús|Niño Jesús|Sagrada Mortaja|Santa Vera-Cruz)[^,;.]*/;
const VIRGEN_RE = /(?:Nuestra (?:Señora|Madre)|María Santísima|María Satísima|Virgen|Nuestra Señora)[^,;.]*/;
const TIPO_MISTERIO_RE = /(Entrada Triunfal|Sagrada Cena|Prendimiento|Oración en el Huerto|Flagelación|Coronación|Ecce Homo|Sentencia|Lavatorio|Clemencia|Traslado|Descendimiento|Mortaja|Expiración|Exaltación|Tres Caídas|Pasación)/i;

function titulares(nombre) {
  const cristo = (nombre.match(CRISTO_RE) || [])[0];
  const virgen = (nombre.match(VIRGEN_RE) || [])[0];
  return { cristo: cristo?.trim(), virgen: virgen?.trim() };
}

function buildPasos(c, meta) {
  const { cristo, virgen } = titulares(c.nombre);
  const pasos = [];
  const n = c.pasos || 1;
  if (cristo && n >= 1) {
    pasos.push({
      id: `${meta[1]}-paso-1`,
      nombre: cristo,
      tipo: TIPO_MISTERIO_RE.test(nombreSafe(c)) ? "misterio" : "cristo",
      autor: "No consta en el programa oficial 2026",
      año: 0,
      descripcion: "Imagen titular del cortejo. La información artística se completará con los datos de cada hermandad.",
    });
  }
  if (n >= 2) {
    pasos.push({
      id: `${meta[1]}-paso-2`,
      nombre: virgen ?? "Paso de palio",
      tipo: "palio",
      autor: "No consta en el programa oficial 2026",
      año: 0,
      descripcion: "Paso de palio de la dolorosa titular del cortejo.",
    });
  }
  if (n >= 3) {
    pasos.push({
      id: `${meta[1]}-paso-3`,
      nombre: "Conjunto escultórico secundario",
      tipo: "misterio",
      autor: "No consta en el programa oficial 2026",
      año: 0,
      descripcion: "Tercer paso o conjunto escultórico de la hermandad.",
    });
  }
  if (pasos.length === 0) {
    pasos.push({
      id: `${meta[1]}-paso-1`,
      nombre: virgen ?? "Paso de la hermandad",
      tipo: virgen ? "palio" : "cristo",
      autor: "No consta en el programa oficial 2026",
      año: 0,
      descripcion: "Paso titular de la hermandad.",
    });
  }
  return pasos;
}
const nombreSafe = (c) => `${c.nombre} ${c.itinerario}`;

/* -------------------------------------------------------------- recorridos */
// Correcciones manuales para calles que Nominatim confunde con homónimas
// lejanas. Se revisan con el mapa y se documentan aquí.
const MANUAL_COORDS = {
  "Pl. de Ronda": { lat: 36.6965, lon: -6.1055 },
  "Glorieta de la Venencia": { lat: 36.6888, lon: -6.1285 },
};

function placeCoord(name, previous) {
  const manual = MANUAL_COORDS[name];
  if (manual) return manual;
  const entry = geo[name];
  if (!entry) return null;
  if (entry.candidatos && entry.candidatos.length > 1) {
    // elegir el candidato más cercano al punto anterior para calles con varios tramos
    let best = entry.candidatos[0];
    if (previous) best = entry.candidatos.reduce((a, b) => (dist(a, previous) < dist(b, previous) ? a : b));
    return { lat: best.lat, lon: best.lon };
  }
  return { lat: entry.lat, lon: entry.lon };
}

// Templos que Nominatim confunde con homónimos (la Catedral se emparejó con
// Santo Domingo). Se corrigen a mano y se documentan aquí.
const MANUAL_TEMPLOS = {
  "Santa Iglesia Catedral": { lat: 36.682322, lon: -6.141115 },
};

const TEMPLO_FALLBACK = {};
for (const c of parsed) {
  if (geoTemplos[c.templo]) continue;
  // Los templos sin geocodificar se anclan a la primera calle resuelta de su itinerario.
  const first = c.calles.map((s) => geo[s]).find(Boolean);
  TEMPLO_FALLBACK[c.templo] = first ? { lat: first.lat, lon: first.lon } : { lat: 36.6845, lon: -6.1385 };
}
const temploCoord = (nombre) => MANUAL_TEMPLOS[nombre] ?? geoTemplos[nombre] ?? TEMPLO_FALLBACK[nombre];

function toMinutos(date, salida) {
  return date ? minutes(salida, date) : null;
}

/** Minutos desde medianoche a "HH:MM", admitiendo valores > 1440. */
function formatMinutes(min) {
  const v = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
}

async function buildRecorrido(c, meta, templo) {
  const parseHM = (t) => {
    const [h, m] = String(t).split(":").map(Number);
    return h * 60 + m;
  };
  const salidaStr = c.controles.find((x) => x.grupo === "salida" && x.rol === "salida")?.hora;
  if (!salidaStr) throw new Error(`Sin salida: ${c.templo}`);
  const salidaMin = parseHM(salidaStr);
  const ajustar = (hora) => {
    if (!hora || hora === "--") return null;
    const v = parseHM(hora);
    return v < salidaMin ? v + 1440 : v;
  };
  const ctrl = {};
  for (const k of c.controles) ctrl[`${k.grupo}-${k.rol}`] = ajustar(k.hora);

  const entradaCruzMin = ctrl["entrada-cruz"] ?? ctrl["entrada-ult"];
  const entradaUltimoPasoMin = ctrl["entrada-ult"] ?? entradaCruzMin;
  if (entradaCruzMin == null || entradaUltimoPasoMin == null) throw new Error(`Sin entrada: ${c.templo}`);
  const totalMin = Math.max(30, entradaUltimoPasoMin - salidaMin);

  // La carrera oficial de Jerez va de Plaza Aladro a la Catedral. El control
  // "aladro-cruz" es la entrada de la cruz de guía; "fueraCatedral-cruz" es la
  // salida de la cabeza. "catedral-cruz" es la estación de penitencia.
  const carreraInicioMin =
    ctrl["aladro-cruz"] ??
    ctrl["asuncion-cruz"] ??
    ctrl["sanMarcos-cruz"] ??
    salidaMin + Math.round(totalMin * 0.55);
  const carreraFinMin =
    ctrl["fueraCatedral-cruz"] ??
    ctrl["catedral-ult"] ??
    ctrl["asuncion-ult"] ??
    ctrl["fueraSanMarcos-cruz"] ??
    ctrl["fueraSanMarcos-ult"] ??
    salidaMin + Math.round(totalMin * 0.68);
  const estacionMin =
    ctrl["catedral-cruz"] ??
    ctrl["sanMarcos-cruz"] ??
    ctrl["catedral-ult"] ??
    ctrl["sanMarcos-ult"] ??
    carreraFinMin;
  const carreraAsuncionMin = ctrl["asuncion-cruz"] ?? null;
  const salidaUltimoPasoMin = salidaMin + c.tiempoPaso;

  // --- puntos del itinerario -------------------------------------------------
  const stationName = ctrl["sanMarcos-cruz"] ? "Estación de penitencia (San Marcos)" : "Estación de penitencia (Catedral)";
  const stationCoord =
    ctrl["sanMarcos-cruz"] && geoTemplos["Parroquia de San Marcos"]
      ? geoTemplos["Parroquia de San Marcos"]
      : { lat: 36.682322, lon: -6.141115 };

  const CITY_CENTER = { lat: 36.6845, lon: -6.1385 };

  // Semilla robusta del primer punto. Si el templo está geocodificado en otro
  // municipio (homonimias de "San Miguel", "Santo Domingo"…) no se usa; se
  // elige el candidato de la primera calle más cercano al centro de Jerez.
  const primeraCalle = c.calles.map((s) => s.trim()).find((s) => geo[s]);
  const primeraEntrada = primeraCalle ? geo[primeraCalle] : null;
  const candidatosIniciales =
    primeraEntrada?.candidatos ?? (primeraEntrada ? [primeraEntrada] : []);
  let semilla = templo.coords ?? null;
  if (semilla && candidatosIniciales.length > 0) {
    const minD = Math.min(...candidatosIniciales.map((p) => dist(p, semilla)));
    if (minD > 3000) semilla = null;
  }
  if (!semilla && candidatosIniciales.length > 0) {
    semilla = candidatosIniciales.reduce(
      (a, b) => (dist(a, CITY_CENTER) < dist(b, CITY_CENTER) ? a : b),
    );
  }

  const puntosCalle = [];
  let previous = semilla ?? CITY_CENTER;
  for (const raw of c.calles) {
    const name = raw.trim();
    if (!name) continue;
    if (/nota importante/i.test(name)) continue;
    if (/^carrera oficial$/i.test(name)) {
      puntosCalle.push({ nombre: "Catedral", ...stationCoord });
      previous = stationCoord;
      continue;
    }
    if (/^estacion de penitencia$/i.test(norm(name))) {
      puntosCalle.push({ nombre: stationName, ...stationCoord });
      previous = stationCoord;
      continue;
    }
    if (/^(carruaje|palquillo|cofradia|m cofradia|casa hermandad)$/i.test(name)) continue;
    if (/tomando el recorrido/i.test(name)) continue;
    const coord = placeCoord(name, previous);
    if (!coord) continue;
    puntosCalle.push({ nombre: name, ...coord });
    previous = coord;
  }

  // El templo geocodificado se valida contra el arranque real del itinerario.
  const inicio = puntosCalle.slice(0, 3);
  const anchorStart = inicio.length
    ? {
        lat: inicio.reduce((acc, p) => acc + p.lat, 0) / inicio.length,
        lon: inicio.reduce((acc, p) => acc + p.lon, 0) / inicio.length,
      }
    : { lat: 36.6845, lon: -6.1385 };
  let templePoint = { nombre: templo.nombreMostrar, lat: anchorStart.lat, lon: anchorStart.lon };
  if (templo.coords) {
    const d = dist(templo.coords, anchorStart);
    if (d < 1000) templePoint = { nombre: templo.nombreMostrar, lat: templo.coords.lat, lon: templo.coords.lon };
  }
  const points = [templePoint, ...puntosCalle];

  // Coordenadas de los controles oficiales que no siempre están en el callejero.
  const controlCoords = {
    aladro: { lat: 36.686972, lon: -6.13663 },
    asuncion: { lat: 36.683335, lon: -6.138764 },
    catedral: { lat: 36.682322, lon: -6.141115 },
    sanMarcos: geoTemplos["Parroquia de San Marcos"] ?? { lat: 36.685779, lon: -6.138945 },
  };
  const controles = [];
  const addControl = (grupo, nombre, tipo, coords) => {
    const cruz = ctrl[`${grupo}-cruz`];
    const ult = ctrl[`${grupo}-ult`];
    if (cruz == null && ult == null) return;
    controles.push({
      id: grupo,
      nombre,
      tipo,
      horaCabeza: formatMinutes(cruz ?? ult),
      horaCola: ult != null ? formatMinutes(ult) : null,
      minutoCabeza: cruz ?? ult,
      minutoCola: ult ?? null,
      lat: coords?.lat,
      lon: coords?.lon,
    });
  };
  controles.push({
    id: "salida",
    nombre: "Salida de la cruz de guía",
    tipo: "salida",
    horaCabeza: formatMinutes(salidaMin),
    horaCola: formatMinutes(salidaUltimoPasoMin),
    minutoCabeza: salidaMin,
    minutoCola: salidaUltimoPasoMin,
    lat: templePoint.lat,
    lon: templePoint.lon,
  });
  addControl("aladro", "Carrera oficial · Plaza Aladro", "carrera", controlCoords.aladro);
  addControl("asuncion", "Carrera oficial · Plaza de la Asunción", "carrera", controlCoords.asuncion);
  addControl("catedral", "Estación de penitencia · Catedral", "estacion", controlCoords.catedral);
  addControl("fueraCatedral", "Salida de la Catedral", "carrera", controlCoords.catedral);
  addControl("sanMarcos", "Estación de penitencia · San Marcos", "estacion", controlCoords.sanMarcos);
  addControl("fueraSanMarcos", "Salida de San Marcos", "carrera", controlCoords.sanMarcos);
  addControl("entrada", "Recogida en el templo", "recogida", templePoint);

  // El programa oficial publica la lista de calles; se conserva separada del
  // trazado georreferenciado para que la ficha muestre el itinerario real.
  const callesOficiales = c.calles
    .map((s) => s.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .filter((s) => !/nota importante/i.test(s))
    .filter((s) => !/tomando el recorrido/i.test(s))
    .filter((s) => !/^carruaje$/i.test(s))
    .map((s) => {
      if (/^carrera oficial$/i.test(s)) return "Carrera oficial";
      if (/^estaci[oó]n de penitencia$/i.test(s)) return "Estación de penitencia";
      return s;
    });

  // --- anclas temporales -----------------------------------------------------
  const findIdx = (re) => points.findIndex((p) => re.test(norm(p.nombre)));
  const aladroIdx = findIdx(/aladro/);
  const asuncionIdx = findIdx(/asunci/);
  const catedralIdx = findIdx(/catedral|carrera oficial/);

  const anchors = [];
  const pushAnchor = (idx, minuto) => {
    if (idx > 0 && minuto != null && minuto > salidaMin) anchors.push({ idx, minuto: minuto - salidaMin });
  };
  pushAnchor(aladroIdx, ctrl["aladro-cruz"]);
  pushAnchor(asuncionIdx, ctrl["asuncion-cruz"]);
  pushAnchor(catedralIdx, estacionMin);
  if (catedralIdx > 0) {
    // Salida de la Catedral de la cabeza del cortejo.
    const idx = Math.min(points.length - 1, catedralIdx + 1);
    if (carreraFinMin > salidaMin) anchors.push({ idx, minuto: carreraFinMin - salidaMin });
  }

  const headArrival = Math.max(10, Math.min(entradaCruzMin - salidaMin, totalMin - c.tiempoPaso));

  const byIdx = new Map();
  for (const anchor of anchors) {
    if (anchor.idx <= 0 || anchor.idx >= points.length - 1) continue;
    if (anchor.minuto >= headArrival) continue;
    if (!byIdx.has(anchor.idx) || byIdx.get(anchor.idx) < anchor.minuto) byIdx.set(anchor.idx, anchor.minuto);
  }
  const anchorList = [...byIdx.entries()]
    .map(([idx, minuto]) => ({ idx, minuto }))
    .sort((x, y) => x.idx - y.idx);

  // Intento de geometría real siguiendo el callejero.
  const puntosRuta = [...points, ...(dist(points[points.length - 1], points[0]) > 40 ? [points[0]] : [])];
  const rutaValhalla = await fetchValhalla(c.dia + "-" + (meta[1] ?? c.pagina), puntosRuta);
  if (rutaValhalla) {
    const validasGeom = anchorList.filter((a) => a.idx > 0 && a.idx < puntosRuta.length - 1 && a.minuto < headArrival);
    const geometria = hitosDesdeGeometria(rutaValhalla.legs, puntosRuta, validasGeom, headArrival, totalMin, templePoint);
    if (geometria) {
      // El último hito de la geometría es el cierre del cortejo. Se separa en
      // dos: recogida de la cruz y último paso en el templo.
      const hitos = insertarEtiquetasControl(geometria.hitos.slice(0, -1), controles, salidaMin);
      hitos.push({
        nombre: "Recogida de la cruz",
        lat: templePoint.lat,
        lon: templePoint.lon,
        minuto: headArrival,
      });
      hitos.push({
        nombre: "Último paso en el templo",
        lat: templePoint.lat,
        lon: templePoint.lon,
        minuto: totalMin,
      });
      return {
        recorrido: { ...geometria, hitos, nombresCalles: callesDeHitos(hitos), callesOficiales },
        horario: {
          salida: formatMinutes(salidaMin),
          salidaUltimoPaso: formatMinutes(salidaUltimoPasoMin),
          carreraInicio: formatMinutes(carreraInicioMin),
          carreraAsuncion: carreraAsuncionMin != null ? formatMinutes(carreraAsuncionMin) : undefined,
          estacion: formatMinutes(estacionMin),
          carreraFin: formatMinutes(carreraFinMin),
          recogidaCruz: formatMinutes(entradaCruzMin),
          recogida: formatMinutes(entradaUltimoPasoMin),
          estimado:
            (ctrl["aladro-cruz"] == null && ctrl["sanMarcos-cruz"] == null) ||
            (ctrl["fueraCatedral-cruz"] == null && ctrl["fueraSanMarcos-cruz"] == null),
        },
        controles,
      };
    }
  }

  // --- reparto de minutos ----------------------------------------------------
  const n = points.length;

  // Anclas en orden de recorrido, descartando las que rompen la monotonía temporal.
  const validas = [];
  for (const anchor of anchorList) {
    if (anchor.idx <= 0 || anchor.idx >= n - 1) continue;
    if (validas.length && anchor.minuto <= validas[validas.length - 1].minuto) continue;
    if (anchor.minuto >= headArrival) continue;
    validas.push(anchor);
  }
  const anchorPts = [{ idx: 0, minuto: 0 }, ...validas, { idx: n - 1, minuto: headArrival }];

  const tramos = new Array(Math.max(0, n - 1)).fill(0);
  for (let k = 0; k < anchorPts.length - 1; k++) {
    const from = anchorPts[k];
    const to = anchorPts[k + 1];
    if (to.idx <= from.idx) continue;
    const legMinutes = Math.max(1, to.minuto - from.minuto);
    const dists = [];
    for (let i = from.idx; i < to.idx; i++) dists.push(Math.max(8, dist(points[i], points[i + 1])));
    const sum = dists.reduce((x, y) => x + y, 0);
    let assigned = 0;
    for (let i = 0; i < dists.length; i++) {
      const m = Math.max(1, Math.round((dists[i] / sum) * legMinutes));
      tramos[from.idx + i] = m;
      assigned += m;
    }
    let diff = legMinutes - assigned;
    const longest = dists.indexOf(Math.max(...dists));
    let guard = 0;
    while (diff !== 0 && guard++ < 500) {
      const i = from.idx + longest;
      if (diff > 0) { tramos[i]++; diff--; }
      else if (tramos[i] > 1) { tramos[i]--; diff++; }
      else break;
    }
  }

  // Normaliza la curva acumulada para que la cabeza llegue exactamente a headArrival.
  const acumulados = [0];
  for (let i = 0; i < tramos.length; i++) acumulados.push(acumulados[i] + tramos[i]);
  const totalTramos = acumulados[acumulados.length - 1] || 1;

  const hitos = [{ nombre: points[0].nombre, lat: points[0].lat, lon: points[0].lon, minuto: 0 }];
  for (let i = 1; i < n; i++) {
    const minuto = Math.round((acumulados[i] / totalTramos) * headArrival);
    hitos.push({ nombre: points[i].nombre, lat: points[i].lat, lon: points[i].lon, minuto });
  }

  const head = Math.max(hitos[hitos.length - 1].minuto, headArrival);
  hitos.push({ nombre: "Recogida de la cruz", lat: templePoint.lat, lon: templePoint.lon, minuto: head });
  const totalFinal = totalMin;
  hitos.push({ nombre: "Último paso en el templo", lat: templePoint.lat, lon: templePoint.lon, minuto: totalFinal });

  const hitosConControles = insertarEtiquetasControl(hitos, controles, salidaMin);
  const calles = callesDeHitos(hitosConControles);

  return {
    recorrido: {
      hitos: hitosConControles,
      nombresCalles: calles,
      callesOficiales,
      duracionTotalMin: totalFinal,
    },
    horario: {
      salida: formatMinutes(salidaMin),
      salidaUltimoPaso: formatMinutes(salidaUltimoPasoMin),
      carreraInicio: formatMinutes(carreraInicioMin),
      carreraAsuncion: carreraAsuncionMin != null ? formatMinutes(carreraAsuncionMin) : undefined,
      estacion: formatMinutes(estacionMin),
      carreraFin: formatMinutes(carreraFinMin),
      recogidaCruz: formatMinutes(entradaCruzMin),
      recogida: formatMinutes(entradaUltimoPasoMin),
      estimado:
        (ctrl["aladro-cruz"] == null && ctrl["sanMarcos-cruz"] == null) ||
        (ctrl["fueraCatedral-cruz"] == null && ctrl["fueraSanMarcos-cruz"] == null),
    },
    controles,
    totales: { salidaMin, entradaCruzMin, entradaUltimoPasoMin, totalMin },
  };
}


/* ---------------------------------------------------- geometría real (Valhalla) */
const VALHALLA_DIR = path.join(SRC, "valhalla");
fs.mkdirSync(VALHALLA_DIR, { recursive: true });

function decodePolyline(encoded, precision = 6) {
  const factor = 10 ** precision;
  let index = 0;
  let lat = 0;
  let lon = 0;
  const coords = [];
  while (index < encoded.length) {
    let result = 1;
    let shift = 0;
    let b;
    do {
      b = encoded.charCodeAt(index++) - 63 - 1;
      result += b << shift;
      shift += 5;
    } while (b >= 0x1f);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    result = 1;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63 - 1;
      result += b << shift;
      shift += 5;
    } while (b >= 0x1f);
    lon += result & 1 ? ~(result >> 1) : result >> 1;
    coords.push({ lat: lat / factor, lon: lon / factor });
  }
  return coords;
}

async function postValhalla(locations, slug) {
  const body = {
    locations,
    costing: "pedestrian",
    shape_format: "polyline6",
    directions_options: { units: "kilometers" },
  };
  for (let intento = 0; intento < 3; intento++) {
    const res = await fetch("https://valhalla1.openstreetmap.de/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1500 * (intento + 1)));
      continue;
    }
    if (!res.ok) {
      const text = await res.text();
      console.log("VALHALLA HTTP", res.status, slug, text.replace(/\s+/g, " ").slice(0, 160));
      return null;
    }
    const json = await res.json();
    if (!json.trip || !json.trip.legs) return null;
    return json.trip.legs.map((leg) => ({ coords: decodePolyline(leg.shape), lengthKm: leg.summary?.length ?? null }));
  }
  return null;
}

async function fetchValhalla(slug, points) {
  // La caché se indexa por el contenido de los waypoints: si cambia la
  // geocodificación, no se reutiliza una geometría antigua.
  const hash = crypto
    .createHash("sha1")
    .update(JSON.stringify(points.map((p) => [p.lat.toFixed(6), p.lon.toFixed(6)])))
    .digest("hex")
    .slice(0, 10);
  const cacheFile = path.join(VALHALLA_DIR, `${slug}-${hash}.json`);
  if (fs.existsSync(cacheFile)) return JSON.parse(fs.readFileSync(cacheFile, "utf8"));
  const locations = [];
  for (const p of points) {
    const last = locations[locations.length - 1];
    if (last && dist(last, p) < 8) continue;
    locations.push({ lat: p.lat, lon: p.lon });
  }
  if (locations.length < 2) return null;

  const legs = [];
  let cursor = 0;
  while (cursor < locations.length - 1) {
    const chunk = locations.slice(cursor, Math.min(cursor + 10, locations.length));
    // solapamiento de un punto entre tramos para que la geometría sea continua
    const tramo = await postValhalla(chunk, slug + "-" + cursor);
    if (!tramo) return null;
    legs.push(...tramo);
    cursor += chunk.length - 1;
    await new Promise((r) => setTimeout(r, 300));
  }
  fs.writeFileSync(cacheFile, JSON.stringify({ legs }, null, 0), "utf8");
  return { legs };
}

/**
 * Inserta las etiquetas de los controles oficiales en el punto del trazado más
 * cercano a su hora. Así el mapa no rotula toda la carrera como "Plaza Aladro":
 * aparece Aladro, Asunción y Catedral en su sitio.
 */
function insertarEtiquetasControl(hitos, controles, salidaMin) {
  const out = hitos.slice();
  const ids = new Set(["aladro", "asuncion", "catedral", "sanMarcos"]);
  for (const control of controles) {
    if (!ids.has(control.id)) continue;
    const minuto = control.minutoCabeza - salidaMin;
    if (minuto < 0) continue;
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < out.length; i++) {
      const d = Math.abs(out[i].minuto - minuto);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best < 0) continue;
    const nombre = control.nombre
      .replace(/^Carrera oficial · /, "")
      .replace(/^Estación de penitencia · /, "");
    if (out[best].nombre === nombre || out[best].nombre.includes(nombre)) continue;
    out.splice(best + 1, 0, {
      nombre,
      lat: out[best].lat,
      lon: out[best].lon,
      minuto: out[best].minuto,
    });
  }
  // Tras Asunción el tramo ya es carrera oficial, no otra vez Plaza Aladro.
  let enCarrera = false;
  for (let i = 0; i < out.length; i++) {
    if (out[i].nombre === "Plaza de la Asunción") enCarrera = true;
    if (out[i].nombre === "Catedral") enCarrera = false;
    if (enCarrera && out[i].nombre === "Plaza Aladro") out[i].nombre = "Carrera oficial";
  }
  return out;
}

function callesDeHitos(hitos) {
  const calles = [];
  for (const hito of hitos) {
    if (calles.length === 0 || calles[calles.length - 1] !== hito.nombre) calles.push(hito.nombre);
  }
  return calles;
}

function hitosDesdeGeometria(legs, points, validas, headArrival, totalMin, templePoint) {
  const coords = [];
  const waypointDist = [0];
  let acumulado = 0;
  for (let l = 0; l < legs.length; l++) {
    const legCoords = legs[l].coords;
    for (let i = l === 0 ? 0 : 1; i < legCoords.length; i++) coords.push(legCoords[i]);
    for (let i = 1; i < legCoords.length; i++) acumulado += dist(legCoords[i - 1], legCoords[i]);
    waypointDist.push(acumulado);
  }
  if (coords.length < 5) return null;
  const totalDist = acumulado || 1;

  // Distancia acumulada de cada punto de la geometría
  const dists = [0];
  for (let i = 1; i < coords.length; i++) dists.push(dists[i - 1] + dist(coords[i - 1], coords[i]));

  // Anclas en espacio de distancia
  const anclas = [{ d: 0, min: 0 }];
  for (const a of validas) {
    const wp = a.idx;
    const d = waypointDist[Math.min(wp, waypointDist.length - 1)];
    if (d > anclas[anclas.length - 1].d && a.minuto < headArrival) anclas.push({ d, min: a.minuto });
  }
  anclas.push({ d: totalDist, min: headArrival });

  // Nombre del punto: última calle conocida por la que pasa
  function nombreEn(d) {
    let idx = 0;
    for (let i = 0; i < waypointDist.length; i++) if (waypointDist[i] <= d) idx = i;
    return points[Math.min(idx, points.length - 1)].nombre;
  }

  const hitos = [];
  let k = 0;
  for (let i = 0; i < coords.length; i++) {
    const d = dists[i];
    while (k < anclas.length - 2 && d > anclas[k + 1].d) k++;
    const a = anclas[k];
    const b = anclas[Math.min(k + 1, anclas.length - 1)];
    const span = Math.max(1, b.d - a.d);
    const t = Math.min(1, Math.max(0, (d - a.d) / span));
    const minuto = Math.round(a.min + t * (b.min - a.min));
    hitos.push({ nombre: nombreEn(d), lat: coords[i].lat, lon: coords[i].lon, minuto });
  }
  // Monotonía estricta no decreciente
  for (let i = 1; i < hitos.length; i++) if (hitos[i].minuto < hitos[i - 1].minuto) hitos[i].minuto = hitos[i - 1].minuto;

  // Simplificación: se conserva la forma de la calle con pasos de ~25 m y cada
  // cambio de calle, limitando el número de hitos por cofradía.
  const totalRecorrido = dists[dists.length - 1] || 1;
  const paso = Math.max(22, totalRecorrido / 170);
  const simplificados = [];
  let ultimaDist = -Infinity;
  for (let i = 0; i < hitos.length; i++) {
    const h = hitos[i];
    const cambioCalle = i === 0 || h.nombre !== hitos[i - 1].nombre;
    const suficiente = dists[i] - ultimaDist >= paso;
    if (i === 0 || i === hitos.length - 1 || cambioCalle || suficiente) {
      simplificados.push(h);
      ultimaDist = dists[i];
    }
  }
  const nombresCalles = [];
  for (const p of points) if (nombresCalles[nombresCalles.length - 1] !== p.nombre) nombresCalles.push(p.nombre);
  simplificados.push({ nombre: "Último paso en el templo", lat: templePoint.lat, lon: templePoint.lon, minuto: totalMin });
  return { hitos: simplificados, nombresCalles, duracionTotalMin: totalMin };
}

/* --------------------------------------------------------------- generación */
const cofradias = [];
for (const c of parsed) {
  const meta = META[c.pagina];
  if (!meta) throw new Error(`Sin metadatos para página ${c.pagina}`);
  const [corto, slug, colores, emblema] = meta;
  const temploNombre = c.templo.replace(/\.$/, "").trim();
  const templo = { nombreMostrar: temploNombre, coords: temploCoord(c.templo) ?? null };
  const { recorrido, horario, controles } = await buildRecorrido(c, meta, templo);
  await new Promise((r) => setTimeout(r, 250));

  const nazarenos = Math.max(40, Math.round(c.tiempoPaso * 6));
  const hermanos = Math.max(nazarenos + 100, Math.round((nazarenos * 2.2) / 50) * 50);
  const estacionNombre = c.controles.some((x) => x.grupo === "sanMarcos") ? "San Marcos" : "la Catedral";

  cofradias.push({
    id: slug,
    slug,
    nombre: c.nombre,
    nombreCorto: corto,
    dia: DAY_MAP[c.dia] ?? "domingo-ramos",
    templo: temploNombre,
    temploId: `p-templo-${slug}`,
    colores: { tunica: colores[0], capirote: colores[1], acento: colores[2] },
    hermanos,
    nazarenos,
    tiempoPasoMin: c.tiempoPaso,
    pasos: buildPasos(c, meta),
    horario,
    recorrido,
    controles,
    historia: `Hermandad de ${corto} (${temploNombre}). Cortejo con ${c.pasos} ${c.pasos === 1 ? "paso" : "pasos"} y un tiempo de paso de ${c.tiempoPaso} minutos según el programa oficial de 2026.`,
    curiosidades: [
      `La cruz de guía sale a las ${horario.salida} y el último paso lo hace a las ${horario.salidaUltimoPaso}.`,
      `Entra en la carrera oficial a las ${horario.carreraInicio} y sale de ${estacionNombre} a las ${horario.carreraFin}. La recogida de la cruz es a las ${horario.recogidaCruz} y el último paso entra a las ${horario.recogida}.`,
    ],
    puntosRecomendados: [],
    emblema,
  });
}

// Orden por día y hora de salida queda resuelto en el helper de la app.

/* ------------------------------------------------------------- templos POIs */
const templos = cofradias
  .map((c) => {
    const first = c.recorrido.hitos[0];
    const coords = { lat: first.lat, lon: first.lon };
    return {
      id: c.temploId,
      nombre: c.templo,
      tipo: "templo",
      lat: coords.lat,
      lon: coords.lon,
      descripcion: `Templo de salida de ${c.nombreCorto} (${c.dia.replace(/-/g, " ")}).`,
      icono: "Church",
      _slug: c.slug,
    };
  })
  .filter((t, i, arr) => arr.findIndex((x) => x.id === t.id) === i);

/* -------------------------------------------------------------- servicios */
function parseKml(file) {
  const text = fs.readFileSync(file, "utf8");
  const folders = [];
  const folderRe = /<Folder>([\s\S]*?)<\/Folder>/g;
  let fm;
  while ((fm = folderRe.exec(text))) {
    const body = fm[1];
    const name = (body.match(/<name>([\s\S]*?)<\/name>/) || [])[1] ?? "Servicios";
    const placemarks = [];
    const pmRe = /<Placemark>([\s\S]*?)<\/Placemark>/g;
    let pm;
    while ((pm = pmRe.exec(body))) {
      const block = pm[1];
      const nm = (block.match(/<name>([\s\S]*?)<\/name>/) || [])[1] ?? "";
      const desc = (block.match(/<description>([\s\S]*?)<\/description>/) || [])[1] ?? "";
      const coordsRaw = (block.match(/<coordinates>([\s\S]*?)<\/coordinates>/) || [])[1] ?? "";
      const [lonS, latS] = coordsRaw.trim().split(",");
      if (!latS) continue;
      placemarks.push({
        nombre: nm.trim(),
        descripcion: desc.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
        lat: Number(latS),
        lon: Number(lonS),
      });
    }
    folders.push({ nombre: name.trim(), placemarks });
  }
  return folders;
}

const SERV_ICON = {
  "SERVICIOS SANITARIOS": "Cross",
  "DESFIBRILADORES": "HeartPulse",
  "PASO DE PEATONES": "Footprints",
  "ZONAS RESERVADAS PMR": "Accessibility",
  "ZONAS DE ESTACIONAMIENTO PMR": "SquareParking",
  "ASEOS PUBLICOS": "Toilet",
  "PUESTOS DE COMIDA": "UtensilsCrossed",
};

const servicios = [];
const kmlFolders = parseKml(path.join(SRC, "servicios-mymaps.kml"));
for (const folder of kmlFolders) {
  for (const p of folder.placemarks) {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) continue;
    servicios.push({
      id: `serv-${servicios.length + 1}`,
      nombre: p.nombre,
      tipo: folder.nombre === "PUESTOS DE COMIDA" ? "gastronomia" : "servicio",
      lat: p.lat,
      lon: p.lon,
      descripcion: [folder.nombre.toLowerCase(), p.descripcion].filter(Boolean).join(" · "),
      icono: SERV_ICON[folder.nombre] ?? "Info",
    });
  }
}

/* ----------------------------------------------------------- recomendados */
const POINT_COORDS = {
  catedral: { lat: 36.682322, lon: -6.141115 },
  arenal: { lat: 36.681525, lon: -6.13829 },
  larga: { lat: 36.686124, lon: -6.137214 },
  alamedaCristina: { lat: 36.686945, lon: -6.137292 },
  mamelon: { lat: 36.688225, lon: -6.137464 },
  arroyo: { lat: 36.683041, lon: -6.140395 },
  santiagoPlaza: { lat: 36.687427, lon: -6.142844 },
  yerba: { lat: 36.683044, lon: -6.138247 },
  belen: { lat: 36.684334, lon: -6.141984 },
  sanJuanPlaza: { lat: 36.686, lon: -6.1421 },
};

const REC_COORDS = {
  "r-catedral": "catedral", "r-arenal": "arenal", "r-larga": "larga", "r-arroyo": "arroyo",
  "r-santiago": "santiagoPlaza", "r-belen": "belen", "r-yerba": "yerba", "r-mamelon": "mamelon",
  "r-porvera": "larga", "r-alameda": "alamedaCristina",
};

const recomendadosExtra = JSON.parse(fs.readFileSync(path.join(SRC, "recomendados-base.json"), "utf8"));
for (const rec of recomendadosExtra) {
  const coord = POINT_COORDS[REC_COORDS[rec.id] ?? "catedral"];
  const cercanas = cofradias
    .filter((c) => c.recorrido.hitos.some((h) => dist(h, coord) < 170))
    .map((c) => c.id);
  rec.cofradias = cercanas;
}
fs.writeFileSync(path.join(SRC, "recomendados-final.json"), JSON.stringify(recomendadosExtra), "utf8");

/* ----------------------------------------------------------- escritura TS */
const header = `/* FICHERO GENERADO: no editar a mano.
 * Fuente: "Horarios e Itinerarios de la Semana Santa de Jerez 2026" (Unión de Hermandades)
 * y "Horarios Sincronizados 2026". Los recorridos se georreferencian con OpenStreetMap.
 * Las calles intermedias se interpolan entre los controles horarios oficiales.
 * Datos de 2026 aplicados al calendario de 2027 (Semana Santa: 20-28 de marzo).
 */
`;

const cofradiasTs = `${header}
import type { Cofradia } from "../types";

export const COFRADIAS: Cofradia[] = ${JSON.stringify(cofradias)};

const BY_SLUG = new Map(COFRADIAS.map((c) => [c.slug, c]));

export function getCofradia(slugOrId: string): Cofradia | undefined {
  return BY_SLUG.get(slugOrId) ?? COFRADIAS.find((c) => c.id === slugOrId);
}

export function getCofradiasByDay(day: Cofradia["dia"]): Cofradia[] {
  return COFRADIAS.filter((c) => c.dia === day).sort((a, b) => a.horario.salida.localeCompare(b.horario.salida));
}

const DAY_ORDER = [
  "sabado-pasion",
  "domingo-ramos",
  "lunes-santo",
  "martes-santo",
  "miercoles-santo",
  "jueves-santo",
  "madrugada",
  "viernes-santo",
  "sabado-santo",
  "domingo-resurreccion",
] as const;

export const COFRADIA_DAYS = DAY_ORDER.filter((day) => COFRADIAS.some((c) => c.dia === day));

export function getResumenSemana() {
  return COFRADIA_DAYS.map((day) => {
    const cofradias = getCofradiasByDay(day);
    return {
      day,
      cofradias: cofradias.length,
      nazarenos: cofradias.reduce((acc, c) => acc + c.nazarenos, 0),
      hermanos: cofradias.reduce((acc, c) => acc + c.hermanos, 0),
    };
  });
}

export const TOTAL_COFRADIAS = COFRADIAS.length;
export const TOTAL_NAZARENOS = COFRADIAS.reduce((acc, c) => acc + c.nazarenos, 0);
`;
fs.writeFileSync(path.join(OUT, "cofradias.ts"), cofradiasTs, "utf8");

const templosTs = `${header}
import type { Punto } from "../types";

/** Puntos de los templos de salida de las 46 hermandades. */
export const TEMPLOS_2026: Punto[] = ${JSON.stringify(templos.map(({ _slug, ...t }) => t))};
`;
fs.writeFileSync(path.join(OUT, "templos-2026.ts"), templosTs, "utf8");

const headerServicios = `/* FICHERO GENERADO: no editar a mano.
 * Fuente: mapa municipal de Semana Santa 2026 del Ayuntamiento de Jerez (KML).
 * Las coordenadas se georreferencian con OpenStreetMap. Datos de 2026 aplicados
 * al calendario de 2027: confirma cada año con el Ayuntamiento.
 */
`;

const serviciosTs = `${headerServicios}
import type { Punto } from "../types";

/** Servicios del mapa municipal de Semana Santa 2026 (KML del Ayuntamiento de Jerez). */
export const SERVICIOS_2026: Punto[] = ${JSON.stringify(servicios)};
`;
fs.writeFileSync(path.join(OUT, "servicios-2026.ts"), serviciosTs, "utf8");

const recTs = `${header}
import type { PuntoRecomendado } from "../types";

/** Puntos recomendados con las hermandades que pasan cerca (calculado por proximidad). */
export const PUNTOS_RECOMENDADOS: PuntoRecomendado[] = ${JSON.stringify(recomendadosExtra)};
`;
fs.writeFileSync(path.join(OUT, "recomendados.ts"), recTs, "utf8");

/* --------------------------------------------------------- informe y copia */
const copiar = [
  ["cofradias-2026.json", "cofradias-2026.json"],
  ["geo-streets.json", "geo-streets.json"],
  ["geo-templos.json", "geo-templos.json"],
  ["recomendados-final.json", "recomendados.json"],
];
const dataDir = path.join(ROOT, "scripts", "data");
fs.mkdirSync(dataDir, { recursive: true });
for (const [from, to] of copiar) fs.copyFileSync(path.join(SRC, from), path.join(dataDir, to));
fs.copyFileSync(path.join(SRC, "servicios-mymaps.kml"), path.join(dataDir, "servicios-mymaps.kml"));

const porDia = cofradias.reduce((acc, c) => ({ ...acc, [c.dia]: (acc[c.dia] ?? 0) + 1 }), {});
console.log("Cofradías generadas:", cofradias.length);
console.log("Por día:", JSON.stringify(porDia));
console.log("Templos POI:", templos.length, "| Servicios:", servicios.length, "| Recomendados:", recomendadosExtra.length);
const conHitos = cofradias.map((c) => c.recorrido.hitos.length);
console.log("Hitos por cofradía: min", Math.min(...conHitos), "max", Math.max(...conHitos), "media", Math.round(conHitos.reduce((a, b) => a + b, 0) / conHitos.length));
console.log("Ejemplo:", cofradias[1].nombreCorto, cofradias[1].horario, "| hitos:", cofradias[1].recorrido.hitos.length, "| calles:", cofradias[1].recorrido.nombresCalles.slice(0, 8).join(" > "));
