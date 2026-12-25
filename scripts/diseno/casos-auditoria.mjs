/**
 * Matriz de la auditoría visual.
 *
 * Se mantiene separada del navegador para poder validarla con Vitest y para
 * que cualquier script de capturas use exactamente las mismas rutas, estados y
 * viewports. No incluye las rutas retiradas: esas viven como redirecciones y
 * se comprueban fuera del recorrido principal.
 */

export const CLAVES_ALMACENAMIENTO = Object.freeze({
  bienvenida: "carrera-oficial:bienvenida:v1",
  tema: "carrera-oficial:tema:v1",
  lectura: "carrera-oficial:lectura:v1",
  plan: "carrera-oficial:plan:cofradias:v1",
  ahorro: "carrera-oficial:ahorro:v1",
});

/** Slugs reales del dataset; el plan siempre se siembra con cofradías existentes. */
export const PLAN_LLENO = Object.freeze(["la-soledad", "la-caridad", "la-mortaja"]);

export const RUTAS = Object.freeze([
  { nombre: "inicio", ruta: "/" },
  { nombre: "mapa", ruta: "/mapa", pesada: true },
  { nombre: "cofradias", ruta: "/cofradias" },
  { nombre: "ficha", ruta: "/cofradias/la-soledad" },
  { nombre: "horarios", ruta: "/horarios" },
  { nombre: "plan", ruta: "/plan" },
  { nombre: "guia", ruta: "/guia" },
  { nombre: "rutas", ruta: "/rutas" },
  { nombre: "rutas-tematicas", ruta: "/rutas/tematicas" },
  { nombre: "programa", ruta: "/programa" },
  { nombre: "plano", ruta: "/plano" },
  { nombre: "meteo", ruta: "/meteo" },
  { nombre: "accesible", ruta: "/accesible" },
  { nombre: "buscar", ruta: "/buscar" },
  { nombre: "en", ruta: "/en" },
  { nombre: "fr", ruta: "/fr" },
  { nombre: "api", ruta: "/api" },
  { nombre: "creditos", ruta: "/creditos" },
  { nombre: "aviso-legal", ruta: "/aviso-legal" },
  { nombre: "privacidad", ruta: "/privacidad" },
  { nombre: "cookies", ruta: "/cookies" },
  { nombre: "404", ruta: "/ruta-que-no-existe", estadosEsperados: [404] },
  { nombre: "imprimir", ruta: "/cofradias/la-soledad/imprimir" },
]);

/** Retiradas en la simplificación; si alguna vuelve a RUTAS, el test falla. */
export const RUTAS_RETIRADAS = Object.freeze([
  "/pasaporte",
  "/qr",
  "/kiosco",
  "/3d",
  "/3d/ar",
  "/calle",
  "/cerca",
  "/reportes",
  "/familia",
  "/facil",
  "/llegar",
  "/kml",
  "/docs",
]);

export const VIEWPORTS = Object.freeze([
  { id: "320", etiqueta: "320x568", width: 320, height: 568 },
  { id: "390", etiqueta: "390x844", width: 390, height: 844 },
  { id: "768", etiqueta: "768x1024", width: 768, height: 1024 },
  { id: "1440", etiqueta: "1440x900", width: 1440, height: 900 },
]);

/** Rutas que se revisan en los cuatro viewports en el estado base. */
export const RUTAS_CLAVE = Object.freeze([
  "inicio",
  "horarios",
  "ficha",
  "plan",
  "guia",
]);

const lectura = (textoGrande, contraste) =>
  JSON.stringify({ contraste, textoGrande });

/**
 * Estados de la matriz. `storage` se inyecta antes del primer pintado;
 * `accion` se ejecuta con los controles visibles de la app cuando el estado
 * depende del reloj y no de una preferencia persistida.
 */
export const ESTADOS = Object.freeze([
  {
    id: "base",
    descripcion: "Primera visita, sin preferencias guardadas y con el aviso de bienvenida visible.",
    storage: {},
  },
  {
    id: "fuera-de-semana",
    descripcion: "Vista previa con la bienvenida ya cerrada; es la línea base de las rutas.",
    storage: { [CLAVES_ALMACENAMIENTO.bienvenida]: "1" },
    rutas: ["/", "/horarios", "/cofradias/la-soledad"],
  },
  {
    id: "sabado-noche",
    descripcion: "Sábado Santo a las 21:10 mediante el control público del reloj.",
    storage: { [CLAVES_ALMACENAMIENTO.bienvenida]: "1" },
    accion: "sabado-noche",
    rutas: ["/", "/horarios", "/cofradias/la-soledad"],
  },
  {
    id: "mi-semana-vacia",
    descripcion: "Plan guardado vacío.",
    storage: {
      [CLAVES_ALMACENAMIENTO.bienvenida]: "1",
      [CLAVES_ALMACENAMIENTO.plan]: "[]",
    },
    rutas: ["/plan"],
  },
  {
    id: "mi-semana-llena",
    descripcion: "Plan guardado con tres cofradías de días distintos.",
    storage: {
      [CLAVES_ALMACENAMIENTO.bienvenida]: "1",
      [CLAVES_ALMACENAMIENTO.plan]: JSON.stringify(PLAN_LLENO),
    },
    rutas: ["/plan", "/cofradias"],
  },
  {
    id: "tema-dia",
    descripcion: "Tema «Día de cal» forzado.",
    storage: {
      [CLAVES_ALMACENAMIENTO.bienvenida]: "1",
      [CLAVES_ALMACENAMIENTO.tema]: "dia",
    },
    rutas: ["/", "/horarios", "/cofradias/la-soledad"],
  },
  {
    id: "texto-grande",
    descripcion: "Preferencia de texto grande activada.",
    storage: {
      [CLAVES_ALMACENAMIENTO.bienvenida]: "1",
      [CLAVES_ALMACENAMIENTO.lectura]: lectura(true, false),
    },
    rutas: ["/", "/horarios", "/cofradias/la-soledad", "/plan"],
  },
  {
    id: "alto-contraste",
    descripcion: "Preferencia de alto contraste activada.",
    storage: {
      [CLAVES_ALMACENAMIENTO.bienvenida]: "1",
      [CLAVES_ALMACENAMIENTO.lectura]: lectura(false, true),
    },
    rutas: ["/", "/horarios", "/cofradias/la-soledad"],
  },
  {
    id: "movimiento-reducido",
    descripcion: "Movimiento reducido y ahorro activados.",
    storage: {
      [CLAVES_ALMACENAMIENTO.bienvenida]: "1",
      [CLAVES_ALMACENAMIENTO.ahorro]: "on",
    },
    movimientoReducido: true,
    rutas: ["/", "/horarios"],
  },
  {
    id: "sin-conexion",
    descripcion: "Mi Semana abierta sin red después de una primera carga con service worker.",
    storage: { [CLAVES_ALMACENAMIENTO.bienvenida]: "1" },
    offline: true,
    rutas: ["/plan"],
  },
]);

/**
 * Construye la lista de capturas por defecto sin hacer el producto cartesiano
 * completo: todas las rutas en móvil y escritorio, las rutas clave en los
 * cuatro viewports y cada estado extra solo en sus rutas afectadas.
 */
export function construirCasos({ estado, ruta, viewport } = {}) {
  const casos = [];
  const vistos = new Set();
  const anadir = (rutaEntrada, viewportEntrada, estadoEntrada) => {
    if (estado && estadoEntrada.id !== estado) return;
    if (ruta && rutaEntrada.ruta !== ruta) return;
    if (viewport && viewportEntrada.id !== viewport) return;
    const clave = `${estadoEntrada.id}|${viewportEntrada.id}|${rutaEntrada.nombre}`;
    if (vistos.has(clave)) return;
    vistos.add(clave);
    casos.push({
      estado: estadoEntrada.id,
      accion: estadoEntrada.accion,
      offline: Boolean(estadoEntrada.offline),
      movimientoReducido: Boolean(estadoEntrada.movimientoReducido),
      storage: estadoEntrada.storage,
      viewport: viewportEntrada.id,
      width: viewportEntrada.width,
      height: viewportEntrada.height,
      nombre: rutaEntrada.nombre,
      ruta: rutaEntrada.ruta,
      pesada: Boolean(rutaEntrada.pesada),
      estadosEsperados: rutaEntrada.estadosEsperados ?? [200],
    });
  };

  const base = ESTADOS.find((entrada) => entrada.id === "base");
  const v390 = VIEWPORTS.find((entrada) => entrada.id === "390");
  const v1440 = VIEWPORTS.find((entrada) => entrada.id === "1440");

  for (const rutaEntrada of RUTAS) {
    anadir(rutaEntrada, v390, base);
    anadir(rutaEntrada, v1440, base);
    if (RUTAS_CLAVE.includes(rutaEntrada.nombre)) {
      for (const viewportEntrada of VIEWPORTS) anadir(rutaEntrada, viewportEntrada, base);
    }
  }

  for (const estadoEntrada of ESTADOS) {
    if (estadoEntrada.id === "base") continue;
    for (const rutaTexto of estadoEntrada.rutas ?? []) {
      const rutaEntrada = RUTAS.find((entrada) => entrada.ruta === rutaTexto);
      if (!rutaEntrada) throw new Error(`Ruta desconocida en estado ${estadoEntrada.id}: ${rutaTexto}`);
      anadir(rutaEntrada, v390, estadoEntrada);
    }
  }

  return casos;
}
