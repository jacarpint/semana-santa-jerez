import { describe, expect, it } from "vitest";
import { COFRADIAS, getCofradia } from "../data/cofradias";
import { getNotificaciones } from "../notifications/engine";
import { getRiesgoCofradia } from "../weather-risk";
import type { WeatherHour, WeatherNow } from "../types";

function weatherCon(lluviaProb: number, lluviaMm = 0): WeatherNow {
  const horas: WeatherHour[] = [];
  for (let h = 18; h <= 23; h++) {
    horas.push({
      fecha: "2027-03-21",
      hora: `${String(h).padStart(2, "0")}:00`,
      temperatura: 16,
      codigo: lluviaProb > 50 ? 61 : 1,
      lluviaProb,
      lluviaMm,
      viento: 12,
      rachas: 25,
    });
  }
  for (let h = 0; h <= 1; h++) {
    horas.push({
      fecha: "2027-03-22",
      hora: `${String(h).padStart(2, "0")}:00`,
      temperatura: 15,
      codigo: lluviaProb > 50 ? 61 : 1,
      lluviaProb,
      lluviaMm,
      viento: 12,
      rachas: 25,
    });
  }
  return {
    temperatura: 16,
    sensacion: 15,
    codigo: 1,
    descripcion: "Parcialmente nublado",
    viento: 12,
    humedad: 60,
    lluviaProb,
    actualizado: new Date().toISOString(),
    horas,
    dias: [],
  };
}

describe("riesgo de lluvia y avisos", () => {
  it("clasifica la lluvia de la ventana de Las Angustias", () => {
    const angustias = getCofradia("las-angustias")!;
    const seco = getRiesgoCofradia(angustias, weatherCon(10));
    const lluvioso = getRiesgoCofradia(angustias, weatherCon(75, 2.5));
    expect(seco?.nivel).toBe("bajo");
    expect(lluvioso?.nivel).toBe("alto");
    expect(lluvioso?.probMax).toBe(75);
  });

  it("genera un aviso de salida 30 minutos antes", () => {
    const ahora = new Date(2027, 2, 21, 18, 20, 0, 0);
    const avisos = getNotificaciones({
      now: ahora,
      favoritos: ["las-angustias"],
      weather: null,
      cofradias: COFRADIAS,
    });
    expect(avisos.some((aviso) => aviso.tipo === "salida")).toBe(true);
    expect(avisos[0]?.prioridad).toBe("alta");
  });

  it("no inventa avisos sin cofradías favoritas", () => {
    const avisos = getNotificaciones({
      now: new Date(2027, 2, 21, 18, 20, 0, 0),
      favoritos: [],
      weather: null,
      cofradias: COFRADIAS,
    });
    expect(avisos).toHaveLength(0);
  });
});
