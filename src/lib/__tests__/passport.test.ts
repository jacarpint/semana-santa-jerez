import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import { resumirCofradias } from "../data/resumen";
import {
  alternarSello,
  emblemasSellados,
  pasaporteVacio,
  resumirPasaporte,
  sellada,
  textoCompartirPasaporte,
  type EstadoPasaporte,
} from "../passport";

const cofradias = resumirCofradias(COFRADIAS);

function conSellos(slugs: string[]): EstadoPasaporte {
  let estado = pasaporteVacio(new Date("2026-11-22T10:00:00.000Z"));
  for (const slug of slugs) estado = alternarSello(estado, slug);
  return estado;
}

describe("pasaporte cofrade", () => {
  it("empieza vacío y sin logros", () => {
    const resumen = resumirPasaporte(pasaporteVacio(), cofradias);
    expect(resumen.total).toBe(46);
    expect(resumen.selladas).toBe(0);
    expect(resumen.pasos).toBe(0);
    expect(resumen.porcentaje).toBe(0);
    expect(resumen.logros.every((logro) => !logro.conseguido)).toBe(true);
  });

  it("alterna el sello sin mutar el estado original", () => {
    const inicial = pasaporteVacio();
    const conSello = alternarSello(inicial, "la-entrega", new Date("2026-11-22T10:00:00.000Z"));
    expect(sellada(conSello, "la-entrega")).toBe(true);
    expect(sellada(inicial, "la-entrega")).toBe(false);
    expect(Object.keys(inicial.sellos)).toHaveLength(0);

    const sinSello = alternarSello(conSello, "la-entrega");
    expect(sellada(sinSello, "la-entrega")).toBe(false);
  });

  it("desbloquea el primer sello y suma sus pasos", () => {
    const resumen = resumirPasaporte(conSellos(["la-entrega"]), cofradias);
    expect(resumen.selladas).toBe(1);
    expect(resumen.pasos).toBe(1); // La Entrega tiene un paso
    expect(resumen.logros.find((l) => l.id === "primer-sello")?.conseguido).toBe(true);
    expect(resumen.logros.find((l) => l.id === "callejero")?.conseguido).toBe(false);
  });

  it("desbloquea callejero con cinco hermandades", () => {
    const resumen = resumirPasaporte(
      conSellos(COFRADIAS.slice(0, 5).map((c) => c.slug)),
      cofradias,
    );
    expect(resumen.selladas).toBe(5);
    expect(resumen.logros.find((l) => l.id === "callejero")?.conseguido).toBe(true);
  });

  it("detecta un día completo y la madrugada", () => {
    const delDia = COFRADIAS.filter((c) => c.dia === "domingo-ramos").map((c) => c.slug);
    const deMadrugada = COFRADIAS.filter((c) => c.dia === "madrugada").map((c) => c.slug)[0];
    const resumen = resumirPasaporte(conSellos([...delDia, deMadrugada]), cofradias);

    expect(resumen.diasCompletos).toBeGreaterThanOrEqual(1);
    expect(resumen.logros.find((l) => l.id === "dia-redondo")?.conseguido).toBe(true);
    expect(resumen.logros.find((l) => l.id === "noctambulo")?.conseguido).toBe(true);
    expect(resumen.porDia.find((d) => d.dia === "domingo-ramos")?.selladas).toBe(delDia.length);
  });

  it("ignora sellos de slugs desconocidos", () => {
    const resumen = resumirPasaporte(conSellos(["no-existe", "la-entrega"]), cofradias);
    expect(resumen.selladas).toBe(1);
  });

  it("completa la semana con las 46 hermandades", () => {
    const resumen = resumirPasaporte(
      conSellos(COFRADIAS.map((c) => c.slug)),
      cofradias,
    );
    expect(resumen.selladas).toBe(46);
    expect(resumen.porcentaje).toBe(1);
    expect(resumen.logros.find((l) => l.id === "semana-completa")?.conseguido).toBe(true);
    expect(resumen.logros.find((l) => l.id === "veterano")?.conseguido).toBe(true);
  });

  it("genera el texto para compartir", () => {
    const resumen = resumirPasaporte(conSellos(["la-entrega"]), cofradias);
    const texto = textoCompartirPasaporte(resumen);
    const logros = resumen.logros.filter((logro) => logro.conseguido).length;
    expect(texto).toContain("1/46 hermandades");
    expect(texto).toContain(`${resumen.pasos} ${resumen.pasos === 1 ? "paso" : "pasos"}`);
    expect(texto).toContain(`${logros} ${logros === 1 ? "logro" : "logros"}`);
    expect(logros).toBeGreaterThan(0);
  });

  it("devuelve solo los emblemas sellados y limita la rejilla a 18", () => {
    const estado = conSellos(COFRADIAS.slice(0, 20).map((c) => c.slug));
    const emblemas = emblemasSellados(estado, cofradias);
    expect(emblemas).toHaveLength(18);
    expect(emblemas.every((e) => e.emblema.length > 0)).toBe(true);
    expect(emblemas[0].slug).toBe(COFRADIAS[0].slug);
    expect(emblemasSellados(estado, cofradias, 5)).toHaveLength(5);
  });
});
