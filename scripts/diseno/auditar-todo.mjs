/**
 * Barrido visual completo: captura todas las rutas públicas en escritorio y
 * móvil y reporta errores de consola. Requiere la app arrancada.
 * Uso: node scripts/diseno/auditar-todo.mjs [baseUrl]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3000";
const SALIDA = ".tmp/auditoria";

const RUTAS = [
  ["inicio", "/"],
  ["mapa", "/mapa"],
  ["cofradias", "/cofradias"],
  ["ficha", "/cofradias/la-soledad"],
  ["plan", "/plan"],
  ["buscar", "/buscar"],
  ["guia", "/guia"],
  ["rutas", "/rutas"],
  ["rutas-tematicas", "/rutas/tematicas"],
  ["programa", "/programa"],
  ["llegar", "/llegar"],
  ["cerca", "/cerca"],
  ["calle", "/calle"],
  ["reportes", "/reportes"],
  ["pasaporte", "/pasaporte"],
  ["familia", "/familia"],
  ["facil", "/facil"],
  ["accesible", "/accesible"],
  ["qr", "/qr"],
  ["kiosco", "/kiosco"],
  ["en", "/en"],
  ["fr", "/fr"],
  ["api", "/api"],
  ["creditos", "/creditos"],
  ["kml", "/kml"],
  ["3d-ar", "/3d/ar"],
  ["imprimir", "/cofradias/la-soledad/imprimir"],
  ["404", "/ruta-que-no-existe"],
];

await mkdir(SALIDA, { recursive: true });
const navegador = await chromium.launch();
const informe = [];

for (const [prefijo, tamano, fullPage] of [
  ["desktop", { width: 1440, height: 1000 }, true],
  ["movil", { width: 390, height: 844 }, false],
]) {
  const contexto = await navegador.newContext({
    viewport: tamano,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
  });
  const pagina = await contexto.newPage();
  const errores = [];
  pagina.on("pageerror", (e) => errores.push(e.message));
  pagina.on("console", (m) => {
    if (m.type() === "error") errores.push(`console: ${m.text().slice(0, 200)}`);
  });

  for (const [nombre, ruta] of RUTAS) {
    errores.length = 0;
    const inicio = Date.now();
    try {
      const respuesta = await pagina.goto(`${BASE}${ruta}`, {
        waitUntil: "networkidle",
        timeout: 60_000,
      });
      await pagina.waitForTimeout(600);
      await pagina.screenshot({
        path: `${SALIDA}/${nombre}-${prefijo}.png`,
        fullPage,
      });
      informe.push({
        ruta,
        vista: prefijo,
        status: respuesta?.status() ?? 0,
        ms: Date.now() - inicio,
        errores: [...errores],
      });
      console.log(`${prefijo} ${ruta} → ${respuesta?.status()} (${Date.now() - inicio} ms)`);
    } catch (error) {
      informe.push({ ruta, vista: prefijo, status: -1, ms: Date.now() - inicio, errores: [error.message] });
      console.log(`${prefijo} ${ruta} → FALLO ${error.message}`);
    }
  }
  await contexto.close();
}

await navegador.close();
await writeFile(`${SALIDA}/informe.json`, JSON.stringify(informe, null, 2));
console.log(`\nInforme: ${SALIDA}/informe.json`);
