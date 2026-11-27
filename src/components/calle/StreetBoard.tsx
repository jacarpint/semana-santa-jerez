"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clock3, Footprints, MapPinned, Search, SkipForward, X } from "lucide-react";
import { Badge, Card, EmptyState, Progress } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dayIdOfDate, getDay } from "@/lib/demo-clock";
import { fmtHora, fmtMinutos, plural } from "@/lib/format";
import { useSimClock } from "@/lib/sim-clock";
import {
  normalizarCalle,
  pasosPorCalle,
  type CalleDisponible,
  type EstadoPasoCalle,
  type PasoPorCalle,
} from "@/lib/calle";
import type { Cofradia } from "@/lib/types";

const ESTADO: Record<EstadoPasoCalle, { tone: "gold" | "green" | "outline"; texto: string }> = {
  pasando: { tone: "gold", texto: "Pasando ahora" },
  proxima: { tone: "green", texto: "Próxima" },
  pasada: { tone: "outline", texto: "Ya pasó" },
};

/** "1 cofradía" / "4 cofradías". */
function contar(n: number): string {
  return `${n} ${plural(n, "cofradía", "cofradías")}`;
}

/** Minutos de la ventana de próximas que se muestran en la lista. */
const VENTANA_MIN = 240;

/**
 * Panel de «¿Qué pasa en mi calle?»: buscador de calles del itinerario y lista
 * de cortejos con la hora de la cabeza y de la cola según el reloj efectivo.
 */
export function StreetBoard({
  cofradias,
  calles,
}: {
  cofradias: Cofradia[];
  calles: CalleDisponible[];
}) {
  const { now, day, isDemo, clock, setSimulated, advanceMinutes } = useSimClock();
  const [calle, setCalle] = useState("");
  const [consulta, setConsulta] = useState("");

  // Índice por clave normalizada: escribir «Plaza Aladro» debe encontrar la
  // grafía que el dataset considere más frecuente («Pl. Aladro»).
  const porClave = useMemo(() => {
    const indice = new Map<string, CalleDisponible>();
    for (const opcion of calles) indice.set(normalizarCalle(opcion.nombre), opcion);
    return indice;
  }, [calles]);

  const sugerencias = useMemo(() => {
    const q = normalizarCalle(consulta);
    if (!q || calle) return [];
    return calles.filter((opcion) => normalizarCalle(opcion.nombre).includes(q)).slice(0, 8);
  }, [calle, calles, consulta]);

  // Las calles con más cortejos son el atajo para quien no sabe qué escribir.
  // Se cuentan cofradías distintas, no puntos del trazado.
  const frecuentes = useMemo(() => {
    const usos = new Map<string, Set<string>>();
    for (const cofradia of cofradias) {
      for (const hito of cofradia.recorrido.hitos) {
        const clave = normalizarCalle(hito.nombre);
        if (!clave) continue;
        let ids = usos.get(clave);
        if (!ids) {
          ids = new Set();
          usos.set(clave, ids);
        }
        ids.add(cofradia.id);
      }
    }
    return calles
      .map((opcion) => ({
        ...opcion,
        usos: usos.get(normalizarCalle(opcion.nombre))?.size ?? 0,
      }))
      .sort((a, b) => b.usos - a.usos || a.nombre.localeCompare(b.nombre, "es"))
      .slice(0, 8);
  }, [calles, cofradias]);

  const pasos = useMemo(
    () => (calle ? pasosPorCalle(cofradias, now, calle, { ventanaMin: VENTANA_MIN }) : []),
    [calle, cofradias, now],
  );

  // Para el botón de salto se busca más allá de la ventana visible: puede que
  // la siguiente cofradía llegue dentro de seis horas o mañana.
  const siguiente = useMemo(() => {
    if (!calle) return null;
    return (
      pasosPorCalle(cofradias, now, calle, { ventanaMin: 8 * 24 * 60 }).find(
        (paso) => paso.estado === "proxima",
      ) ?? null
    );
  }, [calle, cofradias, now]);

  const pasando = pasos.filter((paso) => paso.estado === "pasando");
  const proximas = pasos.filter((paso) => paso.estado === "proxima");
  const pasadas = pasos.filter((paso) => paso.estado === "pasada");

  const consultaNormalizada = normalizarCalle(consulta);
  const buscarSinResultado =
    !calle && consultaNormalizada !== "" && sugerencias.length === 0;

  const cambiarConsulta = (valor: string) => {
    setConsulta(valor);
    setCalle(porClave.get(normalizarCalle(valor))?.nombre ?? "");
  };

  const elegir = (opcion: CalleDisponible) => {
    setCalle(opcion.nombre);
    setConsulta(opcion.nombre);
  };

  const limpiar = () => {
    setCalle("");
    setConsulta("");
  };

  const irASiguiente = () => {
    if (!siguiente) return;
    // Un minuto de margen para caer con la cabeza ya en la calle y no justo
    // antes de que la lista la siga mostrando como «próxima».
    advanceMinutes(Math.max(1, siguiente.minutosParaCabeza + 1));
  };

  const verMomento = (paso: PasoPorCalle) => {
    setSimulated({ day: dayIdOfDate(paso.cabeza), time: fmtHora(paso.cabeza) });
  };

  const resumen = `${contar(pasando.length)} pasando ahora · ${contar(
    proximas.length,
  )} en las próximas 4 horas · ${contar(pasadas.length)} con el paso completado`;

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div>
          <label htmlFor="calle-buscador" className="block text-sm font-semibold text-cream">
            ¿En qué calle vas a estar?
          </label>
          <p id="calle-ayuda" className="mt-1 text-xs leading-relaxed text-cream/60">
            Escribe el nombre y elige una sugerencia del itinerario. También puedes tocar una de las
            calles con más paso.
          </p>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/60"
            aria-hidden
          />
          <input
            id="calle-buscador"
            type="search"
            list="calles-itinerario"
            value={consulta}
            onChange={(event) => cambiarConsulta(event.target.value)}
            placeholder="Eguiluz, Porvera, Plaza Aladro…"
            className="field min-h-11 pl-9 pr-12 [&::-webkit-search-cancel-button]:hidden"
            aria-describedby="calle-ayuda"
            autoComplete="off"
          />
          {consulta && (
            <button
              type="button"
              onClick={limpiar}
              className="focus-ring absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-cream/60 transition hover:text-cream"
              aria-label="Borrar la calle elegida"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>

        <datalist id="calles-itinerario">
          {calles.map((opcion) => (
            <option key={opcion.slug} value={opcion.nombre} />
          ))}
        </datalist>

        {sugerencias.length > 0 && (
          <div className="space-y-2">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-cream/60">
              Sugerencias
            </p>
            <div className="flex flex-wrap gap-2">
              {sugerencias.map((opcion) => (
                <button
                  key={opcion.slug}
                  type="button"
                  onClick={() => elegir(opcion)}
                  className="focus-ring min-h-11 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs text-cream/80 transition hover:border-gold-400/40 hover:bg-white/[0.06] hover:text-cream"
                >
                  {opcion.nombre}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-cream/60">
        <p>
          Reloj de la aplicación:{" "}
          <span className="font-medium tabular-nums text-cream/85">{clock}</span> ·{" "}
          {isDemo ? "simulación 2027" : "hora real"} · {getDay(day).nombre}
        </p>
        <p>Los horarios son estimaciones sobre el programa oficial.</p>
      </div>

      {!calle && !consultaNormalizada && (
        <section aria-labelledby="calles-frecuentes" className="space-y-3">
          <div>
            <p className="eyebrow">Atajo</p>
            <h2 id="calles-frecuentes" className="display mt-1 text-2xl text-cream sm:text-3xl">
              Calles con más cofradías
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-cream/60">
              Son las calles por las que pasa un mayor número de hermandades a lo largo de la semana.
              Toca una para ver los horarios de la cabeza y de la cola.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {frecuentes.map((opcion) => (
              <button
                key={opcion.slug}
                type="button"
                onClick={() => elegir(opcion)}
                className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-sm text-cream/85 transition hover:border-gold-400/40 hover:bg-white/[0.06] hover:text-cream"
              >
                <Footprints className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                {opcion.nombre}
                <span className="text-[0.6875rem] tabular-nums text-cream/60">
                  {contar(opcion.usos)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {buscarSinResultado && (
        <EmptyState
          icon={<Search className="h-5 w-5" aria-hidden />}
          title="Esa calle no está en el itinerario"
          description={`No hemos encontrado «${consulta.trim()}» entre las calles por las que pasan las cofradías. Prueba con otra grafía o vuelve a las calles con más paso.`}
          action={
            <button type="button" onClick={limpiar} className="btn-outline mt-2 min-h-11">
              Ver las calles con más paso
            </button>
          }
        />
      )}

      {calle && (
        <section aria-labelledby="resultados-calle" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Qué pasa en tu calle</p>
              <h2
                id="resultados-calle"
                className="display mt-1 text-2xl text-cream sm:text-3xl"
              >
                {calle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-cream/60" aria-live="polite">
                {resumen}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="gold">{pasando.length} ahora</Badge>
              <Badge tone="green">{proximas.length} próximas</Badge>
              <Badge tone="outline">{pasadas.length} pasadas</Badge>
            </div>
          </div>

          {(pasando.length > 0 || proximas.length > 0) && (
            <ul className="space-y-3" aria-live="polite">
              {[...pasando, ...proximas].map((paso) => (
                <FilaPaso
                  key={`${paso.cofradia.id}-${paso.hito.minuto}`}
                  paso={paso}
                  calle={calle}
                  now={now}
                  onVerMomento={verMomento}
                />
              ))}
            </ul>
          )}

          {pasando.length === 0 && proximas.length === 0 && (
            <EmptyState
              icon={<Footprints className="h-5 w-5" aria-hidden />}
              title="Ahora mismo no hay nadie por esta calle"
              description={
                siguiente
                  ? `La siguiente es ${siguiente.cofradia.nombreCorto}: llega a las ${fmtHora(
                      siguiente.cabeza,
                    )}, dentro de ${fmtMinutos(siguiente.minutosParaCabeza)}.`
                  : "No queda ninguna cofradía por esta calle en lo que resta de semana. Puedes mover el reloj desde el control de tiempo para volver a otro día."
              }
              action={
                siguiente ? (
                  <button type="button" onClick={irASiguiente} className="btn-primary min-h-11">
                    <SkipForward className="h-4 w-4" aria-hidden />
                    Ir a la siguiente cofradía por esta calle
                  </button>
                ) : undefined
              }
            />
          )}

          {pasadas.length > 0 && (
            <details className="group card overflow-hidden">
              <summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-medium text-cream/85 transition hover:bg-white/[0.03]">
                <span>Ya han pasado por esta calle ({pasadas.length})</span>
                <span className="text-cream/60 transition group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <ul className="space-y-3 border-t border-white/[0.07] p-3 sm:p-4">
                {pasadas.map((paso) => (
                  <FilaPaso
                    key={`${paso.cofradia.id}-${paso.hito.minuto}`}
                    paso={paso}
                    calle={calle}
                    now={now}
                    onVerMomento={verMomento}
                  />
                ))}
              </ul>
            </details>
          )}
        </section>
      )}
    </div>
  );
}

/**
 * Una fila de paso. Se separa para compartir el mismo diseño entre los pasos
 * en curso/próximos y el histórico desplegable.
 */
function FilaPaso({
  paso,
  calle,
  now,
  onVerMomento,
}: {
  paso: PasoPorCalle;
  calle: string;
  now: Date;
  onVerMomento: (paso: PasoPorCalle) => void;
}) {
  const { cofradia, cabeza, cola, estado, minutosParaCabeza, minutosParaCola } = paso;
  const etiqueta = ESTADO[estado];
  const duracion = Math.max(1, cola.getTime() - cabeza.getTime());
  const progreso =
    estado === "pasando"
      ? Math.min(1, Math.max(0, (now.getTime() - cabeza.getTime()) / duracion))
      : null;

  const detalle =
    estado === "proxima"
      ? `Faltan ${fmtMinutos(minutosParaCabeza)} para la cabeza`
      : estado === "pasando"
        ? `La cola termina de pasar en ${fmtMinutos(minutosParaCola)}`
        : `El último paso pasó a las ${fmtHora(cola)}`;

  return (
    <Card as="li" className={cn("space-y-3", estado === "pasada" && "bg-white/[0.02]")}>
      <div className="flex flex-wrap items-start gap-3">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-base"
          style={{
            backgroundColor: `${cofradia.colores.tunica}22`,
            border: `1px solid ${cofradia.colores.acento}55`,
          }}
          aria-hidden
        >
          {cofradia.emblema}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/cofradias/${cofradia.slug}`}
              className="focus-ring rounded text-sm font-semibold text-cream underline-offset-2 hover:text-gold-200 hover:underline"
              aria-label={`Ver la ficha de ${cofradia.nombreCorto}`}
            >
              {cofradia.nombreCorto}
            </Link>
            <Badge tone={etiqueta.tone}>{etiqueta.texto}</Badge>
          </div>
          <p className="mt-1 text-[0.6875rem] leading-relaxed text-cream/60">
            Cabeza <span className="tabular-nums text-cream/85">{fmtHora(cabeza)}</span> · Cola{" "}
            <span className="tabular-nums text-cream/85">{fmtHora(cola)}</span> · {detalle}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {estado !== "pasada" && (
            <button
              type="button"
              onClick={() => onVerMomento(paso)}
              className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[0.6875rem] font-medium text-cream/80 transition hover:border-gold-400/40 hover:bg-white/[0.06] hover:text-cream"
            >
              <Clock3 className="h-3.5 w-3.5 text-gold-300" aria-hidden />
              Ver a las {fmtHora(cabeza)}
            </button>
          )}
          <Link
            href={`/mapa?cofradia=${cofradia.slug}`}
            className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[0.6875rem] font-medium text-cream/80 transition hover:border-gold-400/40 hover:bg-white/[0.06] hover:text-cream"
            aria-label={`Ver a ${cofradia.nombreCorto} en el mapa`}
          >
            <MapPinned className="h-3.5 w-3.5 text-gold-300" aria-hidden />
            Mapa
          </Link>
        </div>
      </div>

      {progreso !== null && (
        <Progress
          value={progreso}
          label={`Paso de ${cofradia.nombreCorto} por ${calle}`}
          tone="gold"
        />
      )}
    </Card>
  );
}
