/**
 * Captura de estados interactivos (menús abiertos) para revisión visual.
 * Uso: node scripts/diseno/captura-estados.mjs
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3001";
await mkdir(".tmp/vista", { recursive: true });

const navegador = await chromium.launch();

// Menú «Más» en móvil
{
  const contexto = await navegador.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    locale: "es-ES",
  });
  const pagina = await contexto.newPage();
  await pagina.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await pagina.getByRole("button", { name: /Más secciones/i }).click();
  await pagina.waitForTimeout(400);
  await pagina.screenshot({ path: ".tmp/vista/menu-mas-movil.png" });
  console.log("menu-mas-movil.png");

  // Reloj
  await pagina.keyboard.press("Escape");
  await pagina.getByRole("button", { name: /Abrir el reloj/i }).click();
  await pagina.waitForTimeout(400);
  await pagina.screenshot({ path: ".tmp/vista/reloj-movil.png" });
  console.log("reloj-movil.png");
  await contexto.close();
}

// Menú «Más» en escritorio
{
  const contexto = await navegador.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    locale: "es-ES",
  });
  const pagina = await contexto.newPage();
  await pagina.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await pagina.getByRole("button", { name: "Más", exact: true }).click();
  await pagina.waitForTimeout(400);
  await pagina.screenshot({ path: ".tmp/vista/menu-mas-desktop.png" });
  console.log("menu-mas-desktop.png");
  await contexto.close();
}

// 404
{
  const contexto = await navegador.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const pagina = await contexto.newPage();
  await pagina.goto(`${BASE}/ruta-que-no-existe`, { waitUntil: "networkidle" });
  await pagina.screenshot({ path: ".tmp/vista/404-desktop.png" });
  console.log("404-desktop.png");
  await contexto.close();
}

await navegador.close();
