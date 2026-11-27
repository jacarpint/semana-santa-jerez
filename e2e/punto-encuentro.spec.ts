import { expect, test } from "@playwright/test";

/**
 * Punto de encuentro familiar: el acuerdo (punto + hora + etiqueta) viaja en la
 * URL y al abrirlo se muestra la tarjeta con enlace al mapa.
 */

function codificar(acuerdo: { puntoId: string; hora: string; etiqueta: string }): string {
  return Buffer.from(
    JSON.stringify({ v: 1, p: acuerdo.puntoId, h: acuerdo.hora, e: acuerdo.etiqueta }),
    "utf8",
  )
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

test("un enlace de encuentro abre la tarjeta acordada", async ({ page }) => {
  const codigo = codificar({ puntoId: "p-arenal", hora: "21:30", etiqueta: "Fuente del Arenal" });
  await page.goto(`/familia?punto=${codigo}`);

  await expect(page.getByText(/Punto de encuentro acordado/i).first()).toBeVisible();
  await expect(page.getByText(/Fuente del Arenal|Arenal/i).first()).toBeVisible();
  await expect(page.getByText("21:30").first()).toBeVisible();

  const alMapa = page.getByRole("link", { name: /Ver en el mapa|Abrir el mapa/i }).first();
  if (await alMapa.count()) {
    await expect(alMapa).toHaveAttribute("href", /\/mapa\?point=/);
  }
});

test("la tarjeta deja preparar un encuentro y copiar el enlace", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/familia");

  const sitio = page.getByLabel(/Punto|Sitio|Lugar/i).first();
  await expect(sitio).toBeVisible();

  const boton = page.getByRole("button", { name: /Copiar enlace/i }).first();
  await expect(boton).toBeVisible();
  await boton.click();
  await expect(page.getByText(/Enlace copiado/i).first()).toBeVisible();

  const enlace = await page.evaluate(() => navigator.clipboard.readText());
  expect(enlace).toContain("/familia?punto=");
});
