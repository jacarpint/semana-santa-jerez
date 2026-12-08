import { beforeAll, describe, expect, it } from "vitest";

process.env.PGLITE_DATA_DIR = ".data/pglite-tokens-test";

interface Modulos {
  tokens: typeof import("../db/tokens");
}

let mods: Modulos;

beforeAll(async () => {
  mods = { tokens: await import("../db/tokens") };
});

describe("tokens persistidos", () => {
  it("crea, valida, cuenta usos y revoca", async () => {
    const { tokens } = mods;
    const { token, resumen } = await tokens.crearToken({
      nombre: "Medio de prueba",
      limitePorMinuto: 240,
      actor: "test",
    });

    expect(token).toMatch(/^coj_/);
    expect(resumen.nombre).toBe("Medio de prueba");
    expect(resumen.activo).toBe(true);
    expect(resumen.limitePorMinuto).toBe(240);
    expect(resumen.usos).toBe(0);

    const lista = await tokens.listarTokens(100);
    const guardado = lista.find((item) => item.id === resumen.id);
    expect(guardado?.prefijo).toBe(resumen.prefijo);
    expect(guardado?.prefijo).not.toContain(token.slice(10));

    const valido = await tokens.validarToken(token);
    expect(valido).toEqual({
      id: resumen.id,
      nombre: "Medio de prueba",
      limitePorMinuto: 240,
    });
    expect(await tokens.validarToken(`${token}x`)).toBeNull();
    expect(await tokens.validarToken("coj_invalido")).toBeNull();

    await tokens.registrarUso(resumen.id);
    await tokens.registrarUso(resumen.id);
    // Los usos se acumulan en memoria: hay que volcar para verlos en la base.
    await tokens.flushUsosTokens();
    const trasUsos = (await tokens.listarTokens(100)).find((item) => item.id === resumen.id);
    expect(trasUsos?.usos).toBe(2);
    expect(trasUsos?.ultimoUso).toBeTruthy();

    const resumenGlobal = await tokens.resumenTokens();
    expect(resumenGlobal.peticiones).toBeGreaterThanOrEqual(2);
    expect(resumenGlobal.activos).toBeGreaterThanOrEqual(1);

    expect(await tokens.revocarToken(resumen.id, "test")).toBe(true);
    expect(await tokens.validarToken(token)).toBeNull();
    expect(await tokens.revocarToken(resumen.id, "test")).toBe(false);

    const revocado = (await tokens.listarTokens(100)).find((item) => item.id === resumen.id);
    expect(revocado?.activo).toBe(false);
    expect(revocado?.revocadoEn).toBeTruthy();
  });

  it("rechaza nombres demasiado cortos y limita el máximo", async () => {
    const { tokens } = mods;
    await expect(
      tokens.crearToken({ nombre: "ab", actor: "test" }),
    ).rejects.toThrow(/al menos 3/);

    const { resumen } = await tokens.crearToken({
      nombre: "Límite enorme",
      limitePorMinuto: 99999,
      actor: "test",
    });
    expect(resumen.limitePorMinuto).toBe(1200);
  });

  it("acumula usos en memoria y los vuelca en bloque", async () => {
    const { tokens } = mods;
    const { resumen } = await tokens.crearToken({
      nombre: "Contador por lotes",
      actor: "test",
    });

    await tokens.registrarUso(resumen.id);
    await tokens.registrarUso(resumen.id);
    await tokens.registrarUso(resumen.id);

    // Mientras no toque el volcado, una lectura autenticada no escribe en la
    // base: el contador sigue a cero.
    const antes = (await tokens.listarTokens(100)).find((item) => item.id === resumen.id);
    expect(antes?.usos).toBe(0);
    expect(antes?.ultimoUso).toBeNull();

    await tokens.flushUsosTokens();
    const despues = (await tokens.listarTokens(100)).find((item) => item.id === resumen.id);
    expect(despues?.usos).toBe(3);
    expect(despues?.ultimoUso).toBeTruthy();

    // Un volcado sin usos pendientes no duplica el contador.
    await tokens.flushUsosTokens();
    const sinCambios = (await tokens.listarTokens(100)).find((item) => item.id === resumen.id);
    expect(sinCambios?.usos).toBe(3);
  });

  it("rechaza un token caducado", async () => {
    const { tokens } = mods;
    const { token, resumen } = await tokens.crearToken({
      nombre: "Token caducado",
      diasValidez: 1,
      actor: "test",
    });

    expect(resumen.expiraEn).toBeTruthy();
    expect(await tokens.validarToken(token)).not.toBeNull();

    const { getDb } = await import("../db/client");
    const { apiTokens } = await import("../db/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    await db
      .update(apiTokens)
      .set({ expiraEn: new Date(Date.now() - 1_000) })
      .where(eq(apiTokens.id, resumen.id));

    expect(await tokens.validarToken(token)).toBeNull();
  });
});
