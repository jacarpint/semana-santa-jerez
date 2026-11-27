import { describe, expect, it } from "vitest";
import { distanceToPolylineM, suavizarPolilinea } from "../geo";

const punto = (lat: number, lon: number) => ({ lat, lon });

describe("suavizarPolilinea", () => {
  it("no altera extremos ni trazados con menos de tres puntos", () => {
    const dos = [punto(36.68, -6.13), punto(36.69, -6.12)];
    expect(suavizarPolilinea(dos)).toEqual(dos);
    const tres = [punto(36.68, -6.13), punto(36.685, -6.125), punto(36.69, -6.12)];
    const salida = suavizarPolilinea(tres);
    expect(salida[0]).toEqual(tres[0]);
    expect(salida[salida.length - 1]).toEqual(tres[tres.length - 1]);
  });

  it("redondea una esquina sin alejarse del trazado original", () => {
    const original = [punto(36.68, -6.14), punto(36.68, -6.13), punto(36.69, -6.13)];
    const radioM = 25;
    const salida = suavizarPolilinea(original, { radioM });
    expect(salida.length).toBeGreaterThan(original.length);
    for (const p of salida) {
      expect(distanceToPolylineM(p, original)).toBeLessThanOrEqual(radioM + 1);
    }
  });

  it("deja recto un tramo sin giros apreciables", () => {
    const recta = [
      punto(36.68, -6.14),
      punto(36.685, -6.135),
      punto(36.69, -6.13),
    ];
    expect(suavizarPolilinea(recta, { radioM: 25 })).toHaveLength(3);
  });

  it("respeta el radio para esquinas muy cerradas", () => {
    const original = [punto(36.68, -6.14), punto(36.68, -6.13), punto(36.68, -6.12)];
    const salida = suavizarPolilinea(original, { radioM: 12 });
    for (const p of salida) {
      expect(distanceToPolylineM(p, original)).toBeLessThanOrEqual(13);
    }
  });
});
