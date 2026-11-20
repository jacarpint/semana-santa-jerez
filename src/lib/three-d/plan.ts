/**
 * Plan de escena 3D: piezas procedurales (nazarenos, pasos y edificios) a
 * partir de los datos de la cofradía y del simulador.
 *
 * Este módulo es PURO: no importa Cesium ni toca el DOM. Devuelve descripciones
 * de piezas (`Part`) que `src/components/three-d/scene-primitives.ts` convierte
 * en `Primitive` + `GeometryInstance` de Cesium.
 *
 * Todo es determinista: la variación de alturas, colores y ritmos se genera con
 * `seededRandom` (nunca `Math.random()`), de modo que el mismo nazareno siempre
 * mide lo mismo y el render es estable entre refrescos.
 */

import type { Cofradia, EstadoCofradia, LatLng, Paso } from "@/lib/types";
import { bearing, distanceM, interpolate } from "@/lib/geo";
import { seededRandom } from "@/lib/demo-clock";
import { getEstadoEnVivo, getNazarenoPositions, getPosicionesPasos } from "@/lib/simulator";
import { duracionCortejoMin } from "@/lib/horario";

/* -------------------------------------------------------------------------- */
/* Constantes geográficas                                                     */
/* -------------------------------------------------------------------------- */

/** Centro de Jerez de la Frontera (Plaza del Arenal / Catedral). */
export const JEREZ_CENTRO = { lat: 36.6845, lon: -6.1385 } as const;

/**
 * Altura aproximada del casco urbano de Jerez sobre el elipsoide WGS84.
 * Las Photorealistic 3D Tiles están georreferenciadas a altura elipsoidal
 * real (~44 m en el centro), así que los modelos deben subir esa cota para
 * quedar sobre el suelo. Si el tileset permite consultar la altura real con
 * `Cesium3DTileset.getHeight`, la escena usa ese valor en su lugar.
 */
export const JEREZ_GROUND_Z = 44;

/** En el modo estilizado el globo es un elipsoide liso: los modelos van a cota 0. */
export const STYLIZED_GROUND_Z = 0;

/* -------------------------------------------------------------------------- */
/* Tipos de pieza                                                             */
/* -------------------------------------------------------------------------- */

export type PartShape = "box" | "cylinder" | "cone" | "sphere";

export interface Part {
  /** Primitiva de Cesium con la que se aproxima la pieza. */
  shape: PartShape;
  /** Coordenada del origen local de la figura (no del centro de la pieza). */
  lat: number;
  lon: number;
  /** Rumbo de la figura en grados desde el norte, sentido horario. */
  angle: number;
  /** Desplazamiento local [este, norte, arriba] en metros respecto al origen. */
  offset: [number, number, number];
  /** Dimensiones locales: [ancho/radio X, fondo/radio Y, alto] en metros. */
  scale: [number, number, number];
  /** Color CSS (#rrggbb). */
  color: string;
  /** Opacidad (por defecto 1). */
  opacity?: number;
}

export interface StaticPlan {
  /** Trazado del recorrido (para dibujar la polilínea). */
  route: LatLng[];
  /** Edificios y ventanas esquemáticos del modo estilizado. */
  parts: Part[];
  /** Centro del recorrido. */
  center: LatLng;
  /** Radio aproximado del recorrido en metros (para encuadres aéreos). */
  radiusM: number;
}

export interface DynamicPlan {
  /** Piezas de los nazarenos (se pueden ocultar por separado de los pasos). */
  nazarenoParts: Part[];
  /** Piezas de los pasos e imágenes. */
  pasoParts: Part[];
  /** Nazarenos realmente representados (puede ser menor que `cofradia.nazarenos`). */
  nazarenos: number;
  pasos: number;
  /** Cabeza del cortejo (primer paso o primer nazareno), para la cámara. */
  head: { lat: number; lon: number; angle: number } | null;
  estado: EstadoCofradia;
  progreso: number;
  minuto: number;
}

/* -------------------------------------------------------------------------- */
/* Utilidades de color                                                        */
/* -------------------------------------------------------------------------- */

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (full.length !== 6) return [255, 255, 255];
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return [255, 255, 255];
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function toHex(rgb: [number, number, number]): string {
  return `#${rgb
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Aclara (amount > 0) u oscurece (amount < 0) un color, de forma estable. */
export function shadeColor(hex: string, amount: number): string {
  const rgb = parseHex(hex);
  const target: [number, number, number] = amount >= 0 ? [255, 255, 255] : [0, 0, 0];
  const t = Math.min(1, Math.abs(amount));
  return toHex([
    rgb[0] + (target[0] - rgb[0]) * t,
    rgb[1] + (target[1] - rgb[1]) * t,
    rgb[2] + (target[2] - rgb[2]) * t,
  ]);
}

/* -------------------------------------------------------------------------- */
/* Geometría local                                                            */
/* -------------------------------------------------------------------------- */

const M_PER_DEG_LAT = 110_540;

/** Desplaza una coordenada `lateral` m a la derecha y `along` m hacia delante. */
export function offsetLatLng(punto: LatLng, angleDeg: number, lateral: number, along = 0): LatLng {
  const rad = (angleDeg * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const east = lateral * cos + along * sin;
  const north = -lateral * sin + along * cos;
  const lat = punto.lat + north / M_PER_DEG_LAT;
  const lon = punto.lon + east / (M_PER_DEG_LAT * Math.cos((punto.lat * Math.PI) / 180));
  return { lat, lon };
}

function distanceToRoute(puntos: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < puntos.length; i++) total += distanceM(puntos[i - 1], puntos[i]);
  return total;
}

/* -------------------------------------------------------------------------- */
/* Plan estático: recorrido, edificios y ventanas                             */
/* -------------------------------------------------------------------------- */

const BUILDING_COLORS = ["#241a2e", "#1e1526", "#2a2030", "#1a1420", "#312538", "#221a2b"];
const WINDOW_COLORS = ["#ffd88a", "#f0c060", "#ffe9b0", "#e8b455"];

/**
 * Edificios esquemáticos a ambos lados del recorrido. Solo se muestran cuando
 * no hay 3D Tiles reales (en modo estilizado dan volumen al centro histórico).
 */
export function buildStaticPlan(cofradia: Cofradia): StaticPlan {
  const route: LatLng[] = cofradia.recorrido.hitos.map((h) => ({ lat: h.lat, lon: h.lon }));
  const total = Math.max(1, distanceToRoute(route));
  // Una parcela cada ~16 m como mínimo y ~110 por acera en recorridos largos.
  const stepM = Math.max(15, total / 105);
  const rng = seededRandom(`edificios:${cofradia.id}`);
  const parts: Part[] = [];

  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1];
    const b = route[i];
    const segLen = distanceM(a, b);
    if (segLen < 4) continue;
    const angle = bearing(a, b);
    for (let d = stepM * 0.5; d < segLen; d += stepM) {
      const base = interpolate(a, b, d / segLen);
      for (const side of [-1, 1] as const) {
        // Deja algunos huecos: plazas, patios y bocacalles.
        if (rng() < 0.2) continue;
        const lateral = side * (8.5 + rng() * 8);
        const along = (rng() - 0.5) * stepM * 0.6;
        const suelo = offsetLatLng(base, angle, lateral, along);
        const height = 6 + rng() * 11;
        const width = 5 + rng() * 5;
        const depth = 6 + rng() * 8;
        parts.push({
          shape: "box",
          lat: suelo.lat,
          lon: suelo.lon,
          angle,
          offset: [0, 0, height / 2],
          scale: [width, depth, height],
          color: BUILDING_COLORS[Math.floor(rng() * BUILDING_COLORS.length)] ?? BUILDING_COLORS[0],
        });

        // Ventanas iluminadas en la fachada que da al recorrido.
        const nWindows = rng() < 0.55 ? 2 : 1;
        for (let w = 0; w < nWindows; w++) {
          parts.push({
            shape: "box",
            lat: suelo.lat,
            lon: suelo.lon,
            angle,
            offset: [
              -side * (width / 2 + 0.06),
              (rng() - 0.5) * depth * 0.55,
              2 + rng() * Math.max(1.5, height - 3.2),
            ],
            scale: [0.08, 0.85, 0.62],
            color: WINDOW_COLORS[Math.floor(rng() * WINDOW_COLORS.length)] ?? WINDOW_COLORS[0],
          });
        }
      }
    }
  }

  const center = {
    lat: route.reduce((acc, p) => acc + p.lat, 0) / Math.max(1, route.length),
    lon: route.reduce((acc, p) => acc + p.lon, 0) / Math.max(1, route.length),
  };
  let radiusM = 250;
  for (const p of route) radiusM = Math.max(radiusM, distanceM(center, p));

  return { route, parts, center, radiusM: radiusM * 1.1 };
}

/* -------------------------------------------------------------------------- */
/* Nazarenos                                                                  */
/* -------------------------------------------------------------------------- */

function nazarenoPartsFor(
  cofradia: Cofradia,
  posicion: { lat: number; lon: number; angulo: number },
  index: number,
): Part[] {
  const rng = seededRandom(`${cofradia.id}:nazareno:${index}`);
  const altura = 1.6 + rng() * 0.28;
  // Dos filas: los cortejos jerezanos suelen formar parejas.
  const fila = index % 2 === 0 ? -1 : 1;
  const lateral = fila * 0.45;
  const angle = posicion.angulo + (rng() - 0.5) * 4;
  const tunica = shadeColor(cofradia.colores.tunica, (rng() - 0.5) * 0.24);
  const base = { lat: posicion.lat, lon: posicion.lon, angle };

  const cirioX = lateral + fila * 0.1;
  const cirioY = 0.34;
  const cirioZ = altura * 0.47;
  const cirioAlto = altura * 0.46;
  const llamaZ = cirioZ + cirioAlto / 2 + 0.05;

  return [
    // Túnica (cilindro algo acampanado)
    {
      shape: "cylinder",
      ...base,
      offset: [lateral, 0, altura * 0.4],
      scale: [0.31, 0.31, altura * 0.8],
      color: tunica,
    },
    // Capirote (cono)
    {
      shape: "cone",
      ...base,
      offset: [lateral, -0.02, altura * 0.79 + 0.3],
      scale: [0.235, 0.235, 0.6],
      color: cofradia.colores.capirote,
    },
    // Cabeza (asoma por delante del capirote)
    {
      shape: "sphere",
      ...base,
      offset: [lateral, 0.05, altura * 0.87],
      scale: [0.115, 0.115, 0.14],
      color: "#e9d6bd",
    },
    // Cirio
    {
      shape: "cylinder",
      ...base,
      offset: [cirioX, cirioY, cirioZ],
      scale: [0.026, 0.026, cirioAlto],
      color: "#efe3c8",
    },
    // Llama del cirio (brilla con el bloom de la escena)
    {
      shape: "sphere",
      ...base,
      offset: [cirioX, cirioY, llamaZ],
      scale: [0.05, 0.05, 0.085],
      color: "#ffd489",
      opacity: 0.92,
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* Pasos e imágenes                                                           */
/* -------------------------------------------------------------------------- */

function pasoCirios(
  parts: Part[],
  base: { lat: number; lon: number; angle: number },
  width: number,
  length: number,
  cantidad: number,
  platformZ: number,
): void {
  for (let i = 0; i < cantidad; i++) {
    const angulo = (i / cantidad) * Math.PI * 2;
    const x = Math.cos(angulo) * (width / 2 - 0.2);
    const y = Math.sin(angulo) * (length / 2 - 0.2);
    parts.push({
      shape: "cylinder",
      ...base,
      offset: [x, y, platformZ + 0.4],
      scale: [0.034, 0.034, 0.8],
      color: "#efe3c8",
    });
    parts.push({
      shape: "sphere",
      ...base,
      offset: [x, y, platformZ + 0.85],
      scale: [0.05, 0.05, 0.085],
      color: "#ffd98f",
      opacity: 0.94,
    });
  }
}

function pasoPartsFor(
  cofradia: Cofradia,
  paso: Paso,
  posicion: { lat: number; lon: number; angulo: number },
): Part[] {
  const parts: Part[] = [];
  const base = { lat: posicion.lat, lon: posicion.lon, angle: posicion.angulo };
  const esPalio = paso.tipo === "palio" || paso.tipo === "virgen";
  const width = esPalio ? 2.55 : 2.3;
  const length = esPalio ? 4.4 : 3.7;
  const platformZ = 1.18;
  const acento = cofradia.colores.acento;
  const tela = shadeColor(acento, -0.25);
  const madera = "#5a3d26";
  const maderaOscura = "#2c1f15";

  const add = (
    shape: Part["shape"],
    offset: [number, number, number],
    scale: [number, number, number],
    color: string,
    opacity?: number,
  ) => {
    parts.push({ shape, ...base, offset, scale, color, opacity });
  };

  // Faldón bordado (paño que cuelga hasta el suelo).
  add("box", [0, 0, 0.5], [width + 0.12, length + 0.12, 1.0], tela);
  // Plataforma de madera.
  add("box", [0, 0, platformZ], [width, length, 0.16], madera);
  // Varales de carga.
  for (const x of [-width / 2 + 0.2, -0.45, 0.45, width / 2 - 0.2]) {
    add("box", [x, 0, 1.02], [0.09, length + 0.9, 0.09], maderaOscura);
  }
  // Candelería del paso.
  pasoCirios(parts, base, width, length, esPalio ? 10 : 8, platformZ + 0.08);

  if (esPalio) {
    // ---- Virgen bajo palio ----
    add("cylinder", [0, 0, platformZ + 0.55], [0.29, 0.29, 1.05], shadeColor(tela, -0.1));
    add("sphere", [0, 0.02, platformZ + 1.14], [0.135, 0.135, 0.16], "#e9d6bd");
    add("cone", [0, 0.02, platformZ + 1.3], [0.1, 0.1, 0.22], "#e6c25a");
    // Palio: techo, paños y varales verticales.
    add("box", [0, 0, platformZ + 2.02], [width + 0.45, length + 0.45, 0.09], acento);
    add("box", [0, length / 2 + 0.22, platformZ + 1.8], [width + 0.45, 0.05, 0.44], tela);
    add("box", [0, -length / 2 - 0.22, platformZ + 1.8], [width + 0.45, 0.05, 0.44], tela);
    add("box", [width / 2 + 0.22, 0, platformZ + 1.8], [0.05, length + 0.45, 0.44], tela);
    add("box", [-width / 2 - 0.22, 0, platformZ + 1.8], [0.05, length + 0.45, 0.44], tela);
    for (const x of [-width / 2 - 0.12, width / 2 + 0.12]) {
      for (const y of [-length / 2 - 0.12, length / 2 + 0.12]) {
        add("box", [x, y, platformZ + 1.05], [0.07, 0.07, 1.95], "#d9b45a");
      }
    }
  } else {
    // ---- Cristo / misterio con la cruz ----
    add("box", [0, 0.06, platformZ + 0.95], [0.11, 0.11, 1.9], maderaOscura);
    add("box", [0, 0.06, platformZ + 1.35], [0.92, 0.11, 0.11], maderaOscura);
    add("cylinder", [0, 0.28, platformZ + 0.5], [0.21, 0.21, 0.95], "#d9c6a5");
    add("sphere", [0, 0.3, platformZ + 1.06], [0.12, 0.12, 0.15], "#e9d6bd");
    // Túnica morada/cofrade sobre la imagen.
    add("cylinder", [0, 0.28, platformZ + 0.32], [0.26, 0.26, 0.5], shadeColor(cofradia.colores.capirote, -0.1));
  }

  return parts;
}

/* -------------------------------------------------------------------------- */
/* Plan dinámico: nazarenos y pasos en su posición del recorrido              */
/* -------------------------------------------------------------------------- */

export function buildDynamicPlan(
  cofradia: Cofradia,
  when: Date,
  maxNazarenos: number,
): DynamicPlan {
  const vivo = getEstadoEnVivo(cofradia, when);
  const enCalle = vivo.estado !== "antes" && vivo.estado !== "recogida";
  if (!enCalle) {
    return {
      nazarenoParts: [],
      pasoParts: [],
      nazarenos: 0,
      pasos: 0,
      head: null,
      estado: vivo.estado,
      progreso: vivo.progreso,
      minuto: vivo.minuto,
    };
  }

  const nazarenoParts: Part[] = [];
  const posiciones = getNazarenoPositions(cofradia, when, maxNazarenos);
  const totalNazarenos = Math.max(1, posiciones.length - 1);
  const duracionCortejo = duracionCortejoMin(cofradia);
  let nazarenosVisibles = 0;
  for (const posicion of posiciones) {
    // Cada nazareno va `offset` minutos por detrás de la cabeza; si todavía no
    // ha salido del templo (minuto negativo) no se dibuja.
    const offset = (posicion.indice / totalNazarenos) * duracionCortejo;
    if (vivo.minuto - offset < 0) continue;
    nazarenoParts.push(...nazarenoPartsFor(cofradia, posicion, posicion.indice));
    nazarenosVisibles++;
  }

  const pasoParts: Part[] = [];
  const posicionesPasos = getPosicionesPasos(cofradia, when);
  const totalPasos = Math.max(1, cofradia.pasos.length);
  let pasosVisibles = 0;
  let cabezaPaso: { lat: number; lon: number; angulo: number } | null = null;
  posicionesPasos.forEach((posicion, i) => {
    const offset = (i / totalPasos) * duracionCortejo * 0.75;
    if (vivo.minuto - offset < 0) return;
    const paso = cofradia.pasos[i];
    if (!paso) return;
    pasoParts.push(...pasoPartsFor(cofradia, paso, posicion));
    pasosVisibles++;
    if (!cabezaPaso) cabezaPaso = posicion;
  });

  const cabeza = cabezaPaso ?? (nazarenosVisibles > 0 ? posiciones[0] : null);
  return {
    nazarenoParts,
    pasoParts,
    nazarenos: nazarenosVisibles,
    pasos: pasosVisibles,
    head: cabeza ? { lat: cabeza.lat, lon: cabeza.lon, angle: cabeza.angulo } : null,
    estado: vivo.estado,
    progreso: vivo.progreso,
    minuto: vivo.minuto,
  };
}

/**
 * Número máximo de nazarenos representados en escena. Es un tope de
 * rendimiento: 700 nazarenos reales se convertirían en miles de instancias.
 */
export function maxNazarenosPara(viewportWidth: number): number {
  if (viewportWidth < 640) return 170;
  if (viewportWidth < 1280) return 240;
  return 320;
}
