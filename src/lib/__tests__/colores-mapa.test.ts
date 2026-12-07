import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COFRADIAS } from "@/lib/data/cofradias";

/**
 * El color de cada cofradía se genera desde su atuendo y se separa del resto
 * del mismo día. Este test protege esa promesa: si alguien regenera el mapa
 * con dos tonos casi iguales, la suite lo detecta.
 */

const RAIZ = process.cwd();
const COLORES = JSON.parse(
  readFileSync(path.join(RAIZ, "src/lib/map/ruta-colores.json"), "utf8"),
) as Record<string, string>;
const TEMPORADA = JSON.parse(
  readFileSync(path.join(RAIZ, "public/data/temporada/2027/latest.json"), "utf8"),
) as { cofradias: { id: string; dia: string }[] };

function rgb(hex: string): [number, number, number] {
  const limpio = hex.replace("#", "");
  const n = Number.parseInt(limpio, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lab(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex).map((valor) => {
    const c = valor / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function distancia(a: string, b: string): number {
  const [l1, a1, b1] = lab(a);
  const [l2, a2, b2] = lab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

describe("colores de las cofradías en el mapa", () => {
  it("asigna un color válido a todas las cofradías de la temporada", () => {
    for (const cofradia of TEMPORADA.cofradias) {
      expect(COLORES[cofradia.id], `falta ${cofradia.id}`).toMatch(/^#[0-9a-f]{6}$/i);
    }
    // El JSON se genera desde la temporada publicada; el bundle usa la misma
    // lista de cofradías, así que no puede quedar ninguna sin color.
    for (const cofradia of COFRADIAS) {
      expect(COLORES[cofradia.id], `falta ${cofradia.id} en el bundle`).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("ningún recorrido imita el oro de la carrera oficial", () => {
    for (const [id, color] of Object.entries(COLORES)) {
      expect(distancia(color, "#e7c274"), `${id} se parece a la carrera`).toBeGreaterThanOrEqual(30);
    }
  });

  it("no repite ni acerca demasiado dos colores dentro del mismo día", () => {
    const porDia = new Map<string, string[]>();
    for (const cofradia of TEMPORADA.cofradias) {
      const lista = porDia.get(cofradia.dia) ?? [];
      lista.push(COLORES[cofradia.id]!);
      porDia.set(cofradia.dia, lista);
    }

    for (const [dia, colores] of porDia) {
      expect(new Set(colores).size).toBe(colores.length);
      for (let i = 0; i < colores.length; i += 1) {
        for (let j = i + 1; j < colores.length; j += 1) {
          expect(
            distancia(colores[i]!, colores[j]!),
            `${dia}: ${colores[i]} y ${colores[j]} son demasiado parecidos`,
          ).toBeGreaterThanOrEqual(26);
        }
      }
    }
  });
});
