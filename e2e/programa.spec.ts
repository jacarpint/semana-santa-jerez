import { expect, test } from "@playwright/test";

test("el programa imprimible agrupa las hermandades por día", async ({ page }) => {
  await page.goto("/programa");
  await expect(
    page.getByRole("heading", { name: "Programa de mano" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Sábado de Pasión" }),
  ).toBeVisible();
  await expect(page.getByText("La Entrega").first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Código QR al mapa en vivo" })).toHaveAttribute(
    "src",
    /\/api\/qr\?url=%2Fmapa&tema=claro/,
  );
  await expect(page.getByRole("button", { name: "Imprimir programa" })).toBeVisible();

  const filas = page.locator(".programa tbody tr");
  expect(await filas.count()).toBeGreaterThanOrEqual(46);
});
