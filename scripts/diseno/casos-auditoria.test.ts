import { describe, expect, it } from "vitest";
import {
  CLAVES_ALMACENAMIENTO,
  ESTADOS,
  RUTAS,
  RUTAS_RETIRADAS,
  VIEWPORTS,
  construirCasos,
} from "./casos-auditoria.mjs";

describe("matriz de auditoría visual", () => {
  it("no incluye ninguna ruta retirada en el recorrido principal", () => {
    const rutas = RUTAS.map((entrada) => entrada.ruta);
    for (const retirada of RUTAS_RETIRADAS) {
      expect(rutas.some((ruta) => ruta === retirada || ruta.startsWith(`${retirada}/`))).toBe(false);
    }
  });

  it("declara los cuatro viewports y los diez estados esperados", () => {
    expect(VIEWPORTS.map((entrada) => entrada.id)).toEqual(["320", "390", "768", "1440"]);
    expect(ESTADOS.map((entrada) => entrada.id)).toEqual([
      "base",
      "fuera-de-semana",
      "sabado-noche",
      "mi-semana-vacia",
      "mi-semana-llena",
      "tema-dia",
      "texto-grande",
      "alto-contraste",
      "movimiento-reducido",
      "sin-conexion",
    ]);
  });

  it("solo usa claves de almacenamiento conocidas y sin duplicados por estado", () => {
    const permitidas = new Set<string>(Object.values(CLAVES_ALMACENAMIENTO));
    for (const estado of ESTADOS) {
      const claves = Object.keys(estado.storage);
      expect(new Set(claves).size).toBe(claves.length);
      for (const clave of claves) expect(permitidas.has(clave)).toBe(true);
    }
  });

  it("construye casos válidos y no repite la misma captura", () => {
    const casos = construirCasos();
    expect(casos.length).toBeGreaterThan(0);
    const claves = casos.map((caso) => `${caso.estado}|${caso.viewport}|${caso.nombre}`);
    expect(new Set(claves).size).toBe(claves.length);
    for (const caso of casos) {
      expect(ESTADOS.some((estado) => estado.id === caso.estado)).toBe(true);
      expect(VIEWPORTS.some((viewport) => viewport.id === caso.viewport)).toBe(true);
      expect(caso.ruta.startsWith("/")).toBe(true);
    }
  });

  it("permite filtrar por estado, ruta y viewport", () => {
    const soloPlan = construirCasos({ estado: "mi-semana-llena" });
    expect(soloPlan.length).toBeGreaterThan(0);
    expect(soloPlan.every((caso) => caso.estado === "mi-semana-llena")).toBe(true);
    expect(construirCasos({ estado: "mi-semana-llena", ruta: "/plan", viewport: "390" })).toHaveLength(1);
  });
});
