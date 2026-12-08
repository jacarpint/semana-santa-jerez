import { beforeAll, describe, expect, it } from "vitest";

// Base y snapshot aparte; sin `latest.json` la app sirve el dataset de
// demostración y el ETag es estable entre ejecuciones.
process.env.PGLITE_DATA_DIR = ".data/pglite-api-mapa-test";
process.env.CARRERA_DATA_DIR = ".data/temporada-api-mapa-test";

// Sin stale-while-revalidate: el margen de cortes vive en la BD y no debe
// servirse un cuerpo viejo con otro margen.
const CACHE_CONTROL = "public, max-age=30, must-revalidate";

let GET: typeof import("../../app/api/mapa/route").GET;

beforeAll(async () => {
  ({ GET } = await import("../../app/api/mapa/route"));
});

describe("GET /api/mapa: ETag y caché", () => {
  it("la primera petición devuelve 200 con ETag y caché compartida", async () => {
    const res = await GET(new Request("http://localhost/api/mapa?day=domingo-ramos"));

    expect(res.status).toBe(200);
    const etag = res.headers.get("etag");
    expect(etag).toMatch(/-m\d+(-b[\w.-]+)?-domingo-ramos"$/);
    expect(res.headers.get("cache-control")).toBe(CACHE_CONTROL);
    // Sin API_CORS_ORIGINS no se abre la API a otros orígenes: la política CORS
    // la aplica el proxy solo para orígenes autorizados explícitamente.
    expect(res.headers.get("access-control-allow-origin")).toBeNull();

    const datos = (await res.json()) as {
      day: string;
      cofradias: unknown[];
      margenCorteMin: number;
    };
    expect(datos.day).toBe("domingo-ramos");
    expect(datos.cofradias.length).toBeGreaterThan(0);
    // El mapa y las rutas comparten el margen que devuelve la base de datos.
    expect(Number.isInteger(datos.margenCorteMin)).toBe(true);
    expect(datos.margenCorteMin).toBeGreaterThanOrEqual(0);
  });

  it("con If-None-Match responde 304 sin generar el cuerpo", async () => {
    const url = "http://localhost/api/mapa?day=domingo-ramos";
    const primera = await GET(new Request(url));
    const etag = primera.headers.get("etag");
    expect(etag).toBeTruthy();

    const segunda = await GET(
      new Request(url, { headers: { "if-none-match": etag! } }),
    );

    expect(segunda.status).toBe(304);
    expect(segunda.headers.get("etag")).toBe(etag);
    expect(segunda.headers.get("cache-control")).toBe(CACHE_CONTROL);
    expect(await segunda.text()).toBe("");
  });

  it("un ETag de otro día no provoca 304", async () => {
    const sabado = await GET(new Request("http://localhost/api/mapa?day=sabado-santo"));
    const etag = sabado.headers.get("etag");
    expect(etag).toBeTruthy();

    const domingo = await GET(
      new Request("http://localhost/api/mapa?day=domingo-ramos", {
        headers: { "if-none-match": etag! },
      }),
    );

    expect(domingo.status).toBe(200);
    expect(await domingo.text()).not.toBe("");
  });

  it("acepta la forma débil W/ del ETag y listas de valores", async () => {
    const url = "http://localhost/api/mapa?day=madrugada";
    const primera = await GET(new Request(url));
    const etag = primera.headers.get("etag");
    expect(etag).toBeTruthy();

    const segunda = await GET(
      new Request(url, {
        headers: { "if-none-match": `W/"otro", ${etag!}` },
      }),
    );

    expect(segunda.status).toBe(304);
    expect(await segunda.text()).toBe("");
  });
});
