/**
 * Captura rápida de una o varias rutas, en escritorio y/o móvil.
 * Uso: node scripts/diseno/captura.mjs [--movil] [--full] <ruta> [ruta2 ...]
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3001";
const args = process.argv.slice(2);
const soloMovil = args.includes("--movil");
const full = args.includes("--full");
const rutas = args.filter((a) => !a.startsWith("--"));
const destinos = rutas.length ? rutas : ["/"];

await mkdir(".tmp/vista", { recursive: true });
const navegador = await chromium.launch();

const vistas = soloMovil
  ? [["movil", { width: 390, height: 844 }]]
  : [
      ["desktop", { width: 1440, height: 900 }],
      ["movil", { width: 390, height: 844 }],
    ];

for (const [prefijo, tamano] of vistas) {
  const contexto = await navegador.newContext({
    viewport: tamano,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
  });
  const pagina = await contexto.newPage();
  for (const ruta of destinos) {
    const nombre = ruta.replace(/[/?=&]+/g, "-").replace(/^-|-$/g, "") || "inicio";
    await pagina.goto(`${BASE}${ruta}`, { waitUntil: "networkidle", timeout: 60_000 });
    await pagina.waitForTimeout(500);
    await pagina.screenshot({ path: `.tmp/vista/${nombre}-${prefijo}.png`, fullPage: full });
    console.log(`${ruta} → .tmp/vista/${nombre}-${prefijo}.png`);
  }
  await contexto.close();
}

await navegador.close();
