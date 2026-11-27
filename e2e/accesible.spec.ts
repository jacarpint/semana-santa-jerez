import { expect, test } from "@playwright/test";

test("la página accesible reúne zonas PMR, aparcamientos, aseos y pasos", async ({ page }) => {
  await page.goto("/accesible");
  await expect(
    page.getByRole("heading", { name: "Semana Santa accesible" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Zonas reservadas PMR" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Aparcamientos adaptados" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Aseos con cabina adaptada" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Pasos de peatones/ }),
  ).toBeVisible();

  await expect(page.getByRole("link", { name: "Ver en el mapa" }).first()).toHaveAttribute(
    "href",
    /^\/mapa\?point=serv-/,
  );
  await expect(
    page.getByRole("link", { name: "Calcular ruta accesible" }),
  ).toHaveAttribute("href", "/rutas?modo=silla-ruedas");
});
