/**
 * Esquema zod del dataset de cofradías.
 *
 * Se usa en el panel antes de guardar y en los tests para comprobar que las
 * 46 fichas generadas mantienen la forma del contrato. La validación de reglas
 * de negocio (horas coherentes, controles, velocidad del cortejo) sigue en
 * `scripts/datos/validate.mjs`.
 */

import { z } from "zod";
import {
  normalizarControlesLegado,
  normalizarHorarioLegado,
  normalizarTipoLegado,
} from "../horario-legado";

const HHMM = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora HH:MM válida esperada");
const LAT = z.number().min(-90).max(90);
const LON = z.number().min(-180).max(180);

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

export const TIPOS_PASO = ["cristo", "virgen", "misterio", "palio"] as const;
export const TIPOS_CONTROL = ["salida", "carrera", "estacion", "recogida"] as const;

const COLOR_HEX = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color hexadecimal #RRGGBB esperado");

export const colorSchema = z.object({
  tunica: COLOR_HEX,
  capirote: COLOR_HEX,
  acento: COLOR_HEX,
});

export const horarioSchema = z.preprocess(
  normalizarHorarioLegado,
  z.object({
    salida: HHMM,
    salidaUltimoPaso: HHMM,
    carreraInicio: HHMM,
    carreraAsuncion: HHMM.optional(),
    estacion: HHMM,
    carreraFin: HHMM,
    recogidaCruz: HHMM,
    recogida: HHMM,
    estimado: z.boolean().optional(),
  }),
);

export const controlSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  tipo: z.preprocess(normalizarTipoLegado, z.enum(TIPOS_CONTROL)),
  horaCabeza: HHMM,
  horaCola: HHMM.nullable(),
  minutoCabeza: z.number().int().nonnegative(),
  minutoCola: z.number().int().nonnegative().nullable(),
  lat: LAT.optional(),
  lon: LON.optional(),
});

export const hitoSchema = z.object({
  nombre: z.string(),
  lat: LAT,
  lon: LON,
  minuto: z.number().int().nonnegative(),
});

export const recorridoSchema = z
  .object({
    hitos: z.array(hitoSchema).min(2),
    nombresCalles: z.array(z.string()).min(1),
    callesOficiales: z.array(z.string()).min(1),
    duracionTotalMin: z.number().int().positive(),
  })
  .refine(
    (recorrido) => {
      const { hitos, duracionTotalMin } = recorrido;
      if (hitos[0]?.minuto !== 0) return false;
      for (let i = 1; i < hitos.length; i++) {
        if (hitos[i].minuto < hitos[i - 1].minuto) return false;
      }
      return hitos[hitos.length - 1]?.minuto === duracionTotalMin;
    },
    {
      message:
        "El recorrido debe empezar en el minuto 0, tener hitos crecientes y terminar en duracionTotalMin",
    },
  );

export const pasoSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  tipo: z.enum(TIPOS_PASO),
  autor: z.string(),
  año: z.number().int().nonnegative(),
  descripcion: z.string(),
});

export const cofradiaSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Slug en minúsculas y guiones"),
  nombre: z.string().min(1),
  nombreCorto: z.string().min(1),
  dia: z.enum(DAY_IDS),
  templo: z.string().min(1),
  temploId: z.string().min(1),
  colores: colorSchema,
  hermanos: z.number().int().positive(),
  nazarenos: z.number().int().nonnegative(),
  tiempoPasoMin: z.number().int().positive().optional(),
  pasos: z.array(pasoSchema).min(1),
  horario: horarioSchema,
  recorrido: recorridoSchema,
  controles: z.preprocess(normalizarControlesLegado, z.array(controlSchema).min(2)),
  historia: z.string().min(1),
  curiosidades: z.array(z.string()),
  puntosRecomendados: z.array(z.string()),
  emblema: z.string().min(1),
});

/** Mensaje legible de los primeros errores de zod. */
export function formatearErroresZod(error: z.ZodError): string {
  return error.issues
    .slice(0, 4)
    .map((issue) => `${issue.path.join(".") || "ficha"}: ${issue.message}`)
    .join("; ");
}
