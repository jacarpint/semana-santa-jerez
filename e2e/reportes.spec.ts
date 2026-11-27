import { expect, test } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@carrera-oficial.local";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "admin";

test("un aviso se envía, se modera, se publica y se retira", async ({ page, request }) => {
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `203.0.113.${Math.floor(Math.random() * 200) + 1}`,
  });

  const descripcion = `Aviso E2E ${Date.now()} calle cortada junto al Arenal`;

  await page.goto("/reportes");
  await expect(
    page.getByRole("heading", { name: "Avisos ciudadanos" }),
  ).toBeVisible();
  await page.selectOption("#tipo-reporte", "corte");
  await page.fill("#descripcion-reporte", descripcion);
  await page.selectOption("#punto-reporte", "p-arenal");
  await page.getByRole("button", { name: "Enviar aviso" }).click();
  await expect(page.getByText(/Aviso recibido/)).toBeVisible();

  await page.goto("/admin/login");
  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin(\?.*)?$/);

  await page.goto("/admin/reportes");
  const pendiente = page.locator("li").filter({ hasText: descripcion }).first();
  await expect(pendiente).toBeVisible();
  await pendiente.getByRole("button", { name: "Aprobar y publicar" }).click();
  await expect(page).toHaveURL(/ok=1/);

  const publicos = await request.get("/api/reportes");
  expect(publicos.ok()).toBe(true);
  const datos = (await publicos.json()) as {
    reportes: { descripcion: string; estado: string }[];
  };
  expect(
    datos.reportes.some((r) => r.descripcion === descripcion && r.estado === "aprobado"),
  ).toBe(true);

  await page.goto("/reportes");
  await expect(page.getByText(descripcion)).toBeVisible();

  await page.goto("/admin/reportes");
  const aprobado = page.locator("li").filter({ hasText: descripcion }).first();
  await aprobado.getByRole("button", { name: "Retirar" }).click();
  await expect(page).toHaveURL(/ok=1/);

  const despues = (await (await request.get("/api/reportes")).json()) as {
    reportes: { descripcion: string }[];
  };
  expect(despues.reportes.some((r) => r.descripcion === descripcion)).toBe(false);
});
