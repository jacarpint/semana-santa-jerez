import { expect, test } from "@playwright/test";

/**
 * La vista 3D ya no es una página aparte: /3d redirige al mapa en vivo con la
 * ciudad 3D activada, sobre los edificios reales de OpenStreetMap.
 */

test("/3d redirige al mapa unificado y activa la ciudad en 3D", async ({ page }) => {
  await page.goto("/3d");

  await expect(page).toHaveURL(/\/mapa\?vista=3d/);
  await expect(
    page.getByRole("heading", { name: /Seguimiento en vivo/i }).first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Ciudad en 3D" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // La extrusión se instala sobre la fuente vectorial del mapa base.
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const mapa = (window as unknown as { __mapaPrueba?: { getLayer?: (id: string) => unknown } })
          .__mapaPrueba;
        return Boolean(mapa?.getLayer?.("edificios-3d"));
      }),
    )
    .toBe(true);
});

test("los modelos glTF de demostración siguen disponibles para la AR", async ({ request }) => {
  for (const archivo of [
    "paso-demo.gltf",
    "paso-demo-lod.gltf",
    "paso-cristo-demo.gltf",
    "paso-cristo-demo-lod.gltf",
  ]) {
    const asset = await request.get(`/models/${archivo}`);
    expect(asset.ok()).toBe(true);
    expect((await asset.json()).asset.version).toBe("2.0");
  }
});
