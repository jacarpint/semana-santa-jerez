import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("los ajustes de lectura se aplican, persisten y pasan axe", async ({ page }) => {
  // El tema automático depende de la hora: fijamos la noche para comprobar el
  // alto contraste nocturno (fondo negro) con independencia de cuándo se corra.
  await page.addInitScript(() => {
    localStorage.setItem("carrera-oficial:tema:v1", "noche");
  });
  await page.goto("/accesible");

  await expect(
    page.getByRole("heading", { name: "Ajustes de lectura" }),
  ).toBeVisible();

  const region = page.getByRole("region", { name: "Ajustes de lectura" });
  const texto = region.getByRole("switch", { name: "Texto más grande" });
  const contraste = region.getByRole("switch", { name: "Alto contraste" });

  await texto.click();
  await contraste.click();

  await expect(page.locator("html")).toHaveAttribute("data-texto", "grande");
  await expect(page.locator("html")).toHaveAttribute("data-contraste", "1");
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).fontSize),
  ).toBe("19px");
  expect(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  ).toBe("rgb(0, 0, 0)");

  // Persisten tras recargar y los interruptores reflejan el estado.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-texto", "grande");
  await expect(texto).toHaveAttribute("aria-checked", "true");
  await expect(contraste).toHaveAttribute("aria-checked", "true");

  const auditoria = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(auditoria.violations).toEqual([]);
});

test("los ajustes de lectura se alcanzan desde el menú «Más»", async ({ page }) => {
  await page.goto("/");
  await page.locator("header nav").getByRole("button", { name: "Más" }).click();
  await page
    .locator("#menu-mas")
    .getByRole("link", { name: "Accesibilidad" })
    .click();
  await expect(page).toHaveURL(/accesible/);

  const texto = page.getByRole("switch", { name: "Texto más grande" }).first();
  await expect(texto).toBeVisible();
  await texto.click();
  await expect(page.locator("html")).toHaveAttribute("data-texto", "grande");
});
