import { describe, expect, it } from "vitest";
import { recolorearRadar, type ImagenRgba } from "../radar-image";

function imagen(pixeles: number[][]): ImagenRgba {
  const data = new Uint8ClampedArray(pixeles.length * 4);
  pixeles.forEach((pixel, i) => data.set(pixel, i * 4));
  return { width: pixeles.length, height: 1, data };
}

describe("recoloreado del radar de AEMET", () => {
  it("hace transparente el fondo gris y conserva la lluvia", () => {
    const img = imagen([
      [239, 242, 249, 178], // fondo del compuesto
      [0, 0, 252, 178], // azul intenso
      [0, 148, 252, 178], // azul claro
      [0, 0, 0, 0], // sin dato
    ]);

    const lluvia = recolorearRadar(img);

    expect(lluvia).toBe(2);
    expect(img.data[3]).toBe(0); // fondo transparente
    expect(img.data[7]).toBeGreaterThan(0); // azul intenso visible
    expect(img.data[11]).toBeGreaterThan(0); // azul claro visible
    expect(img.data[15]).toBe(0); // lo ya transparente sigue igual
  });

  it("sube la opacidad con la intensidad de la escala", () => {
    const img = imagen([
      [0, 148, 252, 178], // nivel 1
      [0, 192, 0, 178], // nivel 5
      [255, 0, 0, 178], // nivel 10
    ]);

    recolorearRadar(img);

    const alfa1 = img.data[3]!;
    const alfa5 = img.data[7]!;
    const alfa10 = img.data[11]!;
    expect(alfa5).toBeGreaterThan(alfa1);
    expect(alfa10).toBeGreaterThan(alfa5);
    // El rojo se pinta con la rampa cálida de la app, no con el rojo puro.
    expect(img.data[8]).toBe(239);
    expect(img.data[9]).toBe(68);
  });

  it("asigna a un color desconocido el nivel conocido más parecido", () => {
    const img = imagen([[0, 0, 250, 178]]);

    expect(recolorearRadar(img)).toBe(1);
    expect(img.data[3]).toBeGreaterThan(0);
  });

  it("trata los grises claros como fondo aunque no sean exactos", () => {
    const img = imagen([[230, 231, 232, 178]]);

    expect(recolorearRadar(img)).toBe(0);
    expect(img.data[3]).toBe(0);
  });
});
