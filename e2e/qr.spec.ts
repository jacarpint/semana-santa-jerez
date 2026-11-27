import { expect, test } from "@playwright/test";

test("el estudio de QR genera un cartel para una hermandad", async ({ page }) => {
  await page.goto("/qr?cofradia=la-entrega");
  await expect(
    page.getByRole("heading", { name: "Carteles y códigos QR" }),
  ).toBeVisible();
  await expect(page.locator("#cofradia-qr")).toHaveValue("la-entrega");

  const qr = page.getByRole("img", { name: /Código QR para/ });
  await expect(qr).toBeVisible();
  await expect(qr).toHaveAttribute(
    "src",
    /\/api\/qr\?url=%2Fcofradias%2Fla-entrega&tema=claro&size=512/,
  );
  await expect(page.getByRole("link", { name: "Descargar SVG" })).toHaveAttribute(
    "href",
    /download=1/,
  );
});

test("el endpoint QR devuelve SVG y rechaza destinos externos", async ({ request }) => {
  const svg = await request.get("/api/qr?url=%2Fmapa&tema=claro");
  expect(svg.ok()).toBe(true);
  expect(svg.headers()["content-type"]).toContain("image/svg+xml");
  const cuerpo = await svg.text();
  expect(cuerpo).toContain("<svg");
  expect(cuerpo).toContain("#ffffff");

  const descarga = await request.get("/api/qr?url=%2Fmapa&download=1");
  expect(descarga.headers()["content-disposition"]).toContain("attachment");

  const externo = await request.get("/api/qr?url=https%3A%2F%2Fejemplo.es");
  expect(externo.status()).toBe(400);
});
