import { expect, test } from "@playwright/test";

/**
 * La jornada no cambia a medianoche mientras haya cofradías en la calle.
 * Antes, `/mapa` pedía los recorridos del día civil siguiente y hacía
 * desaparecer la hermandad que todavía estaba recogiéndose.
 */
test("cruzar la medianoche mantiene Sábado Santo y no recarga el mapa", async ({ page }) => {
  await page.goto("/mapa?dia=sabado-santo&hora=23:50");

  const dia = page.locator("#dia-seguimiento");
  await expect(dia).toHaveValue("sabado-santo");

  await page.getByRole("button", { name: "Avanzar 15 minutos" }).click();

  await expect(dia).toHaveValue("sabado-santo");
  await expect(page.locator('aside[aria-label="Panel de seguimiento en vivo"]')).toBeVisible();
});

test("la Madrugada sigue en el mapa después de las siete", async ({ page }) => {
  await page.goto("/mapa?dia=madrugada&hora=06:50");

  const dia = page.locator("#dia-seguimiento");
  await expect(dia).toHaveValue("madrugada");

  await page.getByRole("button", { name: "Avanzar 15 minutos" }).click();

  // La Yedra recoge a las 11:30: a las 07:05 sigue desfilando.
  await expect(dia).toHaveValue("madrugada");
  await expect(page.locator('aside[aria-label="Panel de seguimiento en vivo"]')).toBeVisible();
});
