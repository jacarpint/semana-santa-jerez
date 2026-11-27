import { expect, test } from "@playwright/test";

const RUTA_FIXTURE = {
  from: { lat: 36.6815, lon: -6.1302 },
  to: { lat: 36.6852, lon: -6.1265 },
  puntos: [
    { lat: 36.6815, lon: -6.1302 },
    { lat: 36.6831, lon: -6.1289 },
    { lat: 36.6844, lon: -6.1276 },
    { lat: 36.6852, lon: -6.1265 },
  ],
  distanciaM: 1200,
  minutos: 15,
  calles: ["Calle Larga", "Plaza del Arenal"],
  cortesEvitados: 2,
  cruzaCortes: false,
  avisos: ["Se han evitado 2 zonas cortadas."],
  proveedor: "valhalla",
  pasos: [
    { instruccion: "Camine hacia el norte por Calle Larga.", distanciaM: 900, minutos: 11 },
    { instruccion: "Gire a la derecha hacia la Catedral.", distanciaM: 300, minutos: 4 },
  ],
  cortes: [],
  cerca: [],
  margenCorteMin: 10,
};

test("las rutas temáticas enlazan con el planificador y el mapa", async ({ page }) => {
  await page.route("**/api/rutas", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(RUTA_FIXTURE) }),
  );

  await page.goto("/rutas/tematicas");
  await expect(
    page.getByRole("heading", { name: "Cinco formas de recorrer la Semana Santa" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(5);
  await expect(page.getByRole("link", { name: "Ver en el mapa" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Tramo hasta/ }).first()).toBeVisible();

  const completa = page.getByRole("link", { name: "Calcular la ruta completa" }).first();
  const href = await completa.getAttribute("href");
  expect(href).toContain("from=p-alameda");
  expect(href).toContain("to=p-catedral");
  expect(href).toContain("modo=peatonal");

  await completa.click();
  await expect(page).toHaveURL(/\/rutas\?from=p-alameda&to=p-catedral&modo=peatonal/);
  await expect(page.getByRole("button", { name: "Quitar el origen" })).toBeVisible();
  await expect(page.getByText("Alameda Cristina").first()).toBeVisible();
  await expect(page.getByText("Catedral de Jerez").first()).toBeVisible();
  await expect(page.locator('section[aria-label="Resultado de la ruta"]')).toBeVisible();
});
