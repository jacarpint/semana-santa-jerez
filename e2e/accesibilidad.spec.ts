import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Auditoría automática de accesibilidad (WCAG 2.2 AA) con axe-core.
 *
 * Cubre las páginas públicas principales en el tema por defecto y en el tema
 * de día. El tema de día es el que ve la mayoría de la gente entre las 08:00 y
 * las 20:00, y tiene su propia paleta: si solo se audita la noche, sus fallos
 * de contraste pasan desapercibidos.
 *
 * Las incidencias se agrupan por regla para que el fallo diga qué corregir y
 * cuántos nodos afecta.
 */

const PAGINAS = [
  { ruta: "/", nombre: "portada", espera: "Ahora en la calle" },
  { ruta: "/cofradias", nombre: "listado de hermandades", espera: "Las cofradías" },
  { ruta: "/cofradias/la-entrega", nombre: "ficha de hermandad", espera: "La Entrega" },
  { ruta: "/mapa", nombre: "mapa en vivo", espera: "Seguimiento en vivo" },
  { ruta: "/horarios", nombre: "horarios de paso", espera: "Horarios de paso" },
  { ruta: "/horarios?vista=tablon", nombre: "tablón de horarios", espera: "Sábado Santo" },
  { ruta: "/meteo", nombre: "lluvia y viento", espera: "Lluvia y viento" },
  { ruta: "/rutas", nombre: "planificador de rutas", espera: "Muévete sin cortes" },
  { ruta: "/rutas/tematicas", nombre: "rutas temáticas", espera: "Cinco formas de recorrer" },
  { ruta: "/mapa?vista=3d", nombre: "vista 3D", espera: "Seguimiento en vivo" },
  { ruta: "/plan", nombre: "mi semana", espera: "Tu Semana Santa" },
  { ruta: "/buscar?q=angustias", nombre: "buscador", espera: "Resultados para" },
  { ruta: "/guia", nombre: "guía práctica", espera: "La guía para vivir" },
  { ruta: "/accesible", nombre: "semana santa accesible", espera: "Semana Santa accesible" },
  { ruta: "/programa", nombre: "programa imprimible", espera: "Programa de mano" },
  { ruta: "/plano", nombre: "plano imprimible", espera: "Plano imprimible" },
  { ruta: "/creditos", nombre: "créditos", espera: "Créditos y licencias" },
  { ruta: "/aviso-legal", nombre: "aviso legal", espera: "Aviso legal" },
  { ruta: "/privacidad", nombre: "privacidad", espera: "Privacidad" },
  { ruta: "/en", nombre: "guía en inglés", espera: "Holy Week in Jerez, in brief" },
  { ruta: "/fr", nombre: "guía en francés", espera: "La Semaine Sainte à Jerez" },
  { ruta: "/api", nombre: "API pública", espera: "también en tu web" },
  { ruta: "/cofradias/la-entrega/imprimir", nombre: "ficha de bolsillo", espera: "La Entrega" },
] as const;

/** Rutas representativas que también se auditan con el tema de día. */
const PAGINAS_DIA = [
  "/",
  "/cofradias",
  "/mapa",
  "/horarios",
  "/meteo",
  "/plan",
  "/accesible",
] as const;

const TAGS_WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const TEMA_STORAGE_KEY = "carrera-oficial:tema:v1";
const LECTURA_STORAGE_KEY = "carrera-oficial:lectura:v1";

/** Resume las violaciones para que el fallo sea accionable. */
async function resumenAxe(page: Page): Promise<string> {
  const resultados = await new AxeBuilder({ page }).withTags(TAGS_WCAG).analyze();

  return resultados.violations
    .map(
      (violacion) =>
        `[${violacion.impact ?? "sin impacto"}] ${violacion.id}: ${violacion.help} — ${violacion.nodes.length} nodo(s)\n` +
        violacion.nodes
          .slice(0, 4)
          .map((nodo) => `   · ${nodo.target.join(" ")}\n     ${nodo.html.slice(0, 220)}`)
          .join("\n"),
    )
    .join("\n");
}

/** El plan vacío no muestra los tramos a pie; se siembra antes de cargar. */
async function sembrarPlan(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem(
      "carrera-oficial:plan:cofradias:v1",
      JSON.stringify(["la-borriquita", "la-coronacion"]),
    );
  });
}

for (const pagina of PAGINAS) {
  test(`${pagina.nombre} cumple WCAG 2.2 AA`, async ({ page }) => {
    if (pagina.ruta === "/plan") await sembrarPlan(page);

    await page.goto(pagina.ruta);
    await expect(
      page.getByRole("heading", { name: new RegExp(pagina.espera, "i") }).first(),
    ).toBeVisible();

    const resumen = await resumenAxe(page);
    expect(resumen, resumen).toBe("");
  });
}

for (const ruta of PAGINAS_DIA) {
  const pagina = PAGINAS.find((candidata) => candidata.ruta === ruta);
  if (!pagina) throw new Error(`Falta la página ${ruta} en PAGINAS`);

  test(`tema día · ${pagina.nombre} cumple WCAG 2.2 AA`, async ({ page }) => {
    await page.addInitScript((clave) => {
      localStorage.setItem(clave, "dia");
    }, TEMA_STORAGE_KEY);
    if (ruta === "/plan") await sembrarPlan(page);

    await page.goto(ruta);
    await expect(page.locator("html")).toHaveAttribute("data-tema", "dia");
    await expect(
      page.getByRole("heading", { name: new RegExp(pagina.espera, "i") }).first(),
    ).toBeVisible();

    const resumen = await resumenAxe(page);
    expect(resumen, resumen).toBe("");
  });
}

test("tema día con alto contraste · portada cumple WCAG 2.2 AA", async ({ page }) => {
  await page.addInitScript(
    ({ tema, lectura }) => {
      localStorage.setItem(tema, "dia");
      localStorage.setItem(lectura, JSON.stringify({ contraste: true, textoGrande: false }));
    },
    { tema: TEMA_STORAGE_KEY, lectura: LECTURA_STORAGE_KEY },
  );

  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "dia");
  await expect(page.locator("html")).toHaveAttribute("data-contraste", "1");
  await expect(
    page.getByRole("heading", { name: /Ahora en la calle/i }).first(),
  ).toBeVisible();

  const resumen = await resumenAxe(page);
  expect(resumen, resumen).toBe("");
});
