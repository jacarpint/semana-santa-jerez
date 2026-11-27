/**
 * Contenido educativo para familias.
 *
 * Las preguntas son deliberadamente sencillas y verificables con el programa y
 * la terminología cofrade de Jerez; no sustituyen a una explicación del colegio
 * o de la hermandad.
 */

export interface PreguntaFamilia {
  id: string;
  afirmacion: string;
  correcta: boolean;
  explicacion: string;
}

export const PREGUNTAS_FAMILIA: PreguntaFamilia[] = [
  {
    id: "cruz-guia",
    afirmacion: "La cruz de guía abre el cortejo.",
    correcta: true,
    explicacion:
      "Sí. La cruz de guía va delante y marca el inicio del cortejo; detrás vienen los nazarenos y los pasos.",
  },
  {
    id: "costaleros",
    afirmacion: "Los costaleros llevan el paso sobre los hombros, debajo de la trabajadera.",
    correcta: true,
    explicacion:
      "Correcto. Van debajo del paso, en la trabajadera, y el capataz les marca el ritmo con la campana o la llamada.",
  },
  {
    id: "banda-delante",
    afirmacion: "La banda de música suele ir delante de la cruz de guía.",
    correcta: false,
    explicacion:
      "No. Lo habitual es que la banda acompañe al paso, detrás de él, no que abra el cortejo.",
  },
  {
    id: "capirote",
    afirmacion: "El capirote cubre la cabeza y la cara de los nazarenos.",
    correcta: true,
    explicacion:
      "Sí. El capirote es la prenda con forma de cono que llevan los nazarenos; el color cambia según la hermandad.",
  },
  {
    id: "saeta-calle",
    afirmacion: "Una saeta se canta siempre desde la calle, nunca desde un balcón.",
    correcta: false,
    explicacion:
      "No. Las saetas se cantan muchas veces desde balcones y ventanas, y toda la calle se calla para escucharlas.",
  },
  {
    id: "tocar-paso",
    afirmacion: "Si el paso está parado, se puede tocar para hacerse una foto.",
    correcta: false,
    explicacion:
      "Mejor no. El paso y sus imágenes se respetan; no se tocan ni se cruza por delante del cortejo.",
  },
];

/** Corrige una respuesta. */
export function acerto(pregunta: PreguntaFamilia, respuesta: boolean): boolean {
  return pregunta.correcta === respuesta;
}
