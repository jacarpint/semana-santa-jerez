import { describe, expect, it } from "vitest";
import { resolverAhorro } from "../save-mode";

describe("modo ahorro de batería", () => {
  it("el modo manual activado siempre ahorra", () => {
    expect(resolverAhorro("on", null)).toEqual({ ahorro: true, automatico: false });
    expect(resolverAhorro("on", { level: 0.9, charging: true })).toEqual({
      ahorro: true,
      automatico: false,
    });
  });

  it("el modo manual desactivado no ahorra aunque la batería esté baja", () => {
    expect(resolverAhorro("off", { level: 0.05, charging: false })).toEqual({
      ahorro: false,
      automatico: false,
    });
  });

  it("en automático ahorra con batería baja y sin cargador", () => {
    expect(resolverAhorro("auto", { level: 0.2, charging: false })).toEqual({
      ahorro: true,
      automatico: true,
    });
    expect(resolverAhorro("auto", { level: 0.1, charging: false }).ahorro).toBe(true);
  });

  it("en automático no ahorra si está cargando o queda batería", () => {
    expect(resolverAhorro("auto", { level: 0.1, charging: true }).ahorro).toBe(false);
    expect(resolverAhorro("auto", { level: 0.8, charging: false }).ahorro).toBe(false);
  });

  it("sin API de batería el automático no se activa", () => {
    expect(resolverAhorro("auto", null)).toEqual({ ahorro: false, automatico: true });
  });
});
