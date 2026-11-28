import type { Paso } from "@/lib/types";

/**
 * Catálogo de modelos glTF de pasos.
 *
 * Mientras no haya modelos escaneados con permiso de las hermandades, cada tipo
 * de paso usa un modelo esquemático de demostración generado por el proyecto
 * (`scripts/3d/generar-paso-demo.mjs`): palio para Virgen, cruz para Cristo.
 * La escena prefiere estos modelos al procedural y cae a las primitivas si el
 * glTF no carga.
 *
 * Para incorporar un modelo real basta con añadir una entrada por `paso.id`
 * con su URL, escala, autor y licencia. Ver `docs/3D-LICENCIAS.md`.
 */

export interface ModeloPaso {
  /** URL pública del .gltf o .glb de alta calidad. */
  url: string;
  /** Variante de bajo detalle para calidad "baja". */
  urlBaja?: string;
  /** Escala uniforme respecto al modelo original. */
  escala: number;
  /** Altura extra sobre el suelo, en metros. */
  alturaM?: number;
  /** Giro extra en grados (por si el modelo no mira al norte). */
  giro?: number;
  autor: string;
  licencia: string;
  /** true si es una pieza de demostración, no el modelo real de la hermandad. */
  demo: boolean;
}

const AUTOR_DEMO = "Equipo Carrera Oficial · Jerez";

/**
 * Modelos de MakerWorld incorporados con autorización expresa de sus autores.
 * La figura del nazareno es una versión decimada del STL original, generada con
 * `scripts/3d/convertir-modelos.py`. Los pasos se modelan a escala real con
 * `scripts/3d/generar-pasos.py`, porque el ZIP del paso solo traía la caja del
 * anda (sin imagen, palio ni candelería).
 */
export const MODELO_NAZARENO_MAKERWORLD: ModeloPaso = {
  url: "/models/nazareno-lite.glb",
  escala: 1,
  autor: "Chris Raider (MakerWorld)",
  licencia: "Uso autorizado por el autor",
  demo: true,
};

export const MODELO_PASO_PALIO: ModeloPaso = {
  url: "/models/paso-palio.glb",
  escala: 1,
  autor: AUTOR_DEMO,
  licencia: "CC0-1.0",
  demo: true,
};

export const MODELO_PASO_CRISTO_PROPIO: ModeloPaso = {
  url: "/models/paso-cristo.glb",
  escala: 1,
  autor: AUTOR_DEMO,
  licencia: "CC0-1.0",
  demo: true,
};

export const MODELO_PASO_VIRGEN: ModeloPaso = {
  url: "/models/paso-demo.gltf",
  urlBaja: "/models/paso-demo-lod.gltf",
  escala: 1,
  autor: AUTOR_DEMO,
  licencia: "CC0-1.0",
  demo: true,
};

export const MODELO_PASO_CRISTO: ModeloPaso = {
  url: "/models/paso-cristo-demo.gltf",
  urlBaja: "/models/paso-cristo-demo-lod.gltf",
  escala: 1,
  autor: AUTOR_DEMO,
  licencia: "CC0-1.0",
  demo: true,
};

export const MODELO_PASO_MISTERIO: ModeloPaso = {
  url: "/models/paso-misterio-demo.gltf",
  urlBaja: "/models/paso-misterio-demo-lod.gltf",
  escala: 1,
  autor: AUTOR_DEMO,
  licencia: "CC0-1.0",
  demo: true,
};

/** Figura de nazareno para el visor AR y futuras escenas. */
export const MODELO_NAZARENO: ModeloPaso = {
  url: "/models/nazareno-demo.gltf",
  urlBaja: "/models/nazareno-demo-lod.gltf",
  escala: 1,
  autor: AUTOR_DEMO,
  licencia: "CC0-1.0",
  demo: true,
};

/**
 * Modelo real por `paso.id`. Vacío a propósito: se rellenará cuando existan
 * modelos con permiso. Los modelos de demostración se aplican como respaldo.
 */
export const MODELOS_REALES: Record<string, ModeloPaso> = {};

export function modeloParaPaso(paso: Pick<Paso, "id" | "tipo">): ModeloPaso | null {
  const real = MODELOS_REALES[paso.id];
  if (real) return real;
  if (paso.tipo === "misterio") return MODELO_PASO_MISTERIO;
  if (paso.tipo === "cristo") return MODELO_PASO_CRISTO;
  return MODELO_PASO_VIRGEN;
}

/** URL del modelo según el nivel de detalle. */
export function urlModelo(modelo: ModeloPaso, bajoDetalle: boolean): string {
  return bajoDetalle && modelo.urlBaja ? modelo.urlBaja : modelo.url;
}
