import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { COFRADIAS } from "../data/cofradias";

const tempFile = path.join(os.tmpdir(), `carrera-runtime-${Date.now()}.json`);

describe("datos publicados en tiempo de ejecución", () => {
  afterAll(() => {
    fs.rmSync(tempFile, { force: true });
    delete process.env.CARRERA_DATA_FILE;
  });

  it("lee latest.json y lo marca como publicado", async () => {
    fs.writeFileSync(
      tempFile,
      JSON.stringify({
        version: 99,
        publishedAt: "2026-11-22T10:00:00.000Z",
        cofradias: [COFRADIAS[0]],
      }),
    );
    process.env.CARRERA_DATA_FILE = tempFile;
    vi.resetModules();

    const runtime = await import("../data/runtime");
    const info = await runtime.getRuntimeInfo();
    const datos = await runtime.getCofradiasRuntime();

    expect(info.source).toBe("published");
    expect(info.version).toBe(99);
    expect(datos).toHaveLength(1);
    expect(datos[0].slug).toBe(COFRADIAS[0].slug);
  });

  it("vuelve al dataset generado si no hay archivo", async () => {
    process.env.CARRERA_DATA_FILE = path.join(os.tmpdir(), "no-existe-carrera.json");
    vi.resetModules();

    const runtime = await import("../data/runtime");
    const info = await runtime.getRuntimeInfo();
    const datos = await runtime.getCofradiasRuntime();

    expect(info.source).toBe("demo");
    expect(datos.length).toBe(COFRADIAS.length);
  });

  it("sirve una nueva publicación sin reiniciar", async () => {
    fs.writeFileSync(
      tempFile,
      JSON.stringify({ version: 1, publishedAt: "2026-11-22T10:00:00.000Z", cofradias: [COFRADIAS[0]] }),
    );
    process.env.CARRERA_DATA_FILE = tempFile;
    vi.resetModules();

    const runtime = await import("../data/runtime");
    expect((await runtime.getRuntimeInfo()).version).toBe(1);

    fs.writeFileSync(
      tempFile,
      JSON.stringify({
        version: 2,
        publishedAt: "2026-11-22T10:05:00.000Z",
        cofradias: [COFRADIAS[0], COFRADIAS[1]],
      }),
    );
    runtime.invalidarDatosRuntime();

    const info = await runtime.getRuntimeInfo();
    expect(info.version).toBe(2);
    expect(await runtime.getCofradiasRuntime()).toHaveLength(2);
  });

  it("resuelve slugs anteriores tras un renombrado", async () => {
    const actual = { ...COFRADIAS[0], slug: "slug-nuevo", id: "slug-nuevo" };
    fs.writeFileSync(
      tempFile,
      JSON.stringify({
        version: 4,
        aliases: { "slug-antiguo": "slug-viejo", "slug-viejo": "slug-nuevo" },
        cofradias: [actual],
      }),
    );
    process.env.CARRERA_DATA_FILE = tempFile;
    vi.resetModules();

    const runtime = await import("../data/runtime");
    const encontrada = await runtime.getCofradiaRuntime("slug-antiguo");
    expect(encontrada?.slug).toBe("slug-nuevo");
    expect(runtime.resolverAlias({ a: "b", b: "a" }, "a")).toBe("a");
  });

  it("si el JSON publicado es inválido usa el dataset de demostración", async () => {
    fs.writeFileSync(
      tempFile,
      JSON.stringify({ version: 3, cofradias: [{ slug: "roto" }] }),
    );
    process.env.CARRERA_DATA_FILE = tempFile;
    vi.resetModules();

    const runtime = await import("../data/runtime");
    const info = await runtime.getRuntimeInfo();

    expect(info.source).toBe("demo");
    expect(info.version).toBeNull();
  });
});
