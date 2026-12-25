import { expect, test } from "@playwright/test";

/** La función secundaria: horarios de paso por puntos y programa del día. */

test("la vista por punto muestra las próximas cofradías y enlaza con el mapa", async ({ page }) => {
  await page.goto("/horarios?dia=sabado-santo&hora=21:10&punto=catedral");
  await expect(page.getByRole("heading", { name: "Horarios de paso" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Catedral" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Catedral/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: /Ver en el mapa/ }).first()).toBeVisible();
  await expect(page.getByText(/Control oficial|Estimado/).first()).toBeVisible();
});

test("la vista por día muestra el programa con horas de salida, carrera y recogida", async ({ page }) => {
  await page.goto("/horarios?dia=sabado-santo");
  await page.getByRole("tab", { name: "Por día" }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Salida" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Recogida" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Imprimir programa/ })).toHaveAttribute("href", "/programa");
});

test("la vista y el día quedan reflejados en la URL y sobreviven a una recarga", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/horarios?dia=sabado-santo&hora=21:10&punto=catedral");
  const catedral = page.getByRole("button", { name: /Catedral/ });
  await expect(catedral).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(async () => {
      const caja = await catedral.boundingBox();
      return Boolean(caja && caja.x >= 0 && caja.x + caja.width <= 390);
    })
    .toBe(true);

  await page.getByRole("tab", { name: "Tablón" }).click();
  await expect(page).toHaveURL(/vista=tablon/);
  await expect(
    page.getByRole("region", { name: /Tablón de horarios. Desplázate/ }),
  ).toBeVisible();

  await page.reload();
  await expect(page.getByRole("tab", { name: "Tablón" })).toHaveAttribute("aria-selected", "true");
});

test("el panel del mapa ofrece la pestaña de puntos y abre la vista completa", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/mapa?dia=sabado-santo&hora=21:10");
  await page.locator('[aria-controls="panel-vivo"]').click();
  await page.getByRole("tab", { name: "Puntos" }).click();
  await expect(page.getByRole("link", { name: /Ver todos los horarios/ })).toBeVisible();
  await expect(page.getByRole("group", { name: "Punto de paso" })).toBeVisible();
});

test("la API de horarios distingue fuentes y valida el punto", async ({ request }) => {
  const respuesta = await request.get("/api/horarios?punto=aladro&dia=sabado-santo&hora=21:10");
  expect(respuesta.status()).toBe(200);
  const cuerpo = await respuesta.json();
  expect(cuerpo.punto.id).toBe("aladro");
  expect(Array.isArray(cuerpo.pasos)).toBe(true);
  if (cuerpo.pasos.length > 0) {
    expect(["oficial", "estimado"]).toContain(cuerpo.pasos[0].fuente);
  }
  const desconocido = await request.get("/api/horarios?punto=no-existe");
  expect(desconocido.status()).toBe(404);
});
