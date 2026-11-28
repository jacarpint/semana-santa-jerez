import { expect, test } from "@playwright/test";

test("el plano imprimible dibuja la carrera y los servicios sin red", async ({ page }) => {
  await page.goto("/plano");

  await expect(page.getByRole("heading", { name: /Plano imprimible del centro/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /Plano esquemático del centro/ })).toBeVisible();
  await expect(page.getByText(/Carrera oficial \(Plaza Aladro/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Imprimir plano/ })).toBeVisible();
});

test("las guías en inglés y francés incluyen horarios y plano", async ({ page }) => {
  for (const [ruta, texto] of [
    ["/en", "Schedules of all 46 brotherhoods"],
    ["/fr", "Horaires des 46 confréries"],
  ] as const) {
    await page.goto(ruta);
    await expect(page.getByRole("heading", { name: texto })).toBeVisible();
    await expect(page.getByRole("link", { name: /Printable|imprimable/i }).first()).toBeVisible();
  }
});
