import { expect, test } from "@playwright/test";

test("el mapa etiqueta cada cortejo con su nombre corto y su escudo", async ({ page }) => {
  await page.goto("/mapa");

  const marcador = page.locator(".cortejo-marker").first();
  await expect(marcador).toBeVisible({ timeout: 30_000 });
  await expect(marcador).toHaveAttribute("aria-label", /^Seleccionar .+ en el mapa$/);
  await expect(marcador.locator(".cortejo-marker__avatar svg")).toBeVisible();
  await expect(marcador.locator(".cortejo-marker__etiqueta")).not.toBeEmpty();
});

test("pulsar la etiqueta de un cortejo lo selecciona en el panel", async ({ page }) => {
  await page.goto("/mapa");

  const marcadores = page.locator(".cortejo-marker");
  await expect(marcadores.first()).toBeVisible({ timeout: 30_000 });
  // El panel lateral tapa la zona izquierda: elegimos una etiqueta visible.
  let objetivo = marcadores.first();
  const total = await marcadores.count();
  for (let i = 0; i < total; i++) {
    const candidato = marcadores.nth(i);
    const caja = await candidato.boundingBox();
    if (caja && caja.x > 540 && caja.y > 90 && caja.y < 780) {
      objetivo = candidato;
      break;
    }
  }
  const etiqueta = await objetivo.getAttribute("aria-label");
  const nombre = etiqueta?.replace(/^Seleccionar /, "").replace(/ en el mapa$/, "") ?? "";
  expect(nombre).not.toBe("");
  await objetivo.click();
  // Antes se comprobaba un h2 que no existe si la selección falla: el test
  // pasaba en falso. Ahora exigimos el nombre exacto en la ficha rápida.
  const panel = page.locator('aside[aria-label="Panel de seguimiento en vivo"]');
  await expect(panel.getByRole("heading", { name: nombre })).toBeVisible();
});

test("el mapa permite alternar entre ruta pendiente y ruta completa", async ({ page }) => {
  await page.goto("/mapa");

  const completa = page.getByRole("button", { name: "Ver la ruta completa" });
  await expect(completa).toHaveAttribute("aria-pressed", "false");
  await completa.click();
  await expect(
    page.getByRole("button", { name: "Ver solo la ruta pendiente" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("la leyenda está visible y los cortes no se dibujan", async ({ page }) => {
  await page.goto("/mapa");

  await expect(page.getByRole("button", { name: "Capas", exact: true }).first()).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as { __mapaPrueba?: { getLayoutProperty?: (id: string, key: string) => string } })
          .__mapaPrueba?.getLayoutProperty?.("cortes-fijos", "visibility"),
      ),
    )
    .toBe("none");

  await page.getByRole("button", { name: "Capas", exact: true }).first().click();
  const leyenda = page.locator("#leyenda-cofradias");
  await expect(leyenda).toBeVisible();
  await expect(
    leyenda.getByRole("button", { name: /Ocultar|Mostrar/ }).first(),
  ).toBeVisible();
});

test("cada elemento del mapa es una capa y solo el tramo actual es clicable", async ({ page }) => {
  await page.goto("/mapa");

  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          (window as unknown as { __mapaPrueba?: { getLayer?: (id: string) => unknown } })
            .__mapaPrueba?.getLayer?.("tramo-cortejo-hit"),
        ),
      ),
    )
    .toBe(true);

  const capas = await page.evaluate(() => {
    const mapa = (window as unknown as { __mapaPrueba?: { getLayer?: (id: string) => unknown } })
      .__mapaPrueba;
    return {
      recorridosHit: Boolean(mapa?.getLayer?.("recorridos-hit")),
      carrera: Boolean(mapa?.getLayer?.("carrera-oficial")),
      pmr: Boolean(mapa?.getLayer?.("pmr-circulo")),
      tramo: Boolean(mapa?.getLayer?.("tramo-cortejo-hit")),
    };
  });
  expect(capas.recorridosHit).toBe(false);
  expect(capas.carrera).toBe(true);
  expect(capas.pmr).toBe(true);
  expect(capas.tramo).toBe(true);

  await page.getByRole("button", { name: "Capas", exact: true }).first().click();
  await page.getByRole("button", { name: "Zonas y aparcamientos PMR" }).click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as { __mapaPrueba?: { getLayoutProperty?: (id: string, key: string) => string } })
          .__mapaPrueba?.getLayoutProperty?.("pmr-circulo", "visibility"),
      ),
    )
    .toBe("visible");
});

test("la leyenda permite ocultar y mostrar una cofradía", async ({ page }) => {
  await page.goto("/mapa");

  await expect(page.locator(".cortejo-marker").first()).toBeVisible({ timeout: 30_000 });
  const antes = await page.locator(".cortejo-marker").count();
  await page.getByRole("button", { name: "Capas", exact: true }).first().click();
  const interruptor = page.locator("#leyenda-cofradias").getByRole("button", { name: /Ocultar/ }).first();
  await interruptor.click();
  await expect.poll(() => page.locator(".cortejo-marker").count()).toBeLessThan(antes);
  await page.locator("#leyenda-cofradias").getByRole("button", { name: /Mostrar/ }).first().click();
  await expect.poll(() => page.locator(".cortejo-marker").count()).toBe(antes);
});

test("el panel de capas no desplaza la tarjeta de cámara y se puede restablecer", async ({
  page,
}) => {
  await page.goto("/mapa");

  const camara = page.getByText("Cámara", { exact: true }).first();
  await expect(camara).toBeVisible();
  const antes = await camara.boundingBox();
  expect(antes).not.toBeNull();

  await page.getByRole("button", { name: "Capas", exact: true }).first().click();
  const despues = await camara.boundingBox();
  expect(despues).not.toBeNull();
  // El panel flota: no empuja la columna ni saca la cámara del viewport.
  expect(Math.round(despues!.y)).toBe(Math.round(antes!.y));
  expect(despues!.y).toBeLessThan(720);

  const cortes = page.getByRole("button", { name: "Cortes de calle" });
  await expect(cortes).toHaveAttribute("aria-pressed", "false");
  await cortes.click();
  await expect(cortes).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Restablecer capas" }).click();
  await expect(cortes).toHaveAttribute("aria-pressed", "false");
});

test.describe("en móvil", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("todos los cortejos visibles llevan su nombre junto al emblema", async ({ page }) => {
    await page.goto("/mapa");

    await expect(page.locator(".cortejo-marker").first()).toBeVisible({ timeout: 30_000 });
    const sinNombre = await page.locator(".cortejo-marker").evaluateAll((nodos) =>
      nodos.filter(
        (nodo) => !(nodo.querySelector(".cortejo-marker__etiqueta")?.textContent ?? "").trim(),
      ).length,
    );
    expect(sinNombre).toBe(0);
  });

  test("la hoja reúne el tiempo y las pestañas, sin paneles flotantes", async ({ page }) => {
    await page.goto("/mapa");

    const hoja = page.locator('aside[aria-label="Panel de seguimiento en vivo"]');
    await expect(hoja).toBeVisible();

    // Colapsada no hay barra de tiempo ni pestañas a la vista.
    await expect(
      page.locator('[aria-label="Línea de tiempo del seguimiento en vivo"]'),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Cambiar hora" })).toHaveCount(0);

    await page.locator('[aria-controls="panel-vivo"]').click();
    const barra = hoja.locator('[aria-label="Línea de tiempo del seguimiento en vivo"]');
    await expect(barra).toBeVisible();
    await expect(hoja.getByRole("tab", { name: "Calle" })).toBeVisible();

    const cajaHoja = await hoja.boundingBox();
    const cajaBarra = await barra.boundingBox();
    expect(cajaHoja).not.toBeNull();
    expect(cajaBarra).not.toBeNull();
    expect(cajaBarra!.y).toBeGreaterThanOrEqual(cajaHoja!.y);
    expect(cajaBarra!.y + cajaBarra!.height).toBeLessThanOrEqual(
      cajaHoja!.y + cajaHoja!.height + 1,
    );
  });

  test("arrastrar el tirador hacia arriba abre la ficha", async ({ page }) => {
    await page.goto("/mapa");

    const tirador = page.locator('[aria-controls="panel-vivo"]');
    await expect(tirador).toBeVisible();
    const caja = await tirador.boundingBox();
    expect(caja).not.toBeNull();

    const x = caja!.x + caja!.width / 2;
    const y = caja!.y + caja!.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 120, { steps: 6 });
    await page.mouse.up();

    await expect(page.getByRole("button", { name: "Cerrar la ficha" })).toBeVisible();
  });

  test("un tirón largo maximiza y el botón minimiza", async ({ page }) => {
    await page.goto("/mapa");

    const hoja = page.locator('aside[aria-label="Panel de seguimiento en vivo"]');
    const tirador = page.locator('[aria-controls="panel-vivo"]');
    const caja = await tirador.boundingBox();
    expect(caja).not.toBeNull();
    const x = caja!.x + caja!.width / 2;
    const y = caja!.y + caja!.height / 2;

    // De un solo gesto hasta arriba: el arrastre debe llegar a «completa».
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 560, { steps: 12 });
    await page.mouse.up();

    const minimizar = page.getByRole("button", { name: "Minimizar la ficha" });
    await expect(minimizar).toBeVisible();
    const cajaCompleta = await hoja.boundingBox();
    expect(cajaCompleta).not.toBeNull();
    expect(cajaCompleta!.height).toBeGreaterThan(600);

    await minimizar.click();
    await expect(page.getByRole("button", { name: "Ampliar la ficha" })).toBeVisible();
    const cajaMedia = await hoja.boundingBox();
    expect(cajaMedia!.height).toBeLessThan(cajaCompleta!.height);
  });

  test("Escape pliega la hoja y devuelve el foco al tirador", async ({ page }) => {
    await page.goto("/mapa");

    await page.locator('[aria-controls="panel-vivo"]').click();
    await expect(page.getByRole("button", { name: "Ampliar la ficha" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Ampliar la ficha" })).toHaveCount(0);
    await expect(page.locator('[aria-controls="panel-vivo"]')).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  test("el acceso rápido a capas está sobre el mapa y abre la pestaña", async ({ page }) => {
    await page.goto("/mapa");

    const acceso = page.getByRole("button", { name: /^Capas \d+ activas$/ });
    await expect(acceso).toBeVisible();
    await acceso.click();

    const hoja = page.locator('aside[aria-label="Panel de seguimiento en vivo"]');
    await expect(hoja.getByRole("tab", { name: "Capas" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // Las capas son lo primero: no hay que pasar por la meteo.
    await expect(
      hoja.getByRole("button", { name: "Cortejos en la calle" }),
    ).toBeVisible();
    await expect(hoja.getByText("de 10 activas")).toBeVisible();
    // Con la hoja abierta el acceso flotante desaparece.
    await expect(acceso).toHaveCount(0);
  });
});

test("el tiempo solo aparece dentro de la hoja, no flotando", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/mapa");

  const barra = '[aria-label="Línea de tiempo del seguimiento en vivo"]';
  await expect(page.locator(barra)).toHaveCount(0);

  await page.locator('[aria-controls="panel-vivo"]').click();
  await expect(page.locator(barra)).toHaveCount(1);
  await expect(page.locator(barra)).toBeVisible();
});

test("un enlace con punto abre el popup del mapa", async ({ page }) => {
  await page.goto("/mapa?point=p-arenal");

  const popup = page.locator(".carrera-popup");
  await expect(popup).toBeVisible({ timeout: 30_000 });
  await expect(popup).toContainText("Punto de interés");
});

test("las etiquetas siguen la visibilidad de la capa de cortejos", async ({ page }) => {
  await page.goto("/mapa");

  const marcador = page.locator(".cortejo-marker").first();
  await expect(marcador).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Capas" }).click();
  await page.getByRole("button", { name: "Cortejos en la calle" }).click();
  await expect(marcador).toBeHidden();
});

for (const { ancho, alto } of [
  { ancho: 320, alto: 568 },
  { ancho: 390, alto: 844 },
  { ancho: 768, alto: 1024 },
  { ancho: 1440, alto: 900 },
]) {
  test(`la barra de tiempo y la hoja no se solapan a ${ancho}px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/mapa");

    const hoja = page.locator('aside[aria-label="Panel de seguimiento en vivo"]');
    await expect(hoja).toBeVisible();
    // En móvil la barra vive dentro de la hoja; en escritorio, encima.
    if (ancho < 1024) await page.locator('[aria-controls="panel-vivo"]').click();

    const barra = page.locator('[aria-label="Línea de tiempo del seguimiento en vivo"]');
    await expect(barra).toBeVisible();

    const cajaBarra = await barra.boundingBox();
    const cajaHoja = await hoja.boundingBox();
    expect(cajaBarra).not.toBeNull();
    expect(cajaHoja).not.toBeNull();

    const dentro =
      cajaBarra!.y >= cajaHoja!.y &&
      cajaBarra!.y + cajaBarra!.height <= cajaHoja!.y + cajaHoja!.height + 1;
    const encima = cajaBarra!.y + cajaBarra!.height <= cajaHoja!.y + 1;
    expect(dentro || encima).toBe(true);
  });
}
