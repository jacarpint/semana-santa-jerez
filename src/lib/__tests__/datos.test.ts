import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";

const HORA = /^\d{2}:\d{2}$/;

describe("dataset de cofradías", () => {
  it("mantiene las 46 fichas con el modelo de cabeza y cola", () => {
    expect(COFRADIAS).toHaveLength(46);
    for (const cofradia of COFRADIAS) {
      expect(cofradia.horario.salida).toMatch(HORA);
      expect(cofradia.horario.salidaUltimoPaso).toMatch(HORA);
      expect(cofradia.horario.carreraInicio).toMatch(HORA);
      expect(cofradia.horario.estacion).toMatch(HORA);
      expect(cofradia.horario.carreraFin).toMatch(HORA);
      expect(cofradia.horario.recogidaCruz).toMatch(HORA);
      expect(cofradia.horario.recogida).toMatch(HORA);

      expect(cofradia.recorrido.callesOficiales.length).toBeGreaterThan(0);
      expect(cofradia.controles.some((control) => control.id === "salida")).toBe(true);
      expect(cofradia.controles.some((control) => control.id === "entrada")).toBe(true);
    }
  });

  it("usa la carrera oficial real de Las Angustias", () => {
    const angustias = COFRADIAS.find((cofradia) => cofradia.slug === "las-angustias");
    expect(angustias).toBeDefined();
    expect(angustias!.horario).toMatchObject({
      salida: "18:50",
      salidaUltimoPaso: "19:02",
      carreraInicio: "20:25",
      carreraAsuncion: "21:45",
      estacion: "22:20",
      carreraFin: "22:30",
      recogidaCruz: "00:20",
      recogida: "00:35",
    });
  });
});
