import { describe, expect, it } from "vitest";
import { coloresQr, normalizarDestinoQr } from "../qr";

describe("QR de carteles", () => {
  it("acepta rutas internas", () => {
    expect(normalizarDestinoQr("/mapa")).toBe("/mapa");
    expect(normalizarDestinoQr("/cofradias/la-entrega")).toBe("/cofradias/la-entrega");
    expect(normalizarDestinoQr("/mapa?point=p-arenal")).toBe("/mapa?point=p-arenal");
    expect(normalizarDestinoQr("  /plan  ")).toBe("/plan");
  });

  it("rechaza URLs externas y protocol-relative", () => {
    expect(normalizarDestinoQr("https://ejemplo.es")).toBeNull();
    expect(normalizarDestinoQr("//ejemplo.es")).toBeNull();
    expect(normalizarDestinoQr("javascript:alert(1)")).toBeNull();
    expect(normalizarDestinoQr("/api/estado")).toBeNull();
  });

  it("rechaza vacíos, saltos de línea y cadenas largas", () => {
    expect(normalizarDestinoQr("")).toBeNull();
    expect(normalizarDestinoQr(null)).toBeNull();
    expect(normalizarDestinoQr("/mapa\n/otra")).toBeNull();
    expect(normalizarDestinoQr(`/${"a".repeat(500)}`)).toBeNull();
  });

  it("devuelve colores de impresión y pantalla", () => {
    expect(coloresQr("claro")).toEqual({ dark: "#06040c", light: "#ffffff" });
    expect(coloresQr("oscuro")).toEqual({ dark: "#f4ead5", light: "#06040c" });
  });
});
