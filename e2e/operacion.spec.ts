import { expect, test } from "@playwright/test";

/**
 * Operación: la sonda de salud responde con el contrato documentado y la API del
 * mapa soporta ETag/304 sin volver a generar el cuerpo.
 */

test("el endpoint de salud informa del estado de la app", async ({ request }) => {
  const res = await request.get("/api/salud");
  expect(res.status()).toBe(200);
  expect(res.headers()["cache-control"]).toContain("no-store");

  const cuerpo = await res.json();
  expect(cuerpo.ok).toBe(true);
  expect(cuerpo.baseDeDatos.ok).toBe(true);
  expect(cuerpo.temporada).toBeTruthy();
});

test("la API del mapa devuelve ETag y responde 304 al reutilizarlo", async ({ request }) => {
  const primera = await request.get("/api/mapa?day=sabado-santo");
  expect(primera.status()).toBe(200);

  const etag = primera.headers()["etag"];
  expect(etag).toBeTruthy();

  const segunda = await request.get("/api/mapa?day=sabado-santo", {
    headers: { "If-None-Match": etag },
  });
  expect(segunda.status()).toBe(304);
  expect((await segunda.body()).length).toBe(0);
});

test("los cortes devuelven el día y el margen pedidos", async ({ request }) => {
  const res = await request.get("/api/closures?day=madrugada&time=01:30");
  expect(res.status()).toBe(200);
  const cuerpo = await res.json();
  expect(cuerpo.dia).toBe("madrugada");
  expect(typeof cuerpo.margenCorteMin).toBe("number");
  expect(Array.isArray(cuerpo.cortes)).toBe(true);

  const posiciones = await request.get("/api/positions?day=madrugada&time=01:30");
  expect(posiciones.status()).toBe(200);
  const pos = await posiciones.json();
  expect(pos.dia).toBe("madrugada");
});
