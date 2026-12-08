import { expect, test } from "@playwright/test";

test("las guías para visitantes enlazan entre idiomas y con la app", async ({ page }) => {
  await page.goto("/en");
  await expect(
    page.getByRole("heading", { name: "Holy Week in Jerez, in brief" }),
  ).toBeVisible();
  await expect(page.getByText("Holy Week 2027: 20–28 March")).toBeVisible();
  await expect(page.getByRole("link", { name: "Live map" })).toHaveAttribute("href", "/mapa");

  await page.getByRole("link", { name: "Français", exact: true }).click();
  await expect(page).toHaveURL(/\/fr$/);
  await expect(
    page.getByRole("heading", { name: "La Semaine Sainte à Jerez, en bref" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Carte en direct" })).toHaveAttribute(
    "href",
    "/mapa",
  );
  await expect(page.getByRole("link", { name: "Español", exact: true })).toHaveAttribute("href", "/");
});
