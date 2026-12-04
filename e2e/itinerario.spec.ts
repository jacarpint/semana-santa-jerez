import { expect, test } from "@playwright/test";

test("Mi Semana estima los tramos a pie y enlaza con la ruta real", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "carrera-oficial:plan:cofradias:v1",
      JSON.stringify(["la-borriquita", "la-coronacion"]),
    );
  });

  await page.goto("/plan");

  await expect(
    page.getByRole("heading", { name: "Cómo moverte entre tus cofradías" }),
  ).toBeVisible();
  await expect(page.getByText("Tramos a pie", { exact: true })).toBeVisible();
  await expect(page.getByText(/La Borriquita\s*→\s*La Coronación/)).toBeVisible();
  await expect(
    page.getByText(/km · ~\d+ min a pie · \d+ min entre salidas/),
  ).toBeVisible();
  await expect(page.getByText(/\d+ min de margen/)).toBeVisible();
  await expect(
    page.getByText(/^(Holgado|Justo|No llega|Sin coordenadas)$/).first(),
  ).toBeVisible();

  const ruta = page.getByRole("link", { name: "Calcular ruta real" }).first();
  await expect(ruta).toHaveAttribute(
    "href",
    /^\/rutas\?from=p-[a-z-]+&to=p-[a-z-]+&modo=peatonal$/,
  );
});
