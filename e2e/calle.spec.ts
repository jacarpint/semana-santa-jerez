import { expect, test } from "@playwright/test";

/**
 * «¿Qué pasa en mi calle?»: se elige una calle del itinerario y la app dice qué
 * cofradías pasan por ella, con hora de cabeza y cola.
 */

test("las calles con más paso llevan a una lista de cofradías", async ({ page }) => {
  await page.goto("/calle");

  await expect(
    page.getByRole("heading", { name: /Qué pasa en mi calle/i }).first(),
  ).toBeVisible();

  // Atajo: la primera calle con más cofradías.
  const atajo = page.locator('section[aria-labelledby="calles-frecuentes"] button').first();
  await expect(atajo).toBeVisible();
  const nombreCalle = (await atajo.innerText()).split("\n")[0]?.trim() ?? "";
  await atajo.click();

  const titulo = page.locator("#resultados-calle");
  await expect(titulo).toBeVisible();
  await expect(titulo).toHaveText(new RegExp(nombreCalle.split(" ")[0] ?? ".", "i"));
  // El resumen anuncia el estado de la calle y las horas.
  await expect(page.getByText(/pasando ahora/i).first()).toBeVisible();
});

test("el buscador sugiere calles del itinerario y filtra", async ({ page }) => {
  await page.goto("/calle");

  const buscador = page.getByLabel(/En qué calle vas a estar/i);
  // Texto parcial: la lista de sugerencias aparece bajo el campo.
  await buscador.fill("Aren");
  await page.waitForTimeout(400);

  const sugerencia = page.getByRole("button", { name: /Arenal/i }).first();
  await expect(sugerencia).toBeVisible();
  await sugerencia.click();

  await expect(page.locator("#resultados-calle")).toBeVisible();
  // Se puede saltar al siguiente paso del reloj si no hay nadie ahora.
  const salto = page.getByRole("button", { name: /Ir a la siguiente cofradía/i });
  if (await salto.count()) await expect(salto).toBeEnabled();
});
