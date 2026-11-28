import { describe, expect, it } from "vitest";
import {
  normalizarControlesLegado,
  normalizarHorarioLegado,
  normalizarTipoLegado,
} from "../horario-legado";
import { horarioSchema } from "../data/schema";
import { HorarioSchema, TipoControlHorarioSchema } from "../api/contracts";

const horarioAntiguo = {
  salida: "20:30",
  salidaUltimoPaso: "20:45",
  carreraInicio: "22:15",
  estacion: "23:00",
  carreraFin: "23:30",
  recogidaCruz: "01:00",
  encierro: "01:30",
};

describe("compatibilidad con el vocabulario anterior", () => {
  it("convierte el campo histórico sin confundirlo con la recogida de la cruz", () => {
    const normalizado = normalizarHorarioLegado(horarioAntiguo) as Record<string, unknown>;
    expect(normalizado.recogida).toBe("01:30");
    expect(normalizado.recogidaCruz).toBe("01:00");
    expect(normalizado).not.toHaveProperty("encierro");
  });

  it("respeta los horarios ya migrados", () => {
    const actual = { ...horarioAntiguo, recogida: "01:30", encierro: "02:00" };
    expect((normalizarHorarioLegado(actual) as Record<string, unknown>).recogida).toBe("01:30");
  });

  it("acepta snapshots antiguos en el esquema de datos y en el contrato de API", () => {
    expect(horarioSchema.safeParse(horarioAntiguo).success).toBe(true);
    expect(HorarioSchema.safeParse(horarioAntiguo).success).toBe(true);
  });

  it("traduce los tipos de control, hito y notificación antiguos", () => {
    expect(normalizarTipoLegado("encierro")).toBe("recogida");
    expect(TipoControlHorarioSchema.safeParse("encierro").data).toBe("recogida");
    const controles = normalizarControlesLegado([{ id: "c", tipo: "encierro" }]) as {
      tipo: string;
    }[];
    expect(controles[0]?.tipo).toBe("recogida");
  });
});
