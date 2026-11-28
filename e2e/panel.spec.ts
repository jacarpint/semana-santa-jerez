import { expect, test } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@carrera-oficial.local";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "admin";

test.describe.configure({ mode: "serial" });

async function entrar(page: import("@playwright/test").Page) {
  await page.goto("/admin/login");
  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin(\?.*)?$/);
}

test("el panel exige iniciar sesión", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: "Acceso al panel" })).toBeVisible();
});

test("bloquea la fuerza bruta tras cinco intentos fallidos", async ({ page }) => {
  for (let intento = 0; intento < 6; intento++) {
    await page.goto("/admin/login");
    await page.locator('input[name="email"]').fill(EMAIL);
    await page.locator('input[name="password"]').fill("contraseña-incorrecta");
    await page.getByRole("button", { name: "Entrar" }).click();
  }
  await expect(page).toHaveURL(/error=rate/);
  await expect(page.getByText(/Demasiados intentos fallidos/)).toBeVisible();
});

test("un administrador puede cambiar el margen de los cortes", async ({ page, request }) => {
  await entrar(page);
  await page.getByRole("link", { name: "Ajustes" }).click();
  await expect(page).toHaveURL(/\/admin\/ajustes/);

  const input = page.locator("#margenCorteMin");
  await expect(input).toHaveValue("10");

  try {
    await input.fill("8");
    await page.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(page).toHaveURL(/guardado=1/);
    await expect(page.getByText(/Ajustes guardados/)).toBeVisible();

    const respuesta = await request.get("/api/configuracion");
    expect(respuesta.ok()).toBe(true);
    expect((await respuesta.json()).margenCorteMin).toBe(8);
  } finally {
    await input.fill("10");
    await page.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(page).toHaveURL(/guardado=1/);
    const restaurada = await request.get("/api/configuracion");
    expect((await restaurada.json()).margenCorteMin).toBe(10);
  }
});

test("el mapa carga los datos del día desde su API", async ({ page }) => {
  const respuestaMapa = page.waitForResponse(
    (respuesta) => respuesta.url().includes("/api/mapa") && respuesta.status() === 200,
  );

  await page.goto("/mapa");
  await respuestaMapa;

  await expect(page.getByText("PANEL EN VIVO")).toBeVisible();
  await expect(page.getByText("Próximo hito", { exact: true })).toBeVisible();
  // El canvas de MapLibre se monta en cliente; si el entorno no tiene WebGL,
  // el resto de la interfaz sigue siendo verificable.
  await expect(page.locator("main")).toBeVisible();
});

test("la portada y el listado de hermandades responden", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/cofradias");
  await expect(page.getByRole("heading", { name: /cofradías/i }).first()).toBeVisible();
});

test("la portada permite saltar al contenido con teclado", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const saltar = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(saltar).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contenido$/);
});

test("las rutas retiradas redirigen a su sección equivalente", async ({ page }) => {
  await page.goto("/pasaporte");
  await expect(page).toHaveURL(/\/plan$/);
  await page.goto("/kiosco");
  await expect(page).toHaveURL(/\/mapa$/);
  await page.goto("/llegar");
  await expect(page).toHaveURL(/\/guia$/);
});

test("el plan se puede guardar para consultar sin conexión", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "carrera-oficial:plan:cofradias:v1",
      JSON.stringify(["las-angustias"]),
    );
  });

  await page.goto("/plan");
  await page.locator("summary").filter({ hasText: "Más opciones" }).click();
  const boton = page.getByRole("button", { name: "Guardar offline" });
  await expect(boton).toBeEnabled();
  await boton.click();
  await expect(page.getByText(/páginas guardadas para consultar sin conexión/i)).toBeVisible();
});

test("la publicación en vivo exige autorización y el estado responde", async ({ request }) => {
  const sinPermiso = await request.post("/api/admin/publicar");
  expect(sinPermiso.status()).toBe(401);

  const estado = await request.get("/api/estado");
  expect(estado.ok()).toBe(true);
  const datos = (await estado.json()) as {
    source: string;
    cofradias: number;
    pasos: number;
  };
  expect(["demo", "published"]).toContain(datos.source);
  expect(datos.cofradias).toBeGreaterThan(0);
  expect(datos.pasos).toBeGreaterThan(0);
});

test("el panel importa un CSV parcial y lo exporta de vuelta", async ({ page }) => {
  // `publish.ts` regenera `src/lib/data/cofradias.ts` al publicar en desarrollo:
  // se guarda el original para dejarlo como estaba al terminar la prueba.
  const rutaDataset = path.join(process.cwd(), "src", "lib", "data", "cofradias.ts");
  const datasetOriginal = await fs.readFile(rutaDataset, "utf8");

  await entrar(page);
  await page.goto("/admin/importar");

  const input = page.locator('input[name="archivo"]');
  const boton = page.getByRole("button", { name: "Validar e importar" });

  const importar = async (nazarenos: number) => {
    await page.goto("/admin/importar");
    await input.setInputFiles({
      name: "censos.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(`slug;nazarenos\nla-entrega;${nazarenos}\n`),
    });
    await boton.click();
    await expect(page).toHaveURL(/actualizadas=1/);
    await expect(page.getByText(/Actualizadas 1 cofradías desde el CSV/)).toBeVisible();
  };

  try {
    await importar(91);
    await page.goto("/admin/cofradias/la-entrega");
    await expect(page.getByLabel("Nazarenos")).toHaveValue("91");

    const exportado = await page.request.get("/api/admin/exportar");
    expect(exportado.ok()).toBe(true);
    expect(exportado.headers()["content-type"]).toContain("text/csv");
    const csv = await exportado.text();
    expect(csv).toContain("slug;nombre;nombreCorto;");
    expect(csv).toMatch(/la-entrega;.*;91;/);
  } finally {
    await importar(90);
    await page.goto("/admin/cofradias/la-entrega");
    await expect(page.getByLabel("Nazarenos")).toHaveValue("90");
    await fs.writeFile(rutaDataset, datasetOriginal, "utf8");
  }
});
