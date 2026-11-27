import { expect, test } from "@playwright/test";

test("la guía en lectura fácil explica y se puede escuchar", async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __speech?: string }).__speech = undefined;
    class LocucionFalsa {
      text: string;
      lang = "";
      rate = 1;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: LocucionFalsa,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speak: (locucion: LocucionFalsa) => {
          (window as unknown as { __speech?: string }).__speech = locucion.text;
        },
        cancel: () => {
          (window as unknown as { __cancelado?: boolean }).__cancelado = true;
        },
        getVoices: () => [],
      },
    });
  });

  await page.goto("/facil");

  await expect(
    page.getByRole("heading", { name: "La Semana Santa, explicada fácil" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Para ver la Semana Santa" }),
  ).toBeVisible();
  await expect(page.getByText("Cofradía", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Zonas y plazas PMR" })).toHaveAttribute(
    "href",
    "/accesible",
  );
  await expect(page.getByText("No te muevas del sitio.")).toBeVisible();

  await page.getByRole("button", { name: "Escuchar esta página" }).click();
  await expect(page.getByRole("button", { name: "Parar la lectura" })).toBeVisible();

  const texto = await page.evaluate(
    () => (window as unknown as { __speech?: string }).__speech ?? "",
  );
  expect(texto).toContain("Semana Santa");
  expect(texto).toContain("No te muevas del sitio");

  await page.getByRole("button", { name: "Parar la lectura" }).click();
  await expect(page.getByRole("button", { name: "Escuchar esta página" })).toBeVisible();
});
