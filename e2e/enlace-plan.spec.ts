import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PLAN_KEY = "carrera-oficial:plan:cofradias:v1";

test("un enlace compartido se añade al plan, persiste y se puede volver a copiar", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  await page.goto("/plan?cofradias=la-borriquita,las-angustias,no-existe");

  await expect(page.getByText("Plan compartido")).toBeVisible();
  await expect(page.getByText("2 hermandades en este enlace")).toBeVisible();
  await expect(page.getByText(/La Borriquita, Las Angustias/)).toBeVisible();

  const auditoria = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(auditoria.violations).toEqual([]);

  await page.getByRole("button", { name: "Añadir a Mi Semana" }).first().click();
  await expect(page.getByText("Plan compartido")).toBeHidden();
  await expect(page.getByText(/hermandades en Mi Semana/)).toBeVisible();

  const guardadas = await page.evaluate((clave) => localStorage.getItem(clave), PLAN_KEY);
  expect(JSON.parse(guardadas ?? "[]")).toEqual(["la-borriquita", "las-angustias"]);
  expect(new URL(page.url()).searchParams.get("cofradias")).toBeNull();

  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.getByText("Enlace del plan copiado al portapapeles")).toBeVisible();
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiado).toContain("/plan?cofradias=");
  expect(copiado).toContain("la-borriquita");
  expect(copiado).toContain("las-angustias");
});

test("descartar un enlace no modifica el plan guardado", async ({ page }) => {
  await page.addInitScript((clave) => {
    localStorage.setItem(clave, JSON.stringify(["el-nazareno"]));
  }, PLAN_KEY);

  await page.goto("/plan?cofradias=la-borriquita");
  await expect(page.getByText("1 hermandad en este enlace")).toBeVisible();

  await page.getByRole("button", { name: "Descartar" }).click();
  await expect(page.getByText("Plan compartido")).toBeHidden();
  await expect(page.getByText("El Nazareno").first()).toBeVisible();

  const guardadas = await page.evaluate((clave) => localStorage.getItem(clave), PLAN_KEY);
  expect(JSON.parse(guardadas ?? "[]")).toEqual(["el-nazareno"]);
  expect(new URL(page.url()).searchParams.get("cofradias")).toBeNull();
});
