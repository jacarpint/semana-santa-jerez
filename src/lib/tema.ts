/**
 * Tema de la app: «Noche de cirios» y «Día de cal».
 *
 * La preferencia se guarda en el dispositivo y se aplica como atributo en
 * `<html>` antes del primer pintado (script del layout), de modo que no hay
 * parpadeo. El tema de día no es una inversión automática: cambia la paleta
 * cálida de papel y tinta para poder leer la app a pleno sol.
 */

export type Tema = "noche" | "dia";

export const TEMA_STORAGE_KEY = "carrera-oficial:tema:v1";
export const TEMA_DEFECTO: Tema = "noche";
export const EVENTO_TEMA = "carrera-oficial:tema";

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

export function leerTema(almacen: AlmacenTema | null | undefined): Tema {
  if (!almacen) return TEMA_DEFECTO;
  try {
    return normalizarTema(almacen.getItem(TEMA_STORAGE_KEY));
  } catch {
    return TEMA_DEFECTO;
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

/** Estado actual leído del DOM (el script del head ya lo aplicó). */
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
 * Script mínimo del `<head>`: aplica el tema guardado antes del primer pintado.
 * No contiene datos de usuario y tolera `localStorage` bloqueado.
 */
export function scriptTemaInicial(): string {
  return `(function(){try{var t=localStorage.getItem(${JSON.stringify(
    TEMA_STORAGE_KEY,
  )});if(t==="dia")document.documentElement.dataset.tema="dia";}catch(e){}})();`;
}
