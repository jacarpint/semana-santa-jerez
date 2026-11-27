import type { LatLng } from "@/lib/types";

/**
 * Trazado de la carrera oficial de Jerez, derivado de los hitos KML de una
 * cofradía no estimada entre Plaza Aladro y la Catedral.
 *
 * Se guarda como constante para que el mapa y el planificador puedan dibujar
 * la carrera sin descargar el dataset completo de las 46 hermandades. Si
 * cambian los KML, regenera esta lista con el script de datos y actualiza el
 * test `routing.test.ts`, que comprueba continuidad y longitud.
 */
export const CARRERA_OFICIAL: LatLng[] = [
  { lat: 36.6877365, lon: -6.136167 },
  { lat: 36.6875429, lon: -6.1362931 },
  { lat: 36.6873967, lon: -6.1363869 },
  { lat: 36.6868831, lon: -6.1368399 },
  { lat: 36.6869917, lon: -6.1371725 },
  { lat: 36.686098, lon: -6.1372315 },
  { lat: 36.6854914, lon: -6.136518 },
  { lat: 36.6851731, lon: -6.1363893 },
  { lat: 36.684958, lon: -6.1364161 },
  { lat: 36.6848117, lon: -6.1364268 },
  { lat: 36.6844289, lon: -6.1365234 },
  { lat: 36.6832673, lon: -6.136636 },
  { lat: 36.6827038, lon: -6.1367326 },
  { lat: 36.6825274, lon: -6.1367916 },
  { lat: 36.6823424, lon: -6.1368506 },
  { lat: 36.6818993, lon: -6.1373441 },
  { lat: 36.6817745, lon: -6.1374997 },
  { lat: 36.6819595, lon: -6.1376875 },
  { lat: 36.6826177, lon: -6.1380469 },
  { lat: 36.6832243, lon: -6.1384975 },
  { lat: 36.683149, lon: -6.1388488 },
  { lat: 36.683448, lon: -6.1389696 },
  { lat: 36.6829748, lon: -6.139903 },
  { lat: 36.6826349, lon: -6.1396669 },
  { lat: 36.682308, lon: -6.1402141 },
  { lat: 36.6822091, lon: -6.1405789 },
];
