import { expect, test } from "@playwright/test";

/** Controles de orientación de la cámara del mapa en vivo. */

test("los controles de cámara giran, orientan al norte e inclinan el mapa", async ({ page }) => {
  await page.goto("/mapa");

  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          (window as unknown as { __mapaPrueba?: { getLayer?: (id: string) => unknown } })
            .__mapaPrueba?.getLayer?.("recorridos-linea"),
        ),
      ),
    )
    .toBe(true);

  const leer = () =>
    page.evaluate(() => {
      const mapa = (window as unknown as {
        __mapaPrueba?: { getBearing: () => number; getPitch: () => number };
      }).__mapaPrueba;
      return {
        rumbo: Math.round(mapa?.getBearing() ?? -1),
        inclinacion: Math.round(mapa?.getPitch() ?? -1),
      };
    });

  const inicial = await leer();

  await page.getByRole("button", { name: "Girar la cámara a la derecha" }).click();
  await expect.poll(async () => (await leer()).rumbo).not.toBe(inicial.rumbo);

  await page.getByRole("button", { name: "Orientar el mapa al norte" }).click();
  await expect.poll(async () => (await leer()).rumbo).toBe(0);

  await page.getByRole("button", { name: "Inclinar o poner el mapa plano" }).click();
  await expect.poll(async () => (await leer()).inclinacion).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Inclinar o poner el mapa plano" }).click();
  await expect.poll(async () => (await leer()).inclinacion).toBe(0);
});
