/**
 * Tema de la app: «Noche de cirios» y «Día de cal».
 *
 * La preferencia se guarda en el dispositivo y se aplica como atributo en
 * `<html>` antes del primer pintado (script del layout), de modo que no hay
 * parpadeo. El tema de día no es una inversión automática: cambia la paleta
 * cálida de papel y tinta para poder leer la app a pleno sol.
 *
 * Por defecto el tema es **automático**: de día se usa «Día de cal» y de noche
 * «Noche de cirios». En cuanto la persona elige uno, se respeta su elección.
 */

export type Tema = "noche" | "dia";

export const TEMA_STORAGE_KEY = "carrera-oficial:tema:v1";
export const TEMA_DEFECTO: Tema = "noche";
export const EVENTO_TEMA = "carrera-oficial:tema";

/** Franja en la que el tema automático usa el modo de día. */
export const TEMA_DIA_DESDE = 8;
export const TEMA_DIA_HASTA = 20;

interface AlmacenTema {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
}

interface DocumentoTema {
  documentElement: {
    dataset: Record<string, string | undefined>;
  };
  querySelector?(selector: string): { setAttribute(nombre: string, valor: string): void } | null;
}

export function normalizarTema(valor: unknown): Tema {
  return valor === "dia" ? "dia" : "noche";
}

/** Tema que corresponde a una hora del día. */
export function temaPorHora(hora: number): Tema {
  return hora >= TEMA_DIA_DESDE && hora < TEMA_DIA_HASTA ? "dia" : "noche";
}

/**
 * Tema efectivo: la elección guardada o, si nunca se eligió, el automático
 * según la hora local.
 */
export function leerTema(almacen: AlmacenTema | null | undefined, hora = new Date().getHours()): Tema {
  if (!almacen) return temaPorHora(hora);
  try {
    const guardado = almacen.getItem(TEMA_STORAGE_KEY);
    if (guardado === "dia" || guardado === "noche") return guardado;
    return temaPorHora(hora);
  } catch {
    return temaPorHora(hora);
  }
}

export function aplicarTema(documento: DocumentoTema, tema: Tema): void {
  const dataset = documento.documentElement.dataset;
  if (tema === "dia") dataset.tema = "dia";
  else delete dataset.tema;

  // La barra del navegador acompaña al tema cuando el navegador lo permite.
  const meta = documento.querySelector?.('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", tema === "dia" ? "#f5ecdd" : "#06040c");
}

export function guardarTema(tema: Tema, almacen?: AlmacenTema | null): void {
  if (typeof window === "undefined") return;
  const guardado = normalizarTema(tema);
  try {
    (almacen ?? window.localStorage).setItem(TEMA_STORAGE_KEY, guardado);
  } catch {
    // Modo privado o cuota: el tema se aplica solo en esta sesión.
  }
  aplicarTema(document, guardado);
  window.dispatchEvent(new Event(EVENTO_TEMA));
}

/** Estado actual efectivo leído del DOM (el script del head ya lo aplicó). */
export function temaActual(): Tema {
  if (typeof document === "undefined") return TEMA_DEFECTO;
  return normalizarTema(document.documentElement.dataset.tema);
}

export function suscribirTema(alCambiar: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(EVENTO_TEMA, alCambiar);
  window.addEventListener("storage", alCambiar);
  return () => {
    window.removeEventListener(EVENTO_TEMA, alCambiar);
    window.removeEventListener("storage", alCambiar);
  };
}

/**
 * Script mínimo del `<head>`: aplica el tema guardado antes del primer
 * pintado. Sin elección previa usa el automático por hora, para que a mediodía
 * el papel claro sustituya al fondo nocturno. Tolera `localStorage` bloqueado.
 */
export function scriptTemaInicial(): string {
  return `(function(){try{var t=localStorage.getItem(${JSON.stringify(
    TEMA_STORAGE_KEY,
  )});var h=new Date().getHours();var dia=t==="dia"||((t!=="noche")&&h>=${TEMA_DIA_DESDE}&&h<${TEMA_DIA_HASTA});if(dia)document.documentElement.dataset.tema="dia";}catch(e){}})();`;
}
