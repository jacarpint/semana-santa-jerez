/**
 * Contratos zod de las respuestas públicas de la API.
 *
 * Cada handler valida con estos esquemas lo que acaba de construir y los tests
 * usan los mismos: así el OpenAPI, el servidor y las pruebas no pueden contar
 * historias distintas. Los esquemas modelan lo que devuelven HOY las rutas, no
 * el modelo interno "ideal": por ejemplo, el listado de cofradías es una
 * proyección ligera (sin `recorrido`, `historia` ni `tiempoPasoMin`) y las
 * posiciones son objetos planos, no `CofradiaEnVivo`.
 *
 * Los modelos que pueden crecer sin romper a los clientes (fichas completas,
 * recorridos, cortes) se declaran con `passthrough()`: un campo nuevo del
 * dataset no debe tumbar la respuesta. Los sobres de respuesta, en cambio, se
 * dejan cerrados para detectar desviaciones del contrato.
 *
 * Este módulo no importa nada de Next para poder usarse en tests y en scripts.
 */

import { z } from "zod";
import {
  normalizarHorarioLegado,
  normalizarTipoLegado,
} from "../horario-legado";
import type {
  Cofradia,
  CofradiaAgenda,
  CofradiaResumen,
  CorteActivo,
  Punto,
  PuntoRecomendado,
} from "@/lib/types";

/* -------------------------------------------------------------------------- */
/* Piezas compartidas                                                         */
/* -------------------------------------------------------------------------- */

/** Hora local de Jerez en formato HH:MM (24 h, sin zona horaria). */
const HoraSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora HH:MM válida esperada");

/** Instante ISO 8601 en UTC, tal y como lo produce `Date.toISOString()`. */
const IsoDateTimeSchema = z.iso.datetime();

/**
 * Días de la Semana Santa. Se repiten aquí a propósito en vez de importarlos
 * del esquema del dataset: el contrato de la API no debe cambiar porque el
 * generador de datos añada un día nuevo sin desplegar la API.
 */
export const DAY_IDS = [
  "sabado-pasion",
  "domingo-ramos",
  "lunes-santo",
  "martes-santo",
  "miercoles-santo",
  "jueves-santo",
  "madrugada",
  "viernes-santo",
  "sabado-santo",
  "domingo-resurreccion",
] as const;

export const DayIdSchema = z.enum(DAY_IDS);

export const EstadoCofradiaSchema = z.enum([
  "antes",
  "en-la-calle",
  "en-carrera",
  "volviendo",
  "recogida",
]);

export const TipoPasoSchema = z.enum(["cristo", "virgen", "misterio", "palio"]);
export const TipoControlHorarioSchema = z.preprocess(
  normalizarTipoLegado,
  z.enum(["salida", "carrera", "estacion", "recogida"]),
);
export const TipoPuntoSchema = z.enum([
  "plaza",
  "templo",
  "mirador",
  "servicio",
  "barrio",
  "gastronomia",
]);
export const AforoSchema = z.enum(["alto", "medio", "bajo"]);
export const TipoNotificacionSchema = z.preprocess(
  normalizarTipoLegado,
  z.enum(["salida", "carrera", "estacion", "recogida", "lluvia", "corte", "retraso"]),
);
export const PrioridadNotificacionSchema = z.enum(["alta", "media", "baja"]);

/** Coordenada geográfica. Se usa en posiciones, cortes e hitos. */
export const LatLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

const ColorHexSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color hexadecimal #RRGGBB esperado");

export const ColoresCofradiaSchema = z
  .object({
    tunica: ColorHexSchema,
    capirote: ColorHexSchema,
    acento: ColorHexSchema,
  })
  .passthrough();

export const HorarioSchema = z.preprocess(
  normalizarHorarioLegado,
  z
    .object({
      salida: HoraSchema,
      salidaUltimoPaso: HoraSchema,
      carreraInicio: HoraSchema,
      /** Solo la publican algunas hermandades. */
      carreraAsuncion: HoraSchema.optional(),
      estacion: HoraSchema,
      carreraFin: HoraSchema,
      recogidaCruz: HoraSchema,
      recogida: HoraSchema,
      /** true si la carrera oficial se estimó y no venía en el programa. */
      estimado: z.boolean().optional(),
    })
    .passthrough(),
);

/* -------------------------------------------------------------------------- */
/* Cofradías                                                                  */
/* -------------------------------------------------------------------------- */

export const PasoSchema = z
  .object({
    id: z.string().min(1),
    nombre: z.string().min(1),
    tipo: TipoPasoSchema,
    autor: z.string(),
    "año": z.number().int().nonnegative(),
    descripcion: z.string(),
  })
  .passthrough();

export const HitoRecorridoSchema = z
  .object({
    nombre: z.string(),
    minuto: z.number().int(),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
  })
  .passthrough();

export const RecorridoSchema = z
  .object({
    /** Tope alto: ninguno de los recorridos reales pasa de unos cientos. */
    hitos: z.array(HitoRecorridoSchema).max(2_000),
    nombresCalles: z.array(z.string()).max(500),
    callesOficiales: z.array(z.string()).max(500),
    duracionTotalMin: z.number().int().positive(),
  })
  .passthrough();

export const ControlHorarioSchema = z
  .object({
    id: z.string().min(1),
    nombre: z.string().min(1),
    tipo: TipoControlHorarioSchema,
    horaCabeza: HoraSchema,
    horaCola: HoraSchema.nullable(),
    minutoCabeza: z.number().int(),
    minutoCola: z.number().int().nullable(),
    lat: z.number().min(-90).max(90).optional(),
    lon: z.number().min(-180).max(180).optional(),
  })
  .passthrough();

/**
 * Ficha completa (`GET /api/cofradias?id=…` y `/api/mapa`).
 *
 * El `satisfies` hace que TypeScript compare el esquema con `Cofradia`: si el
 * modelo gana, pierde o cambia el tipo de un campo, el typecheck falla aquí en
 * vez de en tiempo de ejecución.
 */
export const CofradiaSchema = z
  .object({
    id: z.string().min(1),
    slug: z.string().min(1),
    nombre: z.string().min(1),
    nombreCorto: z.string().min(1),
    dia: DayIdSchema,
    templo: z.string().min(1),
    temploId: z.string().min(1),
    colores: ColoresCofradiaSchema,
    hermanos: z.number().int().nonnegative(),
    nazarenos: z.number().int().nonnegative(),
    tiempoPasoMin: z.number().int().positive().optional(),
    pasos: z.array(PasoSchema).max(6),
    horario: HorarioSchema,
    recorrido: RecorridoSchema,
    controles: z.array(ControlHorarioSchema).max(20),
    historia: z.string().min(1),
    curiosidades: z.array(z.string()).max(40),
    puntosRecomendados: z.array(z.string()).max(40),
    emblema: z.string(),
  })
  .passthrough() satisfies z.ZodType<Cofradia>;

export const ControlResumenSchema = z.object({
  id: z.string().min(1).optional(),
  nombre: z.string().min(1),
  tipo: z.enum(["salida", "carrera", "estacion", "recogida"]).optional(),
  horaCabeza: z.string().regex(/^\d{1,2}:\d{2}$/).optional(),
  horaCola: z.string().regex(/^\d{1,2}:\d{2}$/).nullable().optional(),
  minutoCabeza: z.number().int(),
  minutoCola: z.number().int().nullable().optional(),
});

/**
 * Cofradía sin geometría del recorrido (`CofradiaResumen`). La usan los
 * componentes de servidor; no viaja por la API pública, pero se contrata para
 * que `resumirCofradia` no derive del modelo sin que nadie se entere.
 */
export const CofradiaResumenSchema = z
  .object({
    id: z.string().min(1),
    slug: z.string().min(1),
    nombre: z.string().min(1),
    nombreCorto: z.string().min(1),
    dia: DayIdSchema,
    templo: z.string().min(1),
    temploId: z.string().min(1),
    temploUbicacion: LatLngSchema.nullable(),
    colores: ColoresCofradiaSchema,
    hermanos: z.number().int().nonnegative(),
    nazarenos: z.number().int().nonnegative(),
    tiempoPasoMin: z.number().int().positive().optional(),
    numeroPasos: z.number().int().nonnegative(),
    pasosNombres: z.array(z.string()).max(10),
    horario: HorarioSchema,
    controles: z.array(ControlResumenSchema).max(20),
    duracionRecorridoMin: z.number().int().positive(),
    emblema: z.string(),
  })
  .passthrough() satisfies z.ZodType<CofradiaResumen>;

/** Paso tal y como lo recorta el listado: sin autor, año ni descripción. */
export const PasoListadoSchema = z
  .object({
    id: z.string().min(1),
    nombre: z.string().min(1),
    tipo: TipoPasoSchema,
  })
  .passthrough();

/**
 * Elemento del listado (`GET /api/cofradias` sin `id`). Es la proyección que
 * construye la ruta: ni recorrido ni historia ni tiempo de paso.
 */
export const CofradiaListadoSchema = z
  .object({
    id: z.string().min(1),
    slug: z.string().min(1),
    nombre: z.string().min(1),
    nombreCorto: z.string().min(1),
    dia: DayIdSchema,
    templo: z.string().min(1),
    colores: ColoresCofradiaSchema,
    emblema: z.string(),
    hermanos: z.number().int().nonnegative(),
    nazarenos: z.number().int().nonnegative(),
    pasos: z.array(PasoListadoSchema).max(6),
    horario: HorarioSchema,
    /** Duración del cortejo según el recorrido publicado. */
    duracionMin: z.number().int().nonnegative(),
  })
  .passthrough();

/** `GET /api/cofradias` → `{ source, version, aviso, total, cofradias }`. */
export const CofradiasListadoSchema = z.object({
  source: z.enum(["demo", "published"]),
  version: z.number().int().nullable(),
  aviso: z.string(),
  total: z.number().int().nonnegative(),
  cofradias: z.array(CofradiaListadoSchema).max(100),
});

/** Una hora de paso por un control oficial, para la ficha de detalle. */
export const HoraDePasoSchema = z.object({
  nombre: z.string().min(1),
  hora: HoraSchema,
  minuto: z.number().int(),
});

/** La ficha de detalle añade `horasDePaso` al modelo completo. */
export const CofradiaConHorasDePasoSchema = CofradiaSchema.extend({
  horasDePaso: z.array(HoraDePasoSchema).max(20),
});

/** `GET /api/cofradias?id=…` → `{ source, version, cofradia }`. */
export const CofradiaDetalleSchema = z.object({
  source: z.enum(["demo", "published"]),
  version: z.number().int().nullable(),
  cofradia: CofradiaConHorasDePasoSchema,
});

/* -------------------------------------------------------------------------- */
/* Posiciones en vivo                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Ventana temporal absoluta de un cortejo. La API la sirve en ISO porque el
 * cliente la compara con su reloj, no con horas locales.
 */
export const VentanaCofradiaSchema = z.object({
  salida: IsoDateTimeSchema,
  salidaUltimoPaso: IsoDateTimeSchema,
  estacion: IsoDateTimeSchema,
  recogidaCruz: IsoDateTimeSchema,
  recogida: IsoDateTimeSchema,
});

/**
 * Objeto plano que devuelve `GET /api/positions` por cofradía. No es
 * `CofradiaEnVivo`: aquí no viaja la ficha completa, solo lo que pinta el
 * radar de calle.
 */
export const PosicionCofradiaSchema = z
  .object({
    id: z.string().min(1),
    slug: z.string().min(1),
    /** `nombreCorto` de la cofradía (la ruta lo sirve con esta clave). */
    nombre: z.string().min(1),
    dia: DayIdSchema,
    estado: EstadoCofradiaSchema,
    posicion: LatLngSchema.nullable(),
    cola: LatLngSchema.nullable(),
    progreso: z.number().min(0).max(1),
    hitoSiguiente: z.string().nullable(),
    minutosParaSalida: z.number().int().nonnegative(),
    minutosParaRecogida: z.number().int().nonnegative(),
    horario: HorarioSchema,
    ventana: VentanaCofradiaSchema,
  })
  .passthrough();

export const PosicionesSchema = z.object({
  source: z.string().min(1),
  mode: z.string().min(1),
  version: z.number().int().nullable(),
  generatedAt: IsoDateTimeSchema,
  at: IsoDateTimeSchema,
  dia: DayIdSchema,
  hora: HoraSchema,
  resumen: z.object({
    total: z.number().int().nonnegative(),
    enLaCalle: z.number().int().nonnegative(),
    enCarrera: z.number().int().nonnegative(),
  }),
  cofradias: z.array(PosicionCofradiaSchema).max(60),
});

/* -------------------------------------------------------------------------- */
/* Cortes de calle                                                            */
/* -------------------------------------------------------------------------- */

/** Corte activo con su tramo resuelto (`getCortesActivos` + `cortesConTrazado`). */
export const CorteSchema = z
  .object({
    id: z.string().min(1),
    calle: z.string(),
    edgeIds: z.array(z.string()).max(200),
    geometria: z.array(LatLngSchema).max(5_000).optional(),
    inicio: HoraSchema,
    fin: HoraSchema,
    motivo: z.string(),
    cofradiaIds: z.array(z.string()).max(60),
    fijo: z.boolean().optional(),
    /** Hora estimada de reapertura; null en los cortes fijos de la carrera. */
    hasta: HoraSchema.nullable(),
    cofradiaNombre: z.string().optional(),
    /** Tramos por arista para clientes que no descargan el callejero. */
    tramos: z.array(z.array(LatLngSchema).max(100)).max(200).optional(),
  })
  .passthrough() satisfies z.ZodType<CorteActivo>;

/** `GET /api/closures` → `{ source, at, dia, hora, total, cortes }`. */
export const CortesSchema = z.object({
  source: z.string().min(1),
  at: IsoDateTimeSchema,
  dia: DayIdSchema,
  hora: HoraSchema,
  total: z.number().int().nonnegative(),
  /**
   * Minutos de margen aplicados. La ruta lo envía desde que se calcula con los
   * ajustes del panel; se deja opcional para no romper respuestas antiguas.
   */
  margenCorteMin: z.number().int().nonnegative().max(60).optional(),
  cortes: z.array(CorteSchema).max(120),
});

/* -------------------------------------------------------------------------- */
/* Mapa                                                                       */
/* -------------------------------------------------------------------------- */

export const PuntoSchema = z
  .object({
    id: z.string().min(1),
    nombre: z.string().min(1),
    tipo: TipoPuntoSchema,
    descripcion: z.string(),
    icono: z.string().optional(),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
  })
  .passthrough() satisfies z.ZodType<Punto>;

export const PuntoRecomendadoSchema = z
  .object({
    id: z.string().min(1),
    pointId: z.string().min(1),
    cofradias: z.array(z.string()).max(60),
    porque: z.string(),
    consejo: z.string(),
    aforo: AforoSchema,
  })
  .passthrough() satisfies z.ZodType<PuntoRecomendado>;

export const PuntoMapaSchema = z
  .object({
    punto: PuntoSchema,
    recomendado: PuntoRecomendadoSchema,
  })
  .passthrough() satisfies z.ZodType<{ punto: Punto; recomendado: PuntoRecomendado }>;

/** Agenda semanal ligera que acompaña al mapa (`resumirAgenda`). */
export const CofradiaAgendaSchema = z
  .object({
    id: z.string().min(1),
    slug: z.string().min(1),
    nombreCorto: z.string().min(1),
    dia: DayIdSchema,
    templo: z.string().min(1),
    colores: z
      .object({
        tunica: z.string().min(1),
        capirote: z.string().min(1),
        acento: z.string().min(1),
      })
      .passthrough(),
    emblema: z.string(),
    horario: HorarioSchema,
    tiempoPasoMin: z.number().int().positive().optional(),
    nazarenos: z.number().int().nonnegative().optional(),
    controles: z.array(ControlResumenSchema).max(20),
    duracionRecorridoMin: z.number().int().positive(),
  })
  .passthrough() satisfies z.ZodType<CofradiaAgenda>;

/** `GET /api/mapa`: solo las cofradías del día, sus puntos y la agenda semanal. */
export const MapaSchema = z.object({
  day: DayIdSchema,
  fecha: z.iso.date(),
  source: z.enum(["demo", "published"]),
  version: z.number().int().nullable(),
  /** Opcional por compatibilidad con respuestas guardadas antes de este campo. */
  margenCorteMin: z.number().int().nonnegative().optional(),
  /**
   * En la madrugada se incluyen también las cofradías del Jueves que siguen en
   * la calle, así que no se puede exigir que todas compartan `day`.
   */
  cofradias: z.array(CofradiaSchema).max(100),
  puntos: z.array(PuntoMapaSchema).max(200),
  agenda: z.array(CofradiaAgendaSchema).max(60),
});

/* -------------------------------------------------------------------------- */
/* Avisos in-app                                                              */
/* -------------------------------------------------------------------------- */

export const NotificacionSchema = z
  .object({
    id: z.string().min(1),
    tipo: TipoNotificacionSchema,
    titulo: z.string().min(1),
    cuerpo: z.string(),
    prioridad: PrioridadNotificacionSchema,
    fecha: IsoDateTimeSchema,
    cofradiaSlug: z.string().min(1).optional(),
    href: z.string().min(1).optional(),
  })
  .passthrough();

/**
 * El motor de avisos recorta a 12 elementos (`getNotificaciones`), así que el
 * array se acota al mismo número: si el motor cambia el tope, el test falla y
 * obliga a revisar el contrato a propósito.
 */
export const NotificacionesSchema = z.array(NotificacionSchema).max(12);

/* -------------------------------------------------------------------------- */
/* Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** Mensaje legible con ruta y motivo de cada problema de validación. */
export function describirIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const ruta = issue.path.length > 0 ? issue.path.join(".") : "(raíz)";
      return `${ruta}: ${issue.message}`;
    })
    .join("; ");
}

/**
 * Valida y devuelve los datos tipados. Lanza un `Error` con la ruta y el
 * mensaje del primer fallo para que tests y scripts vean el problema tal cual.
 */
export function validar<T>(schema: z.ZodType<T>, datos: unknown): T {
  const resultado = schema.safeParse(datos);
  if (!resultado.success) {
    throw new Error(`Respuesta inválida: ${describirIssues(resultado.error)}`);
  }
  return resultado.data;
}

/** Resultado de una validación que no debe lanzar (uso en handlers). */
export type ResultadoValidacion<T> =
  | { ok: true; datos: T }
  | { ok: false; detalle: string };

/**
 * Variante sin `throw` para los handlers: si el contrato se rompe se registra
 * el detalle y se responde 500, en lugar de tumbar la petición con una
 * excepción sin contexto.
 */
export function validarRespuesta<T>(
  schema: z.ZodType<T>,
  datos: unknown,
): ResultadoValidacion<T> {
  const resultado = schema.safeParse(datos);
  if (!resultado.success) {
    return { ok: false, detalle: describirIssues(resultado.error) };
  }
  return { ok: true, datos: resultado.data };
}
