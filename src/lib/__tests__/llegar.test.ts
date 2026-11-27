import { describe, expect, it } from "vitest";
import { getPoint } from "../data/places";
import { fmtTiempoAndando, tiempoAndando } from "../data/llegar";

describe("tiempos a pie para llegar", () => {
  it("estima una distancia y un tiempo razonables desde los aparcamientos", () => {
    const Parking = getPoint("p-parking-alameda");
    const arenal = getPoint("p-arenal");
    const tiempo = tiempoAndando(Parking, arenal);
    expect(tiempo.metros).toBeGreaterThan(500);
    expect(tiempo.metros).toBeLessThan(2500);
    expect(tiempo.minutos).toBeGreaterThanOrEqual(5);
    expect(tiempo.minutos).toBeLessThan(40);
  });

  it("devuelve al menos un minuto si el origen y el destino coinciden", () => {
    const punto = getPoint("p-arenal");
    expect(tiempoAndando(punto, punto)).toEqual({ metros: 0, minutos: 1 });
  });

  it("permite ajustar factor urbano y velocidad", () => {
    const origen = getPoint("p-parking-alameda");
    const destino = getPoint("p-arenal");
    const base = tiempoAndando(origen, destino);
    const rapido = tiempoAndando(origen, destino, 1.25, 120);
    expect(rapido.minutos).toBeLessThanOrEqual(base.minutos);
  });

  it("formatea para la interfaz", () => {
    expect(fmtTiempoAndando({ metros: 1250, minutos: 16 })).toBe("~16 min andando (1250 m)");
  });
});
