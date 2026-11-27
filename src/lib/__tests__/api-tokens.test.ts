import { beforeAll, describe, expect, it } from "vitest";

process.env.PGLITE_DATA_DIR = ".data/pglite-api-tokens-test";

interface Modulos {
  tokens: typeof import("../db/tokens");
  positions: typeof import("../../app/api/positions/route");
  rateLimit: typeof import("../rate-limit");
}

let mods: Modulos;

beforeAll(async () => {
  mods = {
    tokens: await import("../db/tokens"),
    positions: await import("../../app/api/positions/route"),
    rateLimit: await import("../rate-limit"),
  };
  mods.rateLimit.reiniciarLimites();
});

const URL_POSITIONS = "http://localhost/api/positions?day=sabado-santo&time=21:10";

describe("acceso a la API con tokens", () => {
  it("sirve sin token y con un token válido", async () => {
    const anonimo = await mods.positions.GET(new Request(URL_POSITIONS));
    expect(anonimo.status).toBe(200);

    const { token } = await mods.tokens.crearToken({
      nombre: "API test",
      limitePorMinuto: 300,
      actor: "test",
    });
    const conToken = await mods.positions.GET(
      new Request(URL_POSITIONS, {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect(conToken.status).toBe(200);
    const cuerpo = await conToken.json();
    expect(Array.isArray(cuerpo.cofradias)).toBe(true);
  });

  it("rechaza tokens mal formados o revocados", async () => {
    const malFormado = await mods.positions.GET(
      new Request(URL_POSITIONS, {
        headers: { authorization: "Bearer no-es-un-token" },
      }),
    );
    expect(malFormado.status).toBe(401);

    const { token, resumen } = await mods.tokens.crearToken({
      nombre: "Para revocar",
      actor: "test",
    });
    await mods.tokens.revocarToken(resumen.id, "test");

    const revocado = await mods.positions.GET(
      new Request(URL_POSITIONS, {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect(revocado.status).toBe(401);
    expect(revocado.headers.get("www-authenticate")).toContain("Bearer");
  });

  it("aplica el límite anónimo por IP y endpoint", async () => {
    mods.rateLimit.reiniciarLimites();
    // El límite anónimo es 120/min: con 121 peticiones la última debe caer.
    let ultimo = 200;
    for (let i = 0; i < 121; i++) {
      const respuesta = await mods.positions.GET(
        new Request(URL_POSITIONS, {
          headers: { "x-forwarded-for": "203.0.113.7" },
        }),
      );
      ultimo = respuesta.status;
      if (ultimo === 429) break;
    }
    expect(ultimo).toBe(429);
  });
});
