import { describe, expect, it } from "vitest";
import { resumirReportes } from "../reportes-analitica";
import type { ReporteCiudadano } from "../types";

const base = {
  descripcion: "Una descripción suficientemente larga",
  lat: null,
  lon: null,
  cofradiaSlug: null,
  moderadoPor: null,
  moderadoEn: null,
} satisfies Partial<ReporteCiudadano>;

function reporte(
  id: string,
  tipo: ReporteCiudadano["tipo"],
  estado: ReporteCiudadano["estado"],
  creadoEn: string,
  puntoId: string | null,
): ReporteCiudadano {
  return { ...base, id, tipo, estado, creadoEn, puntoId };
}

const ahora = new Date("2026-11-22T12:00:00");

describe("analítica de avisos ciudadanos", () => {
  const reportes: ReporteCiudadano[] = [
    reporte("1", "corte", "aprobado", "2026-11-22T09:00:00", "p-arenal"),
    reporte("2", "corte", "rechazado", "2026-11-22T10:00:00", "p-arenal"),
    reporte("3", "incidencia", "aprobado", "2026-11-21T18:00:00", "p-larga"),
    reporte("4", "aglomeracion", "pendiente", "2026-11-20T23:00:00", "p-arenal"),
    reporte("5", "paso", "aprobado", "2026-11-20T12:00:00", null),
  ];

  it("cuenta por tipo, estado y resueltos", () => {
    const resumen = resumirReportes(reportes, ahora);
    expect(resumen.total).toBe(5);
    expect(resumen.porTipo.corte).toBe(2);
    expect(resumen.porTipo.incidencia).toBe(1);
    expect(resumen.porEstado.aprobado).toBe(3);
    expect(resumen.porEstado.rechazado).toBe(1);
    expect(resumen.porEstado.pendiente).toBe(1);
    expect(resumen.tasaAprobacion).toBe(0.75);
  });

  it("devuelve null si no hay avisos resueltos", () => {
    const resumen = resumirReportes(
      [reporte("1", "corte", "pendiente", "2026-11-22T09:00:00", "p-arenal")],
      ahora,
    );
    expect(resumen.tasaAprobacion).toBeNull();
  });

  it("ordena los puntos por frecuencia", () => {
    const resumen = resumirReportes(reportes, ahora);
    expect(resumen.porPunto[0]).toEqual({ puntoId: "p-arenal", total: 3 });
    expect(resumen.porPunto[1]).toEqual({ puntoId: "p-larga", total: 1 });
  });

  it("distribuye por hora y por los últimos siete días", () => {
    const resumen = resumirReportes(reportes, ahora);
    expect(resumen.porHora[9]).toBe(1);
    expect(resumen.porHora[18]).toBe(1);
    expect(resumen.porHora[23]).toBe(1);
    expect(resumen.porDia).toHaveLength(7);
    expect(resumen.porDia.at(-1)?.fecha).toBe("2026-11-22");
    expect(resumen.porDia.at(-1)?.total).toBe(2);
    expect(resumen.porDia.at(-2)?.total).toBe(1);
  });
});
