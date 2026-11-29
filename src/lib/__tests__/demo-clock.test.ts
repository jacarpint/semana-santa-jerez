import { describe, expect, it } from "vitest";
import {
  DEMO_DAYS,
  DEMO_YEAR,
  dayDate,
  dayIdOfDate,
  daysUntilNextSemanaSanta,
  easterDate,
  enSemanaDemo,
  isoDate,
  isSemanaSantaWeek,
  jornadaDeMomento,
  minutesOfDay,
  momentoDeJornada,
  momentoDeJornadaEnZona,
  nextSemanaSanta,
  palmSunday,
  timeFromMinutes,
  toHHMM,
} from "../demo-clock";
import { getVentana } from "../horario";
import type { Cofradia } from "../types";

describe("calendario litúrgico", () => {
  it("calcula correctamente el Domingo de Resurrección", () => {
    expect(isoDate(easterDate(2027))).toBe("2027-03-28");
    expect(isoDate(easterDate(2026))).toBe("2026-04-05");
    expect(isoDate(easterDate(2025))).toBe("2025-04-20");
    expect(isoDate(easterDate(2024))).toBe("2024-03-31");
    expect(isoDate(easterDate(2028))).toBe("2028-04-16");
  });

  it("el Domingo de Ramos es siete días antes", () => {
    expect(isoDate(palmSunday(2027))).toBe("2027-03-21");
  });

  it("la semana demo empieza el 21 de marzo de 2027", () => {
    expect(DEMO_YEAR).toBe(2027);
    expect(isoDate(dayDate("domingo-ramos"))).toBe("2027-03-21");
    expect(isoDate(dayDate("sabado-santo"))).toBe("2027-03-27");
    expect(isoDate(dayDate("domingo-resurreccion"))).toBe("2027-03-28");
    // 10 días: Sábado de Pasión + los 9 días de la Semana Santa.
    expect(DEMO_DAYS).toHaveLength(10);
    expect(isoDate(dayDate("sabado-pasion"))).toBe("2027-03-20");
  });

  it("distingue la madrugada del Viernes Santo", () => {
    expect(dayIdOfDate(new Date(2027, 2, 26, 2, 0))).toBe("madrugada");
    expect(dayIdOfDate(new Date(2027, 2, 26, 20, 0))).toBe("viernes-santo");
    expect(dayIdOfDate(new Date(2027, 2, 27, 21, 0))).toBe("sabado-santo");
  });

  it("delimita la temporada de demostración", () => {
    expect(enSemanaDemo(new Date(2027, 2, 20, 12, 0))).toBe(true);
    expect(enSemanaDemo(new Date(2027, 2, 28, 12, 0))).toBe(true);
    expect(enSemanaDemo(new Date(2027, 2, 27, 0, 20))).toBe(true);
    expect(enSemanaDemo(new Date(2027, 2, 19, 23, 59))).toBe(false);
    expect(enSemanaDemo(new Date(2027, 2, 29, 0, 0))).toBe(false);
    expect(enSemanaDemo(new Date(2026, 10, 20, 12, 0))).toBe(false);
  });

  it("interpreta las horas de madrugada dentro de la jornada correcta", () => {
    expect(isoDate(momentoDeJornada("sabado-santo", "21:10"))).toBe("2027-03-27");
    expect(toHHMM(momentoDeJornada("sabado-santo", "21:10"))).toBe("21:10");
    // La Piedad recoge a las 00:20 del domingo dentro de la jornada del sábado.
    expect(isoDate(momentoDeJornada("sabado-santo", "00:20"))).toBe("2027-03-28");
    expect(toHHMM(momentoDeJornada("sabado-santo", "00:20"))).toBe("00:20");
    // La Madrugada empieza a las 01:40 del viernes: no se desplaza.
    expect(isoDate(momentoDeJornada("madrugada", "02:00"))).toBe("2027-03-26");
    // Un mediodía sigue siendo el mismo día, aunque la salida sea a las 12:15.
    expect(isoDate(momentoDeJornada("sabado-pasion", "12:00"))).toBe("2027-03-20");
    expect(isoDate(momentoDeJornada("domingo-resurreccion", "00:20"))).toBe("2027-03-28");
  });

  it("mantiene la jornada mientras el cortejo sigue en la calle tras medianoche", () => {
    // La Piedad recoge a las 00:20 del domingo: sigue siendo Sábado Santo.
    expect(jornadaDeMomento(new Date(2027, 2, 28, 0, 20), "sabado-santo")).toBe("sabado-santo");
    // La Yedra recoge a las 11:30 del viernes: sigue siendo Madrugada.
    expect(jornadaDeMomento(new Date(2027, 2, 26, 7, 5), "madrugada")).toBe("madrugada");
    expect(jornadaDeMomento(new Date(2027, 2, 26, 11, 30), "madrugada")).toBe("madrugada");
    // La Soledad recoge a las 02:15 del sábado: sigue siendo Viernes Santo.
    expect(jornadaDeMomento(new Date(2027, 2, 27, 2, 15), "viernes-santo")).toBe("viernes-santo");
    // Fuera de la ventana se cae a la fecha civil, como antes.
    expect(jornadaDeMomento(new Date(2027, 2, 26, 16, 25), "madrugada")).toBe("viernes-santo");
    expect(jornadaDeMomento(new Date(2027, 2, 27, 21, 10))).toBe("sabado-santo");
  });

  it("no desplaza la hora de pared en el cambio de horario", () => {
    // El test solo protege de verdad si el entorno observa el cambio de hora;
    // vitest.config.mts fija TZ=Europe/Madrid como en producción.
    expect(new Date(2027, 0, 1).getTimezoneOffset()).not.toBe(
      new Date(2027, 6, 1).getTimezoneOffset(),
    );
    // El 28-mar-2027 es Domingo de Resurrección y también el cambio a CEST:
    // sumar minutos como milisegundos desde medianoche mostraba las 11:30.
    const resurreccion = momentoDeJornada("domingo-resurreccion", "10:30");
    expect(toHHMM(resurreccion)).toBe("10:30");
    expect(resurreccion.getHours()).toBe(10);
    expect(resurreccion.getMinutes()).toBe(30);
    // Compartir y reabrir el mismo momento debe ser idempotente.
    expect(
      toHHMM(momentoDeJornada("domingo-resurreccion", toHHMM(resurreccion))),
    ).toBe("10:30");
  });

  it("elige la jornada activa aunque la fecha civil ya haya cambiado", () => {
    // La Madrugada sigue hasta las 11:30; el Viernes Santo empieza por la tarde.
    expect(dayIdOfDate(new Date(2027, 2, 26, 7, 5))).toBe("madrugada");
    expect(dayIdOfDate(new Date(2027, 2, 26, 11, 30))).toBe("madrugada");
    expect(dayIdOfDate(new Date(2027, 2, 26, 12, 0))).toBe("viernes-santo");
    // El Viernes Santo recoge pasada la medianoche: a las 02:00 del sábado
    // sigue activo; a las 05:00 ya es Sábado Santo.
    expect(dayIdOfDate(new Date(2027, 2, 27, 2, 0))).toBe("viernes-santo");
    expect(dayIdOfDate(new Date(2027, 2, 27, 5, 0))).toBe("sabado-santo");
  });

  it("construye el instante en la zona de Jerez desde cualquier dispositivo", () => {
    // 21:10 del 27-mar-2027 en Madrid es CET (UTC+1).
    expect(momentoDeJornadaEnZona("sabado-santo", "21:10").toISOString()).toBe(
      "2027-03-27T20:10:00.000Z",
    );
    // 10:30 del 28-mar-2027 ya es CEST (UTC+2), tras el cambio de hora.
    expect(
      momentoDeJornadaEnZona("domingo-resurreccion", "10:30").toISOString(),
    ).toBe("2027-03-28T08:30:00.000Z");
  });

  it("calcula la cuenta atrás hasta el próximo Domingo de Ramos", () => {
    const desdeNoviembre = new Date(2026, 10, 20, 12, 0);
    expect(isoDate(nextSemanaSanta(desdeNoviembre).palmSunday)).toBe("2027-03-21");
    // Del 20-nov-2026 al 21-mar-2027 hay 121 días.
    expect(daysUntilNextSemanaSanta(desdeNoviembre)).toBe(121);
    // En plena Semana Santa la cuenta atrás es cero y apunta a la semana en curso.
    const enSemana = new Date(2027, 2, 25, 12, 0);
    expect(isoDate(nextSemanaSanta(enSemana).palmSunday)).toBe("2027-03-21");
    expect(daysUntilNextSemanaSanta(enSemana)).toBe(0);
    expect(isSemanaSantaWeek(enSemana)).toBe(true);
    // Pasada la semana, apunta a 2028 (Domingo de Ramos: 9 de abril).
    const despues = new Date(2027, 3, 5, 12, 0);
    expect(isoDate(nextSemanaSanta(despues).palmSunday)).toBe("2028-04-09");
    expect(isSemanaSantaWeek(despues)).toBe(false);
  });

  it("convierte horas y minutos sin perder el formato", () => {
    expect(minutesOfDay("23:30")).toBe(1410);
    expect(timeFromMinutes(1410)).toBe("23:30");
    expect(timeFromMinutes(1500)).toBe("01:00");
    expect(toHHMM(new Date(2027, 2, 27, 9, 5))).toBe("09:05");
  });
});

describe("ventana horaria de la cofradía", () => {
  const horario: Cofradia["horario"] = {
    salida: "21:10",
    salidaUltimoPaso: "21:30",
    carreraInicio: "22:15",
    estacion: "23:00",
    carreraFin: "23:30",
    recogidaCruz: "00:10",
    recogida: "00:20",
  };

  it("sitúa la recogida tras la medianoche dentro de la jornada", () => {
    const cofradia: Pick<Cofradia, "dia" | "horario"> = {
      dia: "sabado-santo",
      horario,
    };
    const ventana = getVentana(cofradia);
    expect(isoDate(ventana.salida)).toBe("2027-03-27");
    expect(isoDate(ventana.recogida)).toBe("2027-03-28");
    expect(toHHMM(ventana.recogida)).toBe("00:20");
    expect(ventana.duracionTotalMin).toBe(190);
  });

  it("no desplaza la ventana en el Domingo de Resurrección", () => {
    const cofradia: Pick<Cofradia, "dia" | "horario"> = {
      dia: "domingo-resurreccion",
      horario: {
        ...horario,
        salida: "10:30",
        salidaUltimoPaso: "10:45",
        carreraInicio: "11:30",
        estacion: "12:30",
        carreraFin: "13:00",
        recogidaCruz: "14:10",
        recogida: "14:30",
      },
    };
    const ventana = getVentana(cofradia);
    expect(toHHMM(ventana.salida)).toBe("10:30");
    expect(toHHMM(ventana.recogida)).toBe("14:30");
    expect(ventana.duracionTotalMin).toBe(240);
  });
});
