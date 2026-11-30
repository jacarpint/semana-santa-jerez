import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import { momentoDeJornada } from "../demo-clock";
import {
  getHorariosDelPunto,
  getPuntoHorario,
  PUNTOS_HORARIO,
} from "../live/horarios-punto";

describe("horarios de paso por puntos", () => {
  it("los cinco puntos principales están definidos con coordenadas", () => {
    expect(PUNTOS_HORARIO).toHaveLength(5);
    for (const punto of PUNTOS_HORARIO) {
      expect(punto.posicion.lat).toBeGreaterThan(36);
      expect(punto.posicion.lon).toBeLessThan(0);
    }
    expect(getPuntoHorario("catedral")?.controlId).toBe("catedral");
    expect(getPuntoHorario("inexistente")).toBeUndefined();
  });

  it("usa los controles oficiales para Aladro y marca su procedencia", () => {
    const ahora = momentoDeJornada("sabado-santo", "21:10");
    const horarios = getHorariosDelPunto(
      COFRADIAS,
      getPuntoHorario("aladro")!,
      "sabado-santo",
      ahora,
    );
    expect(horarios.punto.id).toBe("aladro");
    expect(horarios.pasos.length).toBeGreaterThan(0);
    expect(horarios.pasos.every((paso) => paso.fuente === "oficial")).toBe(true);
    const ordenados = horarios.pasos.map((paso) => paso.minutosParaCabeza);
    expect([...ordenados].sort((a, b) => a - b)).toEqual(ordenados);
  });

  it("los puntos sin control oficial usan estimaciones", () => {
    const ahora = momentoDeJornada("sabado-santo", "21:10");
    const horarios = getHorariosDelPunto(
      COFRADIAS,
      getPuntoHorario("larga")!,
      "sabado-santo",
      ahora,
    );
    expect(horarios.pasos.length).toBeGreaterThan(0);
    expect(horarios.pasos.every((paso) => paso.fuente === "estimado")).toBe(true);
    expect(horarios.pasos[0]!.horaCabeza).toMatch(/^\d{2}:\d{2}$/);
  });

  it("respeta el día: la Madrugada no aparece en Sábado Santo", () => {
    const ahora = momentoDeJornada("sabado-santo", "21:10");
    const horarios = getHorariosDelPunto(
      COFRADIAS,
      getPuntoHorario("catedral")!,
      "sabado-santo",
      ahora,
    );
    expect(horarios.pasos.every((paso) => paso.dia === "sabado-santo")).toBe(true);
  });
});
