import type { CofradiaEnVivo, CofradiaResumen, EstadoCofradia } from "./types";
import { getEstadoResumen } from "./simulator";
import { getVentana } from "./horario";
import { toHHMM } from "./demo-clock";

export type TonoEstado = "pendiente" | "activa" | "carrera" | "finalizada";

export interface StatusCofradia {
  tono: TonoEstado;
  label: string;
  descripcion: string;
  /** Texto corto para chips: "En la calle", "En carrera", "Ya encerrada"... */
  corto: string;
}

const TONO_POR_ESTADO: Record<EstadoCofradia, TonoEstado> = {
  antes: "pendiente",
  "en-la-calle": "activa",
  "en-carrera": "carrera",
  volviendo: "activa",
  recogida: "finalizada",
};

const CORTO_POR_ESTADO: Record<EstadoCofradia, string> = {
  antes: "Aún no ha salido",
  "en-la-calle": "En la calle",
  "en-carrera": "En carrera oficial",
  volviendo: "De vuelta al templo",
  recogida: "Ya encerrada",
};

type CofradiaParaEstado = Pick<CofradiaResumen, "dia" | "horario" | "controles" | "templo">;

export function getCofradiaStatus(cofradia: CofradiaParaEstado, when: Date): StatusCofradia {
  const vivo = getEstadoResumen(cofradia, when);
  const tono = TONO_POR_ESTADO[vivo.estado];
  const corto = CORTO_POR_ESTADO[vivo.estado];

  let descripcion: string;
  switch (vivo.estado) {
    case "antes": {
      const horas = Math.floor(vivo.minutosParaSalida / 60);
      const mins = vivo.minutosParaSalida % 60;
      const falta = horas > 0 ? `${horas} h ${mins} min` : `${mins} min`;
      descripcion =
        vivo.minutosParaSalida > 0
          ? `Sale de ${cofradia.templo} a las ${cofradia.horario.salida} (faltan ${falta}).`
          : `Salida a las ${cofradia.horario.salida}.`;
      break;
    }
    case "en-la-calle":
      descripcion = `En la calle, camino de la carrera oficial. Próximo hito: ${vivo.hitoSiguiente ?? "—"}.`;
      break;
    case "en-carrera":
      descripcion = `En la carrera oficial, entre el Arenal y la Catedral. Próximo hito: ${vivo.hitoSiguiente ?? "—"}.`;
      break;
    case "volviendo":
      descripcion = `De vuelta a ${cofradia.templo}. Encierro a las ${cofradia.horario.encierro}.`;
      break;
    case "recogida":
      descripcion = `Encierro completado a las ${cofradia.horario.encierro}.`;
      break;
  }

  return { tono, label: corto, descripcion, corto };
}

/** Texto en primera persona del momento de la cofradía. */
export function getCuentaAtras(vivo: CofradiaEnVivo): string {
  if (vivo.estado === "antes") {
    if (vivo.minutosParaSalida <= 0) return "Sale ahora mismo";
    if (vivo.minutosParaSalida < 60) return `Sale en ${vivo.minutosParaSalida} min`;
    const h = Math.floor(vivo.minutosParaSalida / 60);
    const m = vivo.minutosParaSalida % 60;
    return `Sale en ${h} h ${String(m).padStart(2, "0")} min`;
  }
  if (vivo.estado === "recogida") return "Encerrada";
  if (vivo.estado === "volviendo") {
    return `Encierro en ${vivo.minutosParaEncierro} min`;
  }
  return `En la calle desde las ${toHHMM(getVentana(vivo.cofradia).salida)}`;
}

/** Orden de días para agrupar listados. */
export const TONO_STYLES: Record<TonoEstado, { chip: string; dot: string; text: string }> = {
  pendiente: {
    chip: "bg-white/[0.07] text-cream/75 ring-white/15",
    dot: "bg-cream/40",
    text: "text-cream/75",
  },
  activa: {
    chip: "bg-gold-400/15 text-gold-200 ring-gold-400/30",
    dot: "bg-gold-400",
    text: "text-gold-200",
  },
  carrera: {
    chip: "bg-wine/25 text-red-200 ring-red-400/30",
    dot: "bg-red-400",
    text: "text-red-200",
  },
  finalizada: {
    chip: "bg-white/[0.06] text-cream/70 ring-white/15",
    dot: "bg-cream/40",
    text: "text-cream/70",
  },
};
