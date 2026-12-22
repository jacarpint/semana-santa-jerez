import { expect, test } from "@playwright/test";

/** Ficha de bolsillo imprimible: una hoja por hermandad con QR al mapa. */

test("la ficha de bolsillo reúne horario, itinerario y QR", async ({ page }) => {
  await page.goto("/cofradias/la-caridad/imprimir");

  await expect(page.getByRole("heading", { name: /La Caridad/i }).first()).toBeVisible();
  await expect(page.getByText(/Cruz de guía/i).first()).toBeVisible();
  await expect(page.getByText(/Recogida/i).first()).toBeVisible();
  await expect(page.getByRole("list").first()).toBeVisible();

  const qr = page.getByRole("img", { name: /Código QR/i }).first();
  await expect(qr).toBeVisible();
  await expect(qr).toHaveAttribute("src", /\/api\/qr\?url=/);

  await expect(page.getByRole("button", { name: /Imprimir/i }).first()).toBeVisible();
});

test("la ficha enlaza con su versión de bolsillo", async ({ page }) => {
  await page.goto("/cofradias/la-caridad");
  const enlace = page.getByRole("link", { name: /Ficha de bolsillo/i }).first();
  await expect(enlace).toBeVisible();
  await expect(enlace).toHaveAttribute("href", "/cofradias/la-caridad/imprimir");
});
