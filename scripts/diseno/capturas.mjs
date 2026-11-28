/**
 * Capturas de verificación del rediseño. Requiere la app arrancada en :3000.
 * Uso: node scripts/diseno/capturas.mjs [baseUrl]
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3000";
const RUTAS = [
  ["inicio", "/"],
  ["mapa", "/mapa"],
  ["cofradias", "/cofradias"],
  ["ficha", "/cofradias/la-soledad"],
  ["rutas", "/rutas"],
  ["plan", "/plan"],
  ["guia", "/guia"],
  ["facil", "/facil"],
  ["creditos", "/creditos"],
  ["en", "/en"],
];

await mkdir(".tmp/rediseno", { recursive: true });
const navegador = await chromium.launch();
const errores = [];

for (const [prefijo, tamano] of [
  ["desktop", { width: 1440, height: 1000 }],
  ["movil", { width: 390, height: 844 }],
]) {
  const contexto = await navegador.newContext({
    viewport: tamano,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    locale: "es-ES",
  });
  const pagina = await contexto.newPage();
  pagina.on("pageerror", (e) => errores.push(`${prefijo}: ${e.message}`));

  for (const [nombre, ruta] of RUTAS) {
    try {
      await pagina.goto(`${BASE}${ruta}`, { waitUntil: "networkidle", timeout: 60_000 });
      await pagina.screenshot({
        path: `.tmp/rediseno/${nombre}-${prefijo}.png`,
        fullPage: prefijo === "desktop",
      });
      console.log(`${nombre}-${prefijo}: OK`);
    } catch (error) {
      console.log(`${nombre}-${prefijo}: FALLO ${error.message}`);
    }
  }
  await contexto.close();
}

await navegador.close();
if (errores.length) {
  console.log("\nErrores de página:\n" + errores.join("\n"));
} else {
  console.log("\nSin errores de JavaScript.");
}
