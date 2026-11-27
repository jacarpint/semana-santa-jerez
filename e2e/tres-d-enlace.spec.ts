import { expect, test } from "@playwright/test";

test("el enlace histórico /3d?cofradia abre el mapa 3D con esa hermandad", async ({ page }) => {
  await page.goto("/3d?cofradia=la-entrega");

  await expect(page).toHaveURL(/\/mapa\?vista=3d&cofradia=la-entrega/);
  await expect(page.getByRole("button", { name: "Ciudad en 3D" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page
      .locator('aside[aria-label="Panel de seguimiento en vivo"]')
      .getByRole("heading", { name: "La Entrega" }),
  ).toBeVisible();
});

test("el enlace /mapa?vista=3d abre el mapa en 3D", async ({ page }) => {
  await page.goto("/mapa?vista=3d");
  await expect(page.getByRole("button", { name: "Ciudad en 3D" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
