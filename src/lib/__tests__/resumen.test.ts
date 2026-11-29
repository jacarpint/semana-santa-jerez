import { describe, expect, it } from "vitest";
import { COFRADIAS, getCofradia } from "../data/cofradias";
import { resumirAgenda, resumirCofradia, resumirCofradias } from "../data/resumen";
import {
  getEstadoEnVivo,
  getEstadoResumen,
  getProximoHito,
} from "../simulator";

const HORAS = [0, 6, 12, 18, 23];

describe("resumen ligero de cofradías", () => {
  it("conserva los datos de tarjeta sin la geometría", () => {
    const cofradia = getCofradia("las-angustias")!;
    const resumen = resumirCofradia(cofradia);

    expect(resumen.numeroPasos).toBe(cofradia.pasos.length);
    expect(resumen.pasosNombres).toEqual(cofradia.pasos.map((paso) => paso.nombre));
    expect(resumen.horario).toBe(cofradia.horario);
    expect(resumen.duracionRecorridoMin).toBe(cofradia.recorrido.duracionTotalMin);
    expect(resumen).not.toHaveProperty("recorrido");
  });

  it("calcula el mismo estado que la cofradía completa en todo el día", () => {
    for (const cofradia of COFRADIAS) {
      const resumen = resumirCofradia(cofradia);
      for (const hora of HORAS) {
        const when = new Date(2027, 2, 21, hora, 0);
        const completo = getEstadoEnVivo(cofradia, when);
        const ligero = getEstadoResumen(resumen, when);

        expect(ligero.estado).toBe(completo.estado);
        expect(ligero.hitoActual).toBe(completo.hitoActual);
        expect(ligero.hitoSiguiente).toBe(completo.hitoSiguiente);
        expect(ligero.minutosParaSalida).toBe(completo.minutosParaSalida);
        expect(ligero.minutosParaRecogida).toBe(completo.minutosParaRecogida);
        expect(ligero.progreso).toBeCloseTo(completo.progreso, 6);
      }
    }
  });

  it("el progreso sigue el itinerario aunque se edite el horario", () => {
    const cofradia = getCofradia("las-angustias")!;
    const when = new Date(2027, 2, 21, 21, 0);
    const completo = getEstadoEnVivo(cofradia, when);
    // El panel puede cambiar la recogida sin tocar los hitos: el porcentaje
    // del marcador y el de la ficha deben seguir calculándose igual.
    const editado = {
      ...cofradia,
      horario: { ...cofradia.horario, recogida: "05:00", recogidaCruz: "04:45" },
    };
    const ligero = getEstadoResumen(resumirCofradia(editado), when);
    expect(ligero.progreso).toBeCloseTo(completo.progreso, 6);
  });

  it("la agenda de portada también calcula el estado y el próximo hito", () => {
    const cofradia = getCofradia("las-angustias")!;
    const agenda = resumirAgenda(cofradia);
    const when = new Date(2027, 2, 21, 20, 0);

    expect(getEstadoResumen(agenda, when).estado).toBe(
      getEstadoEnVivo(cofradia, when).estado,
    );

    const ligero = getProximoHito([agenda], when);
    const completo = getProximoHito([cofradia], when);
    expect(ligero?.descripcion).toBe(completo?.descripcion);
    expect(ligero?.hora.getTime()).toBe(completo?.hora.getTime());
  });

  it("resumir la lista completa mantiene el orden", () => {
    const resumenes = resumirCofradias(COFRADIAS);
    expect(resumenes).toHaveLength(COFRADIAS.length);
    expect(resumenes.map((c) => c.slug)).toEqual(COFRADIAS.map((c) => c.slug));
  });
});
