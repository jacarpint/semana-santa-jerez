/**
 * Fusiona la geometría publicada por Diario de Jerez (KML) con el dataset
 * generado.
 *
 * - Usa los tramos Ida / Carrera Oficial / Vuelta como geometría principal.
 * - Si falta un tramo (p. ej. El Soberano Poder no publica la ida), rellena el
 *   hueco con el trazado actual de Valhalla.
 * - Ancla los tiempos a los hitos del diario (cruz de guía y último paso), que
 *   coinciden con los controles oficiales.
 * - Conserva los nombres de calle del trazado anterior por proximidad y
 *   sobreescribe los controles con nombres legibles.
 *
 * Uso: node scripts/datos/kml-merge.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TS = path.join(ROOT, "src", "lib", "data", "cofradias.ts");
const TEMPLOS_TS = path.join(ROOT, "src", "lib", "data", "templos-2026.ts");
const KML_JSON = path.join(ROOT, "scripts", "data", "ddj-mapas-2026.json");
const REPORT = path.join(ROOT, "scripts", "data", "kml-merge-report.json");

const R = 6371008.8;
const rad = (d) => (d * Math.PI) / 180;

function dist(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const norm = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

function hhmm(value) {
  const match = String(value ?? "").match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function ajustar(min, salida) {
  return min < salida ? min + 1440 : min;
}

const CONTROL_NAMES = [
  { re: /^salida/, nombre: (cofradia) => cofradia.templo },
  { re: /^aladro/, nombre: () => "Plaza Aladro" },
  { re: /^asuncion/, nombre: () => "Plaza de la Asunción" },
  { re: /^catedral/, nombre: () => "Catedral" },
  { re: /^fuera catedral/, nombre: () => "Salida de la Catedral" },
  { re: /^llegada san marcos/, nombre: () => "San Marcos" },
  { re: /^salida san marcos/, nombre: () => "Salida de San Marcos" },
  { re: /^entrada/, nombre: () => "Recogida de la cruz" },
];

function nombreControl(name, cofradia) {
  const n = norm(name);
  return CONTROL_NAMES.find((x) => x.re.test(n))?.nombre(cofradia) ?? name;
}

function dedupe(points, minDist = 1.5) {
  const out = [];
  for (const p of points) {
    if (!out.length || dist(out[out.length - 1], p) >= minDist) out.push(p);
  }
  return out;
}

function nearestIndex(points, p) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < points.length; i++) {
    const d = dist(points[i], p);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function nearestIndexFrom(points, p, fromEnd = false) {
  if (!fromEnd) return nearestIndex(points, p);
  let best = points.length - 1;
  let bestD = Infinity;
  for (let i = points.length - 1; i >= 0; i--) {
    const d = dist(points[i], p);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function toPoints(segment) {
  return segment.coords.map(([lat, lon]) => ({ lat, lon }));
}

function bridge(current, from, to) {
  const a = nearestIndex(current, from);
  const b = nearestIndex(current, to);
  if (a === b) return [];
  return current.slice(Math.min(a, b), Math.max(a, b) + 1);
}

function concatSegments(segments, current) {
  const out = [];
  for (const segment of segments) {
    const points = toPoints(segment);
    if (!points.length) continue;
    if (out.length && dist(out[out.length - 1], points[0]) > 120) {
      const puente = bridge(current, out[out.length - 1], points[0]);
      out.push(...puente.slice(1));
    }
    out.push(...points);
  }
  return dedupe(out);
}

function mergeGeometry(current, segments) {
  const kml = concatSegments(segments, current);
  if (kml.length < 5) return { points: current, usedKml: false, reason: "KML insuficiente" };

  const kmlStart = kml[0];
  const kmlEnd = kml[kml.length - 1];
  const currentStart = current[0];
  const currentEnd = current[current.length - 1];

  // 1 km de tolerancia: el templo geocodificado por la app y el punto del
  // diario pueden diferir en varias calles (La Trinidad, por ejemplo, está a
  // ~700 m). Si el KML empieza/termina cerca del templo, la ruta está completa
  // y no hay que añadir prefijo/sufijo. El Soberano Poder queda fuera (>1 km).
  const inicioCerca = dist(kmlStart, currentStart) < 1000;
  const finCerca = dist(kmlEnd, currentEnd) < 1000;

  let merged = [...kml];
  if (!inicioCerca) {
    // Primer paso por el punto de inicio del KML (ida, no vuelta).
    const idx = nearestIndexFrom(current, kmlStart, false);
    merged = [...current.slice(0, idx + 1), ...merged];
  }

  if (!finCerca) {
    // Último paso por el punto final del KML (vuelta, no ida).
    const idx = nearestIndexFrom(current, merged[merged.length - 1], true);
    merged = [...merged, ...current.slice(idx + 1)];
  }

  return { points: dedupe(merged), usedKml: true, reason: null };
}

function assignTimes(points, hitos, cofradia) {
  const salida = hhmm(cofradia.horario.salida);
  const encierro = ajustar(hhmm(cofradia.horario.encierro), salida);
  const duracion = Math.max(1, encierro - salida);

  const anchors = [];
  // Los hitos del diario ya vienen en orden de recorrido, pero se ordenan por
  // hora y se buscan de forma monótona para no asignar Aladro/Asunción a la
  // vuelta cuando la ruta pasa dos veces por el mismo punto.
  const ordenados = hitos
    .map((hito) => {
      const hora = hhmm(hito.cruzGuia);
      return hora == null ? null : { ...hito, min: ajustar(hora, salida) - salida };
    })
    .filter((hito) => hito && hito.min >= 0 && hito.min <= duracion)
    .sort((a, b) => a.min - b.min);

  let cursor = 0;
  for (const hito of ordenados) {
    const name = norm(hito.name);
    const desdeFinal = name.startsWith("entrada");
    const idx =
      nearestIndexFrom(points.slice(cursor), { lat: hito.lat, lon: hito.lon }, desdeFinal) +
      cursor;
    cursor = desdeFinal ? points.length - 1 : idx;
    anchors.push({ idx, min: hito.min, name: hito.name, label: nombreControl(hito.name, cofradia) });
  }

  anchors.sort((a, b) => a.idx - b.idx || a.min - b.min);

  // Extremos garantizados.
  if (!anchors.some((a) => a.idx === 0)) {
    anchors.push({ idx: 0, min: 0, name: "SALIDA", label: cofradia.templo });
  }
  if (!anchors.some((a) => a.idx === points.length - 1)) {
    anchors.push({
      idx: points.length - 1,
      min: duracion,
      name: "ENTRADA",
      label: "Recogida de la cruz",
    });
  }
  anchors.sort((a, b) => a.idx - b.idx || a.min - b.min);

  // Evita saltos temporales hacia atrás y duplicados de índice.
  const limpios = [];
  for (const anchor of anchors) {
    const prev = limpios[limpios.length - 1];
    if (prev && anchor.idx === prev.idx) {
      // En el mismo punto, conserva el de menor hora salvo el cierre.
      if (norm(anchor.name).startsWith("entrada") || anchor.min > prev.min) {
        limpios[limpios.length - 1] = anchor;
      }
      continue;
    }
    if (prev && anchor.min < prev.min) anchor.min = prev.min + 1;
    limpios.push(anchor);
  }

  const dists = [0];
  for (let i = 1; i < points.length; i++) {
    dists.push(dists[i - 1] + dist(points[i - 1], points[i]));
  }
  const anchorD = limpios.map((a) => dists[a.idx]);

  const names = points.map((p) => {
    const idx = nearestIndex(cofradia.recorrido.hitos, p);
    return cofradia.recorrido.hitos[idx]?.nombre ?? "Trazado";
  });

  for (const anchor of limpios) {
    names[anchor.idx] = anchor.label;
  }

  const hitosSalida = points.map((p, i) => {
    let k = 0;
    while (k < limpios.length - 2 && dists[i] > anchorD[k + 1]) k++;
    const a = limpios[k];
    const b = limpios[Math.min(k + 1, limpios.length - 1)];
    const span = Math.max(1, anchorD[k + 1] - anchorD[k]);
    const t = Math.min(1, Math.max(0, (dists[i] - anchorD[k]) / span));
    const minuto = Math.round(a.min + t * (b.min - a.min));
    return { nombre: names[i], lat: p.lat, lon: p.lon, minuto };
  });

  // Monotonía y cierre.
  for (let i = 1; i < hitosSalida.length; i++) {
    if (hitosSalida[i].minuto < hitosSalida[i - 1].minuto) {
      hitosSalida[i].minuto = hitosSalida[i - 1].minuto;
    }
  }
  hitosSalida[hitosSalida.length - 1].minuto = duracion;

  const ultimo = hitosSalida[hitosSalida.length - 1];
  if (ultimo.nombre !== "Último paso en el templo") {
    hitosSalida.push({
      nombre: "Último paso en el templo",
      lat: ultimo.lat,
      lon: ultimo.lon,
      minuto: duracion,
    });
  }

  return { hitos: hitosSalida, duracion, anchors: limpios };
}

function main() {
  const source = fs.readFileSync(TS, "utf8");
  const match = source.match(/export const COFRADIAS: Cofradia\[\] = (\[[\s\S]*\]);/);
  if (!match) throw new Error("No se pudo leer COFRADIAS");
  const cofradias = JSON.parse(match[1]);
  const json = JSON.parse(fs.readFileSync(KML_JSON, "utf8"));
  const bySlug = new Map(
    json.cofradias.filter((c) => c.repoSlug).map((c) => [c.repoSlug, c]),
  );

  const report = [];
  for (const cofradia of cofradias) {
    const kml = bySlug.get(cofradia.slug);
    if (!kml || !Array.isArray(kml.segments) || kml.segments.length === 0) {
      report.push({ slug: cofradia.slug, usedKml: false, reason: "sin KML" });
      continue;
    }

    const current = cofradia.recorrido.hitos;
    const merged = mergeGeometry(current, kml.segments);
    if (!merged.usedKml) {
      report.push({ slug: cofradia.slug, usedKml: false, reason: merged.reason });
      continue;
    }

    const assigned = assignTimes(merged.points, kml.hitos ?? [], cofradia);
    const nombresCalles = [];
    for (const hito of assigned.hitos) {
      if (nombresCalles[nombresCalles.length - 1] !== hito.nombre) {
        nombresCalles.push(hito.nombre);
      }
    }

    const distancia = assigned.hitos
      .slice(1)
      .reduce((acc, hito, i) => acc + dist(assigned.hitos[i], hito), 0);
    const velocidad = distancia / Math.max(1, assigned.duracion);

    cofradia.recorrido = {
      ...cofradia.recorrido,
      hitos: assigned.hitos,
      nombresCalles,
      duracionTotalMin: assigned.duracion,
    };

    report.push({
      slug: cofradia.slug,
      usedKml: true,
      segments: kml.segments.map((s) => s.label),
      distanceM: Math.round(distancia),
      durationMin: assigned.duracion,
      speedMPerMin: Number(velocidad.toFixed(1)),
      points: assigned.hitos.length,
      anchors: assigned.anchors.map((a) => ({
        name: a.name,
        label: a.label,
        min: a.min,
      })),
    });
  }

  const output =
    `${source.slice(0, match.index)}` +
    `export const COFRADIAS: Cofradia[] = ${JSON.stringify(cofradias)};` +
    `${source.slice(match.index + match[0].length)}`;
  fs.writeFileSync(TS, output, "utf8");

  // El punto del templo debe coincidir con el inicio real del trazado, sobre
  // todo cuando el KML corrige la geocodificación (La Trinidad, por ejemplo).
  const temploSource = fs.readFileSync(TEMPLOS_TS, "utf8");
  const temploMatch = temploSource.match(/export const TEMPLOS_2026: Punto\[\] = (\[[\s\S]*\]);/);
  if (temploMatch) {
    const templos = JSON.parse(temploMatch[1]);
    for (const cofradia of cofradias) {
      const templo = templos.find((t) => t.id === cofradia.temploId);
      const first = cofradia.recorrido.hitos[0];
      if (templo && first) {
        templo.lat = first.lat;
        templo.lon = first.lon;
      }
    }
    const temploOutput =
      `${temploSource.slice(0, temploMatch.index)}` +
      `export const TEMPLOS_2026: Punto[] = ${JSON.stringify(templos)};` +
      `${temploSource.slice(temploMatch.index + temploMatch[0].length)}`;
    fs.writeFileSync(TEMPLOS_TS, temploOutput, "utf8");
  }

  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2), "utf8");

  const usadas = report.filter((r) => r.usedKml);
  console.log(`KML fusionado en ${usadas.length}/${cofradias.length} cofradías`);
  for (const row of usadas.filter((r) => r.speedMPerMin < 3 || r.speedMPerMin > 45)) {
    console.warn(
      `  ! ${row.slug}: ${row.distanceM} m / ${row.durationMin} min = ${row.speedMPerMin} m/min`,
    );
  }
  const sin = report.filter((r) => !r.usedKml);
  if (sin.length) {
    console.log(`Sin KML: ${sin.map((r) => `${r.slug} (${r.reason})`).join(", ")}`);
  }
}

main();
