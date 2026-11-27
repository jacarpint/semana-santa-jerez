import { describe, expect, it } from "vitest";
import { getPoint, getPuntoRecomendado } from "../data/places";
import {
  MOMENTOS,
  RUTAS_TEMATICAS,
  TEMAS,
  type RutaTematica,
} from "../data/rutas-tematicas";

describe("rutas temáticas", () => {
  it("hay al menos cinco rutas con ids únicos", () => {
    expect(RUTAS_TEMATICAS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(RUTAS_TEMATICAS.map((r) => r.id)).size).toBe(RUTAS_TEMATICAS.length);
  });

  it.each(RUTAS_TEMATICAS)("$nombre tiene paradas válidas", (ruta: RutaTematica) => {
    expect(Object.keys(TEMAS)).toContain(ruta.tema);
    expect(Object.keys(MOMENTOS)).toContain(ruta.momento);
    expect(ruta.duracionMin).toBeGreaterThan(0);
    expect(ruta.distanciaKm).toBeGreaterThan(0);
    expect(ruta.paradas.length).toBeGreaterThanOrEqual(3);
    expect(ruta.consejo.length).toBeGreaterThan(20);

    const puntos = new Set<string>();
    for (const parada of ruta.paradas) {
      const recomendado = getPuntoRecomendado(parada.recomendadoId);
      const punto = getPoint(recomendado.pointId);
      expect(punto.id).toBe(recomendado.pointId);
      expect(puntos.has(punto.id), `punto repetido en ${ruta.id}: ${punto.id}`).toBe(false);
      puntos.add(punto.id);
      expect(parada.nota.length).toBeGreaterThan(10);
    }

    expect(ruta.paradas[0].recomendadoId).not.toBe(
      ruta.paradas[ruta.paradas.length - 1].recomendadoId,
    );
  });
});
