import { describe, expect, it } from "vitest";
import { urlSuscripcionICS, urlWebcal } from "../calendar-subscription";

describe("suscripción ICS", () => {
  it("construye la URL https con los slugs codificados", () => {
    expect(urlSuscripcionICS("https://carrera-oficial-jerez.es/", ["la-entrega", "las-angustias"])).toBe(
      "https://carrera-oficial-jerez.es/api/calendario?cofradias=la-entrega%2Clas-angustias&suscribir=1",
    );
  });

  it("usa el origen actual sin barra final duplicada", () => {
    expect(urlSuscripcionICS("http://localhost:3000", ["la-entrega"])).toBe(
      "http://localhost:3000/api/calendario?cofradias=la-entrega&suscribir=1",
    );
  });

  it("convierte a webcal para iOS y macOS", () => {
    expect(urlWebcal("https://ejemplo.es/api/calendario?x=1")).toBe(
      "webcal://ejemplo.es/api/calendario?x=1",
    );
    expect(urlWebcal("http://localhost:3000/api/calendario")).toBe(
      "webcal://localhost:3000/api/calendario",
    );
  });
});
