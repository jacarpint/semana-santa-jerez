/**
 * Asigna un color de trazado a cada cofradía desde su atuendo.
 *
 * Reglas:
 *  - El color parte del tono del hábito (túnica, capirote o acento), pero se
 *    lleva a una versión viva y legible sobre el mapa.
 *  - Dentro del mismo día, dos cofradías no pueden compartir un color ni tener
 *    dos tonos demasiado parecidos (distancia CIELAB mínima).
 *  - Fuera del día el color puede repetirse: en pantalla nunca coinciden.
 *
 * Uso: node scripts/diseno/generar-colores-mapa.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const RAIZ = process.cwd();
const ENTRADA = path.join(RAIZ, "public/data/temporada/2027/latest.json");
const SALIDA = path.join(RAIZ, "src/lib/map/ruta-colores.json");

/** Distancia mínima CIELAB entre dos colores del mismo día. */
const DISTANCIA_MINIMA = 30;
/** La carrera oficial ya usa el oro del mapa: ningún recorrido debe imitarlo. */
const COLOR_CARRERA = "#e7c274";
const DISTANCIA_CARRERA = 32;

function hslAHex(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const aHex = (v) => Math.round(v * 255).toString(16).padStart(2, "0");
  return `#${aHex(f(0))}${aHex(f(8))}${aHex(f(4))}`;
}

function hexARgb(hex) {
  const limpio = hex.replace("#", "");
  const entero = Number.parseInt(limpio.length === 3
    ? limpio.split("").map((c) => c + c).join("")
    : limpio, 16);
  return [(entero >> 16) & 255, (entero >> 8) & 255, entero & 255];
}

function rgbAHsl([r, g, b]) {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rr) h = ((gg - bb) / d + (gg < bb ? 6 : 0)) * 60;
  else if (max === gg) h = ((bb - rr) / d + 2) * 60;
  else h = ((rr - gg) / d + 4) * 60;
  return { h, s, l };
}

function aLab(hex) {
  const [r, g, b] = hexARgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function distancia(a, b) {
  const [l1, a1, b1] = aLab(a);
  const [l2, a2, b2] = aLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

function distanciaTono(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** Paleta de candidatos: tonos separados y dos luminosidades para el mapa. */
const CANDIDATOS = [];
for (let h = 0; h < 360; h += 20) {
  CANDIDATOS.push(hslAHex(h, 0.82, 0.56));
  CANDIDATOS.push(hslAHex(h, 0.72, 0.7));
}
// Quita los tonos que se confundirían con la línea dorada de la carrera.
CANDIDATOS.splice(
  0,
  CANDIDATOS.length,
  ...CANDIDATOS.filter((color) => distancia(color, COLOR_CARRERA) >= DISTANCIA_CARRERA),
);

/** Tono del atuendo: prioriza túnica, luego capirote y por último el acento. */
function tonoDelAtuendo(colores) {
  for (const clave of ["tunica", "capirote", "acento"]) {
    const hex = colores?.[clave];
    if (typeof hex !== "string") continue;
    try {
      const { h, s, l } = rgbAHsl(hexARgb(hex));
      if (s >= 0.28 && l > 0.12 && l < 0.86) return h;
    } catch {
      // Un color mal formado no debe romper el generador.
    }
  }
  return null;
}

function tonoEstable(id) {
  let hash = 0;
  for (const caracter of id) hash = (hash * 31 + caracter.charCodeAt(0)) >>> 0;
  return hash % 360;
}

const temporada = JSON.parse(await readFile(ENTRADA, "utf8"));
const cofradias = Array.isArray(temporada) ? temporada : temporada.cofradias;
if (!Array.isArray(cofradias) || cofradias.length === 0) {
  throw new Error("No hay cofradías en la temporada publicada");
}

const porDia = new Map();
for (const cofradia of cofradias) {
  const dia = cofradia.dia;
  if (!porDia.has(dia)) porDia.set(dia, []);
  porDia.get(dia).push(cofradia);
}

const asignados = {};
for (const [dia, lista] of porDia) {
  const usados = [];
  const ordenadas = [...lista].sort((a, b) =>
    String(a.horario?.salida ?? "").localeCompare(String(b.horario?.salida ?? "")),
  );
  for (const cofradia of ordenadas) {
    const preferido = tonoDelAtuendo(cofradia.colores) ?? tonoEstable(cofradia.id);
    const candidatos = [...CANDIDATOS].sort((a, b) => {
      const da = distanciaTono(rgbAHsl(hexARgb(a)).h, preferido);
      const db = distanciaTono(rgbAHsl(hexARgb(b)).h, preferido);
      return da - db;
    });
    let elegido = candidatos.find((color) =>
      usados.every((usado) => distancia(color, usado) >= DISTANCIA_MINIMA),
    );
    if (!elegido) {
      // Si la paleta se queda corta, se maximiza la separación real.
      elegido = candidatos.reduce((mejor, color) => {
        const min = Math.min(...usados.map((usado) => distancia(color, usado)));
        return min > mejor.min ? { color, min } : mejor;
      }, { color: candidatos[0], min: -1 }).color;
    }
    asignados[cofradia.id] = elegido;
    usados.push(elegido);
  }
  const pares = [];
  for (let i = 0; i < usados.length; i++) {
    for (let j = i + 1; j < usados.length; j++) {
      pares.push(Math.round(distancia(usados[i], usados[j])));
    }
  }
  console.log(`${dia}: ${usados.length} colores · distancia mínima ${Math.min(...pares, 999)}`);
}

const ordenado = Object.fromEntries(
  Object.entries(asignados).sort(([a], [b]) => a.localeCompare(b)),
);
await writeFile(SALIDA, `${JSON.stringify(ordenado, null, 2)}\n`);
console.log(`\n${Object.keys(ordenado).length} colores escritos en ${SALIDA}`);
