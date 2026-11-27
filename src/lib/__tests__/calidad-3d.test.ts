import { describe, expect, it } from "vitest";
import {
  perfilCalidad,
  siguienteResolucionAuto,
  type EstadoAuto,
} from "../three-d/calidad";
import { maxNazarenosPara } from "../three-d/plan";

describe("calidad de la escena 3D", () => {
  it("define perfiles de alta, auto y baja", () => {
    expect(perfilCalidad("alta", 1280).factorNazarenos).toBe(1.15);
    expect(perfilCalidad("auto", 1280).resolucion).toBe(1);
    const baja = perfilCalidad("baja", 1280);
    expect(baja.factorNazarenos).toBe(0.55);
    expect(baja.resolucion).toBe(0.7);
    expect(baja.bloom).toBe(false);
  });

  it("desactiva bloom en pantallas estrechas en alta y auto", () => {
    expect(perfilCalidad("auto", 500).bloom).toBe(false);
    expect(perfilCalidad("alta", 500).bloom).toBe(false);
    expect(perfilCalidad("auto", 1280).bloom).toBe(true);
  });

  it("baja la resolución tras tres muestras por debajo de 24 fps", () => {
    let estado: EstadoAuto = { resolucion: 1, muestrasBajas: 0, muestrasAltas: 0 };
    estado = siguienteResolucionAuto(20, estado);
    estado = siguienteResolucionAuto(18, estado);
    expect(estado.resolucion).toBe(1);
    estado = siguienteResolucionAuto(22, estado);
    expect(estado.resolucion).toBe(0.7);
    expect(estado.muestrasBajas).toBe(0);
  });

  it("recupera la resolución con seis muestras por encima de 50 fps", () => {
    let estado: EstadoAuto = { resolucion: 0.7, muestrasBajas: 0, muestrasAltas: 0 };
    for (let i = 0; i < 5; i++) estado = siguienteResolucionAuto(60, estado);
    expect(estado.resolucion).toBe(0.7);
    estado = siguienteResolucionAuto(60, estado);
    expect(estado.resolucion).toBe(0.85);
    for (let i = 0; i < 6; i++) estado = siguienteResolucionAuto(60, estado);
    expect(estado.resolucion).toBe(1);
  });

  it("ajusta el tope de nazarenos al perfil y a la pantalla", () => {
    expect(maxNazarenosPara(1280, 1)).toBe(320);
    expect(maxNazarenosPara(1280, 0.55)).toBe(176);
    expect(maxNazarenosPara(1280, 1.15)).toBe(360);
    expect(maxNazarenosPara(500, 0.55)).toBe(94);
    expect(maxNazarenosPara(1280, 0.1)).toBe(112);
  });
});
