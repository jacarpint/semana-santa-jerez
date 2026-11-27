import { z } from "zod";

export const reporteSchema = z
  .object({
    tipo: z.enum(["corte", "incidencia", "aglomeracion", "paso"]),
    descripcion: z
      .string()
      .trim()
      .min(10, "Cuéntanos un poco más (mínimo 10 caracteres)")
      .max(240, "Máximo 240 caracteres"),
    puntoId: z.string().trim().min(1).max(80).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lon: z.number().min(-180).max(180).optional(),
    cofradiaSlug: z.string().trim().max(80).optional(),
  })
  .refine((valor) => Boolean(valor.puntoId) || (valor.lat !== undefined && valor.lon !== undefined), {
    message: "Indica un punto del mapa o comparte tu ubicación",
    path: ["puntoId"],
  });

export type ReporteEntrada = z.infer<typeof reporteSchema>;

/** Avisos aprobados que se muestran en la web (últimas 6 horas). */
export const VENTANA_REPORTES_MS = 6 * 60 * 60 * 1000;
