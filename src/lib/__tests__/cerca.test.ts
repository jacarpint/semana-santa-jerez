import { describe, expect, it } from "vitest";
import {
  descripcionDistancia,
  direccionCardinal,
  formatearDistancia,
  ordenarPorCercania,
  puntoCercano,
} from "../cerca";
import type { CofradiaCercaEntrada } from "../cerca";

const USUARIO = { lat: 36.68, lon: -6.14 };
const CERCA = { lat: 36.681, lon: -6.14 }; // ~111 m al norte
const MEDIA = { lat: 36.69, lon: -6.14 }; // ~1,1 km al norte
const LEJOS = { lat: 36.72, lon: -6.14 }; // ~4,4 km al norte

function cofradia(
  slug: string,
  posicion: { lat: number; lon: number } | null,
  cola: { lat: number; lon: number } | null = null,
): CofradiaCercaEntrada {
  return { slug, nombre: slug, estado: "en-la-calle", posicion, cola };
}

describe("radar de calle", () => {
  it("formatea metros y kilómetros", () => {
    expect(formatearDistancia(324)).toBe("320 m");
    expect(formatearDistancia(999)).toBe("1,0 km");
    expect(formatearDistancia(1004)).toBe("1,0 km");
    expect(formatearDistancia(1456)).toBe("1,5 km");
    expect(formatearDistancia(Number.NaN)).toBe("—");
  });

  it("convierte rumbos en puntos cardinales", () => {
    expect(direccionCardinal(0)).toBe("norte");
    expect(direccionCardinal(44)).toBe("noreste");
    expect(direccionCardinal(90)).toBe("este");
    expect(direccionCardinal(180)).toBe("sur");
    expect(direccionCardinal(350)).toBe("norte");
    expect(direccionCardinal(-90)).toBe("oeste");
  });

  it("elige la cabeza o la cola más cercana", () => {
    expect(puntoCercano(CERCA, null, USUARIO)).toEqual(CERCA);
    expect(puntoCercano(null, null, USUARIO)).toBeNull();
    expect(puntoCercano(MEDIA, CERCA, USUARIO)).toEqual(CERCA);
  });

  it("ordena por distancia y filtra por radio", () => {
    const cercanas = ordenarPorCercania(
      [cofradia("media", MEDIA), cofradia("cerca", CERCA), cofradia("lejos", LEJOS)],
      USUARIO,
      1500,
    );
    expect(cercanas.map((item) => item.cofradia.slug)).toEqual(["cerca", "media"]);
    expect(cercanas[0].distancia).toBeCloseTo(111, 0);
    expect(cercanas[0].rumbo).toBeCloseTo(0, 0);
  });

  it("excluye cofradías sin posición y acepta la cola como referencia", () => {
    expect(ordenarPorCercania([cofradia("parada", null)], USUARIO)).toEqual([]);

    const conCola = ordenarPorCercania([cofradia("cola", null, CERCA)], USUARIO, 500);
    expect(conCola).toHaveLength(1);
    expect(conCola[0].distancia).toBeCloseTo(111, 0);
  });

  it("describe la distancia con dirección", () => {
    expect(descripcionDistancia(324, 0)).toBe("A 320 m al norte");
    expect(descripcionDistancia(1500, 90)).toBe("A 1,5 km al este");
  });
});
