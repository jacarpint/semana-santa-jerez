/**
 * Agregados anónimos de los avisos ciudadanos para el panel.
 *
 * No hay datos personales: solo recuentos por tipo, estado, punto y hora. Es
 * la base de la analítica que se puede compartir con el Consejo sin exponer a
 * nadie.
 */

import type { EstadoReporte, ReporteCiudadano, TipoReporte } from "@/lib/types";

export interface PuntoFrecuente {
  puntoId: string;
  total: number;
}

export interface DiaAnalitica {
  fecha: string;
  total: number;
}

export interface ResumenAnalitica {
  total: number;
  porTipo: Record<TipoReporte, number>;
  porEstado: Record<EstadoReporte, number>;
  tasaAprobacion: number | null;
  porHora: number[];
  porPunto: PuntoFrecuente[];
  porDia: DiaAnalitica[];
}

const TIPOS: TipoReporte[] = ["corte", "incidencia", "aglomeracion", "paso"];
const ESTADOS: EstadoReporte[] = ["pendiente", "aprobado", "rechazado"];

function fechaLocal(iso: string): Date {
  return new Date(iso);
}

/** Clave YYYY-MM-DD en hora local del servidor. */
function claveDia(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

export function resumirReportes(
  reportes: readonly ReporteCiudadano[],
  ahora: Date = new Date(),
  dias = 7,
): ResumenAnalitica {
  const porTipo = Object.fromEntries(TIPOS.map((tipo) => [tipo, 0])) as Record<
    TipoReporte,
    number
  >;
  const porEstado = Object.fromEntries(ESTADOS.map((estado) => [estado, 0])) as Record<
    EstadoReporte,
    number
  >;
  const porHora = Array.from({ length: 24 }, () => 0);
  const puntos = new Map<string, number>();

  for (const reporte of reportes) {
    porTipo[reporte.tipo] = (porTipo[reporte.tipo] ?? 0) + 1;
    porEstado[reporte.estado] = (porEstado[reporte.estado] ?? 0) + 1;
    const fecha = fechaLocal(reporte.creadoEn);
    if (!Number.isNaN(fecha.getTime())) porHora[fecha.getHours()] += 1;
    if (reporte.puntoId) {
      puntos.set(reporte.puntoId, (puntos.get(reporte.puntoId) ?? 0) + 1);
    }
  }

  const resueltos = porEstado.aprobado + porEstado.rechazado;
  const porDia: DiaAnalitica[] = [];
  for (let i = dias - 1; i >= 0; i--) {
    const fecha = new Date(ahora);
    fecha.setHours(12, 0, 0, 0);
    fecha.setDate(fecha.getDate() - i);
    porDia.push({ fecha: claveDia(fecha), total: 0 });
  }
  const indiceDias = new Map(porDia.map((dia) => [dia.fecha, dia]));
  for (const reporte of reportes) {
    const fecha = fechaLocal(reporte.creadoEn);
    if (Number.isNaN(fecha.getTime())) continue;
    const dia = indiceDias.get(claveDia(fecha));
    if (dia) dia.total += 1;
  }

  return {
    total: reportes.length,
    porTipo,
    porEstado,
    tasaAprobacion: resueltos > 0 ? porEstado.aprobado / resueltos : null,
    porHora,
    porPunto: [...puntos.entries()]
      .map(([puntoId, total]) => ({ puntoId, total }))
      .sort((a, b) => b.total - a.total || a.puntoId.localeCompare(b.puntoId))
      .slice(0, 6),
    porDia,
  };
}
