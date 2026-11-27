import type { CorteActivo } from "@/lib/data/streets";
import { getEdge, getNode } from "@/lib/data/streets";
import { PASOS_PEATONALES } from "@/lib/data/places";
import { distanceM, distanceToSegmentM } from "@/lib/geo";
import type { LatLng } from "@/lib/types";

/** Anillo cerrado en formato GeoJSON [lon, lat]. */
type Ring = [number, number][];
/** Un polígono GeoJSON (array de anillos). */
type Polygon = Ring[];
/** Coordenadas de un MultiPolygon GeoJSON. */
export type MultiPolygonCoordinates = Polygon[];

const M_PER_DEG_LAT = 110540;
const M_PER_DEG_LON_EQ = 111320;
const rad = (deg: number) => (deg * Math.PI) / 180;

function simplify(points: LatLng[], minDist = 25): LatLng[] {
  if (points.length <= 2) return points;
  const out: LatLng[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    if (distanceM(points[i], out[out.length - 1]) >= minDist) out.push(points[i]);
  }
  out.push(points[points.length - 1]);
  return out;
}

/**
 * Convierte un segmento en un rectángulo geodésico aproximado. Se usa una
 * proyección equirectangular local (suficiente para calles de Jerez).
 */
function bufferSegment(a: LatLng, b: LatLng, widthM: number): Ring | null {
  const latRef = (a.lat + b.lat) / 2;
  const cosLat = Math.cos(rad(latRef));
  const dx = (b.lon - a.lon) * cosLat * M_PER_DEG_LON_EQ;
  const dy = (b.lat - a.lat) * M_PER_DEG_LAT;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return null;

  const ux = dx / len;
  const uy = dy / len;
  const px = -uy * widthM;
  const py = ux * widthM;

  const corners = [
    { x: -px, y: -py },
    { x: dx - px, y: dy - py },
    { x: dx + px, y: dy + py },
    { x: px, y: py },
    { x: -px, y: -py },
  ];

  return corners.map(({ x, y }) => [
    a.lon + x / (cosLat * M_PER_DEG_LON_EQ),
    a.lat + y / M_PER_DEG_LAT,
  ]);
}

/** Buffer de una polilínea: un rectángulo por tramo. */
function bufferLine(points: LatLng[], widthM: number): MultiPolygonCoordinates {
  const simplified = simplify(points, 25);
  const polygons: MultiPolygonCoordinates = [];
  for (let i = 1; i < simplified.length; i++) {
    const ring = bufferSegment(simplified[i - 1], simplified[i], widthM);
    if (ring) polygons.push([ring]);
  }
  return polygons;
}

/**
 * Buffer de una polilínea dejando huecos en los pasos de peatones. Se omite
 * cualquier tramo cuya calzada quede a menos de `widthM + 10` m del paso; así
 * ninguna de las pasadas de la carrera tapa el cruce.
 */
function bufferLineConHuecos(
  points: LatLng[],
  widthM: number,
  huecos: LatLng[],
): MultiPolygonCoordinates {
  const simplified = simplify(points, 25);
  const polygons: MultiPolygonCoordinates = [];
  const umbral = widthM + 4;

  for (let i = 1; i < simplified.length; i++) {
    const a = simplified[i - 1];
    const b = simplified[i];
    const bloqueaPaso = huecos.some(
      (hueco) => distanceToSegmentM(hueco, a, b) <= umbral,
    );
    if (bloqueaPaso) continue;
    const ring = bufferSegment(a, b, widthM);
    if (ring) polygons.push([ring]);
  }
  return polygons;
}

function puntoEnAnillo(p: LatLng, ring: Ring): boolean {
  let dentro = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const cruza =
      yi > p.lat !== yj > p.lat &&
      p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi;
    if (cruza) dentro = !dentro;
  }
  return dentro;
}

/** ¿El punto cae dentro de alguno de los polígonos de corte? */
export function puntoEnPoligonos(p: LatLng, polygons: MultiPolygonCoordinates): boolean {
  return polygons.some((polygon) => polygon.some((ring) => puntoEnAnillo(p, ring)));
}

/** Distancia mínima de un punto a los lados de un polígono. */
export function distanciaAPoligono(p: LatLng, polygon: Polygon): number {
  let min = Infinity;
  for (const ring of polygon) {
    if (ring.length === 1) {
      min = Math.min(min, distanceM(p, { lat: ring[0][1], lon: ring[0][0] }));
      continue;
    }
    for (let i = 0; i < ring.length; i++) {
      const [lonA, latA] = ring[i];
      const [lonB, latB] = ring[(i + 1) % ring.length];
      min = Math.min(
        min,
        distanceToSegmentM(p, { lat: latA, lon: lonA }, { lat: latB, lon: lonB }),
      );
    }
  }
  return min;
}

/**
 * Convierte los cortes activos en polígonos que ORS y Valhalla pueden evitar.
 *
 * - La carrera oficial se bufferiza con huecos en los pasos de peatones.
 * - Cada cortejo aporta el tramo real que ocupa (`geometria`), no un radio.
 */
export function poligonosDeCortes(cortes: CorteActivo[]): MultiPolygonCoordinates {
  const polygons: MultiPolygonCoordinates = [];

  for (const corte of cortes) {
    if (corte.geometria && corte.geometria.length >= 2) {
      polygons.push(
        ...(corte.fijo
          ? bufferLineConHuecos(corte.geometria, 16, PASOS_PEATONALES)
          : bufferLine(corte.geometria, 14)),
      );
      continue;
    }

    for (const edgeId of corte.edgeIds) {
      try {
        const edge = getEdge(edgeId);
        const a = getNode(edge.from);
        const b = getNode(edge.to);
        const ring = bufferSegment(a, b, 14);
        if (ring) polygons.push([ring]);
      } catch {
        // Arista desconocida: se ignora.
      }
    }
  }

  // Limita el tamaño del request a ORS sin perder los cortes principales.
  const MAX_POLYGONS = 320;
  if (polygons.length > MAX_POLYGONS) {
    const step = Math.ceil(polygons.length / MAX_POLYGONS);
    return polygons.filter((_, index) => index % step === 0);
  }
  return polygons;
}
