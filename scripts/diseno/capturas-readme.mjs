/**
 * Regenera las capturas que muestra el README (docs/capturas).
 * Requiere la app arrancada: node scripts/diseno/capturas-readme.mjs [baseUrl]
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3000";
const DESTINO = "docs/capturas";

await mkdir(DESTINO, { recursive: true });
const navegador = await chromium.launch();

const escritorio = await navegador.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
  locale: "es-ES",
  timezoneId: "Europe/Madrid",
});
const movil = await navegador.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  reducedMotion: "reduce",
  locale: "es-ES",
  timezoneId: "Europe/Madrid",
});

const CAPTURAS = [
  { archivo: "01-inicio.png", ruta: "/", contexto: escritorio, full: true },
  { archivo: "02-mapa-en-vivo.png", ruta: "/mapa", contexto: escritorio, full: false },
  { archivo: "03-rutas-sin-cortes.png", ruta: "/rutas", contexto: escritorio, full: true },
  {
    archivo: "04-experiencia-3d.png",
    // Sábado Santo a las 21:10: Las Almas vuelve por Calle Tornería. Se encuadra
    // el cortejo para que se vean los modelos del nazareno y del paso.
    ruta: "/mapa?vista=3d&dia=sabado-santo&hora=21:10",
    contexto: escritorio,
    full: false,
    camara: { lon: -6.13769, lat: 36.68553, zoom: 20.2, pitch: 42, bearing: 250 },
  },
  { archivo: "05-ficha-cofradia.png", ruta: "/cofradias/la-soledad", contexto: escritorio, full: true },
  { archivo: "06-hermandades.png", ruta: "/cofradias", contexto: escritorio, full: true },
  { archivo: "07-mapa-movil.png", ruta: "/mapa", contexto: movil, full: false },
  {
    archivo: "08-horarios.png",
    ruta: "/horarios?dia=sabado-santo&hora=21:10&punto=catedral",
    contexto: movil,
    full: false,
  },
];

for (const captura of CAPTURAS) {
  // Cada captura con cámara va en un contexto limpio: el reloj de la app se
  // guarda en el navegador y una captura anterior podría mover el cortejo.
  const contexto = captura.camara
    ? await navegador.newContext({
        viewport: captura.camara.viewport ?? { width: 1440, height: 1000 },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
        locale: "es-ES",
        timezoneId: "Europe/Madrid",
      })
    : captura.contexto;
  const pagina = await contexto.newPage();
  await pagina.goto(`${BASE}${captura.ruta}`, { waitUntil: "networkidle", timeout: 90_000 });
  await pagina.waitForTimeout(900);
  if (captura.camara) {
    // La app tarda en cargar el cortejo y los modelos: se espera a que haya
    // datos y a que la capa 3D esté instalada antes de encuadrar.
    await pagina.waitForFunction(
      () => {
        const mapa = window.__mapaPrueba;
        if (!mapa) return false;
        const fuente = mapa.getSource("cortejo-3d-src");
        const datos = fuente?.serialize?.().data ?? fuente?._data;
        return Boolean(mapa.getLayer("modelos-3d-cortejos")) && (datos?.features?.length ?? 0) > 0;
      },
      undefined,
      { timeout: 60_000 },
    );
    await pagina.waitForTimeout(3500);
    await pagina.evaluate((camara) => {
      window.__mapaPrueba?.jumpTo({
        center: [camara.lon, camara.lat],
        zoom: camara.zoom,
        pitch: camara.pitch,
        bearing: camara.bearing,
      });
    }, captura.camara);
    await pagina.waitForTimeout(5000);
  }
  await pagina.screenshot({ path: `${DESTINO}/${captura.archivo}`, fullPage: captura.full });
  await pagina.close();
  if (captura.camara) await contexto.close();
  console.log(`${captura.archivo} ✓`);
}

await escritorio.close();
await movil.close();
await navegador.close();
