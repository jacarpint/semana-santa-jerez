import { describe, expect, it } from "vitest";
import {
  evaluarSoporteAR,
  factorEscalaModelo,
  mensajeSoporteAR,
} from "../ar/support";

describe("soporte de AR WebXR", () => {
  it("prioriza la conexión segura y la ausencia de WebXR", () => {
    expect(
      evaluarSoporteAR({ secureContext: false, tieneXR: true, soportado: true }),
    ).toBe("inseguro");
    expect(
      evaluarSoporteAR({ secureContext: true, tieneXR: false, soportado: null }),
    ).toBe("no-soportado");
  });

  it("distingue comprobando de disponible y no soportado", () => {
    expect(
      evaluarSoporteAR({ secureContext: true, tieneXR: true, soportado: null }),
    ).toBe("comprobando");
    expect(
      evaluarSoporteAR({ secureContext: true, tieneXR: true, soportado: true }),
    ).toBe("disponible");
    expect(
      evaluarSoporteAR({ secureContext: true, tieneXR: true, soportado: false }),
    ).toBe("no-soportado");
  });

  it("devuelve mensajes útiles para cada estado", () => {
    expect(mensajeSoporteAR("disponible").titulo).toMatch(/AR disponible/);
    expect(mensajeSoporteAR("inseguro").descripcion).toMatch(/HTTPS/);
    expect(mensajeSoporteAR("no-soportado").descripcion).toMatch(/Android/);
    expect(mensajeSoporteAR("error").titulo).toMatch(/No se pudo/);
  });

  it("escala el modelo a una altura real prudente", () => {
    expect(factorEscalaModelo(1.6, 3.2)).toBe(2);
    expect(factorEscalaModelo(2.9)).toBeCloseTo(1.103, 3);
    expect(factorEscalaModelo(0)).toBe(1);
    expect(factorEscalaModelo(Number.NaN)).toBe(1);
  });
});
