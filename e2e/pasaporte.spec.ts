import { expect, test } from "@playwright/test";
import { statSync } from "node:fs";

const CLAVE = "carrera-oficial:pasaporte:v1";

test("el pasaporte sella desde la lista y persiste", async ({ page }) => {
  await page.goto("/pasaporte");
  await expect(
    page.getByRole("heading", { name: "Tu Semana Santa, sello a sello" }),
  ).toBeVisible();

  const progreso = page.getByRole("progressbar", { name: "Progreso del pasaporte" });
  await expect(progreso).toHaveAttribute("aria-valuenow", "0");

  const tarjeta = page.locator("li").filter({ hasText: "La Entrega" }).first();
  await tarjeta.getByRole("button", { name: "Sellar La Entrega en el pasaporte" }).click();
  await expect(
    tarjeta.getByRole("button", { name: "Quitar el sello de La Entrega" }),
  ).toBeVisible();
  await expect(progreso).toHaveAttribute("aria-valuenow", "2");

  const logro = page.locator("li").filter({ hasText: "Primer sello" }).first();
  await expect(logro.getByText("Conseguido")).toBeVisible();

  const guardado = await page.evaluate((clave) => {
    const estado = JSON.parse(localStorage.getItem(clave) ?? "{}") as {
      sellos?: Record<string, string>;
    };
    return estado.sellos?.["la-entrega"] ?? null;
  }, CLAVE);
  expect(guardado).toBeTruthy();

  await page.reload();
  await expect(
    page
      .locator("li")
      .filter({ hasText: "La Entrega" })
      .first()
      .getByRole("button", { name: "Quitar el sello de La Entrega" }),
  ).toBeVisible();
});

test("el pasaporte genera una imagen PNG para compartir", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true });
  });

  await page.goto("/pasaporte");
  const tarjeta = page.locator("li").filter({ hasText: "La Entrega" }).first();
  await tarjeta.getByRole("button", { name: "Sellar La Entrega en el pasaporte" }).click();

  const [descarga] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Compartir imagen" }).click(),
  ]);
  expect(descarga.suggestedFilename()).toMatch(/^pasaporte-cofrade-\d{4}-\d{2}-\d{2}\.png$/);
  const ruta = await descarga.path();
  expect(ruta).toBeTruthy();
  expect(statSync(ruta!).size).toBeGreaterThan(2000);
  await expect(page.getByText("Imagen descargada")).toBeVisible();
});

test("el sello se puede quitar desde la ficha de la hermandad", async ({ page }) => {  await page.goto("/cofradias/la-entrega");
  await page.evaluate(
    ({ clave }) => {
      localStorage.setItem(
        clave,
        JSON.stringify({
          version: 1,
          creado: "2026-11-22T10:00:00.000Z",
          sellos: { "la-entrega": "2026-11-22T10:00:00.000Z" },
        }),
      );
    },
    { clave: CLAVE },
  );
  await page.reload();
  await page.locator("summary").filter({ hasText: "Más opciones" }).click();

  const boton = page.getByRole("button", { name: "Quitar el sello de La Entrega del pasaporte" });
  await expect(boton).toBeVisible();
  await boton.click();
  await expect(
    page.getByRole("button", { name: "Sellar La Entrega en el pasaporte" }),
  ).toBeVisible();

  await page.goto("/pasaporte");
  await expect(page.getByRole("progressbar", { name: "Progreso del pasaporte" })).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
});
