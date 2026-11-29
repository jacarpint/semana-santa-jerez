import { expect, test } from "@playwright/test";

/** Los clics en una cofradía deben llegar siempre a su ficha. */
test("una tarjeta del listado abre la ficha de la hermandad", async ({ page }) => {
  await page.goto("/cofradias");

  const tarjeta = page.locator('a.card[href^="/cofradias/"]').first();
  await expect(tarjeta).toBeVisible();
  const destino = await tarjeta.getAttribute("href");
  expect(destino).toMatch(/^\/cofradias\/[a-z0-9-]+$/);

  await tarjeta.click();
  await expect(page).toHaveURL(new RegExp(`${destino}$`));
  await expect(page.locator("h1")).toBeVisible();
});

test("el botón 3D de una cofradía abre el mapa en vista 3D", async ({ page }) => {
  await page.goto("/mapa?cofradia=la-caridad");

  const enlace = page.getByRole("link", { name: "Ver en 3D" });
  await expect(enlace).toBeVisible({ timeout: 30_000 });
  await expect(enlace).toHaveAttribute("href", "/mapa?vista=3d&cofradia=la-caridad");

  await enlace.click();
  await expect(page).toHaveURL(/\/mapa\?vista=3d&cofradia=la-caridad/);
});

test("en móvil, llegar a una cofradía desde su ficha abre la hoja del mapa", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/cofradias/la-caridad");

  await page.getByRole("link", { name: "Ver en el mapa" }).first().click();
  await expect(page.locator("#panel-vivo")).toBeVisible({ timeout: 30_000 });
});

test("la ficha de una cofradía no muestra imágenes rotas", async ({ page }) => {
  await page.goto("/cofradias/la-soledad");

  const rotas = page.locator('img:not([src^="data:"])');
  const total = await rotas.count();
  // En producción las imágenes optimizadas pueden tardar un poco más que el
  // HTML: se espera a que terminen de cargar antes de comprobar naturalWidth.
  await expect
    .poll(
      () =>
        rotas.evaluateAll((nodos) =>
          nodos.every(
            (nodo) =>
              (nodo as HTMLImageElement).complete &&
              (nodo as HTMLImageElement).naturalWidth > 0,
          ),
        ),
      { timeout: 15_000 },
    )
    .toBe(true);
  for (let i = 0; i < total; i++) {
    const imagen = rotas.nth(i);
    const cargada = await imagen.evaluate((nodo: HTMLImageElement) => nodo.naturalWidth > 0);
    expect(cargada, `La imagen ${await imagen.getAttribute("src")} no cargó`).toBe(true);
  }
});
