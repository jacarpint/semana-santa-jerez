import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import {
  aplicarCsv,
  generarCsv,
  importarCofradiasCsv,
  parsearCsv,
} from "../data/csv";

const entrega = COFRADIAS.find((c) => c.slug === "la-entrega")!;

describe("CSV de cofradías", () => {
  it("lee punto y coma, comillas y BOM", () => {
    const filas = parsearCsv(
      '\uFEFFslug;nombreCorto;nazarenos\r\nla-entrega;"La Entrega";91\r\n',
    );
    expect(filas).toEqual([{ slug: "la-entrega", nombreCorto: "La Entrega", nazarenos: "91" }]);
  });

  it("detecta comas y campos entrecomillados con comas dentro", () => {
    const filas = parsearCsv('id,nombre,nazarenos\nla-entrega,"Entrega, Jerez",91');
    expect(filas[0]).toEqual({
      slug: "la-entrega",
      nombre: "Entrega, Jerez",
      nazarenos: "91",
    });
  });

  it("reconoce cabeceras con espacios y acentos", () => {
    const filas = parsearCsv("Slug;Tiempo de paso (min);Nazarenos\nla-entrega;18;91");
    expect(filas[0]).toEqual({
      slug: "la-entrega",
      tiempoPasoMin: "18",
      nazarenos: "91",
    });
  });

  it("ignora la línea sep=; que añade Excel", () => {
    const filas = parsearCsv("sep=;\nslug;nazarenos\nla-entrega;91");
    expect(filas[0]).toEqual({ slug: "la-entrega", nazarenos: "91" });
  });

  it("actualiza solo las columnas presentes y conserva el resto de la ficha", () => {
    const resultado = importarCofradiasCsv(
      "slug;nazarenos;hermanos\nla-entrega;91;205",
      COFRADIAS,
    );
    expect(resultado.errores).toHaveLength(0);
    const actualizada = resultado.cofradias[0];
    expect(actualizada.nazarenos).toBe(91);
    expect(actualizada.hermanos).toBe(205);
    expect(actualizada.recorrido).toEqual(entrega.recorrido);
    expect(actualizada.controles).toEqual(entrega.controles);
    expect(actualizada.pasos).toEqual(entrega.pasos);
  });

  it("rechaza un slug que no existe", () => {
    const resultado = importarCofradiasCsv("slug;nazarenos\nno-existe;10", COFRADIAS);
    expect(resultado.cofradias).toHaveLength(0);
    expect(resultado.errores[0]).toContain("no existe");
  });

  it("rechaza números inválidos", () => {
    const resultado = importarCofradiasCsv("slug;nazarenos\nla-entrega;muchos", COFRADIAS);
    expect(resultado.errores[0]).toContain("número entero");
  });

  it("es todo o nada: una fila mala invalida el lote", () => {
    const resultado = importarCofradiasCsv(
      "slug;nazarenos\nla-entrega;91\nno-existe;5",
      COFRADIAS,
    );
    expect(resultado.cofradias).toHaveLength(0);
    expect(resultado.actualizadas).toBe(0);
    expect(resultado.errores).toHaveLength(1);
  });

  it("exige que salida + tiempo de paso cuadre", () => {
    const valido = importarCofradiasCsv(
      "slug;tiempoPasoMin;salidaUltimoPaso\nla-entrega;20;12:35",
      COFRADIAS,
    );
    expect(valido.errores).toHaveLength(0);
    expect(valido.cofradias[0].horario.salidaUltimoPaso).toBe("12:35");

    const invalido = importarCofradiasCsv(
      "slug;tiempoPasoMin;salidaUltimoPaso\nla-entrega;20;12:30",
      COFRADIAS,
    );
    expect(invalido.errores[0]).toContain("no coincide");
  });

  it("exporta un CSV que se puede volver a importar", () => {
    const conSimbolos = {
      ...structuredClone(entrega),
      nombreCorto: 'La "Entrega"; Jerez',
      emblema: "🌿",
    };
    const csv = generarCsv([conSimbolos]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"La ""Entrega""; Jerez"');

    const resultado = importarCofradiasCsv(csv, COFRADIAS);
    expect(resultado.errores).toHaveLength(0);
    expect(resultado.cofradias[0].nombreCorto).toBe('La "Entrega"; Jerez');
    expect(resultado.cofradias[0].nazarenos).toBe(entrega.nazarenos);
  });

  it("neutraliza fórmulas al exportar y las recupera al importar", () => {
    const maliciosa = { ...structuredClone(entrega), nombreCorto: "=1+1" };
    const csv = generarCsv([maliciosa]);
    expect(csv).toContain("'=1+1");
    const resultado = importarCofradiasCsv(csv, [entrega]);
    expect(resultado.errores).toHaveLength(0);
    expect(resultado.cofradias[0].nombreCorto).toBe("=1+1");
  });

  it("aplica varias filas de una vez", () => {
    const filas = parsearCsv(
      "slug;nazarenos\n" + COFRADIAS.slice(0, 3).map((c) => `${c.slug};5`).join("\n"),
    );
    const resultado = aplicarCsv(filas, COFRADIAS);
    expect(resultado.actualizadas).toBe(3);
    expect(resultado.cofradias.every((c) => c.nazarenos === 5)).toBe(true);
  });
});
