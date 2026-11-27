import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import { dayDate, minutesOfDay } from "../demo-clock";
import { getEstadoEnVivo } from "../simulator";
import { deteccionSellosCerca, RADIO_SELLO_CERCA_M } from "../passport";
import type { Cofradia, HitoRecorrido } from "../types";

/**
 * Auto-sello por cercanía.
 *
 * Las cofradías sintéticas permiten fijar posiciones y horas exactas para
 * comprobar radio, orden y estado; el último bloque usa el programa real para
 * verificar que la integración con `getEstadoEnVivo` no se rompe.
 */

const DIA = "domingo-ramos";

const TEMPLO: HitoRecorrido = { lat: 36.68, lon: -6.14, nombre: "Templo de prueba", minuto: 0 };
const ARENAL: HitoRecorrido = {
  lat: 36.6815,
  lon: -6.1383,
  nombre: "Plaza del Arenal",
  minuto: 40,
};
const ASUNCION: HitoRecorrido = {
  lat: 36.6833,
  lon: -6.1388,
  nombre: "Plaza de la Asunción",
  minuto: 70,
};

/** Hora local del día de prueba (Domingo de Ramos). */
function horaDelDia(hhmm: string): Date {
  const fecha = dayDate(DIA);
  fecha.setHours(Math.floor(minutesOfDay(hhmm) / 60), minutesOfDay(hhmm) % 60, 0, 0);
  return fecha;
}

/** Desplaza una coordenada al norte los metros indicados (1º ≈ 111 195 m). */
function alNorte(base: { lat: number; lon: number }, metros: number) {
  return { lat: base.lat + metros / 111_195, lon: base.lon };
}

/** Hito sintético a `metros` al norte del templo. */
function hitoAlNorte(nombre: string, metros: number, minuto = 10): HitoRecorrido {
  return { ...alNorte(TEMPLO, metros), nombre, minuto };
}

function cofradiaDePrueba(slug: string, hitos: HitoRecorrido[]): Cofradia {
  return {
    id: slug,
    slug,
    nombre: `Hermandad ${slug}`,
    nombreCorto: slug,
    dia: DIA,
    templo: "Templo de prueba",
    temploId: "arenal",
    colores: { tunica: "#ffffff", capirote: "#ffffff", acento: "#c9a227" },
    hermanos: 300,
    nazarenos: 320,
    pasos: [],
    horario: {
      salida: "17:00",
      salidaUltimoPaso: "17:20",
      carreraInicio: "18:00",
      estacion: "19:00",
      carreraFin: "19:40",
      recogidaCruz: "21:00",
      encierro: "21:30",
    },
    recorrido: {
      hitos,
      nombresCalles: [],
      callesOficiales: [],
      duracionTotalMin: 270,
    },
    controles: [
      {
        id: "salida",
        nombre: "Salida",
        tipo: "salida",
        horaCabeza: "17:00",
        horaCola: null,
        minutoCabeza: minutesOfDay("17:00"),
        minutoCola: null,
      },
      {
        id: "encierro",
        nombre: "Encierro",
        tipo: "encierro",
        horaCabeza: "21:30",
        horaCola: null,
        minutoCabeza: minutesOfDay("21:30"),
        minutoCola: null,
      },
    ],
    historia: "",
    curiosidades: [],
    puntosRecomendados: [],
    emblema: "✝️",
  };
}

describe("auto-sello por cercanía", () => {
  const enLaCalle = horaDelDia("18:30");

  it("detecta la cofradía cuando estás dentro del radio", () => {
    const cofradia = cofradiaDePrueba("la-entrega", [TEMPLO, ARENAL, ASUNCION]);
    const [deteccion, ...resto] = deteccionSellosCerca({
      posicion: { lat: ARENAL.lat, lon: ARENAL.lon },
      cofradias: [cofradia],
      when: enLaCalle,
    });

    expect(resto).toHaveLength(0);
    expect(deteccion.slug).toBe("la-entrega");
    expect(deteccion.nombreCorto).toBe("la-entrega");
    expect(deteccion.distanciaM).toBe(0);
    expect(deteccion.motivo).toContain("Plaza del Arenal");
    expect(deteccion.motivo).toMatch(/^Estás a 0 m del paso por /);
  });

  it("usa el templo (primer hito) como referencia de la salida", () => {
    const cofradia = cofradiaDePrueba("la-entrega", [TEMPLO, ARENAL]);
    const [deteccion] = deteccionSellosCerca({
      posicion: alNorte(TEMPLO, 40),
      cofradias: [cofradia],
      when: enLaCalle,
    });

    expect(deteccion.distanciaM).toBe(40);
    expect(deteccion.motivo).toBe("Estás a 40 m del templo de la-entrega");
  });

  it("descarta lo que queda fuera del radio", () => {
    const cofradia = cofradiaDePrueba("la-entrega", [TEMPLO, ARENAL]);
    const fuera = deteccionSellosCerca({
      posicion: alNorte(TEMPLO, RADIO_SELLO_CERCA_M + 10),
      cofradias: [cofradia],
      when: enLaCalle,
    });
    expect(fuera).toEqual([]);

    // El radio se puede ampliar explícitamente.
    const ampliado = deteccionSellosCerca({
      posicion: alNorte(TEMPLO, RADIO_SELLO_CERCA_M + 10),
      cofradias: [cofradia],
      when: enLaCalle,
      radioM: 200,
    });
    expect(ampliado).toHaveLength(1);
    expect(ampliado[0].distanciaM).toBeGreaterThan(RADIO_SELLO_CERCA_M);
  });

  it("no ofrece cofradías que no están en la calle", () => {
    const cofradia = cofradiaDePrueba("la-entrega", [TEMPLO, ARENAL]);
    const posicion = { lat: TEMPLO.lat, lon: TEMPLO.lon };

    // Antes de la salida.
    expect(
      deteccionSellosCerca({ posicion, cofradias: [cofradia], when: horaDelDia("16:00") }),
    ).toEqual([]);
    // Después del encierro.
    expect(
      deteccionSellosCerca({ posicion, cofradias: [cofradia], when: horaDelDia("22:00") }),
    ).toEqual([]);
  });

  it("ordena por distancia y no repite cofradías", () => {
    const candidatas = [
      cofradiaDePrueba("lejana", [hitoAlNorte("La Alameda", 100)]),
      cofradiaDePrueba("cercana", [hitoAlNorte("Plaza del Arenal", 20)]),
      cofradiaDePrueba("media", [hitoAlNorte("Calle Larga", 60)]),
    ];

    const detectadas = deteccionSellosCerca({
      posicion: TEMPLO,
      cofradias: candidatas,
      when: enLaCalle,
    });

    expect(detectadas.map((item) => item.slug)).toEqual(["cercana", "media", "lejana"]);
    expect(detectadas.map((item) => item.distanciaM)).toEqual([20, 60, 100]);
    expect(new Set(detectadas.map((item) => item.slug)).size).toBe(detectadas.length);
  });

  it("devuelve una lista vacía sin cofradías", () => {
    expect(
      deteccionSellosCerca({ posicion: TEMPLO, cofradias: [], when: enLaCalle }),
    ).toEqual([]);
  });

  it("funciona con el programa real: solo hermandades en la calle", () => {
    // Sábado Santo a las 21:10, el momento por defecto del reloj de la app.
    const when = new Date(dayDate("sabado-santo"));
    when.setHours(21, 10, 0, 0);

    const enLaCalle = COFRADIAS.filter((cofradia) => {
      const { estado } = getEstadoEnVivo(cofradia, when);
      return estado !== "antes" && estado !== "recogida";
    });
    expect(enLaCalle.length).toBeGreaterThan(0);

    const objetivo = enLaCalle[0];
    const hito = objetivo.recorrido.hitos[Math.min(2, objetivo.recorrido.hitos.length - 1)];
    const detectadas = deteccionSellosCerca({
      posicion: { lat: hito.lat, lon: hito.lon },
      cofradias: COFRADIAS,
      when,
    });

    expect(detectadas.some((item) => item.slug === objetivo.slug)).toBe(true);
    // Ninguna candidata puede estar fuera de la calle.
    const permitidas = new Set(enLaCalle.map((cofradia) => cofradia.slug));
    expect(detectadas.every((item) => permitidas.has(item.slug))).toBe(true);
  });
});
