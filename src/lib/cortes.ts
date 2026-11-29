/**
 * Cortes dinámicos: el tramo de calle que ocupa cada cortejo.
 *
 * No importa el dataset de cofradías. Recibe la lista de cofradías que puede
 * estar en la calle, de modo que el mapa puede calcular los cortes con los
 * datos de un solo día sin descargar las 46 hermandades.
 */

import type { Cofradia, CorteActivo, LatLng } from "./types";
import { GRAPH_EDGES, edgeMidpoint, getCortesFijos } from "./data/streets";
import { distanceToPolylineM, distanceM } from "./geo";
import { estaEnLaCalle, getEstadoEnVivo } from "./simulator";
import { duracionCortejoMin, getVentana } from "./horario";
import { toHHMM, addMinutes } from "./demo-clock";
import { MARGEN_CORTE_MIN } from "./config/cortes";

function simplificar(puntos: LatLng[], minDist = 10): LatLng[] {
  if (puntos.length <= 2) return puntos;
  const salida: LatLng[] = [puntos[0]];
  for (let i = 1; i < puntos.length - 1; i++) {
    if (distanceM(puntos[i], salida[salida.length - 1]) >= minDist) salida.push(puntos[i]);
  }
  salida.push(puntos[puntos.length - 1]);
  return salida;
}

/**
 * Tramo de calle ocupado por una cofradía: desde donde acabó de pasar la cola
 * hace `margenMin` minutos hasta donde llegará la cabeza dentro de otros
 * `margenMin`. Se calcula sobre los hitos reales del recorrido.
 */
function tramoCortejo(
  cofradia: Cofradia,
  when: Date,
  margenMin: number,
): {
  puntos: LatLng[];
  calles: string[];
} | null {
  const vivo = getEstadoEnVivo(cofradia, when);
  const aproximando =
    vivo.estado === "antes" && vivo.minutosParaSalida <= margenMin;
  const enMarcha = estaEnLaCalle(vivo.estado);
  if (!aproximando && !enMarcha) return null;

  const duracion = duracionCortejoMin(cofradia);
  const desde = aproximando
    ? 0
    : Math.max(0, vivo.minuto - duracion - margenMin);
  const hasta = aproximando
    ? margenMin
    : Math.max(margenMin, vivo.minuto + margenMin);

  const hitos = cofradia.recorrido.hitos.filter(
    (hito) => hito.minuto >= desde && hito.minuto <= hasta,
  );
  const base = hitos.length >= 2 ? hitos : cofradia.recorrido.hitos.slice(0, 2);
  const puntos = simplificar(
    base.map((hito) => ({ lat: hito.lat, lon: hito.lon })),
    10,
  );
  if (puntos.length < 2) return null;

  const calles = Array.from(
    new Set(base.map((hito) => hito.nombre.trim()).filter(Boolean)),
  );

  return { puntos, calles };
}

/**
 * Cortes activos en un momento dado: los fijos más el tramo real que ocupa
 * cada cortejo. `cofradias` debe incluir las hermandades que puedan estar en
 * la calle en ese momento (normalmente, las del día).
 */
export function getCortesActivos(
  when: Date,
  cofradias: readonly Cofradia[],
  margenMin: number = MARGEN_CORTE_MIN,
): CorteActivo[] {
  const activos: CorteActivo[] = getCortesFijos(when).map((c) => ({
    ...c,
    hasta: c.fin,
  }));

  for (const cofradia of cofradias) {
    const tramo = tramoCortejo(cofradia, when, margenMin);
    if (!tramo) continue;

    const bloqueadas = GRAPH_EDGES.filter(
      (edge) => distanceToPolylineM(edgeMidpoint(edge), tramo.puntos) < 30,
    );

    const nombreCalles =
      tramo.calles.length > 0
        ? `${tramo.calles.slice(0, 3).join(", ")}${
            tramo.calles.length > 3 ? "…" : ""
          }`
        : cofradia.templo;

    // El tramo ocupado incluye toda la longitud del cortejo. Se liberará
    // cuando la cola haya pasado el extremo delantero: duración del cortejo
    // más el margen de seguridad, no solo el margen.
    const duracion = duracionCortejoMin(cofradia);
    const reaperturaMin = duracion + margenMin;
    const inicioCorte = new Date(
      Math.max(
        getVentana(cofradia).salida.getTime(),
        when.getTime() - reaperturaMin * 60_000,
      ),
    );

    activos.push({
      id: `corte-${cofradia.id}`,
      calle: nombreCalles,
      edgeIds: bloqueadas.map((e) => e.id),
      geometria: tramo.puntos,
      inicio: toHHMM(inicioCorte),
      fin: cofradia.horario.recogida,
      hasta: toHHMM(addMinutes(when, reaperturaMin)),
      motivo: `Paso de ${cofradia.nombreCorto}`,
      cofradiaIds: [cofradia.id],
      cofradiaNombre: cofradia.nombreCorto,
      fijo: false,
    });
  }

  return activos;
}

/**
 * Cortes que siguen visibles al ocultar cofradías en la leyenda. La carrera
 * oficial (fija) no pertenece a ninguna cofradía y se mantiene; un corte
 * dinámico desaparece cuando su única cofradía está oculta.
 */
export function filtrarCortesPorOcultas(
  cortes: readonly CorteActivo[],
  ocultas: readonly string[],
): CorteActivo[] {
  if (ocultas.length === 0) return [...cortes];
  const set = new Set(ocultas);
  return cortes.filter(
    (corte) =>
      corte.fijo === true ||
      corte.cofradiaIds.length === 0 ||
      corte.cofradiaIds.some((id) => !set.has(id)),
  );
}

/** Ids de aristas bloqueadas ahora mismo. */
export function getEdgesBloqueados(
  when: Date,
  cofradias: readonly Cofradia[],
  margenMin: number = MARGEN_CORTE_MIN,
): Set<string> {
  const blocked = new Set<string>();
  for (const corte of getCortesActivos(when, cofradias, margenMin)) {
    for (const id of corte.edgeIds) blocked.add(id);
  }
  return blocked;
}
