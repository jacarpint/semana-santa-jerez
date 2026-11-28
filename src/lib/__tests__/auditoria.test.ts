import { describe, expect, it } from "vitest";
import {
  camposCambiados,
  etiquetaAccion,
  etiquetaEntidad,
  resumenEntrada,
} from "../auditoria";

describe("presentación de la auditoría", () => {
  it("traduce acciones y entidades conocidas", () => {
    expect(etiquetaAccion("publicar")).toBe("Publicar temporada");
    expect(etiquetaAccion("restaurar-borrador")).toBe("Restaurar borrador");
    expect(etiquetaAccion("accion-nueva")).toBe("accion-nueva");
    expect(etiquetaEntidad("cofradia")).toBe("Cofradía");
    expect(etiquetaEntidad("otra")).toBe("otra");
  });

  it("detecta los campos que cambian aunque el orden de claves varíe", () => {
    const antes = { horario: { salida: "16:00", recogida: "22:00" }, controles: [] };
    const despues = { controles: [], horario: { recogida: "22:15", salida: "16:00" } };
    expect(camposCambiados(antes, despues)).toEqual(["horario"]);
    expect(camposCambiados(antes, antes)).toEqual([]);
  });

  it("sin estado anterior, lista todos los campos del después", () => {
    expect(camposCambiados(null, { version: 2, cofradias: 46 })).toEqual([
      "cofradias",
      "version",
    ]);
    expect(camposCambiados(null, null)).toEqual([]);
  });

  it("resume publicaciones y restauraciones con versión y hermandades", () => {
    expect(resumenEntrada({ accion: "publicar", entidad: "temporada", despues: { version: 3, cofradias: 46 } })).toBe(
      "Nueva v3 · 46 hermandades",
    );
    expect(
      resumenEntrada({
        accion: "restaurar",
        entidad: "temporada",
        despues: { version: 4, cofradias: 46, origen: 2 },
      }),
    ).toBe("Nueva v4 · desde v2 · 46 hermandades");
  });

  it("resume el cambio de margen de cortes", () => {
    expect(
      resumenEntrada({
        accion: "ajustes",
        entidad: "ajustes",
        antes: { margenCorteMin: 10 },
        despues: { margenCorteMin: 12 },
      }),
    ).toBe("Margen de cortes: 12 min");
  });

  it("resume una edición por los campos afectados", () => {
    const entrada = {
      accion: "editar",
      entidad: "cofradia",
      entidadId: "la-entrega",
      antes: { horario: { salida: "16:00" }, controles: [] },
      despues: { horario: { salida: "16:15" }, controles: [] },
    };
    expect(resumenEntrada(entrada)).toBe("Cambian: horario");
  });

  it("cae en la entidad y el id cuando no hay datos de cambio", () => {
    expect(
      resumenEntrada({
        accion: "editar",
        entidad: "cofradia",
        entidadId: "la-entrega",
        antes: { horario: { salida: "16:00" } },
        despues: { horario: { salida: "16:00" } },
      }),
    ).toBe("Cofradía · la-entrega");

    expect(
      resumenEntrada({
        accion: "aprobar",
        entidad: "reporte",
        entidadId: "r-1",
        antes: null,
        despues: null,
      }),
    ).toBe("Aviso ciudadano · r-1");
  });
});
