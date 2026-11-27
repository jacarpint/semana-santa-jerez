import { expect, test } from "@playwright/test";

test("la página cómo llegar enlaza aparcamientos, taxi y rutas", async ({ page }) => {
  await page.goto("/llegar");
  await expect(
    page.getByRole("heading", { name: "Cómo llegar y aparcar sin sorpresas" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Aparcamientos de entrada al centro" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ruta al Arenal" }).first(),
  ).toHaveAttribute("href", "/rutas?from=p-parking-alameda&to=p-arenal&modo=peatonal");
  await expect(page.getByRole("link", { name: "Ver en el mapa" }).first()).toHaveAttribute(
    "href",
    /^\/mapa\?point=/,
  );
  await expect(page.getByRole("link", { name: "Ver plazas y aseos" })).toHaveAttribute(
    "href",
    "/accesible",
  );
});
