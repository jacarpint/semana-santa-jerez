import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("radar de calle", () => {
  test.use({
    geolocation: { latitude: 36.683, longitude: -6.139 },
    permissions: ["geolocation"],
  });

  test("ordena las cofradías cercanas con la ubicación activa", async ({ page }) => {
    await page.goto("/cerca");

    await expect(
      page.getByRole("heading", { name: "Qué tienes cerca" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Activar ubicación" }).first().click();
    await expect(page.getByText(/Ubicación activa/)).toBeVisible();

    // Con el reloj de demostración (Sábado Santo, 21:10) hay cortejos de vuelta.
    await expect(page.getByText(/cofradías? a menos de 1 km/)).toBeVisible();
    await expect(page.getByText(/A \d+ m al [a-z]+/).first()).toBeVisible();
    await expect(
      page.locator('a[href="/mapa?cofradia=la-piedad"]'),
    ).toBeVisible();
    await expect(page.getByText(/La ubicación no se envía/)).toBeVisible();

    // Cambiar el radio no rompe la lista.
    await page.getByRole("button", { name: "Toda la ciudad" }).click();
    await expect(
      page.getByRole("button", { name: "Toda la ciudad" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("li.card").first()).toBeVisible();

    const auditoria = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(auditoria.violations).toEqual([]);
  });

  test("funciona sin permiso usando el Arenal como referencia", async ({ page }) => {
    await page.goto("/cerca");
    await page.getByRole("button", { name: "Usar el Arenal" }).first().click();
    await expect(
      page.getByText("Usando la Plaza del Arenal como referencia."),
    ).toBeVisible();
    await expect(page.getByText(/cofradías? a menos de 1 km/)).toBeVisible();
    await expect(page.locator("li.card").first()).toBeVisible();
  });
});
