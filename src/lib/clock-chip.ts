/**
 * Textos del control de momento de la cabecera. Se separan del componente
 * para que el modo y el nombre accesible se prueben sin montar React y no
 * dependan de que la hora se muestre en un formato concreto.
 */

export interface DatosRelojCabecera {
  clock: string;
  label: string;
  isDemo: boolean;
}

export function modoRelojCabecera(isDemo: boolean): "Vista previa" | "En directo" {
  return isDemo ? "Vista previa" : "En directo";
}

export function etiquetaRelojCabecera({ clock, label, isDemo }: DatosRelojCabecera): string {
  return `${modoRelojCabecera(isDemo)}, ${label}. Abrir el reloj de la Semana Santa (${clock})`;
}
