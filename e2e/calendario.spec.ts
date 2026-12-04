import { expect, test } from "@playwright/test";

test("Mi Semana ofrece una URL de calendario suscribible", async ({ page, request }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "carrera-oficial:plan:cofradias:v1",
      JSON.stringify(["la-entrega"]),
    );
  });

  await page.goto("/plan");
  await page.getByRole("button", { name: "Suscribirme" }).click();

  const url = page.locator("#url-calendario");
  await expect(url).toBeVisible();
  await expect(url).toHaveValue(/\/api\/calendario\?cofradias=la-entrega&suscribir=1$/);
  await expect(page.getByRole("link", { name: "Abrir en Calendar" })).toHaveAttribute(
    "href",
    /^webcal:\/\/.+\/api\/calendario\?cofradias=la-entrega&suscribir=1$/,
  );

  const ics = await request.get("/api/calendario?cofradias=la-entrega&suscribir=1");
  expect(ics.ok()).toBe(true);
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  expect(ics.headers()["content-disposition"]).toContain("inline");
  const cuerpo = await ics.text();
  expect(cuerpo).toContain("REFRESH-INTERVAL;VALUE=DURATION:PT6H");
  expect(cuerpo).toContain("UID:la-entrega-");

  const descarga = await request.get("/api/calendario?cofradias=la-entrega");
  expect(descarga.headers()["content-disposition"]).toContain("attachment");
});
