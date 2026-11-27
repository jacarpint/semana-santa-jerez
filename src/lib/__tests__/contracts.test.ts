import { describe, expect, it } from "vitest";
import {
  CofradiaDetalleSchema,
  CofradiaResumenSchema,
  CofradiaSchema,
  CofradiasListadoSchema,
  CortesSchema,
  MapaSchema,
  NotificacionSchema,
  NotificacionesSchema,
  PosicionesSchema,
  validar,
  validarRespuesta,
  type ResultadoValidacion,
} from "../api/contracts";
import { getCortesActivos } from "../cortes";
import { COFRADIAS } from "../data/cofradias";
import { resumirAgenda, resumirCofradia } from "../data/resumen";
import { cortesConTrazado } from "../data/streets";
import { getVentana } from "../horario";
import { getNotificaciones } from "../notifications/engine";
import { getEstadoEnVivo } from "../simulator";
import type { Cofradia } from "../types";

/**
 * Fixtures mínimas con datos reales del dataset: no se inventan fichas, se
 * recorta una de verdad para que el contrato se pruebe contra lo que se sirve.
 */
const cofradia = COFRADIAS[0];

/** Copia profunda tipada para no mutar el dataset entre pruebas. */
function clonar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}

/** Proyección exacta que construye `GET /api/cofradias` sin `id`. */
function listadoDesde(c: Cofradia) {
  return {
    id: c.id,
    slug: c.slug,
    nombre: c.nombre,
    nombreCorto: c.nombreCorto,
    dia: c.dia,
    templo: c.templo,
    colores: c.colores,
    emblema: c.emblema,
    hermanos: c.hermanos,
    nazarenos: c.nazarenos,
    pasos: c.pasos.map((paso) => ({ id: paso.id, nombre: paso.nombre, tipo: paso.tipo })),
    horario: c.horario,
    duracionMin: c.recorrido.duracionTotalMin,
  };
}

const posicion = {
  id: cofradia.id,
  slug: cofradia.slug,
  nombre: cofradia.nombreCorto,
  dia: cofradia.dia,
  estado: "en-carrera" as const,
  posicion: { lat: 36.6823, lon: -6.1382 },
  cola: null,
  progreso: 0.42,
  hitoSiguiente: "Catedral",
  minutosParaSalida: 0,
  minutosParaEncierro: 96,
  horario: cofradia.horario,
  ventana: {
    salida: "2027-03-21T16:20:00.000Z",
    salidaUltimoPaso: "2027-03-21T16:48:00.000Z",
    estacion: "2027-03-21T20:20:00.000Z",
    recogidaCruz: "2027-03-22T00:00:00.000Z",
    encierro: "2027-03-22T01:00:00.000Z",
  },
};

const corte = {
  id: `corte-${cofradia.id}`,
  calle: "Calle Larga, Plaza del Arenal",
  edgeIds: ["e-arenal-larga", "e-larga-catedral"],
  geometria: [
    { lat: 36.6823, lon: -6.1382 },
    { lat: 36.6831, lon: -6.1369 },
  ],
  inicio: "21:10",
  fin: "02:00",
  motivo: `Paso de ${cofradia.nombreCorto}`,
  cofradiaIds: [cofradia.id],
  fijo: false,
  hasta: "21:20",
  cofradiaNombre: cofradia.nombreCorto,
  tramos: [
    [
      { lat: 36.6823, lon: -6.1382 },
      { lat: 36.6831, lon: -6.1369 },
    ],
  ],
};

const notificacion = {
  id: `${cofradia.slug}-salida-1790000000000`,
  tipo: "salida" as const,
  titulo: `${cofradia.nombreCorto} sale a la calle`,
  cuerpo: "En 30 min.",
  prioridad: "media" as const,
  fecha: "2027-03-21T16:20:00.000Z",
  cofradiaSlug: cofradia.slug,
  href: `/cofradias/${cofradia.slug}`,
};

describe("Contrato de cofradías", () => {
  it("acepta y devuelve la ficha completa tipada como Cofradia", () => {
    const ficha: Cofradia = validar(CofradiaSchema, clonar(cofradia));
    expect(ficha.slug).toBe(cofradia.slug);
    expect(ficha.recorrido.hitos.length).toBeGreaterThan(0);
  });

  it("hace ida y vuelta por JSON sin perder la forma", () => {
    const primera = CofradiaSchema.parse(clonar(cofradia));
    const segunda = CofradiaSchema.parse(JSON.parse(JSON.stringify(primera)));
    expect(segunda).toEqual(primera);
  });

  it("rechaza una ficha sin campo obligatorio o con un tipo erróneo", () => {
    const sinHorario = clonar(cofradia) as Partial<Cofradia>;
    delete sinHorario.horario;
    expect(CofradiaSchema.safeParse(sinHorario).success).toBe(false);

    const hermanosMal = { ...clonar(cofradia), hermanos: "muchos" };
    expect(CofradiaSchema.safeParse(hermanosMal).success).toBe(false);
  });

  it("valida el resumen que se manda a los componentes de cliente", () => {
    const resumen = resumirCofradia(cofradia);
    expect(CofradiaResumenSchema.safeParse(resumen).success).toBe(true);
    expect(resumen.numeroPasos).toBe(cofradia.pasos.length);
  });

  it("valida el listado ligero del endpoint", () => {
    const listado = {
      source: "demo" as const,
      version: null,
      aviso: "Horarios base del programa oficial 2026, aplicados al calendario de 2027.",
      total: 1,
      cofradias: [listadoDesde(cofradia)],
    };
    expect(CofradiasListadoSchema.safeParse(listado).success).toBe(true);

    // La proyección es cerrada hacia dentro: si falta un campo que el listado
    // sí envía, el contrato falla aunque el resto de la ficha sea válida.
    const sinDuracion = clonar(listado) as {
      cofradias: Record<string, unknown>[];
    };
    delete sinDuracion.cofradias[0].duracionMin;
    expect(CofradiasListadoSchema.safeParse(sinDuracion).success).toBe(false);
  });

  it("valida el detalle envuelto con horasDePaso", () => {
    const detalle = {
      source: "demo" as const,
      version: 3,
      cofradia: {
        ...clonar(cofradia),
        horasDePaso: [{ nombre: "Salida de la cruz de guía", hora: "17:20", minuto: 0 }],
      },
    };
    expect(CofradiaDetalleSchema.safeParse(detalle).success).toBe(true);

    const sinHoras = { source: "demo", version: 3, cofradia: clonar(cofradia) };
    expect(CofradiaDetalleSchema.safeParse(sinHoras).success).toBe(false);
  });
});

describe("Contrato de posiciones", () => {
  it("acepta el sobre completo y lo hace ida y vuelta", () => {
    const cuerpo = {
      source: "simulated",
      mode: "demo",
      version: null,
      generatedAt: "2027-03-21T21:10:00.000Z",
      at: "2027-03-21T21:10:00.000Z",
      dia: cofradia.dia,
      hora: "21:10",
      resumen: { total: 1, enLaCalle: 1, enCarrera: 1 },
      cofradias: [posicion],
    };
    const primera = PosicionesSchema.parse(cuerpo);
    const segunda = PosicionesSchema.parse(JSON.parse(JSON.stringify(primera)));
    expect(segunda).toEqual(primera);
  });

  it("rechaza progreso fuera de rango y falta de instante", () => {
    const base = {
      source: "simulated",
      mode: "demo",
      version: null,
      generatedAt: "2027-03-21T21:10:00.000Z",
      at: "2027-03-21T21:10:00.000Z",
      dia: cofradia.dia,
      hora: "21:10",
      resumen: { total: 1, enLaCalle: 1, enCarrera: 0 },
      cofradias: [{ ...posicion, progreso: 1.5 }],
    };
    expect(PosicionesSchema.safeParse(base).success).toBe(false);

    const sinAt = { ...base, at: undefined, cofradias: [posicion] };
    expect(PosicionesSchema.safeParse(sinAt).success).toBe(false);
  });
});

describe("Contrato de cortes", () => {
  const sobre = {
    source: "simulated",
    at: "2027-03-21T21:10:00.000Z",
    dia: "sabado-santo" as const,
    hora: "21:10",
    total: 1,
    margenCorteMin: 10,
    cortes: [corte],
  };

  it("acepta el sobre con margen y sin él", () => {
    expect(CortesSchema.safeParse(sobre).success).toBe(true);

    const sinMargen = clonar(sobre) as Partial<typeof sobre>;
    delete sinMargen.margenCorteMin;
    expect(CortesSchema.safeParse(sinMargen).success).toBe(true);
  });

  it("rechaza una hora imposible o la falta de reapertura", () => {
    expect(
      CortesSchema.safeParse({ ...sobre, cortes: [{ ...corte, inicio: "25:00" }] }).success,
    ).toBe(false);

    const sinHasta = clonar(corte) as Partial<typeof corte>;
    delete sinHasta.hasta;
    expect(CortesSchema.safeParse({ ...sobre, cortes: [sinHasta] }).success).toBe(false);
  });
});

describe("Contrato del mapa", () => {
  it("acepta la agenda semanal, los puntos y las cofradías del día", () => {
    const mapa = {
      day: cofradia.dia,
      fecha: "2027-03-21",
      source: "demo" as const,
      version: null,
      cofradias: [clonar(cofradia)],
      puntos: [
        {
          punto: {
            id: "p-arenal",
            nombre: "Plaza del Arenal",
            tipo: "plaza" as const,
            descripcion: "Centro de la ciudad.",
            lat: 36.6815,
            lon: -6.1377,
          },
          recomendado: {
            id: "rec-arenal",
            pointId: "p-arenal",
            cofradias: [cofradia.slug],
            porque: "Paso de todos los cortejos.",
            consejo: "Llega con antelación.",
            aforo: "alto" as const,
          },
        },
      ],
      agenda: [resumirAgenda(cofradia)],
    };
    expect(MapaSchema.safeParse(mapa).success).toBe(true);
  });
});

describe("Contrato de avisos in-app", () => {
  it("acepta una notificación y el array acotado", () => {
    expect(NotificacionSchema.safeParse(notificacion).success).toBe(true);
    expect(NotificacionesSchema.safeParse([notificacion]).success).toBe(true);
  });

  it("rechaza prioridad desconocida y falta de identificador", () => {
    expect(
      NotificacionSchema.safeParse({ ...notificacion, prioridad: "urgente" }).success,
    ).toBe(false);

    const sinId = clonar(notificacion) as Partial<typeof notificacion>;
    delete sinId.id;
    expect(NotificacionSchema.safeParse(sinId).success).toBe(false);
  });
});

describe("Los contratos aceptan el dataset completo", () => {
  /** Instante del Sábado Santo de 2027 con cortejos en la calle. */
  const momento = new Date("2027-03-27T21:10:00.000Z");

  it("valida el listado de las 46 cofradías tal y como lo proyecta la ruta", () => {
    const listado = {
      source: "demo" as const,
      version: null,
      aviso: "Datos de demostración.",
      total: COFRADIAS.length,
      cofradias: COFRADIAS.map((c) => listadoDesde(c)),
    };
    const validado = CofradiasListadoSchema.safeParse(listado);
    expect(validado.success, validado.success ? "" : JSON.stringify(validado.error.issues.slice(0, 3))).toBe(
      true,
    );
    expect(listado.cofradias).toHaveLength(46);
  });

  it("valida las posiciones de las 46 cofradías en un instante real", () => {
    const cofradias = COFRADIAS.map((c) => {
      const vivo = getEstadoEnVivo(c, momento);
      const ventana = getVentana(c);
      return {
        id: c.id,
        slug: c.slug,
        nombre: c.nombreCorto,
        dia: c.dia,
        estado: vivo.estado,
        posicion: vivo.posicion,
        cola: vivo.cola,
        progreso: Number(vivo.progreso.toFixed(3)),
        hitoSiguiente: vivo.hitoSiguiente,
        minutosParaSalida: vivo.minutosParaSalida,
        minutosParaEncierro: vivo.minutosParaEncierro,
        horario: { ...c.horario },
        ventana: {
          salida: ventana.salida.toISOString(),
          salidaUltimoPaso: ventana.salidaUltimoPaso.toISOString(),
          estacion: ventana.estacion.toISOString(),
          recogidaCruz: ventana.recogidaCruz.toISOString(),
          encierro: ventana.encierro.toISOString(),
        },
      };
    });
    const cuerpo = {
      source: "simulated",
      mode: "demo",
      version: null,
      generatedAt: momento.toISOString(),
      at: momento.toISOString(),
      dia: "sabado-santo" as const,
      hora: "22:10",
      resumen: {
        total: cofradias.length,
        enLaCalle: cofradias.filter((c) =>
          ["en-la-calle", "en-carrera", "volviendo"].includes(c.estado),
        ).length,
        enCarrera: cofradias.filter((c) => c.estado === "en-carrera").length,
      },
      cofradias,
    };
    const validado = PosicionesSchema.safeParse(cuerpo);
    expect(validado.success, validado.success ? "" : JSON.stringify(validado.error.issues.slice(0, 3))).toBe(
      true,
    );
  });

  it("valida los cortes activos con su trazado y margen", () => {
    const cortes = cortesConTrazado(getCortesActivos(momento, COFRADIAS, 10));
    const cuerpo = {
      source: "simulated",
      at: momento.toISOString(),
      dia: "sabado-santo" as const,
      hora: "22:10",
      total: cortes.length,
      margenCorteMin: 10,
      cortes,
    };
    const validado = CortesSchema.safeParse(cuerpo);
    expect(validado.success, validado.success ? "" : JSON.stringify(validado.error.issues.slice(0, 3))).toBe(
      true,
    );
    // En plena tarde del Sábado Santo hay carrera oficial y cortejos: si el
    // dataset cambia y no hay cortes, este test avisa de que el fixture dejó
    // de representar la realidad.
    expect(cortes.length).toBeGreaterThan(1);
  });

  it("valida los avisos que produce el motor para una favorita", () => {
    const notificaciones = getNotificaciones({
      now: new Date(getVentana(cofradia).salida.getTime() - 10 * 60_000),
      favoritos: [cofradia.slug],
      weather: null,
      cofradias: COFRADIAS,
    });
    const validado = NotificacionesSchema.safeParse(notificaciones);
    expect(validado.success, validado.success ? "" : JSON.stringify(validado.error.issues.slice(0, 3))).toBe(
      true,
    );
    expect(notificaciones.length).toBeGreaterThan(0);
  });
});

describe("Helpers de validación", () => {
  it("validar lanza con la ruta y el motivo", () => {
    expect(() => validar(NotificacionSchema, {})).toThrow(/id: /);
  });

  it("validarRespuesta devuelve el detalle sin lanzar", () => {
    const resultado: ResultadoValidacion<unknown> = validarRespuesta(NotificacionSchema, {
      ...notificacion,
      tipo: "desconocido",
    });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.detalle).toContain("tipo");
  });

  it("validarRespuesta devuelve los datos tipados cuando todo cuadra", () => {
    const resultado = validarRespuesta(NotificacionSchema, notificacion);
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.datos.id).toBe(notificacion.id);
  });
});
