import { expect, test, type Page } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@carrera-oficial.local";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "admin";
const API = "/api/positions?day=sabado-santo&time=21:10";

async function login(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin(\?.*)?$/);
}

test("un token de API se crea, se usa, se audita y se revoca", async ({ page, request }) => {
  await login(page);
  await page.goto("/admin/tokens");

  await expect(
    page.getByRole("heading", { name: "Tokens para medios y hostelería" }),
  ).toBeVisible();
  await expect(page.getByText(/120 peticiones por minuto/)).toBeVisible();

  await page.getByLabel("Nombre o medio").fill("E2E Medio");
  await page.getByLabel("Límite por minuto").fill("240");
  await page.getByRole("button", { name: "Crear token" }).click();

  const codigo = page.locator("[data-token]");
  await expect(codigo).toBeVisible();
  const token = (await codigo.textContent())?.trim() ?? "";
  expect(token).toMatch(/^coj_[A-Za-z0-9_-]{32}$/);
  await expect(page.getByText(/no se volverá a mostrar/)).toBeVisible();

  // El token vale para la API pública.
  const conToken = await request.get(API, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(conToken.status()).toBe(200);
  const cuerpo = await conToken.json();
  expect(Array.isArray(cuerpo.cofradias)).toBe(true);

  // El listado lo identifica por prefijo, sin enseñar el valor completo.
  await page.goto("/admin/tokens");
  const prefijo = `${token.slice(0, 10)}…`;
  const fila = page.locator(`tr[data-token-row="${prefijo}"]`);
  await expect(fila).toBeVisible();
  await expect(fila).toContainText("E2E Medio");
  await expect(fila).toContainText("240/min");
  await expect(fila).not.toContainText(token);

  // Revocar y comprobar que deja de funcionar.
  await fila.getByText("Revocar", { exact: true }).click();
  await fila.getByRole("button", { name: "Confirmar revocación" }).click();
  await expect(page).toHaveURL(/revocado=1/);
  await expect(page.getByText(/Token revocado/)).toBeVisible();

  const revocado = await request.get(API, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(revocado.status()).toBe(401);

  // La creación y la revocación quedan en auditoría.
  await page.goto("/admin/auditoria?accion=crear-token");
  await expect(page.locator('tr[data-accion="crear-token"]').first()).toBeVisible();
  await page.goto("/admin/auditoria?accion=revocar-token");
  await expect(page.locator('tr[data-accion="revocar-token"]').first()).toBeVisible();
});
