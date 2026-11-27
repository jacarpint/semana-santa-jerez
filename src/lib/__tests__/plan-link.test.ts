import { describe, expect, it } from "vitest";
import {
  construirEnlacePlan,
  limpiarEnlacePlan,
  parsearSlugsPlan,
  PLAN_SLUGS_PARAM,
} from "../plan-link";

const VALIDAS = ["la-borriquita", "la-coronacion", "las-angustias", "el-nazareno"];

describe("enlaces para compartir Mi plan", () => {
  it("lee slugs válidos, recorta espacios y elimina duplicados", () => {
    expect(
      parsearSlugsPlan(" la-borriquita , las-angustias,la-borriquita ,, el-nazareno ", VALIDAS),
    ).toEqual(["la-borriquita", "las-angustias", "el-nazareno"]);
  });

  it("ignora slugs desconocidos y valores vacíos", () => {
    expect(parsearSlugsPlan("la-borriquita,no-existe,<script>", VALIDAS)).toEqual([
      "la-borriquita",
    ]);
    expect(parsearSlugsPlan("", VALIDAS)).toEqual([]);
    expect(parsearSlugsPlan(null, VALIDAS)).toEqual([]);
    expect(parsearSlugsPlan("no-existe", VALIDAS)).toEqual([]);
  });

  it("limita la lista al máximo de hermandades", () => {
    const muchas = Array.from({ length: 60 }, (_, indice) => `slug-${indice}`);
    expect(parsearSlugsPlan(muchas.join(","), muchas)).toHaveLength(46);
  });

  it("construye una URL absoluta y codifica la coma", () => {
    const url = construirEnlacePlan("https://carrera.example/", ["la-borriquita", "las-angustias"]);
    expect(url).toBe(
      "https://carrera.example/plan?cofradias=la-borriquita%2Clas-angustias",
    );
  });

  it("sin slugs devuelve la URL limpia de Mi plan", () => {
    expect(construirEnlacePlan("https://carrera.example", [])).toBe(
      "https://carrera.example/plan",
    );
    expect(construirEnlacePlan("https://carrera.example/", ["", "  "])).toBe(
      "https://carrera.example/plan",
    );
  });

  it("deduplica y limita los slugs del enlace", () => {
    const muchas = Array.from({ length: 60 }, (_, indice) => `slug-${indice}`);
    const url = new URL(construirEnlacePlan("https://carrera.example", ["a", "a", ...muchas]));
    const slugs = url.searchParams.get(PLAN_SLUGS_PARAM)?.split(",") ?? [];
    expect(slugs[0]).toBe("a");
    expect(slugs).toHaveLength(46);
    expect(new Set(slugs).size).toBe(46);
  });

  it("ida y vuelta: el enlace se vuelve a leer igual", () => {
    const slugs = ["la-borriquita", "las-angustias"];
    const url = construirEnlacePlan("http://localhost:3000", slugs);
    const parsed = new URL(url);
    expect(parsearSlugsPlan(parsed.searchParams.get(PLAN_SLUGS_PARAM), VALIDAS)).toEqual(slugs);
  });

  it("quita el parámetro del plan conservando otros y el hash", () => {
    expect(
      limpiarEnlacePlan("https://carrera.example/plan?cofradias=a,b&dia=domingo-ramos#semana"),
    ).toBe("/plan?dia=domingo-ramos#semana");
    expect(limpiarEnlacePlan("https://carrera.example/plan?cofradias=a,b")).toBe("/plan");
    expect(limpiarEnlacePlan("no-es-una-url")).toBe("no-es-una-url");
  });
});
