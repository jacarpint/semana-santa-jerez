/**
 * Catálogo de la API pública. Lo usan la página `/api` y el test que comprueba
 * que el documento OpenAPI cubre todos los endpoints anunciados.
 */

export interface ParametroApi {
  nombre: string;
  tipo: string;
  descripcion: string;
  obligatorio?: boolean;
}

export interface EndpointApi {
  metodo: "GET" | "POST";
  ruta: string;
  titulo: string;
  descripcion: string;
  parametros?: ParametroApi[];
  cuerpo?: string;
  ejemplo: string;
  cache: string;
}

const DIA = "sabado-santo";

export const ENDPOINTS_API: EndpointApi[] = [
  {
    metodo: "GET",
    ruta: "/api/estado",
    titulo: "Estado del dataset",
    descripcion:
      "Fuente activa (demo o publicada), versión, fecha de publicación y número de fichas y pasos.",
    ejemplo: `curl "{{base}}/api/estado"`,
    cache: "Sin caché",
  },
  {
    metodo: "GET",
    ruta: "/api/cofradias",
    titulo: "Hermandades",
    descripcion:
      "Listado ligero de las 46 cofradías o detalle de una ficha con `id` (slug o id).",
    parametros: [
      { nombre: "id", tipo: "string", descripcion: "Slug o id de la cofradía" },
    ],
    ejemplo: `curl "{{base}}/api/cofradias?id=la-entrega"`,
    cache: "Sin caché",
  },
  {
    metodo: "GET",
    ruta: "/api/mapa",
    titulo: "Datos del mapa por día",
    descripcion:
      "Recorridos completos del día, puntos recomendados y una agenda ligera de la semana.",
    parametros: [
      {
        nombre: "day",
        tipo: "string",
        descripcion: "Día de la Semana Santa (por defecto sabado-santo)",
        obligatorio: false,
      },
    ],
    ejemplo: `curl "{{base}}/api/mapa?day=${DIA}"`,
    cache: "Sin caché",
  },
  {
    metodo: "GET",
    ruta: "/api/horarios",
    titulo: "Horarios de paso por puntos",
    descripcion:
      "Próximas hermandades por Aladro, Asunción, Catedral, Arenal o Larga, con hora de cruz y último paso. Distingue controles oficiales de tiempos estimados.",
    parametros: [
      {
        nombre: "punto",
        tipo: "string",
        descripcion: "aladro | asuncion | catedral | arenal | larga (por defecto catedral)",
        obligatorio: false,
      },
      { nombre: "dia", tipo: "string", descripcion: "Día de la Semana Santa", obligatorio: false },
      { nombre: "hora", tipo: "HH:MM", descripcion: "Momento de referencia", obligatorio: false },
    ],
    ejemplo: `curl "{{base}}/api/horarios?punto=catedral&dia=${DIA}&hora=21:10"`,
    cache: "Sin caché",
  },
  {
    metodo: "GET",
    ruta: "/api/positions",
    titulo: "Posiciones simuladas",
    descripcion:
      "Posición de cabeza y cola de cada cortejo, estado y progreso para una hora concreta.",
    parametros: [
      { nombre: "day", tipo: "string", descripcion: "Día de la Semana Santa" },
      { nombre: "time", tipo: "HH:MM", descripcion: "Hora local de Jerez" },
      { nombre: "at", tipo: "ISO 8601", descripcion: "Alternativa a day+time" },
    ],
    ejemplo: `curl "{{base}}/api/positions?day=${DIA}&time=21:10"`,
    cache: "Sin caché",
  },
  {
    metodo: "GET",
    ruta: "/api/closures",
    titulo: "Cortes de calle",
    descripcion:
      "Cortes fijos de la carrera oficial y tramo real ocupado por cada cortejo, con geometría y reapertura estimada.",
    parametros: [
      { nombre: "day", tipo: "string", descripcion: "Día de la Semana Santa" },
      { nombre: "time", tipo: "HH:MM", descripcion: "Hora local de Jerez" },
      { nombre: "at", tipo: "ISO 8601", descripcion: "Alternativa a day+time" },
    ],
    ejemplo: `curl "{{base}}/api/closures?day=${DIA}&time=21:10"`,
    cache: "Sin caché",
  },
  {
    metodo: "POST",
    ruta: "/api/rutas",
    titulo: "Planificador peatonal",
    descripcion:
      "Ruta real (ORS, Valhalla o grafo local) que esquiva los cortes. Acepta perfil peatonal o silla de ruedas.",
    cuerpo: `{
  "from": { "lat": 36.6815, "lon": -6.1302 },
  "to": { "lat": 36.6852, "lon": -6.1265 },
  "when": "2027-03-27T21:10:00.000Z",
  "modo": "peatonal"
}`,
    ejemplo: `curl -X POST "{{base}}/api/rutas" \\
  -H "Content-Type: application/json" \\
  -d '{"from":{"lat":36.6815,"lon":-6.1302},"to":{"lat":36.6852,"lon":-6.1265},"modo":"peatonal"}'`,
    cache: "Caché interna por ruta y hora",
  },
  {
    metodo: "GET",
    ruta: "/api/weather",
    titulo: "Meteorología",
    descripcion:
      "Tiempo actual y pronóstico horario y diario de Jerez (Open-Meteo), con probabilidad de lluvia y viento.",
    ejemplo: `curl "{{base}}/api/weather"`,
    cache: "15 min",
  },
  {
    metodo: "GET",
    ruta: "/api/configuracion",
    titulo: "Configuración pública",
    descripcion:
      "Margen de cortes configurado en el panel. El cliente lo usa para calcular los cortes dinámicos.",
    ejemplo: `curl "{{base}}/api/configuracion"`,
    cache: "Sin caché",
  },
  {
    metodo: "GET",
    ruta: "/api/calendario",
    titulo: "Calendario .ics",
    descripcion:
      "Evento iCalendar de una cofradía, un día, una lista o la semana completa.",
    parametros: [
      { nombre: "cofradia", tipo: "string", descripcion: "Slug de una cofradía" },
      { nombre: "dia", tipo: "string", descripcion: "Día de la Semana Santa" },
      { nombre: "cofradias", tipo: "string", descripcion: "Slugs separados por comas" },
      { nombre: "semana", tipo: "1", descripcion: "Semana completa" },
    ],
    ejemplo: `curl -OJ "{{base}}/api/calendario?cofradia=la-entrega"`,
    cache: "Sin caché",
  },
  {
    metodo: "POST",
    ruta: "/api/notificaciones",
    titulo: "Avisos in-app",
    descripcion:
      "Calcula los avisos próximos de las cofradías favoritas para una hora concreta.",
    cuerpo: `{
  "favoritos": ["la-entrega", "las-angustias"],
  "when": "2027-03-27T21:10:00.000Z"
}`,
    ejemplo: `curl -X POST "{{base}}/api/notificaciones" \\
  -H "Content-Type: application/json" \\
  -d '{"favoritos":["la-entrega"]}'`,
    cache: "Sin caché",
  },
  {
    metodo: "GET",
    ruta: "/api/openapi",
    titulo: "OpenAPI 3.1",
    descripcion:
      "Documento OpenAPI de los endpoints públicos, listo para Postman, Insomnia o generadores de clientes.",
    ejemplo: `curl "{{base}}/api/openapi"`,
    cache: "1 h",
  },
  {
    metodo: "GET",
    ruta: "/api/reportes",
    titulo: "Avisos ciudadanos aprobados",
    descripcion:
      "Avisos de calle revisados por el equipo en las últimas 6 horas: cortes, incidencias, aglomeraciones y cofradías a la vista.",
    ejemplo: `curl "{{base}}/api/reportes"`,
    cache: "Sin caché",
  },
  {
    metodo: "POST",
    ruta: "/api/reportes",
    titulo: "Enviar un aviso ciudadano",
    descripcion:
      "Crea un aviso anónimo pendiente de moderación. Límite: 5 avisos cada 10 minutos por IP.",
    cuerpo: `{
  "tipo": "corte",
  "descripcion": "Calle cortada y no dejan pasar hacia la plaza",
  "puntoId": "p-arenal"
}`,
    ejemplo: `curl -X POST "{{base}}/api/reportes" \\
  -H "Content-Type: application/json" \\
  -d '{"tipo":"corte","descripcion":"Calle cortada y no dejan pasar hacia la plaza","puntoId":"p-arenal"}'`,
    cache: "Sin caché",
  },
];
