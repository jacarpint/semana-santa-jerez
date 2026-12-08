/**
 * Estado de la vista del mapa, separado de la página y del adaptador de
 * MapLibre. Es un reducer puro: se puede testear sin navegador y la página
 * solo se encarga de componer componentes.
 */

import type { Punto, PuntoRecomendado } from "@/lib/types";
import { capasIniciales, type CapasVisibles } from "./capas";

export interface PuntoDestacado {
  punto: Punto;
  recomendado?: PuntoRecomendado;
}

/** Contenido de la hoja inferior: cortejos, horarios por punto o mapa/leyenda. */
export type PestañaHoja = "cortejos" | "puntos" | "mapa";

/** Altura de la hoja inferior en móvil. */
export type HojaSnap = "peek" | "media" | "completa";

export interface EstadoVistaMapa {
  seleccionadaId: string | null;
  seguir: boolean;
  /** `peek` deja el mapa protagonista; `media` y `completa` muestran la ficha. */
  hojaSnap: HojaSnap;
  pestañaHoja: PestañaHoja;
  herramientasAbiertas: boolean;
  capas: CapasVisibles;
  estiloIndex: number;
  vista3d: boolean;
  /** Inclinación de cámara en grados: 0 cenital, 56 inclinada. */
  pitch: number;
  rutaCompleta: boolean;
  ocultas: string[];
  puntoDestacado: PuntoDestacado | null;
}

export type AccionVistaMapa =
  | { tipo: "seleccionar"; id: string | null }
  | { tipo: "dejarDeSeguir" }
  | { tipo: "alternarSeguir" }
  | { tipo: "setHojaSnap"; snap: HojaSnap }
  | { tipo: "setPestañaHoja"; pestaña: PestañaHoja }
  | { tipo: "alternarHerramientas" }
  | { tipo: "cerrarHerramientas" }
  | { tipo: "alternarCapa"; clave: keyof CapasVisibles }
  | { tipo: "setCapas"; capas: CapasVisibles }
  | { tipo: "setEstilo"; indice: number }
  | { tipo: "setVista3d"; activa: boolean }
  | { tipo: "setPitch"; pitch: number }
  | { tipo: "alternarPitch" }
  | { tipo: "setRutaCompleta"; activa: boolean }
  | { tipo: "alternarOculta"; id: string }
  | { tipo: "validarSeleccion"; idsDelDia: readonly string[] }
  | { tipo: "setPuntoDestacado"; punto: PuntoDestacado | null };

export function estadoInicialMapa(ancho?: number): EstadoVistaMapa {
  return {
    seleccionadaId: null,
    seguir: false,
    hojaSnap: "peek",
    pestañaHoja: "cortejos",
    herramientasAbiertas: false,
    capas: capasIniciales(ancho),
    estiloIndex: 0,
    vista3d: false,
    pitch: 0,
    rutaCompleta: false,
    ocultas: [],
    puntoDestacado: null,
  };
}

export function reducerVistaMapa(
  estado: EstadoVistaMapa,
  accion: AccionVistaMapa,
): EstadoVistaMapa {
  switch (accion.tipo) {
    case "seleccionar":
      return {
        ...estado,
        seleccionadaId: accion.id,
        // Seleccionar no mueve la cámara ni empieza a seguir: el mapa se queda
        // donde está y la persona decide con el botón «Seguir». Antes, tocar un
        // paso o una ruta lanzaba la cámara a la cruz de guía.
        seguir:
          accion.id !== null && accion.id === estado.seleccionadaId ? estado.seguir : false,
        hojaSnap: accion.id !== null ? "media" : "peek",
        // Al elegir una cofradía, su ficha rápida vive en la pestaña de cortejos.
        pestañaHoja: accion.id !== null ? "cortejos" : estado.pestañaHoja,
        herramientasAbiertas: false,
      };
    case "dejarDeSeguir":
      return { ...estado, seguir: false };
    case "alternarSeguir":
      return { ...estado, seguir: !estado.seguir };
    case "setHojaSnap":
      return { ...estado, hojaSnap: accion.snap };
    case "setPestañaHoja":
      return {
        ...estado,
        pestañaHoja: accion.pestaña,
        // Elegir pestaña es una acción deliberada: si la hoja estaba
        // colapsada, se abre. Nunca se apilan dos paneles.
        hojaSnap: estado.hojaSnap === "peek" ? "media" : estado.hojaSnap,
      };
    case "alternarHerramientas":
      return { ...estado, herramientasAbiertas: !estado.herramientasAbiertas };
    case "cerrarHerramientas":
      return { ...estado, herramientasAbiertas: false };
    case "alternarCapa":
      return {
        ...estado,
        capas: { ...estado.capas, [accion.clave]: !estado.capas[accion.clave] },
      };
    case "setCapas":
      return {
        ...estado,
        capas: accion.capas,
      };
    case "setEstilo":
      return { ...estado, estiloIndex: accion.indice };
    case "setVista3d":
      return {
        ...estado,
        vista3d: accion.activa,
        pitch: accion.activa ? 56 : 0,
      };
    case "setPitch":
      return estado.pitch === accion.pitch ? estado : { ...estado, pitch: accion.pitch };
    case "alternarPitch":
      return { ...estado, pitch: estado.pitch > 0 ? 0 : 56 };
    case "setRutaCompleta":
      return { ...estado, rutaCompleta: accion.activa };
    case "alternarOculta": {
      const ocultas = estado.ocultas.includes(accion.id)
        ? estado.ocultas.filter((id) => id !== accion.id)
        : [...estado.ocultas, accion.id];
      const seleccionadaId =
        estado.seleccionadaId === accion.id ? null : estado.seleccionadaId;
      return {
        ...estado,
        ocultas,
        seleccionadaId,
        seguir: seleccionadaId === null ? false : estado.seguir,
      };
    }
    case "validarSeleccion":
      return estado.seleccionadaId && !accion.idsDelDia.includes(estado.seleccionadaId)
        ? { ...estado, seleccionadaId: null, seguir: false }
        : estado;
    case "setPuntoDestacado":
      return { ...estado, puntoDestacado: accion.punto };
  }
}

const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Parámetros compartidos, validados en un sitio y sin efectos secundarios. */
export function parsearParametrosMapa(params: URLSearchParams) {
  const dia = params.get("dia") ?? undefined;
  const horaParam = params.get("hora");
  const cofradia = params.get("cofradia") ?? undefined;
  const point = params.get("point") ?? undefined;
  return {
    dia,
    hora: horaParam && HORA_VALIDA.test(horaParam) ? horaParam : undefined,
    cofradia,
    point,
    vista3d: params.get("vista") === "3d",
  };
}
