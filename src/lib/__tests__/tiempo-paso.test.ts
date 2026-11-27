import { describe, expect, it } from "vitest";
import { getCofradia } from "../data/cofradias";
import { getVentana } from "../horario";
import {
  getPasosPorPunto,
  recomendarLlegada,
  type PasoPorPunto,
} from "../live/tiempo-paso";

const domingoRamos = (hhmm: string): Date => {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2027, 2, 21, h, m, 0, 0);
};

describe("tiempo de paso por un punto", () => {
  const cofradia = getCofradia("las-angustias")!;

  it("encuentra la cofradía y calcula la hora de la cabeza en un hito del recorrido", () => {
    const hito = cofradia.recorrido.hitos.find((punto) => punto.nombre === "Plaza Aladro")!;
    const pasos = getPasosPorPunto([cofradia], hito, domingoRamos("17:00"));

    expect(pasos).toHaveLength(1);
    const ventana = getVentana(cofradia);
    expect(pasos[0].cabeza.getTime()).toBe(ventana.salida.getTime() + hito.minuto * 60_000);
    expect(pasos[0].cola.getTime() - pasos[0].cabeza.getTime()).toBe(
      (cofradia.tiempoPasoMin ?? 0) * 60_000,
    );
    expect(pasos[0].lugar).toBe("Plaza Aladro");
  });

  it("marca como pasando ahora el intervalo entre cabeza y cola", () => {
    const hito = cofradia.recorrido.hitos.find((punto) => punto.nombre === "Plaza Aladro")!;
    const ventana = getVentana(cofradia);
    const cuandoPasa = new Date(ventana.salida.getTime() + (hito.minuto + 2) * 60_000);
    const [paso] = getPasosPorPunto([cofradia], hito, cuandoPasa);

    expect(paso.pasandoAhora).toBe(true);
    expect(paso.yaPasado).toBe(false);
  });

  it("ignora puntos que no están cerca del recorrido", () => {
    const lejos = { lat: 36.7, lon: -6.2 };
    expect(getPasosPorPunto([cofradia], lejos, domingoRamos("17:00"))).toEqual([]);
  });
});

describe("recomendación de llegada", () => {
  const cofradia = getCofradia("las-angustias")!;

  const base: PasoPorPunto = {
    cofradia,
    distanciaM: 8,
    lugar: "Plaza Aladro",
    cabeza: domingoRamos("21:00"),
    cola: domingoRamos("21:12"),
    minutosParaCabeza: 60,
    minutosParaCola: 72,
    pasandoAhora: false,
    yaPasado: false,
    duracionCortejoMin: 12,
  };

  it("propone la hora de salida cuando sobra tiempo", () => {
    const recomendacion = recomendarLlegada(base, 15);
    expect(recomendacion.tono).toBe("verde");
    expect(recomendacion.titulo).toBe("Sal a las 20:40");
  });

  it("avisa de salir ya cuando el margen es corto", () => {
    expect(
      recomendarLlegada({ ...base, minutosParaCabeza: 12, minutosParaCola: 24 }, 10).titulo,
    ).toBe("Sal ahora");
  });

  it("acepta llegar mientras desfila la cola", () => {
    const recomendacion = recomendarLlegada(
      { ...base, minutosParaCabeza: 10, minutosParaCola: 22 },
      15,
    );
    expect(recomendacion.tono).toBe("ambar");
    expect(recomendacion.titulo).toContain("mientras pasa");
  });

  it("dice claramente que no se llega", () => {
    const recomendacion = recomendarLlegada(
      { ...base, minutosParaCabeza: -5, minutosParaCola: 7 },
      15,
    );
    expect(recomendacion.tono).toBe("rojo");
    expect(recomendacion.titulo).toBe("No llegas a tiempo");
  });

  it("no recomienda nada si el cortejo ya pasó", () => {
    expect(
      recomendarLlegada(
        { ...base, minutosParaCabeza: -30, minutosParaCola: -18, yaPasado: true },
        10,
      ).titulo,
    ).toBe("Ya ha pasado");
  });

  it("sin ruta calculada solo informa de la hora de paso", () => {
    expect(recomendarLlegada(base, null).titulo).toBe("Pasa a las 21:00");
  });
});
