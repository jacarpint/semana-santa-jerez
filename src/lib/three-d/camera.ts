/**
 * Cálculo puro de encuadres de cámara para la escena 3D.
 *
 * La cámara "Vuelo" va detrás y por encima de la cabeza del cortejo, mirando
 * hacia delante. Se mantiene aquí, sin depender del visor, para poder probar
 * los offsets.
 */

import { bearing, distanceM, interpolate } from "../geo";

export interface PoseCortejo {
  lat: number;
  lon: number;
  /** Rumbo en grados desde el norte, sentido horario. */
  angle: number;
}

export interface PoseCamara {
  lat: number;
  lon: number;
  /** Rumbo de la cámara en grados (mira hacia delante). */
  heading: number;
  /** Inclinación en grados (negativa = mira al suelo). */
  pitch: number;
  /** Altura sobre el suelo en metros. */
  alturaM: number;
}

export interface RutaPunto {
  lat: number;
  lon: number;
}

const M_PER_DEG_LAT = 110_540;

export interface OpcionesVuelo {
  distanciaM?: number;
  alturaM?: number;
  pitchGrados?: number;
}

export function posicionVuelo(
  head: PoseCortejo,
  { distanciaM = 58, alturaM = 30, pitchGrados = -27 }: OpcionesVuelo = {},
): PoseCamara {
  const rad = (head.angle * Math.PI) / 180;
  const lat = head.lat - (Math.cos(rad) * distanciaM) / M_PER_DEG_LAT;
  const lon =
    head.lon -
    (Math.sin(rad) * distanciaM) /
      (M_PER_DEG_LAT * Math.cos((head.lat * Math.PI) / 180));

  return {
    lat,
    lon,
    heading: head.angle,
    pitch: pitchGrados,
    alturaM,
  };
}

/**
 * Cámara de espectador: se coloca en la calle, algo por detrás y a un lado del
 * cortejo, a la altura de los ojos, y lo mira pasar. Es la vista de quien está
 * en la acera y aguanta bien los giros del itinerario, porque la cámara va
 * pegada al cortejo y no a un punto lejano del trazado.
 */
export function posicionEspectador(
  head: PoseCortejo,
  {
    atrasM = 14,
    lateralM = 3.4,
    alturaM = 2.5,
    pitchGrados = -3,
  }: { atrasM?: number; lateralM?: number; alturaM?: number; pitchGrados?: number } = {},
): PoseCamara {
  const rad = (head.angle * Math.PI) / 180;
  // Avance = (sin θ, cos θ); derecha = (cos θ, −sin θ), en (este, norte).
  const east = -Math.sin(rad) * atrasM + Math.cos(rad) * lateralM;
  const north = -Math.cos(rad) * atrasM - Math.sin(rad) * lateralM;
  const lat = head.lat + north / M_PER_DEG_LAT;
  const lon = head.lon + east / (M_PER_DEG_LAT * Math.cos((head.lat * Math.PI) / 180));
  return {
    lat,
    lon,
    heading: bearing({ lat, lon }, head),
    pitch: pitchGrados,
    alturaM,
  };
}

/**
 * Punto de la ruta a `distanciaM` de la cabeza del cortejo, mirando hacia
 * atrás. Se conserva como utilidad pura (y probada), pero la cámara «Guiado»
 * usa `posicionEspectador`: un punto lejano del trazado podía caer al otro
 * lado de una manzana cuando el itinerario gira.
 */
export function puntoGuiaRuta(
  ruta: readonly RutaPunto[],
  head: PoseCortejo,
  {
    distanciaM = 55,
    alturaM = 20,
    pitchGrados = -20,
  }: { distanciaM?: number; alturaM?: number; pitchGrados?: number } = {},
): PoseCamara | null {
  if (ruta.length < 2) return null;
  if (!Number.isFinite(head.lat) || !Number.isFinite(head.lon)) return null;

  const mPorLat = 110_540;
  const mPorLon = 111_320 * Math.cos((head.lat * Math.PI) / 180);
  const local = (p: RutaPunto) => ({
    x: (p.lon - head.lon) * mPorLon,
    y: (p.lat - head.lat) * mPorLat,
  });

  // Segmento más cercano a la cabeza del cortejo.
  let mejor = { indice: 0, t: 0, distancia: Number.POSITIVE_INFINITY };
  for (let i = 0; i < ruta.length - 1; i++) {
    const a = local(ruta[i]);
    const b = local(ruta[i + 1]);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const largo2 = dx * dx + dy * dy;
    const t =
      largo2 === 0
        ? 0
        : Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / largo2));
    const px = a.x + t * dx;
    const py = a.y + t * dy;
    const distancia = Math.hypot(px, py);
    if (distancia < mejor.distancia) {
      mejor = { indice: i, t, distancia };
    }
  }

  // Avanza `distanciaM` por el trazado desde ese punto.
  let indice = mejor.indice;
  let t = mejor.t;
  let restante = Math.max(0, distanciaM);
  let punto = interpolate(ruta[indice], ruta[indice + 1], t);

  while (restante > 0 && indice < ruta.length - 1) {
    const largo = distanceM(ruta[indice], ruta[indice + 1]);
    const hastaFinal = Math.max(0, (1 - t) * largo);
    if (restante <= hastaFinal && largo > 0) {
      t += restante / largo;
      punto = interpolate(ruta[indice], ruta[indice + 1], Math.min(1, t));
      restante = 0;
      break;
    }
    restante -= hastaFinal;
    indice++;
    t = 0;
    punto = ruta[indice];
  }

  // La cámara mira hacia atrás POR LA CALLE, no directamente a la cabeza del
  // cortejo: si el itinerario gira entre ambos, la línea recta cruza la
  // manzana y solo se ve una fachada a un metro del objetivo.
  const tramo = Math.min(indice, ruta.length - 2);
  const heading = (bearing(ruta[tramo], ruta[tramo + 1]) + 180) % 360;

  return {
    lat: punto.lat,
    lon: punto.lon,
    heading,
    pitch: pitchGrados,
    alturaM,
  };
}
