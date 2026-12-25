import { describe, expect, it } from "vitest";
import { construirBusquedaHorarios, leerEstadoHorarios } from "../horarios-url";

describe("estado de Horarios en la URL", () => {
  it("lee un enlace profundo válido", () => {
    expect(
      leerEstadoHorarios("?dia=sabado-santo&hora=21:10&punto=catedral&vista=tablon"),
    ).toEqual({ vista: "tablon", puntoId: "catedral", dia: "sabado-santo", hora: "21:10" });
  });

  it("descarta valores desconocidos sin romper el resto", () => {
    expect(leerEstadoHorarios("?dia=marcianos&hora=99:99&punto=ninguno&vista=otra")).toEqual({
      vista: undefined,
      puntoId: undefined,
      dia: undefined,
      hora: undefined,
    });
  });

  it("solo conserva el punto en la vista por punto", () => {
    expect(
      construirBusquedaHorarios({
        vista: "punto",
        puntoId: "aladro",
        dia: "jueves-santo",
        hora: "21:00",
      }),
    ).toBe("?dia=jueves-santo&hora=21%3A00&punto=aladro&vista=punto");
    expect(
      construirBusquedaHorarios({
        vista: "tablon",
        puntoId: "aladro",
        dia: "jueves-santo",
        hora: "21:00",
      }),
    ).toBe("?dia=jueves-santo&hora=21%3A00&vista=tablon");
  });
});
