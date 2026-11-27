/**
 * Validación de modelos glTF antes de publicarlos.
 *
 * Se usa en los tests y sirve de contrato para futuros modelos reales: versión
 * 2.0, geometría presente, buffers embebidos, sin recursos externos, tamaño
 * razonable y aviso si falta el copyright o la licencia.
 */

export const MAX_MODELO_BYTES = 8 * 1024 * 1024;

export interface ResultadoValidacionModelo {
  ok: boolean;
  errores: string[];
  avisos: string[];
  nodos: number;
  bytes: number;
}

interface GltfBasico {
  asset?: { version?: string; copyright?: string };
  nodes?: unknown[];
  meshes?: unknown[];
  materials?: unknown[];
  buffers?: { uri?: string; byteLength?: number }[];
  images?: { uri?: string }[];
}

const EXTERNO = /https?:\/\//i;

export function validarModeloGltf(
  datos: unknown,
  bytes: number,
): ResultadoValidacionModelo {
  const errores: string[] = [];
  const avisos: string[] = [];

  if (!datos || typeof datos !== "object") {
    return {
      ok: false,
      errores: ["El archivo no es un objeto glTF válido."],
      avisos,
      nodos: 0,
      bytes,
    };
  }

  const gltf = datos as GltfBasico;

  if (gltf.asset?.version !== "2.0") {
    errores.push("La versión del glTF debe ser 2.0.");
  }
  if (!Array.isArray(gltf.nodes) || gltf.nodes.length === 0) {
    errores.push("El modelo no tiene nodos.");
  }
  if (!Array.isArray(gltf.meshes) || gltf.meshes.length === 0) {
    errores.push("El modelo no tiene mallas.");
  }
  if (!Array.isArray(gltf.buffers) || gltf.buffers.length === 0) {
    errores.push("El modelo no tiene buffers.");
  } else {
    for (const [indice, buffer] of gltf.buffers.entries()) {
      if (typeof buffer.byteLength !== "number" || buffer.byteLength <= 0) {
        errores.push(`El buffer ${indice} no tiene byteLength válido.`);
      }
      if (typeof buffer.uri !== "string" || !buffer.uri.startsWith("data:")) {
        errores.push(`El buffer ${indice} no está embebido como data URI.`);
      }
    }
  }

  if (bytes > MAX_MODELO_BYTES) {
    errores.push(
      `El archivo pesa ${(bytes / 1024 / 1024).toFixed(1)} MB; el máximo es 8 MB.`,
    );
  }

  if (!gltf.asset?.copyright) {
    avisos.push("Falta el copyright o la licencia en asset.copyright.");
  }
  if (!Array.isArray(gltf.materials) || gltf.materials.length === 0) {
    avisos.push("El modelo no declara materiales.");
  }
  if (Array.isArray(gltf.images)) {
    for (const imagen of gltf.images) {
      if (imagen.uri && EXTERNO.test(imagen.uri)) {
        errores.push("El modelo referencia una imagen externa por HTTP.");
      }
    }
  }
  if (EXTERNO.test(JSON.stringify(gltf))) {
    errores.push("El modelo contiene URLs externas; debe ser autocontenido.");
  }

  return {
    ok: errores.length === 0,
    errores,
    avisos,
    nodos: Array.isArray(gltf.nodes) ? gltf.nodes.length : 0,
    bytes,
  };
}
