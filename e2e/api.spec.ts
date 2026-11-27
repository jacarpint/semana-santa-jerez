import { expect, test } from "@playwright/test";

test("la página /api explica la API y enlaza OpenAPI", async ({ page }) => {
  await page.goto("/api");
  await expect(
    page.getByRole("heading", { name: /también en tu web/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /openapi\.json/i }).first(),
  ).toHaveAttribute("href", "/api/openapi");
  await expect(page.getByText("CORS abierto para la API pública.")).toBeVisible();
  await expect(page.getByRole("table").first()).toBeVisible();
});

test("la API pública sirve OpenAPI, CORS y preflight", async ({ request }) => {
  const openapi = await request.get("/api/openapi");
  expect(openapi.ok()).toBe(true);
  const spec = (await openapi.json()) as {
    openapi: string;
    paths: Record<string, Record<string, unknown>>;
  };
  expect(spec.openapi).toBe("3.1.0");
  expect(spec.paths["/api/estado"]).toBeTruthy();
  expect(spec.paths["/api/rutas"]?.post).toBeTruthy();
  expect(spec.paths["/api/openapi"]?.get).toBeTruthy();

  const estado = await request.get("/api/estado");
  expect(estado.ok()).toBe(true);
  expect(estado.headers()["access-control-allow-origin"]).toBe("*");

  const preflight = await request.fetch("/api/rutas", { method: "OPTIONS" });
  expect(preflight.status()).toBe(204);
  expect(preflight.headers()["access-control-allow-methods"]).toContain("POST");
  expect(preflight.headers()["access-control-allow-origin"]).toBe("*");

  // Los endpoints de administración no se anuncian como API abierta.
  const admin = await request.fetch("/api/admin/publicar", { method: "OPTIONS" });
  expect(admin.headers()["access-control-allow-origin"]).toBeUndefined();
});
