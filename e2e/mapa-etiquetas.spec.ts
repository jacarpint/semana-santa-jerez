import { expect, test } from "@playwright/test";

test("el mapa etiqueta cada cortejo con su nombre corto y su escudo", async ({ page }) => {
  await page.goto("/mapa");

  const marcador = page.locator(".cortejo-marker").first();
  await expect(marcador).toBeVisible({ timeout: 30_000 });
  await expect(marcador).toHaveAttribute("aria-label", /^Ver ficha de /);
  await expect(marcador.locator(".cortejo-marker__avatar")).not.toBeEmpty();
  await expect(marcador.locator(".cortejo-marker__etiqueta")).not.toBeEmpty();
});

test("pulsar la etiqueta de un cortejo abre su ficha", async ({ page }) => {
  await page.goto("/mapa");

  const marcadores = page.locator(".cortejo-marker");
  await expect(marcadores.first()).toBeVisible({ timeout: 30_000 });
  // El panel lateral tapa la zona izquierda: elegimos una etiqueta visible.
  let objetivo = marcadores.first();
  const total = await marcadores.count();
  for (let i = 0; i < total; i++) {
    const candidato = marcadores.nth(i);
    const caja = await candidato.boundingBox();
    if (caja && caja.x > 540 && caja.y > 90 && caja.y < 780) {
      objetivo = candidato;
      break;
    }
  }
  await objetivo.click();
  await expect(
    page
      .locator('aside[aria-label="Panel de seguimiento en vivo"]')
      .locator("h2")
      .first(),
  ).not.toHaveText("Ninguna cofradía seleccionada");
});

test("el mapa permite alternar entre ruta pendiente y ruta completa", async ({ page }) => {
  await page.goto("/mapa");

  const completa = page.getByRole("button", { name: "Pendiente: ver la ruta completa" });
  await expect(completa).toHaveAttribute("aria-pressed", "false");
  await completa.click();
  await expect(
    page.getByRole("button", { name: "Completa: ver solo la ruta pendiente" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("la leyenda está visible y los cortes no se dibujan", async ({ page }) => {
  await page.goto("/mapa");

  await expect(page.getByRole("button", { name: /Leyenda/ })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as { __mapaPrueba?: { getLayoutProperty?: (id: string, key: string) => string } })
          .__mapaPrueba?.getLayoutProperty?.("cortes-fijos", "visibility"),
      ),
    )
    .toBe("none");

  await page.getByRole("button", { name: /Leyenda/ }).click();
  const leyenda = page.locator("#leyenda-cofradias");
  await expect(leyenda).toBeVisible();
  await expect(
    leyenda.getByRole("button", { name: /Ocultar|Mostrar/ }).first(),
  ).toBeVisible();
});

test("la leyenda permite ocultar y mostrar una cofradía", async ({ page }) => {
  await page.goto("/mapa");

  await expect(page.locator(".cortejo-marker").first()).toBeVisible({ timeout: 30_000 });
  const antes = await page.locator(".cortejo-marker").count();
  await page.getByRole("button", { name: /Leyenda/ }).click();
  const interruptor = page.locator("#leyenda-cofradias").getByRole("button", { name: /Ocultar/ }).first();
  await interruptor.click();
  await expect.poll(() => page.locator(".cortejo-marker").count()).toBeLessThan(antes);
  await page.locator("#leyenda-cofradias").getByRole("button", { name: /Mostrar/ }).first().click();
  await expect.poll(() => page.locator(".cortejo-marker").count()).toBe(antes);
});

test("las etiquetas siguen la visibilidad de la capa de cortejos", async ({ page }) => {
  await page.goto("/mapa");

  const marcador = page.locator(".cortejo-marker").first();
  await expect(marcador).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Capas" }).click();
  await page.getByRole("button", { name: "Cortejos en la calle" }).click();
  await expect(marcador).toBeHidden();
});
