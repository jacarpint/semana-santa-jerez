import { describe, expect, it } from "vitest";
import { COFRADIAS, getCofradia } from "../data/cofradias";
import { resumirAgenda, resumirCofradia } from "../data/resumen";
import { momentoDeJornada } from "../demo-clock";
import { getHorariosDelPunto, getPuntoHorario } from "../live/horarios-punto";
import {
  getLineaControl,
  posicionEnPalabras,
  tramoDeCalle,
} from "../live/linea-control";

const caridad = getCofradia("la-caridad")!;
const cuando = (hora: string) => momentoDeJornada("sabado-santo", hora);

describe("línea de control", () => {
  it("sabe qué control acaba de pasar y cuál viene", () => {
    const linea = getLineaControl(caridad, cuando("18:40"));
    expect(linea.estado).toBe("en-carrera");
    expect(linea.anterior?.id).toBe("aladro");
    expect(linea.siguiente?.id).toBe("asuncion");
    expect(linea.minutosParaSiguiente).toBe(39);
    expect(linea.horaSiguiente).toBe("19:19");
    expect(linea.pasandoAhora).toBeNull();
    expect(linea.paradas.find((p) => p.id === "salida")?.estado).toBe("pasado");
    expect(linea.paradas.find((p) => p.id === "asuncion")?.estado).toBe("siguiente");
  });

  it("mientras desfila por Aladro, está pasando por Aladro", () => {
    const linea = getLineaControl(caridad, cuando("18:20"));
    expect(linea.pasandoAhora?.id).toBe("aladro");
    expect(linea.siguiente?.id).toBe("asuncion");
  });

  it("marca el control por el que está pasando ahora", () => {
    const linea = getLineaControl(caridad, cuando("19:55"));
    expect(linea.pasandoAhora?.id).toBe("catedral");
    expect(linea.siguiente?.id).toBe("fueraCatedral");
    expect(linea.paradas.find((p) => p.id === "catedral")?.estado).toBe("pasando");
  });

  it("con dos controles solapados gana el primero y el siguiente es el futuro", () => {
    const linea = getLineaControl(caridad, cuando("20:10"));
    expect(linea.pasandoAhora?.id).toBe("catedral");
    expect(linea.paradas.find((p) => p.id === "fueraCatedral")?.estado).toBe("pasando");
    expect(linea.siguiente?.id).toBe("entrada");
    expect(linea.minutosParaSiguiente).toBe(60);
  });

  it("antes de salir el siguiente control es la salida", () => {
    const linea = getLineaControl(caridad, cuando("12:00"));
    expect(linea.estado).toBe("antes");
    expect(linea.enLaCalle).toBe(false);
    expect(linea.anterior).toBeNull();
    expect(linea.siguiente?.id).toBe("salida");
    expect(linea.minutosParaSiguiente).toBe(225);
    expect(posicionEnPalabras(linea)).toContain("Aún en el templo");
  });

  it("después de la recogida ya no queda ningún control", () => {
    const linea = getLineaControl(caridad, cuando("22:00"));
    expect(linea.estado).toBe("recogida");
    expect(linea.siguiente).toBeNull();
    expect(linea.paradas.every((p) => p.estado === "pasado")).toBe(true);
    expect(posicionEnPalabras(linea)).toBe("Ya recogida");
  });

  it("la versión ligera (agenda) calcula lo mismo que la ficha completa", () => {
    const cuando18 = cuando("18:20");
    const completa = getLineaControl(caridad, cuando18);
    const agenda = getLineaControl(resumirAgenda(caridad), cuando18);
    const resumen = getLineaControl(resumirCofradia(caridad), cuando18);

    for (const linea of [agenda, resumen]) {
      expect(linea.estado).toBe(completa.estado);
      expect(linea.anterior?.id).toBe(completa.anterior?.id);
      expect(linea.siguiente?.id).toBe(completa.siguiente?.id);
      expect(linea.minutosParaSiguiente).toBe(completa.minutosParaSiguiente);
      expect(linea.duracionPasoMin).toBe(completa.duracionPasoMin);
    }
  });

  it("solo la cofradía completa trae la calle actual", () => {
    const completa = getLineaControl(caridad, cuando("18:20"));
    const agenda = getLineaControl(resumirAgenda(caridad), cuando("18:20"));
    expect(completa.calleActual).toBeTruthy();
    expect(completa.calleSiguiente).toBeTruthy();
    expect(agenda.calleActual).toBeNull();
    expect(posicionEnPalabras(completa)).toMatch(/^Va por /);
  });

  it("el retraso desplaza las horas previstas sin tocar el programa", () => {
    const linea = getLineaControl(caridad, cuando("18:40"), { retrasoMin: 15 });
    expect(linea.siguiente?.horaCabeza).toBe("19:34");
    expect(linea.minutosParaSiguiente).toBe(54);
    expect(linea.retrasoMin).toBe(15);
    // El control publicado no se reescribe: sigue siendo el de las 19:19.
    const control = caridad.controles.find((c) => c.id === "asuncion")!;
    expect(control.horaCabeza).toBe("19:19");
  });

  it("el tramo de calle no repite la misma calle en los extremos", () => {
    const tramo = tramoDeCalle(
      [
        { nombre: "Salida", minuto: 0 },
        { nombre: "Calle Larga", minuto: 10 },
        { nombre: "Calle Larga", minuto: 20 },
        { nombre: "Plaza Aladro", minuto: 30 },
      ],
      20,
    );
    expect(tramo.calleActual).toBe("Calle Larga");
    expect(tramo.calleSiguiente).toBe("Plaza Aladro");
  });

  it("todas las cofradías tienen una línea coherente a cualquier hora", () => {
    for (const cofradia of COFRADIAS) {
      for (const hora of ["09:00", "18:00", "21:00", "23:59"]) {
        const linea = getLineaControl(cofradia, momentoDeJornada(cofradia.dia, hora));
        expect(linea.paradas.length).toBe(cofradia.controles.length);
        const horas = linea.paradas.map((p) => p.minutosParaCabeza);
        expect([...horas].sort((a, b) => a - b)).toEqual(horas);
      }
    }
  });
});

describe("ventana de paso por la Catedral", () => {
  it("el último paso sale de la Catedral, no llega: la ventana acaba a las 20:22", () => {
    const horarios = getHorariosDelPunto(
      COFRADIAS,
      getPuntoHorario("catedral")!,
      "sabado-santo",
      cuando("20:10"),
    );
    const caridadEnPunto = horarios.pasos.find((p) => p.slug === "la-caridad")!;
    expect(caridadEnPunto.horaCabeza).toBe("19:49");
    expect(caridadEnPunto.horaCola).toBe("20:22");
    expect(caridadEnPunto.pasandoAhora).toBe(true);
    expect(caridadEnPunto.fuente).toBe("oficial");
  });
});
