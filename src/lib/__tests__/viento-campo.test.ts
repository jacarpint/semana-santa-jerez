import { describe, expect, it } from "vitest";
import { colorViento, type VientoPunto } from "../weather-layers";
import { crearCampoViento, muestrearViento, vientoEn } from "../viento-campo";

const CAJA = { oeste: -6.24, este: -6.02, sur: 36.6, norte: 36.78 };

/** Rejilla uniforme de viento del suroeste (225°), 30 km/h. */
function rejilla(ancho = 5): VientoPunto[] {
  const puntos: VientoPunto[] = [];
  for (let i = 0; i < ancho; i += 1) {
    for (let j = 0; j < ancho; j += 1) {
      puntos.push({
        lat: CAJA.sur + ((CAJA.norte - CAJA.sur) * i) / (ancho - 1),
        lon: CAJA.oeste + ((CAJA.este - CAJA.oeste) * j) / (ancho - 1),
        dir: 225,
        viento: 30,
        rachas: 50,
      });
    }
  }
  return puntos;
}

describe("campo de viento", () => {
  it("devuelve el valor exacto en un punto de la rejilla", () => {
    const punto = rejilla()[3]!;
    const muestra = vientoEn(rejilla(), punto.lat, punto.lon);
    expect(muestra).not.toBeNull();
    expect(muestra!.dir).toBeCloseTo(225, 4);
    expect(muestra!.viento).toBeCloseTo(30, 4);
  });

  it("interpola el campo y orienta la partícula hacia donde sopla", () => {
    const campo = crearCampoViento(rejilla(), CAJA, 24, 24);
    expect(campo).not.toBeNull();

    const muestra = muestrearViento(campo!, 36.69, -6.13);
    expect(muestra.velocidad).toBeCloseTo(30, 3);
    // Viento del suroeste: viaja hacia el noreste (este y norte positivos).
    expect(muestra.u).toBeGreaterThan(0);
    expect(muestra.v).toBeGreaterThan(0);
  });

  it("sin puntos no hay campo", () => {
    expect(crearCampoViento([], CAJA)).toBeNull();
  });
});

describe("escala de color del viento", () => {
  it("respeta los extremos de la rampa", () => {
    expect(colorViento(0)).toBe("rgb(125, 211, 252)");
    expect(colorViento(200)).toBe("#fb923c");
  });
});
