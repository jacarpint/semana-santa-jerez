import { expect, test } from "@playwright/test";

/** Ciudad en 3D del mapa: extrusión de edificios reales sobre el estilo base. */

test("el mapa permite activar y desactivar la ciudad en 3D", async ({ page }) => {
  await page.goto("/mapa");
  await expect(page.getByRole("heading", { name: /Seguimiento en vivo/i }).first()).toBeVisible();

  // Esperar a que el estilo y sus capas estén listos antes de conmutar.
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

  const interruptor = page.getByRole("button", { name: "Ciudad en 3D" });
  await expect(interruptor).toBeVisible();
  await expect(interruptor).toHaveAttribute("aria-pressed", "false");

  await interruptor.click();
  await expect(interruptor).toHaveAttribute("aria-pressed", "true");

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const mapa = (window as unknown as {
          __mapaPrueba?: { getLayer?: (id: string) => unknown; getPitch?: () => number };
        }).__mapaPrueba;
        return {
          capa: Boolean(mapa?.getLayer?.("edificios-3d")),
          inclinacion: Math.round(mapa?.getPitch?.() ?? 0),
        };
      }),
      { timeout: 30_000 },
    )
    .toEqual({ capa: true, inclinacion: 56 });

  await interruptor.click();
  await expect(interruptor).toHaveAttribute("aria-pressed", "false");
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const mapa = (window as unknown as { __mapaPrueba?: { getPitch?: () => number } })
          .__mapaPrueba;
        return mapa?.getPitch?.() ?? -1;
      }),
    )
    .toBe(0);
});

test("la vista 3D instala los modelos de nazarenos y pasos", async ({ page }) => {
  await page.goto("/mapa?vista=3d");

  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          (window as unknown as { __mapaPrueba?: { getLayer?: (id: string) => unknown } })
            .__mapaPrueba?.getLayer?.("modelos-3d-cortejos"),
        ),
      ),
    )
    .toBe(true);
  await expect(page.getByText(/Preparando el seguimiento/i)).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as {
          __mapaPrueba?: { getLayoutProperty?: (id: string, key: string) => string };
        }).__mapaPrueba?.getLayoutProperty?.("nazarenos-puntos", "visibility"),
      ),
    )
    .toBe("none");
});

test("el estilo por defecto de noche es Noche cofrade sobre OpenFreeMap", async ({ page }) => {
  // El tema es automático por hora; fijamos la noche para probar el estilo
  // nocturno por defecto con independencia de cuándo se ejecute el test.
  await page.addInitScript(() => {
    localStorage.setItem("carrera-oficial:tema:v1", "noche");
  });
  await page.goto("/mapa");
  await page.getByRole("button", { name: "Capas" }).click();
  await expect(
    page.getByRole("button", { name: "Noche cofrade" }).first(),
  ).toHaveAttribute("aria-pressed", "true");
});
