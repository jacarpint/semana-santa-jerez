import { describe, expect, it } from "vitest";
import { getSiteUrl } from "../site-url";

describe("URL canónica del sitio", () => {
  it("usa el dominio de producción si la variable está vacía", () => {
    expect(getSiteUrl("")).toBe("https://carrera-oficial-jerez.es");
    expect(getSiteUrl("   ")).toBe("https://carrera-oficial-jerez.es");
    expect(getSiteUrl(undefined)).toBe("https://carrera-oficial-jerez.es");
  });

  it("normaliza una URL con esquema y ruta", () => {
    expect(getSiteUrl("https://ejemplo.es/alguna/ruta")).toBe("https://ejemplo.es");
    expect(getSiteUrl("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("cae al dominio por defecto si la URL es inválida", () => {
    expect(getSiteUrl("ejemplo.es")).toBe("https://carrera-oficial-jerez.es");
    expect(getSiteUrl("no es una url")).toBe("https://carrera-oficial-jerez.es");
  });
});
