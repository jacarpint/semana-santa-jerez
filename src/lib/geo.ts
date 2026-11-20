import type { LatLng } from "./types";

const EARTH_RADIUS_M = 6_371_008.8;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Distancia haversine en metros. */
export function distanceM(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Interpolación lineal entre dos coordenadas (t entre 0 y 1). */
export function interpolate(a: LatLng, b: LatLng, t: number): LatLng {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    lat: a.lat + (b.lat - a.lat) * clamped,
    lon: a.lon + (b.lon - a.lon) * clamped,
  };
}

/** Rumbo inicial en grados (0 = norte, 90 = este). */
export function bearing(a: LatLng, b: LatLng): number {
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLon = toRad(b.lon - a.lon);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Longitud total de una polilínea en metros. */
export function pathLengthM(puntos: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < puntos.length; i++) total += distanceM(puntos[i - 1], puntos[i]);
  return total;
}

/** Rumbo medio de un tramo. */
export function bearingBetween(a: LatLng, b: LatLng): number {
  return bearing(a, b);
}

/**
 * Punto de la polilínea a una fracción de distancia acumulada (0..1).
 * Devuelve también el índice del segmento para poder orientar modelos 3D.
 */
export function pointAtDistance(
  puntos: LatLng[],
  fraction: number,
): { punto: LatLng; segmento: number; angulo: number } {
  if (puntos.length === 0) throw new Error("Polilínea vacía");
  if (puntos.length === 1) {
    return { punto: puntos[0], segmento: 0, angulo: 0 };
  }
  const lengths = puntos.slice(1).map((p, i) => distanceM(puntos[i], p));
  const total = lengths.reduce((a, b) => a + b, 0);
  const target = Math.max(0, Math.min(1, fraction)) * total;
  let acc = 0;
  for (let i = 0; i < lengths.length; i++) {
    if (acc + lengths[i] >= target) {
      const t = lengths[i] === 0 ? 0 : (target - acc) / lengths[i];
      return {
        punto: interpolate(puntos[i], puntos[i + 1], t),
        segmento: i,
        angulo: bearing(puntos[i], puntos[i + 1]),
      };
    }
    acc += lengths[i];
  }
  const last = puntos.length - 1;
  return {
    punto: puntos[last],
    segmento: last - 1,
    angulo: bearing(puntos[last - 1], puntos[last]),
  };
}

/** Caja envolvente [oeste, sur, este, norte] para encuadrar mapas. */
export function bbox(puntos: LatLng[]): [number, number, number, number] {
  const lons = puntos.map((p) => p.lon);
  const lats = puntos.map((p) => p.lat);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

/** Punto de la lista más cercano a `p`. */
export function nearestPoint<T extends LatLng>(puntos: T[], p: LatLng): T {
  let best = puntos[0];
  let bestD = Infinity;
  for (const candidate of puntos) {
    const d = distanceM(candidate, p);
    if (d < bestD) {
      bestD = d;
      best = candidate;
    }
  }
  return best;
}

/** Centro de un conjunto de puntos. */
export function centroid(puntos: LatLng[]): LatLng {
  const lat = puntos.reduce((a, p) => a + p.lat, 0) / puntos.length;
  const lon = puntos.reduce((a, p) => a + p.lon, 0) / puntos.length;
  return { lat, lon };
}

/** Formatea coordenadas para depuración / enlaces. */
export function latLngLabel(p: LatLng): string {
  return `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`;
}

/** Enlace a Google Maps. */
export function googleMapsLink(p: LatLng): string {
  return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
}
