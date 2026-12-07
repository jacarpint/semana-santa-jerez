import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Auditoría automática de accesibilidad (WCAG 2.2 AA) con axe-core.
 *
 * Cubre las páginas públicas principales. Las incidencias se agrupan por regla
 * para que el fallo diga qué corregir y cuántos nodos afecta.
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
  { ruta: "/creditos", nombre: "créditos de fotografía", espera: "Créditos de fotografía" },
  { ruta: "/en", nombre: "guía en inglés", espera: "Holy Week in Jerez, in brief" },
  { ruta: "/fr", nombre: "guía en francés", espera: "La Semaine Sainte à Jerez" },
  { ruta: "/api", nombre: "API pública", espera: "también en tu web" },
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
