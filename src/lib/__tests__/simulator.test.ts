import { describe, expect, it } from "vitest";
import { COFRADIAS, getCofradia, getCofradiasByDay } from "../data/cofradias";
import { getVentana, duracionCortejoMin } from "../horario";
import {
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

describe("datos de cofradías", () => {
  it("hay 12 cofradías con recorridos coherentes", () => {
    expect(COFRADIAS).toHaveLength(12);
    for (const cofradia of COFRADIAS) {
      expect(cofradia.recorrido.hitos.length).toBeGreaterThan(4);
      expect(cofradia.recorrido.duracionTotalMin).toBeGreaterThan(60);
      expect(cofradia.pasos.length).toBeGreaterThan(0);
      expect(cofradia.hermanos).toBeGreaterThan(cofradia.nazarenos);
      // El primer hito está en el minuto 0 y el último cierra el recorrido.
      expect(cofradia.recorrido.hitos[0].minuto).toBe(0);
      const ultimo = cofradia.recorrido.hitos[cofradia.recorrido.hitos.length - 1];
      expect(ultimo.minuto).toBe(cofradia.recorrido.duracionTotalMin);
      // Los minutos son monótonos crecientes.
      for (let i = 1; i < cofradia.recorrido.hitos.length; i++) {
        expect(cofradia.recorrido.hitos[i].minuto).toBeGreaterThanOrEqual(
          cofradia.recorrido.hitos[i - 1].minuto,
        );
      }
    }
  });

  it("reparte el horario por fases exactamente", () => {
    for (const cofradia of COFRADIAS) {
      const ventana = getVentana(cofradia);
      const total = (ventana.encierro.getTime() - ventana.salida.getTime()) / 60_000;
      expect(Math.round(total)).toBe(cofradia.recorrido.duracionTotalMin);
    }
  });

  it("los días con cofradías están ordenados", () => {
    expect(getCofradiasByDay("domingo-ramos")).toHaveLength(2);
    expect(getCofradiasByDay("sabado-santo")).toHaveLength(1);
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
    const borriquita = getCofradia("la-borriquita")!;
    const vivo = getEstadoEnVivo(borriquita, fechaDe("la-borriquita", "16:30"));
    expect(vivo.estado).toBe("en-la-calle");
    expect(vivo.posicion?.lat).toBeCloseTo(borriquita.recorrido.hitos[0].lat, 6);
    expect(vivo.posicion?.lon).toBeCloseTo(borriquita.recorrido.hitos[0].lon, 6);
  });

  it("marca el estado de carrera oficial en su ventana", () => {
    const vivo = getEstadoEnVivo(getCofradia("la-borriquita")!, fechaDe("la-borriquita", "18:20"));
    expect(vivo.estado).toBe("en-carrera");
    expect(vivo.hitoActual).toBeTruthy();
  });

  it("al encerrar deja de estar en la calle", () => {
    const vivo = getEstadoEnVivo(getCofradia("la-borriquita")!, fechaDe("la-borriquita", "21:30"));
    expect(vivo.estado).toBe("recogida");
    expect(vivo.posicion).toBeNull();
  });

  it("admite cofradías que terminan pasada la medianoche", () => {
    const nazareno = getCofradia("el-nazareno")!;
    const ventana = getVentana(nazareno);
    expect(ventana.salida.getDate()).toBe(25); // jueves 25 de marzo
    expect(ventana.encierro.getDate()).toBe(26); // ya viernes
    // A las 02:00 del viernes sigue en la calle.
    const enLaCalle = getEstadoEnVivo(nazareno, new Date(2027, 2, 26, 2, 0));
    expect(["en-la-calle", "volviendo", "en-carrera"]).toContain(enLaCalle.estado);
  });

  it("interpola la posición a mitad de un tramo", () => {
    const cofradia = getCofradia("la-paz")!;
    const a = cofradia.recorrido.hitos[1];
    const b = cofradia.recorrido.hitos[2];
    const medio = posicionEnMinuto(cofradia, (a.minuto + b.minuto) / 2);
    expect(medio.lat).toBeGreaterThan(Math.min(a.lat, b.lat) - 1e-6);
    expect(medio.lat).toBeLessThan(Math.max(a.lat, b.lat) + 1e-6);
  });

  it("genera una cola de cortejo del tamaño previsto", () => {
    const cofradia = getCofradia("el-nazareno")!;
    const vivo = getEstadoEnVivo(cofradia, fechaDe("el-nazareno", "23:40"));
    expect(vivo.cola).not.toBeNull();
    expect(duracionCortejoMin(cofradia)).toBeGreaterThan(10);
    const nazarenos = getNazarenoPositions(cofradia, fechaDe("el-nazareno", "23:40"), 120);
    expect(nazarenos).toHaveLength(120);
    const pasos = getPosicionesPasos(cofradia, fechaDe("el-nazareno", "23:40"));
    expect(pasos).toHaveLength(cofradia.pasos.length);
  });

  it("encuentra el próximo hito de la semana", () => {
    const proximo = getProximoHito(COFRADIAS, new Date(2027, 2, 21, 10, 0));
    expect(proximo).not.toBeNull();
    expect(proximo!.cofradia.dia).toBe("domingo-ramos");
  });
});
