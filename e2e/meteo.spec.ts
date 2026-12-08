import { expect, test } from "@playwright/test";

const WEATHER_LLUVIA = {
  temperatura: 16,
  sensacion: 15,
  codigo: 61,
  descripcion: "Lluvia ligera",
  viento: 28,
  vientoDir: 225,
  rachas: 52,
  precipitacion: 0.2,
  humedad: 80,
  lluviaProb: 65,
  actualizado: "2027-03-27T21:00:00.000Z",
  minutos: [
    { fecha: "2027-03-27", hora: "21:00", codigo: 3, lluviaProb: 20, lluviaMm: 0, viento: 26, vientoDir: 225, rachas: 45 },
    { fecha: "2027-03-27", hora: "21:15", codigo: 3, lluviaProb: 35, lluviaMm: 0.1, viento: 27, vientoDir: 225, rachas: 48 },
    { fecha: "2027-03-27", hora: "21:30", codigo: 61, lluviaProb: 62, lluviaMm: 0.5, viento: 29, vientoDir: 225, rachas: 52 },
    { fecha: "2027-03-27", hora: "21:45", codigo: 61, lluviaProb: 68, lluviaMm: 0.8, viento: 30, vientoDir: 225, rachas: 55 },
    { fecha: "2027-03-27", hora: "22:00", codigo: 61, lluviaProb: 55, lluviaMm: 0.4, viento: 28, vientoDir: 225, rachas: 50 },
    { fecha: "2027-03-27", hora: "22:15", codigo: 3, lluviaProb: 25, lluviaMm: 0, viento: 24, vientoDir: 225, rachas: 40 },
    { fecha: "2027-03-27", hora: "22:30", codigo: 3, lluviaProb: 15, lluviaMm: 0, viento: 22, vientoDir: 225, rachas: 35 },
    { fecha: "2027-03-27", hora: "22:45", codigo: 3, lluviaProb: 10, lluviaMm: 0, viento: 20, vientoDir: 225, rachas: 30 },
  ],
  horas: [],
  dias: [],
};

test("la lluvia próxima se anuncia en portada y en la campana", async ({ page }) => {
  await page.route("**/api/weather", (ruta) =>
    ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(WEATHER_LLUVIA) }),
  );

  await page.goto("/");

  const aviso = page.getByRole("status", { name: "Aviso de lluvia" });
  await expect(aviso).toBeVisible();
  await expect(aviso).toContainText("Lluvia probable");
  await expect(aviso).toContainText("21:30–22:00");
  await expect(aviso).toContainText("rachas 55 km/h");

  await page.getByRole("button", { name: /Mis avisos/ }).click();
  await expect(page.getByText("Lluvia probable", { exact: false }).first()).toBeVisible();
  await expect(page.getByText(/previsión real, no la simulación/).first()).toBeVisible();

  await aviso.getByRole("link", { name: "Ver meteo" }).click();
  await expect(page).toHaveURL(/\/meteo$/);
});

const PNG_VACIO = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVQImWNgYGBgAAAABQABh6FO1AAAAABJRU5ErkJggg==",
  "base64",
);

test("el radar y el viento están integrados en el mapa", async ({ page }) => {
  await page.route("**/api/radar", (ruta) =>
    ruta.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        actualizado: 1796642400000,
        fuente: "AEMET",
        frames: [
          {
            time: 1796641800000,
            file: "radw202703272050_3857.png",
            url: "/api/radar/imagen/radw202703272050_3857.png",
          },
          {
            time: 1796642400000,
            file: "radw202703272100_3857.png",
            url: "/api/radar/imagen/radw202703272100_3857.png",
          },
        ],
        bounds: [
          [-16.08, 51.3],
          [12.14, 51.3],
          [12.14, 27.22],
          [-16.08, 27.22],
        ],
      }),
    }),
  );
  await page.route("**/api/radar/imagen/**", (ruta) =>
    ruta.fulfill({ status: 200, contentType: "image/png", body: PNG_VACIO }),
  );
  await page.route("**/api/viento", (ruta) =>
    ruta.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        actualizado: "2027-03-27T21:00:00.000Z",
        puntos: [
          { lat: 36.66, lon: -6.16, dir: 225, viento: 28, rachas: 52 },
          { lat: 36.68, lon: -6.14, dir: 225, viento: 30, rachas: 55 },
          { lat: 36.7, lon: -6.12, dir: 220, viento: 26, rachas: 48 },
        ],
      }),
    }),
  );

  await page.goto("/mapa?capa=radar");
  const meteo = page.getByRole("region", { name: "Meteo del mapa" });
  await expect(meteo).toBeVisible();
  await expect(meteo).toContainText("Radar observado");
  await expect(meteo).toContainText("AEMET");

  await page.goto("/mapa?capa=viento");
  await expect(meteo).toBeVisible();
  await expect(meteo).toContainText("Viento");
  await expect(meteo).toContainText("Jerez: del");
});
