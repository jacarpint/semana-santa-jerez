import type { EstadoReporte, TipoReporte } from "./types";

/** Etiquetas compartidas por la web y el panel. Sin dependencias de servidor. */
export const TIPOS_REPORTE: Record<TipoReporte, { nombre: string; descripcion: string }> = {
  corte: {
    nombre: "Corte o paso cerrado",
    descripcion: "Una calle cortada que no está en el mapa o un paso bloqueado.",
  },
  incidencia: {
    nombre: "Incidencia",
    descripcion: "Un obstáculo, una emergencia o algo que conviene evitar.",
  },
  aglomeracion: {
    nombre: "Aglomeración",
    descripcion: "Una zona especialmente llena o difícil de cruzar.",
  },
  paso: {
    nombre: "Cofradía a la vista",
    descripcion: "Un cortejo que está pasando por un punto y puede ayudar a otros.",
  },
};

export const ESTADOS_REPORTE: Record<EstadoReporte, string> = {
  pendiente: "Pendiente",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
};
