import { afterAll, describe, expect, it, vi } from "vitest";
import { getPoint } from "../data/places";

// Base de datos aislada para no tocar la del panel en desarrollo.
process.env.PGLITE_DATA_DIR = ".data/pglite-api-test";

describe("API de cortes y rutas", () => {
  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("GET /api/closures devuelve la carrera y los cortes dinámicos con su margen", async () => {
    const { GET } = await import("../../app/api/closures/route");
    const res = await GET(
      new Request("http://localhost/api/closures?at=2027-03-27T19:30:00"),
    );
    expect(res.status).toBe(200);

    const datos = (await res.json()) as {
      cortes: { id: string; fijo?: boolean; hasta: string | null }[];
    };
    const carrera = datos.cortes.find((corte) => corte.id === "corte-carrera-oficial");
    const dinamico = datos.cortes.find((corte) => !corte.fijo);

    expect(carrera).toBeTruthy();
    expect(dinamico).toBeTruthy();
    // Antes se anunciaban 10 min después de la hora actual, sin contar lo que
    // tarda en pasar el cortejo; ahora la reapertura es siempre más tardía.
    expect(dinamico?.hasta! > "19:40").toBe(true);
  });

  it("GET /api/mapa devuelve solo las cofradías del día y la agenda de la semana", async () => {
    const { GET } = await import("../../app/api/mapa/route");
    const res = await GET(new Request("http://localhost/api/mapa?day=domingo-ramos"));
    expect(res.status).toBe(200);

    const datos = (await res.json()) as {
      day: string;
      cofradias: { dia: string; recorrido: { hitos: unknown[] } }[];
      agenda: unknown[];
      puntos: unknown[];
    };
    expect(datos.day).toBe("domingo-ramos");
    expect(datos.cofradias.length).toBeGreaterThan(0);
    expect(datos.cofradias.every((c) => c.dia === "domingo-ramos")).toBe(true);
    expect(datos.cofradias.every((c) => c.recorrido.hitos.length > 10)).toBe(true);
    expect(datos.agenda).toHaveLength(46);
    expect(Array.isArray(datos.puntos)).toBe(true);
  });

  it("incluye las cofradías del Jueves que siguen en la madrugada", async () => {
    const { GET } = await import("../../app/api/mapa/route");
    const res = await GET(new Request("http://localhost/api/mapa?day=madrugada"));
    const datos = (await res.json()) as { cofradias: { dia: string }[] };

    expect(datos.cofradias.some((c) => c.dia === "jueves-santo")).toBe(true);
    expect(datos.cofradias.some((c) => c.dia === "madrugada")).toBe(true);
  });

  it("POST /api/rutas incluye el margen y las cofradías cercanas al destino", async () => {    // Sin red: ORS y Valhalla fallan y se usa el grafo local.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("sin red en el test");
      }),
    );

    const { POST } = await import("../../app/api/rutas/route");
    const desde = getPoint("p-catedral");
    const hasta = getPoint("p-larga");
    const res = await POST(
      new Request("http://localhost/api/rutas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: { lat: desde.lat, lon: desde.lon },
          to: { lat: hasta.lat, lon: hasta.lon },
          when: "2027-03-27T11:00:00",
          modo: "peatonal",
        }),
      }),
    );

    expect(res.status).toBe(200);
    const plan = (await res.json()) as {
      proveedor: string;
      margenCorteMin: number;
      cortes: unknown[];
      cerca: unknown[];
    };
    expect(plan.proveedor).toBe("local");
    expect(plan.margenCorteMin).toBe(10);
    expect(Array.isArray(plan.cortes)).toBe(true);
    expect(Array.isArray(plan.cerca)).toBe(true);
  });
});
