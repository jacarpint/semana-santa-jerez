import { expect, test } from "@playwright/test";

test("la guía familiar explica el cortejo y el juego se puede completar", async ({ page }) => {
  await page.goto("/familia");
  await expect(
    page.getByRole("heading", { name: "La Semana Santa para peques" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Quién es quién en el cortejo/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Puntos tranquilos/ }),
  ).toBeVisible();

  const respuestas = [true, true, false, true, false, false];
  for (let i = 0; i < respuestas.length; i++) {
    await page
      .getByRole("button", { name: respuestas[i] ? "Verdadero" : "Falso" })
      .click();
    if (i < respuestas.length - 1) {
      await page.getByRole("button", { name: "Siguiente pregunta" }).click();
    }
  }

  await page.getByRole("button", { name: "Ver resultado" }).click();
  await expect(page.getByText("6 de 6")).toBeVisible();
  await expect(page.getByText(/Perfecto/)).toBeVisible();

  await page.getByRole("button", { name: "Jugar otra vez" }).click();
  await expect(page.getByText("Pregunta 1 de 6")).toBeVisible();
});
