import { describe, expect, it } from "vitest";

describe("ajustes persistidos", () => {
  it("guarda y recupera el margen de cortes", async () => {
    // Base de datos aparte para no mezclar con la del panel en desarrollo.
    process.env.PGLITE_DATA_DIR = ".data/pglite-test";
    const { getAjustes, setAjustes } = await import("../db/ajustes");

    const inicial = await getAjustes();
    await setAjustes({ margenCorteMin: 7 }, "test");
    expect((await getAjustes()).margenCorteMin).toBe(7);

    await setAjustes({ margenCorteMin: inicial.margenCorteMin }, "test");
    expect((await getAjustes()).margenCorteMin).toBe(inicial.margenCorteMin);
  });
});
