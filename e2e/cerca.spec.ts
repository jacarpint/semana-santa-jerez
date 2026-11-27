import { expect, test } from "@playwright/test";

test.use({
  geolocation: { latitude: 36.685, longitude: -6.126 },
  permissions: ["geolocation"],
});

test("avisa y vibra cuando una cofradía guardada pasa cerca", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "carrera-oficial:plan:cofradias:v1",
      JSON.stringify(["la-entrega"]),
    );
    localStorage.removeItem("carrera-oficial:cerca:v1");
    localStorage.removeItem("carrera-oficial:cerca:avisos:v1");
    Object.defineProperty(window, "__vibrateCalls", { value: 0, writable: true });
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: () => {
        (window as unknown as { __vibrateCalls: number }).__vibrateCalls += 1;
        return true;
      },
    });
  });

  await page.route("**/api/positions**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        cofradias: [
          {
            slug: "la-entrega",
            nombre: "La Entrega",
            estado: "en-la-calle",
            posicion: { lat: 36.6852, lon: -6.1261 },
            cola: { lat: 36.6851, lon: -6.1262 },
          },
        ],
      }),
    }),
  );

  await page.goto("/plan");
  const interruptor = page.getByRole("switch", {
    name: "Avisar cuando una cofradía pase cerca",
  });
  await expect(interruptor).toBeVisible();
  await expect(interruptor).toHaveAttribute("aria-checked", "false");
  await interruptor.click();
  await expect(interruptor).toHaveAttribute("aria-checked", "true");

  await expect(page.getByText(/Mira hacia la calle/)).toBeVisible();
  await expect(page.getByRole("alert").getByText(/La Entrega/)).toBeVisible();
  expect(
    await page.evaluate(
      () => (window as unknown as { __vibrateCalls: number }).__vibrateCalls,
    ),
  ).toBeGreaterThan(0);

  await interruptor.click();
  await expect(interruptor).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText(/Mira hacia la calle/)).toHaveCount(0);
});
