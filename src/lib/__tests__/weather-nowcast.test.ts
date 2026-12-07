import { describe, expect, it } from "vitest";
import type { WeatherMinuto, WeatherNow } from "../types";
import { direccionTexto, getRiesgoAhora } from "../weather-nowcast";

function bloque(indice: number, datos: Partial<WeatherMinuto> = {}): WeatherMinuto {
  const hora = String(12 + Math.floor((indice * 15) / 60)).padStart(2, "0");
  const minuto = String((indice * 15) % 60).padStart(2, "0");
  return {
    fecha: "2027-03-27",
    hora: `${hora}:${minuto}`,
    codigo: 0,
    lluviaProb: 0,
    lluviaMm: 0,
    viento: 10,
    vientoDir: 225,
    rachas: 20,
    ...datos,
  };
}

function clima(minutos: WeatherMinuto[], extra: Partial<WeatherNow> = {}): WeatherNow {
  return {
    temperatura: 18,
    sensacion: 17,
    codigo: 2,
    descripcion: "Parcialmente nublado",
    viento: 12,
    vientoDir: 225,
    rachas: 25,
    precipitacion: 0,
    humedad: 60,
    lluviaProb: minutos[0]?.lluviaProb ?? 0,
    actualizado: "2027-03-27T12:00:00.000Z",
    minutos,
    horas: [],
    dias: [],
    ...extra,
  };
}

describe("nowcast de lluvia y viento", () => {
  it("traduce la dirección del viento a los ocho rumbos", () => {
    expect(direccionTexto(0)).toBe("N");
    expect(direccionTexto(45)).toBe("NE");
    expect(direccionTexto(90)).toBe("E");
    expect(direccionTexto(225)).toBe("SO");
    expect(direccionTexto(315)).toBe("NO");
    expect(direccionTexto(-45)).toBe("NO");
  });

  it("sin lluvia mantiene el nivel bajo y explica el viento", () => {
    const riesgo = getRiesgoAhora(clima([0, 1, 2, 3].map((i) => bloque(i))));
    expect(riesgo.nivel).toBe("bajo");
    expect(riesgo.ventana).toBeNull();
    expect(riesgo.titulo).toBe("Sin lluvia prevista");
    expect(riesgo.recomendacion).toContain("SO");
  });

  it("detecta la lluvia dentro de 45 minutos y su ventana", () => {
    const minutos = [0, 1, 2].map((i) => bloque(i));
    minutos.push(bloque(3, { lluviaProb: 65, lluviaMm: 0.6, codigo: 61 }));
    minutos.push(bloque(4, { lluviaProb: 70, lluviaMm: 0.9, codigo: 61 }));
    const riesgo = getRiesgoAhora(clima(minutos));
    expect(riesgo.nivel).toBe("alto");
    expect(riesgo.ventana?.minutosHasta).toBe(45);
    expect(riesgo.ventana?.desde).toBe("12:45");
    expect(riesgo.ventana?.hasta).toBe("13:00");
    expect(riesgo.probMax).toBe(70);
    expect(riesgo.mmMax).toBe(0.9);
    expect(riesgo.resumen).toContain("70");
    expect(riesgo.recomendacion).toContain("rachas");
  });

  it("las rachas fuertes suben el riesgo aunque no llueva", () => {
    const minutos = [0, 1, 2].map((i) => bloque(i, { rachas: 56, viento: 30 }));
    const riesgo = getRiesgoAhora(clima(minutos));
    expect(riesgo.nivel).toBe("medio");
    expect(riesgo.ventana).toBeNull();
    expect(riesgo.recomendacion).toContain("56 km/h");
  });

  it("una tormenta es riesgo extremo", () => {
    const riesgo = getRiesgoAhora(
      clima([bloque(0), bloque(1, { codigo: 95, lluviaProb: 55, lluviaMm: 1.2 })]),
    );
    expect(riesgo.nivel).toBe("extremo");
    expect(riesgo.titulo).toContain("tormenta");
  });

  it("si no hay bloques de 15 minutos usa el pronóstico horario", () => {
    const riesgo = getRiesgoAhora(
      clima([], {
        minutos: [],
        horas: [
          {
            fecha: "2027-03-27",
            hora: "13:00",
            temperatura: 18,
            codigo: 61,
            lluviaProb: 55,
            lluviaMm: 0.4,
            viento: 20,
            vientoDir: 270,
            rachas: 35,
          },
        ],
      }),
    );
    expect(riesgo.fuente).toBe("horas");
    expect(riesgo.pasoMin).toBe(60);
    expect(riesgo.nivel).toBe("medio");
    expect(riesgo.vientoDirTexto).toBe("O");
  });

  it("sin datos no inventa una previsión", () => {
    const riesgo = getRiesgoAhora(clima([], { minutos: [], horas: [] }));
    expect(riesgo.fuente).toBe("sin-datos");
    expect(riesgo.nivel).toBe("bajo");
  });
});
