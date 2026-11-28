/** Auditoría rápida del rediseño:axe WCAG 2.2 + número de h1. */
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BASE = process.argv[2] ?? "http://localhost:3000";
const RUTAS = [
  "/", "/mapa", "/cofradias", "/cofradias/la-soledad", "/rutas", "/plan",
  "/guia", "/facil", "/accesible", "/creditos", "/en", "/programa",
];

const navegador = await chromium.launch();
const problemas = [];

for (const [etiqueta, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["movil", { width: 390, height: 844 }],
]) {
  const contexto = await navegador.newContext({ viewport, reducedMotion: "reduce" });
  const pagina = await contexto.newPage();
  for (const ruta of RUTAS) {
    await pagina.goto(`${BASE}${ruta}`, { waitUntil: "networkidle", timeout: 60_000 });
    const h1 = await pagina.locator("h1").count();
    const resultados = await new AxeBuilder({ page: pagina })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const graves = resultados.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    if (h1 !== 1 || graves.length) {
      problemas.push({ ruta, etiqueta, h1, violaciones: graves.map((v) => `${v.id}(${v.nodes.length})`) });
    }
    console.log(`${etiqueta} ${ruta}: h1=${h1}, graves=${graves.length}`);
  }
  await contexto.close();
}

await navegador.close();
console.log("\nResumen:", problemas.length ? JSON.stringify(problemas, null, 2) : "sin problemas graves");
