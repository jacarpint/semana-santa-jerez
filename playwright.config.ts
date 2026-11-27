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
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
