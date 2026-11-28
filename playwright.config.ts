import { defineConfig, devices } from "@playwright/test";

/**
 * E2E del panel y de las páginas públicas.
 *
 * Requiere la app arrancada (`npm run dev` o `npm start`) en la URL base.
 * Se puede cambiar con `E2E_BASE_URL`. Para CI, arranca la app antes de
 * `npm run test:e2e`.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // La accesibilidad también se verifica en móvil: la barra inferior, la
    // hoja de «Más» y el mapa tienen controles que no existen en escritorio.
    {
      name: "chromium-mobile",
      use: { ...devices["Pixel 5"] },
      grep: /WCAG 2\.2 AA/,
    },
  ],
});
