import fs from "node:fs/promises";
import { beforeAll, describe, expect, it } from "vitest";
import type { Cofradia } from "../types";
import { compararTemporadas } from "../temporada-diff";
import { latestFile } from "../data/paths";

// Base de datos y snapshot aparte para no tocar los del panel en desarrollo.
process.env.PGLITE_DATA_DIR = ".data/pglite-publicaciones-test";
process.env.CARRERA_DATA_DIR = ".data/temporada-publicaciones-test";
process.env.CARRERA_PUBLISH_TS = "0";

interface Modulos {
  cofradias: typeof import("../db/cofradias");
  publish: typeof import("../db/publish");
  publicaciones: typeof import("../db/publicaciones");
}

let mods: Modulos;

beforeAll(async () => {
  mods = {
    cofradias: await import("../db/cofradias"),
    publish: await import("../db/publish"),
    publicaciones: await import("../db/publicaciones"),
  };
});

describe("publicaciones y restauración", () => {
  it("compara dos versiones, restaura la anterior y alinea el borrador", async () => {
    const { cofradias, publish, publicaciones } = mods;

    const base = await cofradias.listCofradias();
    expect(base).toHaveLength(46);

    const primera = await publish.publicarTemporada("test-e2e", "prueba inicial");
    const origen = await publicaciones.obtenerPublicacion(primera.version);
    expect(origen?.payload).toHaveLength(46);

    const objetivo = base[0];
    const hermanosOriginales = origen!.payload.find(
      (cofradia) => cofradia.slug === objetivo.slug,
    )!.hermanos;
    const editada: Cofradia = { ...objetivo, hermanos: hermanosOriginales + 1 };
    await cofradias.saveCofradia(editada.slug, editada, "test-e2e");

    const segunda = await publish.publicarTemporada("test-e2e", "prueba con cambio");
    expect(segunda.version).toBe(primera.version + 1);
    const conCambio = await publicaciones.obtenerPublicacion(segunda.version);

    const diff = compararTemporadas(origen!.payload, conCambio!.payload);
    expect(diff.modificadas).toHaveLength(1);
    expect(diff.modificadas[0].slug).toBe(editada.slug);
    expect(diff.modificadas[0].campos).toContain("hermanos");

    const restaurada = await publish.restaurarTemporada(primera.version, "test-e2e");
    expect(restaurada.version).toBe(segunda.version + 1);
    expect(restaurada.restoredFrom).toBe(primera.version);

    // El borrador del panel vuelve al contenido restaurado.
    const borrador = await cofradias.getCofradiaBySlug(editada.slug);
    expect(borrador?.hermanos).toBe(hermanosOriginales);

    // La versión con el cambio sigue intacta en el historial.
    const intermedia = await publicaciones.obtenerPublicacion(segunda.version);
    expect(
      intermedia?.payload.find((cofradia) => cofradia.slug === editada.slug)?.hermanos,
    ).toBe(hermanosOriginales + 1);

    const lista = await publicaciones.listarPublicaciones(10);
    expect(lista[0].version).toBe(restaurada.version);
    expect(lista[0].cofradias).toBe(46);
    expect(lista[0].nota).toContain(`Restauración de v${primera.version}`);
    expect(lista[0].createdBy).toBe("test-e2e");

    // La restaurada copia exactamente el contenido de la original.
    const nueva = await publicaciones.obtenerPublicacion(restaurada.version);
    expect(nueva?.payload).toEqual(origen!.payload);
  });

  it("rechaza versiones inexistentes o la que ya está publicada", async () => {
    const { publish, publicaciones } = mods;
    const actual = (await publicaciones.listarPublicaciones(1))[0];

    await expect(publish.restaurarTemporada(actual.version, "test-e2e")).rejects.toThrow(
      /ya es la actual/,
    );
    await expect(publish.restaurarTemporada(99_999, "test-e2e")).rejects.toThrow(
      /No existe/,
    );
    await expect(publish.restaurarTemporada(0, "test-e2e")).rejects.toThrow(
      /no es válida/,
    );
  });

  it("dos publicaciones seguidas no repiten versión y el listado es coherente", async () => {
    const { publish, publicaciones } = mods;

    const primera = await publish.publicarTemporada("test-e2e", "unicidad 1");
    const segunda = await publish.publicarTemporada("test-e2e", "unicidad 2");
    expect(segunda.version).toBe(primera.version + 1);

    const lista = await publicaciones.listarPublicaciones(100);
    const versiones = lista.map((publicacion) => publicacion.version);
    // El índice único (year, version) y el max+1 deben evitar repetidos.
    expect(new Set(versiones).size).toBe(versiones.length);
    // Orden estrictamente descendente, sin huecos entre la cabeza y la anterior.
    for (let i = 1; i < versiones.length; i++) {
      expect(versiones[i - 1]).toBeGreaterThan(versiones[i]);
    }
    expect(lista[0].version).toBe(segunda.version);
    expect(lista[0].nota).toBe("unicidad 2");
    expect(lista[0].cofradias).toBe(46);

    // El JSON se escribe después de confirmar la fila: debe coincidir.
    const texto = await fs.readFile(latestFile(), "utf8");
    const publicado = JSON.parse(texto) as { version: number; cofradias: unknown[] };
    expect(publicado.version).toBe(segunda.version);
    expect(publicado.cofradias).toHaveLength(46);
  });
});
