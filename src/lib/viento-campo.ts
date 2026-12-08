/**
 * Campo de viento interpolado a partir de la rejilla de Open-Meteo.
 *
 * La rejilla llega como puntos sueltos (9×9, ~2 km). Interpolar con distancias
 * inversas en cada partícula y en cada fotograma sería caro, así que el campo
 * se muestrea una vez sobre una malla regular y luego se lee con interpolación
 * bilineal, que es lo que da el aspecto continuo de las capas de viento.
 */

import type { VientoPunto } from "./weather-layers";

export interface VientoMuestreado {
  /** Dirección desde la que sopla, en grados. */
  dir: number;
  viento: number;
  rachas: number;
}

export interface CajaViento {
  oeste: number;
  este: number;
  sur: number;
  norte: number;
}

export interface CampoViento extends CajaViento {
  columnas: number;
  filas: number;
  /** Componente hacia el este, en km/h. */
  u: Float32Array;
  /** Componente hacia el norte, en km/h. */
  v: Float32Array;
  /** Módulo de la velocidad, en km/h. */
  velocidad: Float32Array;
}

const aRadianes = (grados: number) => (grados * Math.PI) / 180;

/** Viento interpolado (IDW) en un punto a partir de la rejilla de Open-Meteo. */
export function vientoEn(
  puntos: readonly VientoPunto[],
  lat: number,
  lon: number,
): VientoMuestreado | null {
  if (puntos.length === 0) return null;
  const cos = Math.cos(aRadianes(lat));
  let pesoTotal = 0;
  let viento = 0;
  let rachas = 0;
  let ejeX = 0;
  let ejeY = 0;

  for (const punto of puntos) {
    const dLat = punto.lat - lat;
    const dLon = (punto.lon - lon) * cos;
    const d2 = dLat * dLat + dLon * dLon;
    if (d2 < 1e-10) {
      return { dir: punto.dir, viento: punto.viento, rachas: punto.rachas };
    }
    const peso = 1 / (d2 + 1e-9);
    pesoTotal += peso;
    viento += punto.viento * peso;
    rachas += punto.rachas * peso;
    // Las direcciones se promedian como vectores para no saltar en la vuelta.
    ejeX += Math.sin(aRadianes(punto.dir)) * peso;
    ejeY += Math.cos(aRadianes(punto.dir)) * peso;
  }

  const dir = ((Math.atan2(ejeX, ejeY) * 180) / Math.PI + 360) % 360;
  return { dir, viento: viento / pesoTotal, rachas: rachas / pesoTotal };
}

/** Muestrea la rejilla de puntos en una malla regular lista para bilineal. */
export function crearCampoViento(
  puntos: readonly VientoPunto[],
  caja: CajaViento,
  columnas = 48,
  filas = 48,
): CampoViento | null {
  if (puntos.length === 0) return null;
  const cajas = columnas * filas;
  const u = new Float32Array(cajas);
  const v = new Float32Array(cajas);
  const velocidad = new Float32Array(cajas);

  for (let fila = 0; fila < filas; fila += 1) {
    const lat = caja.norte - (caja.norte - caja.sur) * (fila / (filas - 1));
    for (let columna = 0; columna < columnas; columna += 1) {
      const lon = caja.oeste + (caja.este - caja.oeste) * (columna / (columnas - 1));
      const muestra = vientoEn(puntos, lat, lon);
      if (!muestra) return null;
      // `dir` es desde donde sopla: la partícula viaja hacia `dir + 180`.
      const hacia = aRadianes(muestra.dir + 180);
      const indice = fila * columnas + columna;
      u[indice] = Math.sin(hacia) * muestra.viento;
      v[indice] = Math.cos(hacia) * muestra.viento;
      velocidad[indice] = muestra.viento;
    }
  }

  return { ...caja, columnas, filas, u, v, velocidad };
}

export interface MuestraCampo {
  u: number;
  v: number;
  velocidad: number;
}

function interpola(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Lee el campo con interpolación bilineal; fuera de la caja usa el borde. */
export function muestrearViento(
  campo: CampoViento,
  lat: number,
  lon: number,
): MuestraCampo {
  const ancho = Math.max(1e-6, campo.este - campo.oeste);
  const alto = Math.max(1e-6, campo.norte - campo.sur);
  const x = Math.min(1, Math.max(0, (lon - campo.oeste) / ancho)) * (campo.columnas - 1);
  const y = Math.min(1, Math.max(0, (campo.norte - lat) / alto)) * (campo.filas - 1);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(campo.columnas - 1, x0 + 1);
  const y1 = Math.min(campo.filas - 1, y0 + 1);
  const tx = x - x0;
  const ty = y - y0;

  const indice = (fila: number, columna: number) => fila * campo.columnas + columna;
  const i00 = indice(y0, x0);
  const i10 = indice(y0, x1);
  const i01 = indice(y1, x0);
  const i11 = indice(y1, x1);

  const u = interpola(
    interpola(campo.u[i00]!, campo.u[i10]!, tx),
    interpola(campo.u[i01]!, campo.u[i11]!, tx),
    ty,
  );
  const v = interpola(
    interpola(campo.v[i00]!, campo.v[i10]!, tx),
    interpola(campo.v[i01]!, campo.v[i11]!, tx),
    ty,
  );
  const velocidad = interpola(
    interpola(campo.velocidad[i00]!, campo.velocidad[i10]!, tx),
    interpola(campo.velocidad[i01]!, campo.velocidad[i11]!, tx),
    ty,
  );

  return { u, v, velocidad };
}
