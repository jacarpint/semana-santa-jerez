/**
 * Datos legales del sitio.
 *
 * Se leen de entorno para no incrustar datos personales en el repositorio y
 * para que el mismo build sirva en staging y producción. Mientras falte
 * cualquiera, las páginas muestran un aviso explícito en vez de un marcador
 * que parezca contenido real.
 */

export const PENDIENTE = "Pendiente de completar";

const PLACEHOLDER = /\[[^\]]*\]|ejemplo\.es|example\.(com|org)|carrera-oficial\.local/i;

function valor(nombre: string, defecto = PENDIENTE): string {
  const bruto = process.env[nombre]?.trim();
  if (!bruto) return defecto;
  if (PLACEHOLDER.test(bruto)) return PENDIENTE;
  return bruto;
}

export interface DatosLegales {
  responsable: string;
  nif: string;
  domicilio: string;
  email: string;
  conservacion: string;
  hosting: string;
}

export function datosLegales(): DatosLegales {
  return {
    responsable: valor("LEGAL_RESPONSABLE"),
    nif: valor("LEGAL_NIF"),
    domicilio: valor("LEGAL_DOMICILIO"),
    email: valor("CONTACT_EMAIL"),
    conservacion: valor("LEGAL_CONSERVACION"),
    hosting: valor("LEGAL_HOSTING", "Servidor propio en la Unión Europea (Docker)"),
  };
}

export function esPendiente(texto: string): boolean {
  return texto === PENDIENTE;
}

export function datosLegalesCompletos(datos: DatosLegales = datosLegales()): boolean {
  return (
    !esPendiente(datos.responsable) &&
    !esPendiente(datos.nif) &&
    !esPendiente(datos.domicilio) &&
    !esPendiente(datos.email) &&
    !esPendiente(datos.conservacion)
  );
}

/** Variables que faltan, para el aviso de configuración. */
export function variablesLegalesPendientes(datos: DatosLegales = datosLegales()): string[] {
  const mapa: Array<[string, string]> = [
    ["LEGAL_RESPONSABLE", datos.responsable],
    ["LEGAL_NIF", datos.nif],
    ["LEGAL_DOMICILIO", datos.domicilio],
    ["CONTACT_EMAIL", datos.email],
    ["LEGAL_CONSERVACION", datos.conservacion],
  ];
  return mapa.filter(([, texto]) => esPendiente(texto)).map(([nombre]) => nombre);
}
