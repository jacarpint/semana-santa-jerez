/**
 * Auditoría visual de rutas y estados.
 *
 * Recorre la matriz de `casos-auditoria.mjs`, prepara cada estado antes del
 * primer pintado, captura la pantalla y mide desbordamientos, controles fuera
 * del viewport y controles tapados por la navegación inferior.
 *
 * Uso:
 *   node scripts/diseno/auditar-todo.mjs [baseUrl] [--sin-geometria]
 *     [--solo-estado=id] [--solo-ruta=/ruta] [--solo-viewport=390]
 *
 * Código de salida: 0 si todo pasa, 1 si hay errores HTTP, de JavaScript o
 * geométricos. Las rutas 404 declaradas como esperadas no cuentan como fallo.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { construirCasos } from "./casos-auditoria.mjs";

const argumentos = process.argv.slice(2);
const BASE = (argumentos.find((valor) => !valor.startsWith("--")) ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
const SALIDA = ".tmp/auditoria";
const sinGeometria = argumentos.includes("--sin-geometria");
const opcion = (nombre) => {
  const prefijo = `--${nombre}=`;
  return argumentos.find((valor) => valor.startsWith(prefijo))?.slice(prefijo.length);
};

const casos = construirCasos({
  estado: opcion("solo-estado"),
  ruta: opcion("solo-ruta"),
  viewport: opcion("solo-viewport"),
});

if (casos.length === 0) {
  console.error("No hay casos para los filtros indicados.");
  process.exit(1);
}

/** Prepara el estado que no se puede resolver solo con localStorage. */
async function aplicarAccion(page, caso) {
  if (caso.accion !== "sabado-noche") return;

  await page.getByRole("button", { name: /Abrir el reloj/i }).first().click();
  const dialogo = page.getByRole("dialog", { name: /Reloj de la Semana Santa/i });
  await dialogo.waitFor({ state: "visible", timeout: 10_000 });
  await dialogo.locator("summary").click();
  await dialogo.getByRole("button", { name: "Sábado", exact: true }).click();
  // 21:10 son 1270 minutos desde medianoche; el rango usa esa misma escala.
  await dialogo.getByLabel("Hora simulada").fill("1270");
  await page.keyboard.press("Escape");
  await dialogo.waitFor({ state: "hidden", timeout: 5_000 }).catch(() => {});
  await page.waitForTimeout(350);
}

/**
 * Comprueba geometría visible. Las regiones con scroll horizontal propio se
 * ignoran porque sus hijos pueden estar fuera a propósito.
 */
async function medirGeometria(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scrollWidth = document.documentElement.scrollWidth;
    const nav = document.querySelector('nav[aria-label="Navegación inferior"]');
    const rectNav = nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect() : null;
    const selectores =
      'a[href], button, input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])';
    const recortar = (texto) => texto.replace(/\s+/g, " ").trim().slice(0, 80);
    const etiqueta = (elemento) => {
      const texto = elemento.getAttribute("aria-label") || elemento.textContent || elemento.getAttribute("name");
      return `${elemento.tagName.toLowerCase()}${texto ? ` «${recortar(texto)}»` : ""}`;
    };
    const fuera = [];
    const tapados = [];

    for (const elemento of document.querySelectorAll(selectores)) {
      if (elemento.closest('[aria-hidden="true"]')) continue;
      if (elemento.hasAttribute("disabled")) continue;
      const rect = elemento.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      // Solo lo que asoma por la ventana en el momento de la captura.
      if (rect.bottom <= 0 || rect.top >= vh || rect.right <= 0 || rect.left >= vw) continue;

      let enScrollHorizontal = false;
      for (let padre = elemento.parentElement; padre; padre = padre.parentElement) {
        const estilo = getComputedStyle(padre);
        if (
          (estilo.overflowX === "auto" || estilo.overflowX === "scroll") &&
          padre.scrollWidth > padre.clientWidth + 1
        ) {
          enScrollHorizontal = true;
          break;
        }
      }

      if (!enScrollHorizontal && (rect.left < -1 || rect.right > vw + 1)) {
        fuera.push(`${etiqueta(elemento)} [${Math.round(rect.left)}..${Math.round(rect.right)}]`);
      }

      if (
        rectNav &&
        !elemento.closest('nav[aria-label="Navegación inferior"]') &&
        rect.top < rectNav.bottom &&
        rect.bottom > rectNav.top &&
        rect.left < rectNav.right &&
        rect.right > rectNav.left
      ) {
        tapados.push(`${etiqueta(elemento)} [y ${Math.round(rect.top)}..${Math.round(rect.bottom)}]`);
      }
    }

    return {
      vw,
      vh,
      scrollWidth,
      desbordaPagina: scrollWidth > vw + 1,
      fuera: [...new Set(fuera)].slice(0, 8),
      tapados: [...new Set(tapados)].slice(0, 8),
    };
  });
}

const esErrorEsperado = (texto, caso) => {
  if (caso.offline) {
    return /Failed to fetch|ERR_INTERNET_DISCONNECTED|Load failed|network error/i.test(texto);
  }
  // La ruta 404 declarada en la matriz provoca un recurso 404 que el navegador
  // registra en consola; es el comportamiento correcto, no un fallo de la app.
  return caso.estadosEsperados.includes(404) && /status of 404/i.test(texto);
};

await mkdir(SALIDA, { recursive: true });
const navegador = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const informe = [];
let fallidos = 0;

for (const caso of casos) {
  const errores = [];
  const contexto = await navegador.newContext({
    viewport: { width: caso.width, height: caso.height },
    deviceScaleFactor: 1,
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
    reducedMotion: caso.movimientoReducido ? "reduce" : "no-preference",
    serviceWorkers: caso.offline ? "allow" : "block",
  });
  await contexto.addInitScript((storage) => {
    for (const [clave, valor] of Object.entries(storage)) {
      try {
        localStorage.setItem(clave, valor);
      } catch {
        // La página puede bloquear el almacenamiento; la auditoría lo reflejará.
      }
    }
  }, caso.storage);

  const page = await contexto.newPage();
  page.on("pageerror", (error) => errores.push(`pageerror: ${error.message}`));
  page.on("console", (mensaje) => {
    if (mensaje.type() !== "error") return;
    const texto = mensaje.text().slice(0, 240);
    if (!esErrorEsperado(texto, caso)) errores.push(`console: ${texto}`);
  });

  const inicio = Date.now();
  let status = 0;
  let geometria = null;
  const fallos = [];

  try {
    const url = `${BASE}${caso.ruta}`;
    if (caso.accion) {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await aplicarAccion(page, caso);
      await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    } else {
      const respuesta = await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
      status = respuesta?.status() ?? 0;
    }

    if (caso.offline) {
      await page.evaluate(async () => {
        await Promise.race([
          navigator.serviceWorker?.ready,
          new Promise((resolve) => setTimeout(resolve, 8_000)),
        ]);
      });
      // El service worker necesita una recarga para controlar la página.
      await page.reload({ waitUntil: "networkidle", timeout: 30_000 });
      await contexto.setOffline(true);
      const respuestaOffline = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      status = respuestaOffline?.status() ?? 0;
      await page.waitForTimeout(800);
    } else if (caso.accion) {
      status = 200;
    } else {
      await page.waitForTimeout(500);
    }

    if (!caso.estadosEsperados.includes(status)) fallos.push(`HTTP ${status}`);
    if (errores.length > 0) fallos.push(`${errores.length} error(es) de JavaScript`);

    if (!sinGeometria) {
      geometria = await medirGeometria(page);
      if (geometria.desbordaPagina) {
        fallos.push(`desbordamiento horizontal: ${geometria.scrollWidth}px > ${geometria.vw}px`);
      }
      if (geometria.fuera.length > 0) fallos.push(`${geometria.fuera.length} control(es) fuera del viewport`);
      if (geometria.tapados.length > 0) fallos.push(`${geometria.tapados.length} control(es) tapado(s) por la barra inferior`);
    }

    const carpeta = `${SALIDA}/${caso.estado}/${caso.viewport}`;
    await mkdir(carpeta, { recursive: true });
    await page.screenshot({
      path: `${carpeta}/${caso.nombre}.png`,
      fullPage: caso.width >= 1024,
    });
  } catch (error) {
    fallos.push(`navegación: ${error.message.split("\n")[0]}`);
  }

  await contexto.close().catch(() => {});

  const registro = {
    ruta: caso.ruta,
    nombre: caso.nombre,
    estado: caso.estado,
    viewport: caso.viewport,
    status,
    ms: Date.now() - inicio,
    errores,
    geometria,
    fallos,
    sinGeometria,
  };
  informe.push(registro);
  if (fallos.length > 0) fallidos += 1;
  const marca = fallos.length > 0 ? "✗" : "✓";
  console.log(
    `${marca} ${caso.estado} ${caso.viewport} ${caso.ruta} → ${status} (${registro.ms} ms)${
      fallos.length > 0 ? ` · ${fallos.join("; ")}` : ""
    }`,
  );
}

await navegador.close();
await writeFile(`${SALIDA}/informe.json`, JSON.stringify(informe, null, 2));

console.log(`\nCasos: ${informe.length} · fallidos: ${fallidos} · informe: ${SALIDA}/informe.json`);
if (fallidos > 0) process.exit(1);
