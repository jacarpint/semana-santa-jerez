import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("la página AR ofrece previsualización y explica el fallback", async ({ page }) => {
  await page.goto("/3d/ar");

  await expect(
    page.getByRole("heading", { name: "Ver el paso en tu calle" }),
  ).toBeVisible();
  await expect(page.getByText(/Este dispositivo no ofrece AR WebXR/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Previsualización 3D" }),
  ).toBeVisible();
  await expect(page.locator("canvas").first()).toBeVisible();
  await expect(page.getByText(/Modelo glTF de demostración/)).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Código QR para abrir la experiencia de AR/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Licencias", exact: true }),
  ).toHaveAttribute("href", "/docs/3D-LICENCIAS.md");

  const auditoria = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(auditoria.violations).toEqual([]);
});

test("con WebXR simulado ofrece iniciar la sesión", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "xr", {
      configurable: true,
      value: {
        isSessionSupported: async () => true,
      },
    });
  });

  await page.goto("/3d/ar");
  await expect(page.getByText("AR disponible en este dispositivo")).toBeVisible();
  await expect(page.getByRole("button", { name: "Iniciar AR" })).toBeEnabled();
});

test("la AR se abre con una hermandad y su modelo", async ({ page }) => {
  await page.goto("/3d/ar?cofradia=la-entrega");

  await expect(
    page.getByRole("heading", { name: "Ver La Entrega en tu calle" }),
  ).toBeVisible();
  await expect(page.getByText(/Nuestro Señor Jesús Nazareno en su Entrega/).first()).toBeVisible();
  await expect(page.locator("[data-modelo]")).toHaveAttribute(
    "data-modelo",
    "/models/paso-lite.glb",
  );
  await expect(
    page.getByRole("link", { name: "Volver al mapa 3D" }),
  ).toHaveAttribute("href", "/mapa?vista=3d&cofradia=la-entrega");
});

test("la AR permite elegir entre los pasos de una hermandad", async ({ page }) => {
  await page.goto("/3d/ar?cofradia=el-nazareno");

  await expect(
    page.getByRole("heading", { name: "Ver El Nazareno en tu calle" }),
  ).toBeVisible();

  const segundo = page.getByRole("link", { name: /^2\. Nuestra Madre/ });
  await expect(segundo).toBeVisible();
  await segundo.click();

  await expect(page).toHaveURL(/cofradia=el-nazareno&paso=2/);
  await expect(
    page.getByText(/Nuestra Madre y Señora del Traspaso/).first(),
  ).toBeVisible();
  await expect(segundo).toHaveAttribute("aria-current", "page");
  await expect(page.locator("[data-modelo]")).toHaveAttribute(
    "data-modelo",
    "/models/paso-lite.glb",
  );
});
