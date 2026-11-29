import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import { resolverAlias } from "../slug-alias";

const tempFile = path.join(os.tmpdir(), `carrera-alias-${Date.now()}.json`);

describe("alias de slugs al publicar", () => {
  afterAll(() => {
    fs.rmSync(tempFile, { force: true });
    delete process.env.CARRERA_DATA_FILE;
  });

  it("genera un alias cuando cambia el slug de una misma hermandad", async () => {
    const anterior = { ...COFRADIAS[0], slug: "slug-viejo", id: "slug-viejo" };
    fs.writeFileSync(tempFile, JSON.stringify({ version: 1, cofradias: [anterior] }));
    process.env.CARRERA_DATA_FILE = tempFile;
    vi.resetModules();

    const { aliasesDePublicacionActual } = await import("../db/publish");
    const actual = { ...anterior, slug: "slug-nuevo", id: "slug-nuevo" };
    const aliases = await aliasesDePublicacionActual([actual]);

    expect(aliases["slug-viejo"]).toBe("slug-nuevo");
    expect(resolverAlias(aliases, "slug-viejo")).toBe("slug-nuevo");
  });

  it("conserva los alias anteriores y resuelve cadenas", async () => {
    fs.writeFileSync(
      tempFile,
      JSON.stringify({
        version: 2,
        aliases: { "slug-original": "slug-viejo" },
        cofradias: [{ ...COFRADIAS[0], slug: "slug-viejo", id: "slug-viejo" }],
      }),
    );
    process.env.CARRERA_DATA_FILE = tempFile;
    vi.resetModules();

    const { aliasesDePublicacionActual } = await import("../db/publish");
    const actual = { ...COFRADIAS[0], slug: "slug-nuevo", id: "slug-nuevo" };
    const aliases = await aliasesDePublicacionActual([actual]);

    expect(resolverAlias(aliases, "slug-original")).toBe("slug-nuevo");
    expect(resolverAlias(aliases, "slug-viejo")).toBe("slug-nuevo");
  });

  it("devuelve un mapa vacío si no hay publicación anterior", async () => {
    process.env.CARRERA_DATA_FILE = path.join(os.tmpdir(), "no-existe-alias.json");
    vi.resetModules();
    const { aliasesDePublicacionActual } = await import("../db/publish");
    expect(await aliasesDePublicacionActual([COFRADIAS[0]])).toEqual({});
  });
});
