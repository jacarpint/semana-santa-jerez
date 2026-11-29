import { describe, expect, it } from "vitest";
import { COFRADIAS, COFRADIA_DAYS, getCofradia, getCofradiasByDay, getResumenSemana } from "../data/cofradias";
import { getVentana, duracionCortejoMin } from "../horario";
import { reservaPasosMin } from "../cortejo";
import {
  getCofradiasEnLaCalle,
  getEstadoEnVivo,
  getNazarenoPositions,
  getPosicionesPasos,
  getProximoHito,
  posicionEnMinuto,
} from "../simulator";
import { dayDate } from "../demo-clock";

const fechaDe = (slug: string, hhmm: string): Date => {
  const cofradia = getCofradia(slug);
  if (!cofradia) throw new Error(`No existe ${slug}`);
  const [h, m] = hhmm.split(":").map(Number);
  const fecha = dayDate(cofradia.dia);
  fecha.setHours(h, m, 0, 0);
  return fecha;
};

describe("datos oficiales 2026", () => {
  it("carga las 46 cofradías del programa en 10 días", () => {
    expect(COFRADIAS).toHaveLength(46);
    expect(COFRADIA_DAYS).toHaveLength(10);
    expect(getResumenSemana().reduce((acc, d) => acc + d.cofradias, 0)).toBe(46);
    expect(getCofradiasByDay("domingo-ramos")).toHaveLength(6);
    expect(getCofradiasByDay("martes-santo")).toHaveLength(7);
  });

  it("todas las cofradías tienen recorridos y horarios coherentes", () => {
    for (const cofradia of COFRADIAS) {
      expect(cofradia.recorrido.hitos.length).toBeGreaterThan(10);
      expect(cofradia.recorrido.duracionTotalMin).toBeGreaterThan(60);
      expect(cofradia.pasos.length).toBeGreaterThan(0);
      expect(cofradia.hermanos).toBeGreaterThan(cofradia.nazarenos);
      expect(cofradia.tiempoPasoMin).toBeGreaterThan(0);

      const primera = cofradia.recorrido.hitos[0];
      expect(primera.minuto).toBe(0);
      expect(Number.isFinite(primera.lat)).toBe(true);
      expect(Number.isFinite(primera.lon)).toBe(true);

      const ultima = cofradia.recorrido.hitos[cofradia.recorrido.hitos.length - 1];
      expect(ultima.minuto).toBe(cofradia.recorrido.duracionTotalMin);

      for (let i = 1; i < cofradia.recorrido.hitos.length; i++) {
        const hito = cofradia.recorrido.hitos[i];
        expect(hito.minuto).toBeGreaterThanOrEqual(cofradia.recorrido.hitos[i - 1].minuto);
        expect(Number.isFinite(hito.lat)).toBe(true);
        expect(Number.isFinite(hito.lon)).toBe(true);
      }
    }
  });

  it("el horario de cada cofradía coincide con su ventana real", () => {
    for (const cofradia of COFRADIAS) {
      const ventana = getVentana(cofradia);
      const total = Math.round((ventana.recogida.getTime() - ventana.salida.getTime()) / 60_000);
      expect(total).toBe(cofradia.recorrido.duracionTotalMin);
      expect(ventana.carreraInicio.getTime()).toBeGreaterThanOrEqual(ventana.salida.getTime());
      expect(ventana.recogida.getTime()).toBeGreaterThan(ventana.carreraFin.getTime());
    }
  });

  it("usa el tiempo de paso oficial del programa", () => {
    const borriquita = getCofradia("la-borriquita")!;
    expect(borriquita.tiempoPasoMin).toBe(48);
    expect(duracionCortejoMin(borriquita)).toBe(48);
  });
});

describe("simulador de posiciones", () => {
  it("antes de la salida no hay posición", () => {
    const vivo = getEstadoEnVivo(getCofradia("la-borriquita")!, fechaDe("la-borriquita", "15:00"));
    expect(vivo.estado).toBe("antes");
    expect(vivo.posicion).toBeNull();
    expect(vivo.minutosParaSalida).toBe(90);
  });

  it("justo al salir está en el primer hito", () => {
    const cofradia = getCofradia("la-borriquita")!;
    const vivo = getEstadoEnVivo(cofradia, fechaDe("la-borriquita", "16:30"));
    expect(vivo.estado).toBe("en-la-calle");
    expect(vivo.posicion?.lat).toBeCloseTo(cofradia.recorrido.hitos[0].lat, 6);
    expect(vivo.posicion?.lon).toBeCloseTo(cofradia.recorrido.hitos[0].lon, 6);
  });

  it("marca el estado de carrera oficial en su ventana", () => {
    const vivo = getEstadoEnVivo(getCofradia("la-borriquita")!, fechaDe("la-borriquita", "18:30"));
    expect(vivo.estado).toBe("en-carrera");
    expect(vivo.hitoActual).toBeTruthy();
  });

  it("sigue en carrera hasta que pasa el último paso, no solo la cruz de guía", () => {
    const cofradia = getCofradia("la-borriquita")!;
    // La cruz de guía sale de la Catedral a las 19:45, pero el cortejo tarda
    // 48 minutos en pasar por completo.
    expect(getEstadoEnVivo(cofradia, fechaDe("la-borriquita", "19:50")).estado).toBe("en-carrera");
    expect(getEstadoEnVivo(cofradia, fechaDe("la-borriquita", "20:40")).estado).toBe("volviendo");
  });

  it("al recogerse deja de estar en la calle", () => {
    const vivo = getEstadoEnVivo(getCofradia("la-borriquita")!, fechaDe("la-borriquita", "23:30"));
    expect(vivo.estado).toBe("recogida");
    expect(vivo.posicion).toBeNull();
  });

  it("usa la carrera oficial real (Aladro → Asunción → Catedral)", () => {
    const angustias = getCofradia("las-angustias")!;
    expect(angustias.horario).toMatchObject({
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

  it("coloca el último paso en la cola del cortejo", () => {
    const cofradia = getCofradia("la-borriquita")!;
    const when = fechaDe("la-borriquita", "18:00");
    const vivo = getEstadoEnVivo(cofradia, when);
    const pasos = getPosicionesPasos(cofradia, when);
    const ultimo = pasos[pasos.length - 1];
    expect(ultimo).toBeDefined();
    expect(ultimo.lat).toBeCloseTo(vivo.cola!.lat, 5);
    expect(ultimo.lon).toBeCloseTo(vivo.cola!.lon, 5);
  });

  it("admite cofradías que terminan pasada la medianoche", () => {
    const paz = getCofradia("la-paz")!;
    const ventana = getVentana(paz);
    expect(ventana.salida.getDate()).toBe(22); // lunes 22 de marzo
    expect(ventana.recogida.getDate()).toBe(23); // ya martes
    const enLaCalle = getEstadoEnVivo(paz, new Date(2027, 2, 23, 0, 45));
    expect(["en-la-calle", "volviendo", "en-carrera"]).toContain(enLaCalle.estado);
  });

  it("sitúa las cofradías de la madrugada en su franja horaria", () => {
    const nazareno = getCofradia("el-nazareno")!;
    expect(nazareno.dia).toBe("madrugada");
    const ventana = getVentana(nazareno);
    expect(ventana.salida.getHours()).toBe(3);
    const vivo = getEstadoEnVivo(nazareno, fechaDe("el-nazareno", "05:00"));
    expect(["en-la-calle", "en-carrera", "volviendo"]).toContain(vivo.estado);
    expect(vivo.posicion).not.toBeNull();
  });

  it("interpola la posición a mitad de un tramo", () => {
    const cofradia = getCofradia("la-paz")!;
    const a = cofradia.recorrido.hitos[1];
    const b = cofradia.recorrido.hitos[2];
    const medio = posicionEnMinuto(cofradia, (a.minuto + b.minuto) / 2);
    expect(medio.lat).toBeGreaterThan(Math.min(a.lat, b.lat) - 1e-6);
    expect(medio.lat).toBeLessThan(Math.max(a.lat, b.lat) + 1e-6);
  });

  it("genera nazarenos y pasos en la calle", () => {
    const cofradia = getCofradia("la-borriquita")!;
    const nazarenos = getNazarenoPositions(cofradia, fechaDe("la-borriquita", "17:00"), 120);
    expect(nazarenos).toHaveLength(120);
    const pasos = getPosicionesPasos(cofradia, fechaDe("la-borriquita", "17:00"));
    expect(pasos).toHaveLength(cofradia.pasos.length);
  });

  it("no pinta nazarenos dentro del espacio reservado a un paso", () => {
    for (const cofradia of COFRADIAS) {
      const when = fechaDe(cofradia.slug, cofradia.horario.salida);
      when.setMinutes(when.getMinutes() + Math.round(duracionCortejoMin(cofradia) / 2));
      const nazarenos = getNazarenoPositions(cofradia, when, 240);
      const pasos = getPosicionesPasos(cofradia, when);
      const mitadReserva = reservaPasosMin(cofradia, duracionCortejoMin(cofradia)) / 2;
      for (const nazareno of nazarenos) {
        for (const paso of pasos) {
          expect(Math.abs(nazareno.offsetMin - paso.offsetMin)).toBeGreaterThan(
            mitadReserva - 1e-6,
          );
        }
      }
    }
  });

  it("encuentra el próximo hito de la semana", () => {
    const proximo = getProximoHito(COFRADIAS, new Date(2027, 2, 20, 10, 0));
    expect(proximo).not.toBeNull();
    expect(proximo!.cofradia.dia).toBe("sabado-pasion");
  });
});

describe("coherencia del estado en vivo", () => {
  it("mantiene el progreso al 100 % al recoger", () => {
    const cofradia = getCofradia("la-borriquita")!;
    const recogida = getVentana(cofradia).recogida;
    const antes = new Date(recogida.getTime() - 60_000);
    expect(getEstadoEnVivo(cofradia, antes).progreso).toBeGreaterThan(0.95);

    const alRecoger = getEstadoEnVivo(cofradia, recogida);
    expect(alRecoger.estado).toBe("recogida");
    expect(alRecoger.progreso).toBe(1);
    // Una vez recogida, el progreso no vuelve a cero.
    expect(getEstadoEnVivo(cofradia, new Date(recogida.getTime() + 5 * 60_000)).progreso).toBe(1);
  });

  it("no rompe el mapa si una cofradía no tiene recorrido válido", () => {
    const base = getCofradia("la-borriquita")!;
    const sinHitos = { ...base, recorrido: { ...base.recorrido, hitos: [] } };
    const cuando = fechaDe("la-borriquita", "18:00");

    expect(() => getEstadoEnVivo(sinHitos, cuando)).not.toThrow();
    expect(getEstadoEnVivo(sinHitos, cuando).posicion).toBeNull();
    expect(getNazarenoPositions(sinHitos, cuando)).toEqual([]);
    expect(getPosicionesPasos(sinHitos, cuando)).toEqual([]);
  });

  it("descarta recorridos desordenados en lugar de saltar al final", () => {
    const base = getCofradia("la-borriquita")!;
    const desordenada = {
      ...base,
      recorrido: {
        ...base.recorrido,
        hitos: base.recorrido.hitos.map((hito, indice) =>
          indice === 2 ? { ...hito, minuto: 0 } : hito,
        ),
      },
    };
    const cuando = fechaDe("la-borriquita", "18:00");

    expect(getEstadoEnVivo(desordenada, cuando).posicion).toBeNull();
    expect(getCofradiasEnLaCalle([desordenada], cuando)).toEqual([]);
  });
});
