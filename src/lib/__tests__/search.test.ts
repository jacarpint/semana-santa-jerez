import { describe, expect, it } from "vitest";
import {
  buscarCofradias,
  buscarPaginas,
  normalizarBusqueda,
  type CofradiaBuscable,
} from "../search";

function cofradia(
  slug: string,
  nombreCorto: string,
  extra: Partial<CofradiaBuscable> = {},
): CofradiaBuscable {
  return {
    slug,
    nombre: nombreCorto,
    nombreCorto,
    templo: "Templo",
    dia: "domingo-ramos",
    pasosNombres: [],
    ...extra,
  };
}

const COFRADIAS: CofradiaBuscable[] = [
  cofradia("la-coronacion", "La Coronación", {
    templo: "Capilla de los Desamparados",
    pasosNombres: ["Santísimo Cristo de la Coronación", "Nuestra Señora de los Dolores"],
  }),
  cofradia("las-angustias", "Las Angustias", {
    templo: "Santuario de la Angustia",
    pasosNombres: ["Nuestro Padre Jesús de las Penas"],
  }),
  cofradia("el-nazareno", "El Nazareno", {
    dia: "madrugada",
    templo: "Santuario de San Lucas",
    pasosNombres: ["Santísimo Cristo de la Buena Muerte"],
  }),
];

describe("búsqueda global", () => {
  it("normaliza mayúsculas, tildes y espacios", () => {
    expect(normalizarBusqueda("  LA   Coronación ")).toBe("la coronacion");
    expect(normalizarBusqueda("Andrés")).toBe("andres");
  });

  it("encuentra sin tildes y prioriza el nombre exacto", () => {
    const resultados = buscarCofradias(COFRADIAS, "coronacion");
    expect(resultados[0].cofradia.slug).toBe("la-coronacion");
  });

  it("busca por templo y por paso", () => {
    expect(buscarCofradias(COFRADIAS, "Desamparados")[0].cofradia.slug).toBe(
      "la-coronacion",
    );
    expect(buscarCofradias(COFRADIAS, "Buena Muerte")[0].cofradia.slug).toBe("el-nazareno");
  });

  it("busca por día", () => {
    const resultados = buscarCofradias(COFRADIAS, "madrugada");
    expect(resultados).toHaveLength(1);
    expect(resultados[0].cofradia.slug).toBe("el-nazareno");
  });

  it("exige que aparezcan todas las palabras", () => {
    expect(buscarCofradias(COFRADIAS, "angustias cristo")).toHaveLength(0);
    expect(buscarCofradias(COFRADIAS, "coronacion cristo")).toHaveLength(1);
  });

  it("devuelve vacío con consultas vacías y respeta el límite", () => {
    expect(buscarCofradias(COFRADIAS, "   ")).toEqual([]);
    expect(buscarCofradias(COFRADIAS, "a", 1)).toHaveLength(1);
  });

  it("encuentra páginas por título y palabras clave", () => {
    expect(buscarPaginas("pasaporte")[0].pagina.href).toBe("/pasaporte");
    expect(buscarPaginas("silla de ruedas").some((r) => r.pagina.href === "/rutas")).toBe(true);
    expect(buscarPaginas("xyz-no-existe")).toEqual([]);
  });
});
