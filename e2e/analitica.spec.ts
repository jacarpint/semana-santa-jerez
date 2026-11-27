import { expect, test } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@carrera-oficial.local";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "admin";

test("el panel muestra la analítica anónima de avisos", async ({ page }) => {
  await page.goto("/admin/login");
  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin(\?.*)?$/);

  await page.goto("/admin/analitica");
  await expect(
    page.getByRole("heading", { name: "Avisos ciudadanos" }),
  ).toBeVisible();
  for (const etiqueta of [
    "Avisos recibidos",
    "Tasa de aprobación",
    "Por tipo",
    "Por hora del día",
    "Puntos con más avisos",
  ]) {
    await expect(page.getByText(etiqueta, { exact: true })).toBeVisible();
  }
  await expect(page.getByText(/No se muestran nombres, IP ni datos personales/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Moderación" })).toHaveAttribute(
    "href",
    "/admin/reportes",
  );
});
