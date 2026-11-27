import { describe, expect, it } from "vitest";
import {
  calcularItinerario,
  distanciaCalleKm,
  minutosPaseo,
  resumirItinerario,
  veredictoPara,
  type EntradaItinerario,
} from "../plan-itinerario";
import type { Horario } from "../types";

const A = { lat: 36.68, lon: -6.14 };
const B = { lat: 36.69, lon: -6.14 };
const C = { lat: 36.7, lon: -6.14 };

function horario(salida: string): Horario {
  return {
    salida,
    salidaUltimoPaso: salida,
    carreraInicio: salida,
    estacion: salida,
    carreraFin: salida,
    recogidaCruz: salida,
    encierro: salida,
  };
}

function cofradia(
  slug: string,
  salida: string,
  ubicacion: { lat: number; lon: number } | null = A,
): EntradaItinerario {
  return {
    slug,
    nombreCorto: slug,
    templo: `Templo ${slug}`,
    temploId: `p-${slug}`,
    temploUbicacion: ubicacion,
    horario: horario(salida),
  };
}

describe("itinerario a pie de Mi plan", () => {
  it("estima la distancia por la calle y el tiempo de paseo", () => {
    // 0,01° de latitud ≈ 1,112 km; con el factor de calle, ≈ 1,446 km.
    expect(distanciaCalleKm(A, B)).toBeCloseTo(1.445, 2);
    expect(minutosPaseo(1.445)).toBe(21);
    expect(minutosPaseo(0)).toBe(1);
  });

  it("clasifica el margen en holgado, justo o no llega", () => {
    expect(veredictoPara(10)).toBe("holgado");
    expect(veredictoPara(25)).toBe("holgado");
    expect(veredictoPara(9)).toBe("justo");
    expect(veredictoPara(0)).toBe("justo");
    expect(veredictoPara(-1)).toBe("no-llega");
  });

  it("ordena por salida y calcula cada tramo", () => {
    const itinerario = calcularItinerario([
      cofradia("b", "18:00", B),
      cofradia("a", "17:00", A),
    ]);

    expect(itinerario.paradas.map((parada) => parada.slug)).toEqual(["a", "b"]);
    expect(itinerario.tramos).toHaveLength(1);

    const [tramo] = itinerario.tramos;
    expect(tramo.desde.slug).toBe("a");
    expect(tramo.hasta.slug).toBe("b");
    expect(tramo.disponibleMin).toBe(60);
    expect(tramo.paseoMin).toBe(21);
    expect(tramo.margenMin).toBe(39);
    expect(tramo.veredicto).toBe("holgado");
  });

  it("avisa cuando no da tiempo a llegar", () => {
    const itinerario = calcularItinerario([
      cofradia("a", "18:00", A),
      cofradia("b", "18:10", C),
    ]);
    // 0,02° ≈ 2,9 km por la calle: unos 41 min para 10 disponibles.
    expect(itinerario.tramos[0].veredicto).toBe("no-llega");
    expect(itinerario.tramos[0].margenMin).toBeLessThan(0);
  });

  it("mantiene las salidas de madrugada en orden al cruzar medianoche", () => {
    const itinerario = calcularItinerario([
      cofradia("ultima", "00:20", B),
      cofradia("primera", "23:50", A),
    ]);
    expect(itinerario.paradas.map((parada) => parada.slug)).toEqual([
      "primera",
      "ultima",
    ]);
    expect(itinerario.paradas[1].minutos).toBe(24 * 60 + 20);
    expect(itinerario.tramos[0].disponibleMin).toBe(30);
    expect(itinerario.tramos[0].veredicto).toBe("justo");
  });

  it("encadena tres salidas que cruzan la medianoche", () => {
    const itinerario = calcularItinerario([
      cofradia("c", "01:00", C),
      cofradia("a", "23:30", A),
      cofradia("b", "00:10", B),
    ]);
    expect(itinerario.paradas.map((parada) => parada.slug)).toEqual(["a", "b", "c"]);
    expect(itinerario.tramos.map((tramo) => tramo.disponibleMin)).toEqual([40, 50]);
  });

  it("marca sin datos cuando falta la ubicación del templo", () => {
    const itinerario = calcularItinerario([
      cofradia("a", "17:00", null),
      cofradia("b", "18:00", B),
    ]);
    expect(itinerario.tramos[0].veredicto).toBe("sin-datos");
    expect(itinerario.tramos[0].distanciaKm).toBeNull();
    expect(itinerario.tramos[0].margenMin).toBeNull();
  });

  it("resume los tramos que van justos o no llegan", () => {
    const itinerario = calcularItinerario([
      cofradia("a", "17:00", A),
      cofradia("b", "17:30", B),
      cofradia("c", "17:41", C),
    ]);
    const resumen = resumirItinerario(itinerario);
    expect(resumen.tramos).toBe(2);
    expect(resumen.justos).toBe(1);
    expect(resumen.imposibles).toBe(1);
  });

  it("devuelve un itinerario vacío sin cofradías y sin tramos con una sola", () => {
    expect(calcularItinerario([])).toEqual({ paradas: [], tramos: [] });
    const uno = calcularItinerario([cofradia("a", "17:00")]);
    expect(uno.paradas).toHaveLength(1);
    expect(uno.tramos).toHaveLength(0);
  });
});
