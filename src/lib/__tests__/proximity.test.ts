import { describe, expect, it } from "vitest";
import { COOLDOWN_CERCA_MS, debeAvisar, distanciaCortejo } from "../proximity";

const usuario = { lat: 36.685, lon: -6.126 };

describe("avisos de proximidad", () => {
  it("avisa dentro del radio y sin aviso reciente", () => {
    expect(debeAvisar(100, null, 1000)).toBe(true);
    expect(debeAvisar(150, null, 1000)).toBe(true);
  });

  it("no avisa fuera del radio", () => {
    expect(debeAvisar(151, null, 1000)).toBe(false);
    expect(debeAvisar(Number.NaN, null, 1000)).toBe(false);
  });

  it("respeta el tiempo de espera", () => {
    expect(debeAvisar(100, 1000, 1000 + COOLDOWN_CERCA_MS - 1)).toBe(false);
    expect(debeAvisar(100, 1000, 1000 + COOLDOWN_CERCA_MS)).toBe(true);
  });

  it("usa la cabeza o la cola, la que esté más cerca", () => {
    expect(
      distanciaCortejo({ lat: 36.686, lon: -6.126 }, null, usuario),
    ).toBeGreaterThan(100);
    const conCola = distanciaCortejo(
      { lat: 36.686, lon: -6.126 },
      { lat: 36.68501, lon: -6.12601 },
      usuario,
    );
    expect(conCola).toBeLessThan(10);
  });

  it("devuelve null sin posiciones", () => {
    expect(distanciaCortejo(null, null, usuario)).toBeNull();
  });
});
