import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("la búsqueda global encuentra hermandades y páginas sin tildes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Buscar en la app" }).click();
  await expect(page).toHaveURL(/\/buscar$/);
  await expect(page.getByRole("heading", { name: "¿Qué estás buscando?" })).toBeVisible();

  await page.locator("#q").fill("angustias");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page).toHaveURL(/\/buscar\?q=angustias/);
  const resultado = page.getByRole("link", { name: /Las Angustias/ }).first();
  await expect(resultado).toBeVisible();
  await resultado.click();
  await expect(page).toHaveURL(/\/cofradias\/las-angustias/);
  await expect(
    page.getByRole("heading", { name: "Las Angustias", exact: true }).first(),
  ).toBeVisible();

  // Sin tildes.
  await page.goto("/buscar?q=coronacion");
  await expect(page.getByRole("link", { name: /La Coronación/ }).first()).toBeVisible();

  // Páginas de la app.
  await page.goto("/buscar?q=programa");
  const paginas = page.getByRole("region", { name: "Páginas" });
  await expect(paginas.getByRole("link", { name: /Programa/ })).toHaveAttribute(
    "href",
    "/programa",
  );

  // Sin resultados.
  await page.goto("/buscar?q=xyz-no-existe");
  await expect(page.getByText("No encontramos nada")).toBeVisible();

  // Atajo Ctrl+K. En producción la página tarda un poco en hidratarse: abrir
  // y cerrar el reloj demuestra que los listeners de cliente ya están vivos.
  await page.goto("/");
  await page.getByRole("button", { name: /Abrir el reloj de la Semana Santa/ }).click();
  await expect(page.getByRole("dialog", { name: "Reloj de la Semana Santa" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  await expect(page).toHaveURL(/\/buscar$/);
});

test("los resultados de búsqueda pasan axe", async ({ page }) => {
  await page.goto("/buscar?q=madrugada");
  await expect(page.getByRole("heading", { name: /Resultados para/ })).toBeVisible();

  const auditoria = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(auditoria.violations).toEqual([]);
});
