import { expect, test, type Page } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@carrera-oficial.local";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "admin";

async function login(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin(\?.*)?$/);
}

test("la auditoría registra, detalla y filtra los cambios del panel", async ({ page }) => {
  await login(page);

  // Un cambio real en los ajustes: debe aparecer en el registro.
  await page.goto("/admin/ajustes");
  await page.locator("#margenCorteMin").fill("12");
  await page.getByRole("button", { name: "Guardar ajustes" }).click();
  await expect(page).toHaveURL(/guardado=1/);

  await page.goto("/admin/auditoria");
  await expect(
    page.getByRole("heading", { name: "Registro de cambios" }),
  ).toBeVisible();

  const fila = page.locator('tr[data-accion="ajustes"]').first();
  await expect(fila).toContainText("Cambiar ajustes");
  await expect(fila).toContainText(/Margen de cortes: 12 min/);
  await expect(fila).toContainText("Ajustes");

  await fila.getByText("Ver datos", { exact: true }).click();
  await expect(fila.locator("pre")).toContainText('"margenCorteMin": 12');

  // Filtro por acción.
  await page.goto("/admin/auditoria?accion=ajustes");
  await expect(page.locator("#accion")).toHaveValue("ajustes");
  await expect(page.locator('tr[data-accion="ajustes"]').first()).toBeVisible();

  // Filtro por entidad.
  await page.goto("/admin/auditoria?entidad=ajustes");
  await expect(page.locator("#entidad")).toHaveValue("ajustes");
  await expect(page.getByText("Limpiar")).toBeVisible();

  // Restaura el margen para no dejar estado raro a otras pruebas.
  await page.goto("/admin/ajustes");
  await page.locator("#margenCorteMin").fill("10");
  await page.getByRole("button", { name: "Guardar ajustes" }).click();
  await expect(page).toHaveURL(/guardado=1/);
});
