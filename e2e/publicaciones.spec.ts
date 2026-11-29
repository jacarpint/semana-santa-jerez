import fs from "node:fs/promises";
import path from "node:path";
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

async function publicar(page: Page, nota: string): Promise<number> {
  await page.goto("/admin");
  await page.locator('input[name="nota"]').fill(nota);
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page).toHaveURL(/\/admin\?publicado=\d+/);
  const version = new URL(page.url()).searchParams.get("publicado");
  return Number(version);
}

test("el historial permite comparar y restaurar una versión anterior", async ({ page }) => {
  // Publicar en desarrollo regenera el dataset compilado: se deja como estaba
  // para que los tests unitarios posteriores no vean datos de esta prueba.
  const rutaDataset = path.join(process.cwd(), "src", "lib", "data", "cofradias.ts");
  const datasetOriginal = await fs.readFile(rutaDataset, "utf8");
  try {
  await login(page);

  const primera = await publicar(page, "E2E · versión de referencia");
  const segunda = await publicar(page, "E2E · versión posterior");
  expect(segunda).toBe(primera + 1);

  await page.goto("/admin/publicaciones");
  await expect(
    page.getByRole("heading", { name: "Versiones de la temporada" }),
  ).toBeVisible();
  await expect(page.getByText("Versión actual")).toBeVisible();
  await expect(page.locator(`tr[data-version="${segunda}"]`).getByText("Actual")).toBeVisible();
  await expect(page.getByRole("link", { name: "Volver al panel" })).toHaveAttribute(
    "href",
    "/admin",
  );

  // Comparar la versión de referencia con la actual.
  await page.locator(`a[href="/admin/publicaciones?comparar=${primera}"]`).click();
  await expect(
    page.getByRole("heading", { name: `v${primera} → v${segunda}` }),
  ).toBeVisible();
  await expect(page.getByText("Cambios entre versiones")).toBeVisible();

  // Restaurar la versión de referencia: se crea una versión nueva.
  const fila = page.locator(`tr[data-version="${primera}"]`);
  await fila.getByText("Restaurar", { exact: true }).click();
  await fila.getByRole("button", { name: `Restaurar v${primera}` }).click();

  await expect(page).toHaveURL(
    new RegExp(`/admin/publicaciones\\?restaurado=${segunda + 1}&origen=${primera}`),
  );
  await expect(
    page.getByText(new RegExp(`Publicada la versión v${segunda + 1}`)),
  ).toBeVisible();
  await expect(
    page.locator(`tr[data-version="${segunda + 1}"]`).getByText("Actual"),
  ).toBeVisible();
  await expect(
    page.locator(`tr[data-version="${segunda + 1}"]`).getByText("Restaurada"),
  ).toBeVisible();
  await expect(
    page.getByText(`Restauración de v${primera}`).first(),
  ).toBeVisible();
  } finally {
    await fs.writeFile(rutaDataset, datasetOriginal, "utf8");
  }
});
