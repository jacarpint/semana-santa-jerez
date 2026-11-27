import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Auditoría automática de accesibilidad (WCAG 2.2 AA) con axe-core.
 *
 * Cubre las páginas públicas principales. Las incidencias se agrupan por regla
 * para que el fallo diga qué corregir y cuántos nodos afecta.
 */

const PAGINAS = [
  { ruta: "/", nombre: "portada", espera: "La Semana Santa de Jerez" },
  { ruta: "/cofradias", nombre: "listado de hermandades", espera: "Las cofradías" },
  { ruta: "/cofradias/la-entrega", nombre: "ficha de hermandad", espera: "La Entrega" },
  { ruta: "/mapa", nombre: "mapa en vivo", espera: "Seguimiento en vivo" },
  { ruta: "/reportes", nombre: "avisos ciudadanos", espera: "Avisos ciudadanos" },
  { ruta: "/rutas", nombre: "planificador de rutas", espera: "Muévete sin cortes" },
  { ruta: "/llegar", nombre: "cómo llegar", espera: "Cómo llegar y aparcar" },
  { ruta: "/rutas/tematicas", nombre: "rutas temáticas", espera: "Cinco formas de recorrer" },
  { ruta: "/mapa?vista=3d", nombre: "vista 3D", espera: "Seguimiento en vivo" },
  { ruta: "/plan", nombre: "mi plan", espera: "Tu Semana Santa" },
  { ruta: "/pasaporte", nombre: "pasaporte cofrade", espera: "sello a sello" },
  { ruta: "/guia", nombre: "guía práctica", espera: "La guía para vivir" },
  { ruta: "/familia", nombre: "guía familiar", espera: "para peques" },
  { ruta: "/accesible", nombre: "semana santa accesible", espera: "Semana Santa accesible" },
  { ruta: "/facil", nombre: "lectura fácil", espera: "explicada fácil" },
  { ruta: "/qr", nombre: "carteles y QR", espera: "Carteles y códigos QR" },
  { ruta: "/programa", nombre: "programa imprimible", espera: "Programa de mano" },
  { ruta: "/en", nombre: "guía en inglés", espera: "Holy Week in Jerez, in brief" },
  { ruta: "/fr", nombre: "guía en francés", espera: "La Semaine Sainte à Jerez" },
  { ruta: "/api", nombre: "API pública", espera: "también en tu web" },
  { ruta: "/kiosco", nombre: "modo kiosco", espera: "Semana Santa en vivo" },
  { ruta: "/calle", nombre: "qué pasa en mi calle", espera: "Qué pasa en mi calle" },
  { ruta: "/cofradias/la-entrega/imprimir", nombre: "ficha de bolsillo", espera: "La Entrega" },
] as const;

for (const pagina of PAGINAS) {
  test(`${pagina.nombre} cumple WCAG 2.2 AA`, async ({ page }) => {
    // El plan con hermandades muestra los tramos a pie, que no salen en vacío.
    if (pagina.ruta === "/plan") {
      await page.addInitScript(() => {
        localStorage.setItem(
          "carrera-oficial:plan:cofradias:v1",
          JSON.stringify(["la-borriquita", "la-coronacion"]),
        );
      });
    }
    await page.goto(pagina.ruta);
    await expect(
      page.getByRole("heading", { name: new RegExp(pagina.espera, "i") }).first(),
    ).toBeVisible();

    const resultados = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    const resumen = resultados.violations
      .map(
        (violacion) =>
          `[${violacion.impact ?? "sin impacto"}] ${violacion.id}: ${violacion.help} — ${violacion.nodes.length} nodo(s)\n` +
          violacion.nodes
            .slice(0, 4)
            .map((nodo) => `   · ${nodo.target.join(" ")}\n     ${nodo.html.slice(0, 220)}`)
            .join("\n"),
      )
      .join("\n");

    expect(resumen, resumen).toBe("");
  });
}
