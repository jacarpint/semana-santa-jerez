import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import { getVentana } from "../horario";
import {
  MODELO_PASO_CRISTO,
  MODELO_PASO_MISTERIO,
  MODELO_PASO_VIRGEN,
  MODELOS_REALES,
  modeloParaPaso,
  urlModelo,
} from "../three-d/models";
import { validarModeloGltf } from "../three-d/validacion";
import { buildDynamicPlan } from "../three-d/plan";

const entrega = COFRADIAS.find((cofradia) => cofradia.slug === "la-entrega");

describe("modelos glTF de pasos", () => {
  it("elige palio para Virgen y cruz para Cristo mientras no haya modelos reales", () => {
    expect(modeloParaPaso({ id: "cristo-1", tipo: "cristo" })).toEqual(MODELO_PASO_CRISTO);
    expect(modeloParaPaso({ id: "misterio-1", tipo: "misterio" })).toEqual(
      MODELO_PASO_MISTERIO,
    );
    expect(modeloParaPaso({ id: "virgen-1", tipo: "virgen" })).toEqual(MODELO_PASO_VIRGEN);
    expect(modeloParaPaso({ id: "palio-1", tipo: "palio" })).toEqual(MODELO_PASO_VIRGEN);
    expect(MODELO_PASO_CRISTO.url).toBe("/models/paso-cristo-demo.gltf");
    expect(MODELO_PASO_VIRGEN.url).toBe("/models/paso-demo.gltf");
    expect(MODELO_PASO_CRISTO.urlBaja).toBe("/models/paso-cristo-demo-lod.gltf");
    expect(MODELO_PASO_VIRGEN.urlBaja).toBe("/models/paso-demo-lod.gltf");
    expect(urlModelo(MODELO_PASO_CRISTO, false)).toBe(MODELO_PASO_CRISTO.url);
    expect(urlModelo(MODELO_PASO_CRISTO, true)).toBe(MODELO_PASO_CRISTO.urlBaja);
    expect(urlModelo(MODELO_PASO_VIRGEN, true)).toBe(MODELO_PASO_VIRGEN.urlBaja);
    expect(MODELO_PASO_CRISTO.demo).toBe(true);
    expect(MODELO_PASO_CRISTO.licencia).toBe("CC0-1.0");
    expect(Object.keys(MODELOS_REALES)).toHaveLength(0);
  });

  it("los cuatro glTF generados son válidos y llevan la geometría embebida", () => {
    for (const archivo of [
      "paso-demo.gltf",
      "paso-demo-lod.gltf",
      "paso-cristo-demo.gltf",
      "paso-cristo-demo-lod.gltf",
    ]) {
      const gltf = JSON.parse(fs.readFileSync(`public/models/${archivo}`, "utf8")) as {
        asset: { version: string };
        nodes: unknown[];
        meshes: unknown[];
        materials: unknown[];
        buffers: { uri: string; byteLength: number }[];
        accessors: { type: string; count: number }[];
      };
      expect(gltf.asset.version).toBe("2.0");
      expect(gltf.nodes.length).toBeGreaterThan(5);
      expect(gltf.meshes).toHaveLength(4);
      expect(gltf.materials).toHaveLength(4);
      expect(gltf.buffers[0].uri.startsWith("data:application/octet-stream;base64,")).toBe(
        true,
      );
      expect(gltf.buffers[0].byteLength).toBeGreaterThan(0);
      expect(gltf.accessors[0].type).toBe("VEC3");
      expect(gltf.accessors[2].count).toBe(36);
      const bytes = fs.statSync(`public/models/${archivo}`).size;
      const validacion = validarModeloGltf(gltf, bytes);
      expect(validacion.ok).toBe(true);
      expect(validacion.avisos).toEqual([]);
    }
  });

  it("el plan dinámico publica la posición y el modelo de cada paso visible", () => {
    const cofradia = entrega!;
    const ventana = getVentana(cofradia);
    const when = new Date(ventana.salida.getTime() + 60 * 60_000);
    const plan = buildDynamicPlan(cofradia, when, 20);

    expect(plan.pasos).toBeGreaterThan(0);
    expect(plan.pasoPlacements).toHaveLength(plan.pasos);
    const placement = plan.pasoPlacements[0];
    expect(Number.isFinite(placement.lat)).toBe(true);
    expect(Number.isFinite(placement.lon)).toBe(true);
    expect(Number.isFinite(placement.angle)).toBe(true);
    expect(placement.modelo).toEqual(MODELO_PASO_CRISTO);
  });

  it("sin cortejo en la calle no hay modelos ni piezas", () => {
    const cofradia = entrega!;
    const ventana = getVentana(cofradia);
    const when = new Date(ventana.salida.getTime() - 60 * 60_000);
    const plan = buildDynamicPlan(cofradia, when, 20);
    expect(plan.pasos).toBe(0);
    expect(plan.pasoPlacements).toEqual([]);
    expect(plan.pasoParts).toEqual([]);
  });
});
