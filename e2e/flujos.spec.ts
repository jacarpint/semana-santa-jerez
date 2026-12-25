import { expect, test } from "@playwright/test";

/**
 * Flujos de producto que no cubre la suite del panel:
 *  - guardar una hermandad en Mi Semana desde su ficha y verla en el plan;
 *  - calcular una ruta con el planificador (API simulada, sin depender de red).
 */

test("una hermandad se guarda en Mi Semana desde su ficha", async ({ page }) => {
  await page.goto("/cofradias/la-entrega");

  const anadir = page.getByRole("button", { name: /Añadir a Mi Semana/ });
  await expect(anadir).toBeVisible();
  await anadir.click();

  await expect(page.getByRole("button", { name: /En Mi Semana.*quitar La Entrega/ })).toBeVisible();
  const guardadas = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("carrera-oficial:plan:cofradias:v1") ?? "[]"),
  );
  expect(guardadas).toContain("la-entrega");

  await page.goto("/plan");
  await expect(page.getByRole("heading", { name: "Tu Semana Santa" })).toBeVisible();
  await expect(page.getByRole("link", { name: /La Entrega/ }).first()).toBeVisible();
  await expect(page.getByText(/Tu Semana está vacía/)).toHaveCount(0);

  // Limpieza: quitar del plan devuelve el estado vacío.
  await page.goto("/cofradias/la-entrega");
  await page.getByRole("button", { name: /En Mi Semana.*quitar La Entrega/ }).click();
  await expect(page.getByRole("button", { name: /Añadir a Mi Semana/ })).toBeVisible();
  const despues = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("carrera-oficial:plan:cofradias:v1") ?? "[]"),
  );
  expect(despues).not.toContain("la-entrega");
});

test("el aviso de procedencia es único y desplegable", async ({ page }) => {
  await page.goto("/");
  const aviso = page.getByLabel("Procedencia de los datos");
  await expect(aviso).toHaveCount(1);

  const boton = aviso.locator("button");
  await expect(boton).toHaveText("Ver detalle");
  await expect(boton).toHaveAttribute("aria-expanded", "false");
  await boton.click();
  await expect(boton).toHaveAttribute("aria-expanded", "true");
  await expect(boton).toHaveText("Ocultar detalle");
  await expect(aviso.getByText(/Unión de Hermandades/)).toBeVisible();
});

test("la primera visita queda después del estado en vivo y se puede reabrir", async ({ page }) => {
  await page.goto("/");
  const enVivo = page.getByRole("region", { name: "Estado en vivo de la Semana Santa" });
  const bienvenida = page.getByRole("region", { name: "Primera visita" });
  await expect(enVivo).toBeVisible();
  await expect(bienvenida).toBeVisible();

  const cajaVivo = await enVivo.boundingBox();
  const cajaBienvenida = await bienvenida.boundingBox();
  expect(cajaVivo && cajaBienvenida && cajaBienvenida.y >= cajaVivo.y + cajaVivo.height - 1).toBe(
    true,
  );

  await bienvenida.getByRole("button", { name: "Entendido" }).click();
  await expect(bienvenida).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("region", { name: "Primera visita" })).toHaveCount(0);

  await page.goto("/?bienvenida=1");
  const reabierta = page.getByRole("region", { name: "Primera visita" });
  await expect(reabierta).toBeVisible();
  await reabierta.getByRole("button", { name: "Cerrar la bienvenida" }).click();
  await expect(page).not.toHaveURL(/bienvenida=1/);
});

test("el reloj de la cabecera anuncia modo, día y hora", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("carrera-oficial:bienvenida:v1", "1");
  });
  await page.goto("/");

  await page.getByRole("button", { name: /Abrir el reloj de la Semana Santa/ }).click();
  const dialogo = page.getByRole("dialog", { name: "Reloj de la Semana Santa" });
  await dialogo.locator("summary").click();
  await dialogo.getByRole("button", { name: "Sábado", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(dialogo).toBeHidden();

  const reloj = page.getByRole("button", {
    name: /Vista previa.*sáb 27 mar · \d{2}:\d{2}.*Abrir el reloj de la Semana Santa/,
  });
  await expect(reloj).toBeVisible();
  await expect(reloj).toContainText("Vista previa");
  await expect(reloj).toContainText(/\d{2}:\d{2}/);
});

test("el modo calle se activa y persiste", async ({ page }) => {
  await page.addInitScript(() => {
    const clave = "carrera-oficial:ahorro:v1";
    if (localStorage.getItem(clave) === null) localStorage.setItem(clave, "off");
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Abrir el reloj de la Semana Santa/ }).click();

  const dialogo = page.getByRole("dialog", { name: "Reloj de la Semana Santa" });
  const interruptor = dialogo.getByRole("switch", { name: "Modo calle" });
  await expect(interruptor).toHaveAttribute("aria-checked", "false");
  await interruptor.click();
  await expect(interruptor).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveAttribute("data-ahorro", "1");
  expect(await page.evaluate(() => localStorage.getItem("carrera-oficial:ahorro:v1"))).toBe("on");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-ahorro", "1");

  // La preferencia sigue puesta y se puede volver a apagar desde el reloj.
  await page.getByRole("button", { name: /Abrir el reloj de la Semana Santa/ }).click();
  await expect(dialogo.getByRole("switch", { name: "Modo calle" })).toHaveAttribute(
    "aria-checked",
    "true",
  );

  // Limpieza para no dejar la preferencia fijada.
  await dialogo.getByRole("switch", { name: "Modo calle" }).click();
  expect(await page.evaluate(() => localStorage.getItem("carrera-oficial:ahorro:v1"))).toBe("auto");
});

test("cerrar el reloj tocando fuera no consume el clic en una tarjeta", async ({ page }) => {
  await page.goto("/cofradias");
  await page.getByRole("button", { name: /Abrir el reloj de la Semana Santa/ }).click();

  const dialogo = page.getByRole("dialog", { name: "Reloj de la Semana Santa" });
  await expect(dialogo).toBeVisible();

  const tarjeta = page.locator('a.card[href^="/cofradias/"]').first();
  const destino = await tarjeta.getAttribute("href");
  await tarjeta.click();

  await expect(dialogo).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`${destino}$`));
});

test("el planificador calcula la ruta y respeta el modo silla de ruedas", async ({ page }) => {
  const modos: string[] = [];

  await page.route("**/api/rutas", async (route) => {
    const cuerpo = route.request().postDataJSON() as { modo: string };
    modos.push(cuerpo.modo);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        from: { lat: 36.6815, lon: -6.1302 },
        to: { lat: 36.6852, lon: -6.1265 },
        puntos: [
          { lat: 36.6815, lon: -6.1302 },
          { lat: 36.6831, lon: -6.1289 },
          { lat: 36.6844, lon: -6.1276 },
          { lat: 36.6852, lon: -6.1265 },
        ],
        distanciaM: 1136,
        minutos: 14,
        calles: ["Calle Larga", "Plaza del Arenal"],
        cortesEvitados: 2,
        cruzaCortes: false,
        avisos: [
          "Se han evitado 2 zonas cortadas.",
          "Ruta calculada con Valhalla sobre el callejero de OpenStreetMap.",
        ],
        proveedor: "valhalla",
        pasos: [
          { instruccion: "Camine hacia el norte por Calle Larga.", distanciaM: 800, minutos: 10 },
          { instruccion: "Gire a la derecha hacia la Catedral.", distanciaM: 336, minutos: 4 },
          { instruccion: "Ha llegado a su destino.", distanciaM: 0, minutos: 0 },
        ],
        cortes: [],
        cerca: [],
        margenCorteMin: 10,
      }),
    });
  });

  await page.goto("/rutas");

  const resultado = page.locator('section[aria-label="Resultado de la ruta"]');
  await expect(resultado).toBeVisible();
  await expect(resultado.getByText("Valhalla · callejero real")).toBeVisible();
  await expect(resultado.getByText(/1,1 km/)).toBeVisible();
  await expect(resultado.getByText(/14 min/)).toBeVisible();
  expect(modos[0]).toBe("peatonal");

  await page.getByRole("button", { name: "Silla de ruedas" }).click();
  await expect.poll(() => modos.at(-1)).toBe("silla-ruedas");
  await expect(resultado.getByText("Ruta accesible")).toBeVisible();
});

test("el menú «Más» de escritorio abre las secciones secundarias agrupadas", async ({ page }) => {
  await page.goto("/");
  const menu = page.locator("header nav").getByRole("button", { name: "Más" });
  await menu.click();
  const desplegable = page.locator("#menu-mas");
  await expect(desplegable.getByRole("link", { name: "Rutas sin cortes" })).toBeVisible();
  await expect(desplegable.getByRole("link", { name: "Guía práctica" })).toBeVisible();
  await expect(desplegable.getByRole("link", { name: "Créditos y licencias" })).toBeVisible();
  await desplegable.getByRole("link", { name: "Rutas sin cortes" }).click();
  await expect(page).toHaveURL(/\/rutas$/);
});

test("el menú «Más» móvil lleva a accesibilidad y abre el reloj", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Más secciones" }).click();
  const hoja = page.locator("#menu-mas-movil");
  await expect(hoja.getByRole("link", { name: "Accesibilidad" })).toBeVisible();
  await expect(hoja.getByRole("link", { name: "Programa de mano" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Abrir el reloj/i }).first().click();
  await expect(
    page.getByRole("dialog", { name: "Reloj de la Semana Santa" }),
  ).toBeVisible();
});
