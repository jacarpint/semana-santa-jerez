/**
 * Preferencias visuales de lectura: alto contraste y texto grande.
 *
 * Se guardan en `localStorage` y se aplican como atributos en `<html>` antes
 * del primer pintado (script inline del layout), de modo que no hay parpadeo.
 * Estas funciones no dependen del DOM global para poder probarlas.
 */

export type ClaveLectura = "contraste" | "textoGrande";

export interface PreferenciasLectura {
  contraste: boolean;
  textoGrande: boolean;
}

export const LECTURA_STORAGE_KEY = "carrera-oficial:lectura:v1";

export const LECTURA_DEFECTO: PreferenciasLectura = {
  contraste: false,
  textoGrande: false,
};

interface AlmacenLectura {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
}

interface DocumentoLectura {
  documentElement: {
    dataset: Record<string, string | undefined>;
  };
}

export function leerPreferenciasLectura(
  almacen: AlmacenLectura | null | undefined,
): PreferenciasLectura {
  if (!almacen) return { ...LECTURA_DEFECTO };
  try {
    const crudo = almacen.getItem(LECTURA_STORAGE_KEY);
    if (!crudo) return { ...LECTURA_DEFECTO };
    const datos = JSON.parse(crudo) as Partial<PreferenciasLectura>;
    return {
      contraste: datos.contraste === true,
      textoGrande: datos.textoGrande === true,
    };
  } catch {
    return { ...LECTURA_DEFECTO };
  }
}

export function guardarPreferenciasLectura(
  almacen: AlmacenLectura | null | undefined,
  preferencias: PreferenciasLectura,
): void {
  if (!almacen) return;
  try {
    almacen.setItem(LECTURA_STORAGE_KEY, JSON.stringify(preferencias));
  } catch {
    // Modo privado o cuota: la preferencia se aplica solo en esta sesión.
  }
}

export function aplicarPreferenciasLectura(
  documento: DocumentoLectura,
  preferencias: PreferenciasLectura,
): void {
  const dataset = documento.documentElement.dataset;
  if (preferencias.contraste) dataset.contraste = "1";
  else delete dataset.contraste;
  if (preferencias.textoGrande) dataset.texto = "grande";
  else delete dataset.texto;
}

/**
 * Script mínimo para el `<head>`: aplica las preferencias antes de pintar.
 * No contiene datos de usuario y tolera `localStorage` bloqueado.
 */
export function scriptPreferenciasLectura(): string {
  return `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
    LECTURA_STORAGE_KEY,
  )})||"{}");var d=document.documentElement;if(p&&p.contraste===true)d.dataset.contraste="1";if(p&&p.textoGrande===true)d.dataset.texto="grande";}catch(e){}})();`;
}
