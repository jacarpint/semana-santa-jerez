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

/**
 * Distancia aproximada de un punto a un segmento, en metros. Usa una
 * proyección equirectangular local: suficiente para calles de una ciudad.
 */
export function distanceToSegmentM(p: LatLng, a: LatLng, b: LatLng): number {
  const latRef = toRad((a.lat + b.lat) / 2);
  const x = (q: LatLng) => toRad(q.lon - a.lon) * Math.cos(latRef) * EARTH_RADIUS_M;
  const y = (q: LatLng) => toRad(q.lat - a.lat) * EARTH_RADIUS_M;
  const bx = x(b);
  const by = y(b);
  const px = x(p);
  const py = y(p);
  const len2 = bx * bx + by * by;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / len2));
  return Math.hypot(px - t * bx, py - t * by);
}

/** Distancia aproximada de un punto a una polilínea, en metros. */
export function distanceToPolylineM(p: LatLng, puntos: LatLng[]): number {
  if (puntos.length === 0) return Infinity;
  if (puntos.length === 1) return distanceM(p, puntos[0]);
  let best = Infinity;
  for (let i = 1; i < puntos.length; i++) {
    best = Math.min(best, distanceToSegmentM(p, puntos[i - 1], puntos[i]));
  }
  return best;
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

/**
 * Redondea las esquinas de una polilínea sin mover sus extremos.
 *
 * Se usa solo para DIBUJAR: los hitos, los minutos del simulador y las
 * distancias de las rutas siguen calculándose sobre la polilínea original.
 * Cada vértice con un giro apreciable se sustituye por una curva de Bézier
 * cuadrática que recorta la esquina como máximo `radioM` metros, de modo que
 * el trazado no se sale de la calle pero deja de tener picos.
 */
export interface OpcionesSuavizado {
  /** Recorte máximo de la esquina, en metros (por defecto 20). */
  radioM?: number;
  /** Muestras por esquina; más muestras = curva más fluida (por defecto 5). */
  muestras?: number;
  /** Giros por debajo de este ángulo se dejan rectos (por defecto 10°). */
  anguloMinimoGrados?: number;
}

export function suavizarPolilinea(
  puntos: LatLng[],
  opciones: OpcionesSuavizado = {},
): LatLng[] {
  const { radioM = 20, muestras = 5, anguloMinimoGrados = 10 } = opciones;
  if (puntos.length < 3 || radioM <= 0) return puntos.slice();

  const mPorGradoLat = (EARTH_RADIUS_M * Math.PI) / 180;
  const latRef = toRad(puntos.reduce((suma, p) => suma + p.lat, 0) / puntos.length);
  const mPorGradoLon = mPorGradoLat * Math.cos(latRef);
  const origen = puntos[0];
  const aXY = (p: LatLng): [number, number] => [
    (p.lon - origen.lon) * mPorGradoLon,
    (p.lat - origen.lat) * mPorGradoLat,
  ];
  const aLatLng = (x: number, y: number): LatLng => ({
    lon: origen.lon + x / mPorGradoLon,
    lat: origen.lat + y / mPorGradoLat,
  });

  const xy = puntos.map(aXY);
  const suavizados: [number, number][] = [xy[0]];
  for (let i = 1; i < xy.length - 1; i++) {
    const [ax, ay] = xy[i - 1];
    const [bx, by] = xy[i];
    const [cx, cy] = xy[i + 1];
    const entra = Math.hypot(bx - ax, by - ay);
    const sale = Math.hypot(cx - bx, cy - by);
    if (entra < 1e-6 || sale < 1e-6) {
      suavizados.push([bx, by]);
      continue;
    }
    const u1x = (bx - ax) / entra;
    const u1y = (by - ay) / entra;
    const u2x = (cx - bx) / sale;
    const u2y = (cy - by) / sale;
    const cos = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y));
    const giro = toDeg(Math.acos(cos));
    // Tramos casi rectos: no hay esquina que redondear. En un giro casi
    // completo (marcha atrás) mantener el vértice evita lazos raros.
    if (giro < anguloMinimoGrados || giro > 170) {
      suavizados.push([bx, by]);
      continue;
    }
    const t = Math.min(radioM, entra * 0.45, sale * 0.45);
    const p1x = bx - u1x * t;
    const p1y = by - u1y * t;
    const p2x = bx + u2x * t;
    const p2y = by + u2y * t;
    const n = Math.max(1, Math.round(muestras));
    for (let k = 0; k <= n; k++) {
      const s = k / n;
      const inv = 1 - s;
      suavizados.push([
        inv * inv * p1x + 2 * inv * s * bx + s * s * p2x,
        inv * inv * p1y + 2 * inv * s * by + s * s * p2y,
      ]);
    }
  }
  suavizados.push(xy[xy.length - 1]);
  return suavizados.map(([x, y]) => aLatLng(x, y));
}

/**
 * Reutiliza la geometría de un tramo ya dibujado cuando otra parte del mismo
 * recorrido vuelve por el mismo sitio en sentido contrario. Es un "snap" al
 * propio itinerario, no al callejero: un parque o un paso no convencional no
 * tiene un tramo anterior parecido y se conserva tal cual.
 */
export function consolidarIdaVuelta(
  puntos: LatLng[],
  toleranciaM = 18,
  separacionMinima = 10,
): LatLng[] {
  if (puntos.length < separacionMinima * 2) return puntos.slice();
  const salida = puntos.map((punto) => ({ lat: punto.lat, lon: punto.lon }));
  for (let i = separacionMinima; i < salida.length; i++) {
    for (let j = 0; j <= i - separacionMinima; j++) {
      if (distanceM(salida[i], salida[j]) > toleranciaM) continue;
      // Solo se considera vuelta si el rumbo es aproximadamente opuesto.
      const anterior = salida[Math.max(0, j - 1)];
      const siguiente = salida[Math.min(salida.length - 1, i + 1)];
      const rumboIda = bearing(anterior, salida[j]);
      const rumboVuelta = bearing(salida[i], siguiente);
      const diferencia = Math.abs(((rumboVuelta - rumboIda + 540) % 360) - 180);
      // 180° = vuelta exacta por el mismo sitio; 0° = mismo sentido (no dedup).
      if (diferencia < 120) continue;
      salida[i] = { lat: salida[j].lat, lon: salida[j].lon };
      break;
    }
  }
  return salida;
}

/**
 * Inserta vértices intermedios en los saltos cortos del trazado (por ejemplo,
 * la unión entre carrera oficial y vuelta) para que la línea sea continua.
 * Los saltos largos se dejan como están: cruzarían manzanas enteras.
 */
export function unirSaltosCortos(puntos: LatLng[], maxSaltoM = 150): LatLng[] {
  if (puntos.length < 2) return puntos.slice();
  const salida: LatLng[] = [puntos[0]];
  for (let i = 1; i < puntos.length; i++) {
    const anterior = salida[salida.length - 1];
    const distancia = distanceM(anterior, puntos[i]);
    if (distancia > maxSaltoM) {
      salida.push(puntos[i]);
      continue;
    }
    const pasos = Math.max(1, Math.round(distancia / 12));
    for (let k = 1; k < pasos; k++) {
      salida.push(interpolate(anterior, puntos[i], k / pasos));
    }
    salida.push(puntos[i]);
  }
  return salida;
}

/** Formatea coordenadas para depuración / enlaces. */
export function latLngLabel(p: LatLng): string {
  return `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`;
}

/** Enlace a Google Maps. */
export function googleMapsLink(p: LatLng): string {
  return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
}
