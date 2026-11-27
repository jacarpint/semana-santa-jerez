/**
 * Genera los glTF esquemáticos de los pasos de la escena 3D:
 *
 * - `public/models/paso-demo.gltf` → paso de Virgen (palio).
 * - `public/models/paso-cristo-demo.gltf` → paso de Cristo (cruz).
 *
 * No son modelos scanned de ninguna hermandad: son piezas de demostración
 * autorales (CC0) para validar el pipeline. La capa 3D del mapa tiñe en tiempo
 * de ejecución los materiales `Tela` y `Bordado` con los colores reales de cada
 * cofradía, de modo que un mismo par de glTF sirve a las 46.
 *
 * Uso: node scripts/3d/generar-paso-demo.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const carpeta = path.join(raiz, "public", "models");

// Cubo unitario centrado en el origen: 24 vértices (4 por cara) y 36 índices.
const caras = [
  { normal: [1, 0, 0], vertices: [[0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [0.5, -0.5, 0.5]] },
  { normal: [-1, 0, 0], vertices: [[-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5], [-0.5, -0.5, -0.5]] },
  { normal: [0, 1, 0], vertices: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]] },
  { normal: [0, -1, 0], vertices: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, -0.5, -0.5]] },
  { normal: [0, 0, 1], vertices: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
  { normal: [0, 0, -1], vertices: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] },
];

const posiciones = [];
const normales = [];
const indices = [];
for (const [cara, { normal, vertices }] of caras.entries()) {
  for (const v of vertices) {
    posiciones.push(...v);
    normales.push(...normal);
  }
  const base = cara * 4;
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

const posBuffer = Buffer.alloc(posiciones.length * 4);
posiciones.forEach((v, i) => posBuffer.writeFloatLE(v, i * 4));
const normBuffer = Buffer.alloc(normales.length * 4);
normales.forEach((v, i) => normBuffer.writeFloatLE(v, i * 4));
const idxBuffer = Buffer.alloc(indices.length * 2);
indices.forEach((v, i) => idxBuffer.writeUInt16LE(v, i * 2));

const bin = Buffer.concat([posBuffer, normBuffer, idxBuffer]);

// Materiales con nombre semántico: la capa 3D busca "Tela" y "Bordado" para
// aplicar los colores de la hermandad sin regenerar un glTF por cofradía.
const materiales = [
  { name: "Oro", color: [0.83, 0.69, 0.22, 1], metallic: 0.55, roughness: 0.35 },
  { name: "Tela", color: [0.36, 0.16, 0.54, 1], metallic: 0.05, roughness: 0.75 },
  { name: "Cera", color: [0.96, 0.93, 0.87, 1], metallic: 0.05, roughness: 0.6 },
  { name: "Madera", color: [0.16, 0.11, 0.08, 1], metallic: 0.1, roughness: 0.8 },
];

const meshes = materiales.map((m, i) => ({
  name: `Pieza-${m.name}`,
  primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: i }],
}));

const ORO = 0;
const TELA = 1;
const CERA = 2;
const MADERA = 3;

function baseDePaso(nodos, lod = false) {
  const nodo = (mesh, translation, scale, name) =>
    nodos.push({ name, mesh, translation, scale });

  // Anda y faldón bordado que cae hasta el suelo.
  nodo(ORO, [0, 0.55, 0], [2.6, 0.35, 3.4], "Anda");
  nodo(TELA, [0, 0.24, 0], [2.5, 0.46, 3.3], "Falden");
  // Varales de carga.
  for (const x of [-1.25, 1.25]) {
    for (const z of [-1.6, 1.6]) nodo(ORO, [x, 1.35, z], [0.1, 1.6, 0.1], "Varal");
  }
  if (lod) return;
  // Candelería delante y remates en las esquinas.
  for (let i = 0; i < 9; i++) {
    const x = -1.05 + i * 0.2625;
    nodo(CERA, [x, 1.05, 1.42], [0.055, 0.7, 0.055], "Cirio");
    nodo(ORO, [x, 1.42, 1.42], [0.06, 0.09, 0.06], "Llama");
  }
  for (const x of [-1.1, 1.1]) {
    nodo(ORO, [x, 0.78, -1.25], [0.12, 0.12, 0.12], "Remate");
  }
}

function nodosVirgen(lod = false) {
  const nodos = [];
  const nodo = (mesh, translation, scale, name) =>
    nodos.push({ name, mesh, translation, scale });
  baseDePaso(nodos, lod);
  // Palio: techo y paños laterales, con el color de la hermandad.
  nodo(TELA, [0, 2.35, 0], [2.9, 0.12, 3.7], "Palio");
  nodo(TELA, [0, 1.95, -1.82], [2.9, 0.75, 0.06], "Trasera");
  if (lod) return nodos;
  nodo(TELA, [0, 1.95, 1.82], [2.9, 0.75, 0.06], "Delantera");
  nodo(TELA, [-1.45, 1.95, 0], [0.06, 0.75, 3.7], "Lateral");
  nodo(TELA, [1.45, 1.95, 0], [0.06, 0.75, 3.7], "Lateral");
  // Imagen, rostro y corona.
  nodo(CERA, [0, 1.55, 0.1], [0.75, 1.4, 0.35], "Imagen");
  nodo(CERA, [0, 2.45, 0.12], [0.36, 0.36, 0.36], "Rostro");
  nodo(ORO, [0, 2.72, 0.1], [0.45, 0.12, 0.45], "Corona");
  return nodos;
}

function nodosCristo(lod = false) {
  const nodos = [];
  const nodo = (mesh, translation, scale, name) =>
    nodos.push({ name, mesh, translation, scale });
  baseDePaso(nodos, lod);
  // Cruz sobre el anda.
  nodo(MADERA, [0, 2.1, -0.15], [0.14, 2.6, 0.14], "Cruz vertical");
  nodo(MADERA, [0, 2.75, -0.15], [1.25, 0.14, 0.14], "Cruz horizontal");
  if (lod) return nodos;
  // Imagen, túnica y corona de espinas.
  nodo(CERA, [0, 1.6, 0.12], [0.62, 1.25, 0.32], "Imagen");
  nodo(TELA, [0, 1.38, 0.14], [0.72, 0.85, 0.38], "Tunica");
  nodo(CERA, [0, 2.35, 0.14], [0.3, 0.3, 0.3], "Rostro");
  nodo(ORO, [0, 2.5, 0.14], [0.4, 0.08, 0.4], "Corona de espinas");
  return nodos;
}

/**
 * Nazareno esquemático con la silueta del hábito: falda ancha, torso, capirote
 * cónico, rostro y cirio. La capa 3D tiñe `Tela` con la túnica de la hermandad.
 */
function nodosNazareno(lod = false) {
  const nodos = [];
  const nodo = (mesh, translation, scale, name) =>
    nodos.push({ name, mesh, translation, scale });
  nodo(TELA, [0, 0.72, 0], [0.92, 0.92, 1.45], "Falda");
  nodo(TELA, [0, 1.62, 0], [0.72, 0.72, 0.55], "Torso");
  nodo(MADERA, [0, 2.2, 0], [0.5, 0.5, 0.72], "Capirote");
  if (lod) return nodos;
  nodo(CERA, [0, 1.88, 0.28], [0.26, 0.26, 0.26], "Rostro");
  nodo(ORO, [0.46, 1.3, 0.3], [0.06, 0.06, 0.85], "Cirio");
  nodo(ORO, [0.46, 1.75, 0.3], [0.11, 0.11, 0.11], "Llama");
  return nodos;
}

/** Paso de misterio: plataforma, faldón y varias figuras alrededor del titular. */
function nodosMisterio(lod = false) {
  const nodos = [];
  const nodo = (mesh, translation, scale, name) =>
    nodos.push({ name, mesh, translation, scale });
  baseDePaso(nodos, lod);
  nodo(TELA, [0, 0.75, 0], [2.7, 0.5, 3.6], "Falden");
  nodo(CERA, [0, 1.65, 0], [0.7, 1.35, 0.36], "Cristo");
  nodo(ORO, [0, 2.42, 0], [0.36, 0.36, 0.36], "Corona");
  if (lod) return nodos;
  for (const [x, z] of [
    [-0.85, 0.2],
    [0.85, 0.2],
    [-0.55, -0.9],
    [0.55, -0.9],
  ]) {
    nodo(CERA, [x, 1.5, z], [0.52, 1.05, 0.34], "Figura");
    nodo(MADERA, [x, 2.12, z], [0.34, 0.34, 0.46], "Cabeza");
  }
  return nodos;
}

function crearGltf(nodos, nombreEscena) {
  return {
    asset: {
      version: "2.0",
      generator: "Carrera Oficial · Jerez",
      copyright: "CC0-1.0 · modelo esquemático de demostración",
    },
    scene: 0,
    scenes: [{ name: nombreEscena, nodes: nodos.map((_, i) => i) }],
    nodes: nodos,
    meshes,
    materials: materiales.map((m) => ({
      name: m.name,
      pbrMetallicRoughness: {
        baseColorFactor: m.color,
        metallicFactor: m.metallic,
        roughnessFactor: m.roughness,
      },
      doubleSided: false,
    })),
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 24,
        type: "VEC3",
        min: [-0.5, -0.5, -0.5],
        max: [0.5, 0.5, 0.5],
      },
      { bufferView: 1, componentType: 5126, count: 24, type: "VEC3" },
      { bufferView: 2, componentType: 5123, count: 36, type: "SCALAR" },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBuffer.length, target: 34962 },
      { buffer: 0, byteOffset: posBuffer.length, byteLength: normBuffer.length, target: 34962 },
      {
        buffer: 0,
        byteOffset: posBuffer.length + normBuffer.length,
        byteLength: idxBuffer.length,
        target: 34963,
      },
    ],
    buffers: [
      {
        byteLength: bin.length,
        uri: `data:application/octet-stream;base64,${bin.toString("base64")}`,
      },
    ],
  };
}

fs.mkdirSync(carpeta, { recursive: true });
const salidas = [
  ["paso-demo.gltf", "Paso de Virgen (demo)", nodosVirgen()],
  ["paso-demo-lod.gltf", "Paso de Virgen (demo, LOD bajo)", nodosVirgen(true)],
  ["paso-cristo-demo.gltf", "Paso de Cristo (demo)", nodosCristo()],
  ["paso-cristo-demo-lod.gltf", "Paso de Cristo (demo, LOD bajo)", nodosCristo(true)],
  ["paso-misterio-demo.gltf", "Paso de misterio (demo)", nodosMisterio()],
  ["paso-misterio-demo-lod.gltf", "Paso de misterio (demo, LOD bajo)", nodosMisterio(true)],
  ["nazareno-demo.gltf", "Nazareno (demo)", nodosNazareno()],
  ["nazareno-demo-lod.gltf", "Nazareno (demo, LOD bajo)", nodosNazareno(true)],
];

for (const [archivo, escena, nodos] of salidas) {
  const destino = path.join(carpeta, archivo);
  const gltf = crearGltf(nodos, escena);
  fs.writeFileSync(destino, `${JSON.stringify(gltf, null, 2)}\n`, "utf8");
  console.log(`Generado ${path.relative(raiz, destino)} · ${nodos.length} nodos`);
}
