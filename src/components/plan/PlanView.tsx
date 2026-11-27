"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CalendarClock,
  Check,
  ChevronDown,
  ClipboardCopy,
  Clock3,
  Download,
  Footprints,
  Heart,
  Link2,
  MapPinned,
  Route,
  Share2,
  Sparkles,
  Stamp,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  Badge,
  Card,
  DemoNotice,
  EmptyState,
  Progress,
  SectionTitle,
  Skeleton,
} from "@/components/ui";
import { CofradiaEmblema } from "@/components/cofradias/CofradiaEmblema";
import { CercaDeMi } from "@/components/plan/CercaDeMi";
import { CalendarSubscribe } from "@/components/plan/CalendarSubscribe";
import { StatusChip } from "@/components/cofradias/StatusChip";
import { fechaCorta } from "@/components/cofradias/utils";
import { getDay } from "@/lib/demo-clock";
import { useSimClock } from "@/lib/sim-clock";
import { getEstadoResumen } from "@/lib/simulator";
import { getVentana } from "@/lib/horario";
import {
  calcularItinerario,
  etiquetaVeredicto,
  resumirItinerario,
} from "@/lib/plan-itinerario";
import {
  construirEnlacePlan,
  limpiarEnlacePlan,
  parsearSlugsPlan,
  PLAN_SLUGS_PARAM,
} from "@/lib/plan-link";
import { getCofradiaStatus } from "@/lib/status";
import { fmtRelativo } from "@/lib/format";
import { PWA_CACHE } from "@/lib/pwa";
import {
  anadirAlPlan,
  quitarDelPlan,
  usePlanIds,
  vaciarPlan,
} from "@/lib/plan-store";
import type { CofradiaResumen, DayId } from "@/lib/types";

interface HitoFuturo {
  etiqueta: string;
  hora: Date;
  minutos: number;
}

/** Próximo hito de la cofradía a partir de `when` (salida, carrera o encierro). */
function proximoHito(cofradia: CofradiaResumen, when: Date): HitoFuturo | null {
  const ventana = getVentana(cofradia);
  const candidatos: { etiqueta: string; hora: Date }[] = [
    { etiqueta: "Salida de la cruz de guía", hora: ventana.salida },
    { etiqueta: "Salida del último paso", hora: ventana.salidaUltimoPaso },
    { etiqueta: "Carrera oficial · Plaza Aladro", hora: ventana.carreraInicio },
    { etiqueta: "Estación de penitencia", hora: ventana.estacion },
    { etiqueta: "Salida de la carrera oficial", hora: ventana.carreraFin },
    { etiqueta: "Recogida de la cruz", hora: ventana.recogidaCruz },
    { etiqueta: "Encierro del último paso", hora: ventana.encierro },
  ];
  const siguiente = candidatos.find((candidato) => candidato.hora.getTime() > when.getTime());
  if (!siguiente) return null;
  return {
    ...siguiente,
    minutos: Math.round((siguiente.hora.getTime() - when.getTime()) / 60_000),
  };
}

/** Plan en texto plano, listo para copiar o compartir. */
function planComoTexto(favoritas: CofradiaResumen[], dias: DayId[]): string {
  const lineas = ["MI PLAN · SEMANA SANTA DE JEREZ (calendario 2027)", ""];
  for (const dayId of dias) {
    const delDia = favoritas
      .filter((cofradia) => cofradia.dia === dayId)
      .sort((a, b) => a.horario.salida.localeCompare(b.horario.salida));
    if (delDia.length === 0) continue;
    lineas.push(getDay(dayId).nombre.toUpperCase());
    for (const cofradia of delDia) {
      lineas.push(
        `- ${cofradia.nombreCorto} · ${cofradia.templo} · cruz ${cofradia.horario.salida} · último paso ${cofradia.horario.salidaUltimoPaso} · recogida ${cofradia.horario.recogidaCruz} · encierra el último paso ${cofradia.horario.encierro}`,
      );
    }
    lineas.push("");
  }
  lineas.push("Horarios base del programa oficial 2026 aplicados a 2027; verifica el programa de 2027.");
  return lineas.join("\n");
}

const SUGERENCIAS = ["la-borriquita", "el-nazareno", "las-cinco-llagas", "la-soledad"];

type Aviso = { tono: "ok" | "error"; texto: string } | null;

/**
 * "Mi plan": selección de cofradías favoritas guardada en el dispositivo.
 * Mientras no se ha montado en cliente se muestra el esqueleto de carga, para
 * no enseñar un plan vacío antes de leer `localStorage`.
 */
export function PlanView({
  cofradias,
  dias,
}: {
  cofradias: CofradiaResumen[];
  dias: DayId[];
}) {
  const { now, label, isDemo, day, clock } = useSimClock();
  const ids = usePlanIds();
  const [montado, setMontado] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [confirmarVaciado, setConfirmarVaciado] = useState(false);
  const [enlace, setEnlace] = useState<{
    slugs: string[];
    nombres: string[];
  } | null>(null);

  useEffect(() => {
    setMontado(true);
  }, []);

  // Un enlace compartido (?cofradias=...) no guarda nada por su cuenta: se
  // muestra un aviso para que la persona decida si lo añade a su plan.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const slugs = parsearSlugsPlan(
      params.get(PLAN_SLUGS_PARAM),
      cofradias.map((cofradia) => cofradia.slug),
    );
    if (slugs.length === 0) {
      setEnlace(null);
      return;
    }
    setEnlace({
      slugs,
      nombres: slugs.map(
        (slug) => cofradias.find((cofradia) => cofradia.slug === slug)?.nombreCorto ?? slug,
      ),
    });
  }, [cofradias]);

  useEffect(() => {
    if (!aviso) return;
    const id = window.setTimeout(() => setAviso(null), 3200);
    return () => window.clearTimeout(id);
  }, [aviso]);

  useEffect(() => {
    if (!confirmarVaciado) return;
    const id = window.setTimeout(() => setConfirmarVaciado(false), 5000);
    return () => window.clearTimeout(id);
  }, [confirmarVaciado]);

  const favoritas = useMemo(
    () =>
      ids
        .map((slug) => cofradias.find((cofradia) => cofradia.slug === slug))
        .filter((cofradia): cofradia is CofradiaResumen => Boolean(cofradia)),
    [ids, cofradias],
  );

  const porDia = useMemo(
    () =>
      dias
        .map((dayId) => {
          const cofradias = favoritas
            .filter((cofradia) => cofradia.dia === dayId)
            .sort((a, b) => a.horario.salida.localeCompare(b.horario.salida));
          return {
            dayId,
            info: getDay(dayId),
            cofradias,
            itinerario: calcularItinerario(cofradias),
          };
        })
        .filter((grupo) => grupo.cofradias.length > 0),
    [favoritas, dias],
  );

  const proxima = useMemo(() => {
    const candidatos = favoritas.flatMap((cofradia) => {
      const hito = proximoHito(cofradia, now);
      return hito ? [{ cofradia, hito }] : [];
    });
    candidatos.sort((a, b) => a.hito.minutos - b.hito.minutos);
    return candidatos[0] ?? null;
  }, [favoritas, now]);

  const copiar = async (contenido: string, etiqueta: string) => {
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard) {
        throw new Error("Portapapeles no disponible");
      }
      await navigator.clipboard.writeText(contenido);
      setAviso({ tono: "ok", texto: `${etiqueta} copiado al portapapeles` });
    } catch {
      setAviso({
        tono: "error",
        texto: "No se pudo copiar. Selecciona el texto manualmente en tu navegador.",
      });
    }
  };

  const compartir = async () => {
    const texto = planComoTexto(favoritas, dias);
    const url = construirEnlacePlan(
      window.location.origin,
      favoritas.map((cofradia) => cofradia.slug),
    );
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Mi plan de la Semana Santa de Jerez",
          text: texto,
          url,
        });
        setAviso({ tono: "ok", texto: "Plan compartido" });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copiar(`${texto}\n\nAbre el plan: ${url}`, "Plan");
  };

  const copiarEnlace = async () => {
    if (favoritas.length === 0) return;
    await copiar(
      construirEnlacePlan(
        window.location.origin,
        favoritas.map((cofradia) => cofradia.slug),
      ),
      "Enlace del plan",
    );
  };

  const limpiarParametroEnlace = () => {
    if (typeof window === "undefined") return;
    window.history.replaceState({}, "", limpiarEnlacePlan(window.location.href));
  };

  const aceptarEnlace = () => {
    if (!enlace) return;
    const actuales = new Set(ids);
    const nuevas = enlace.slugs.filter((slug) => !actuales.has(slug));
    for (const slug of enlace.slugs) anadirAlPlan(slug);
    setAviso({
      tono: "ok",
      texto:
        nuevas.length === 0
          ? "Esas hermandades ya estaban en tu plan"
          : `${nuevas.length} ${nuevas.length === 1 ? "hermandad añadida" : "hermandades añadidas"} a tu plan`,
    });
    setEnlace(null);
    limpiarParametroEnlace();
  };

  const descartarEnlace = () => {
    setEnlace(null);
    limpiarParametroEnlace();
  };

  const vaciar = () => {
    vaciarPlan();
    setConfirmarVaciado(false);
    setAviso({ tono: "ok", texto: "Plan vaciado" });
  };

  const guardarOffline = async () => {
    if (favoritas.length === 0) return;
    if (typeof caches === "undefined") {
      setAviso({ tono: "error", texto: "Tu navegador no permite guardar datos sin conexión." });
      return;
    }

    const urls = new Set<string>([
      "/plan",
      "/cofradias",
      "/api/weather",
      "/api/configuracion",
    ]);
    for (const cofradia of favoritas) {
      urls.add(`/cofradias/${cofradia.slug}`);
      urls.add(`/api/mapa?day=${cofradia.dia}`);
    }

    try {
      const cache = await caches.open(PWA_CACHE);
      const resultados = await Promise.allSettled(
        [...urls].map((url) => cache.add(url)),
      );
      const guardadas = resultados.filter((resultado) => resultado.status === "fulfilled").length;
      if (guardadas === 0) throw new Error("No se guardó ninguna página");
      setAviso({
        tono: "ok",
        texto: `${guardadas} páginas guardadas para consultar sin conexión`,
      });
    } catch {
      setAviso({ tono: "error", texto: "No se ha podido guardar. Prueba con conexión." });
    }
  };

  const proximosDelDia = (cofradias: CofradiaResumen[]) => {
    let mejor: HitoFuturo | null = null;
    for (const cofradia of cofradias) {
      const hito = proximoHito(cofradia, now);
      if (hito && (!mejor || hito.minutos < mejor.minutos)) mejor = hito;
    }
    return mejor;
  };

  const nombresEnlace = enlace
    ? `${enlace.nombres.slice(0, 4).join(", ")}${
        enlace.nombres.length > 4 ? ` y ${enlace.nombres.length - 4} más` : ""
      }`
    : "";

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Mi plan · guardado en este dispositivo"
        title="Tu Semana Santa, a tu manera"
        description="Guarda las hermandades que no te quieres perder y consulta tu semana ordenada por días y horas, con una cuenta atrás para cada salida. Sin cuentas ni registro: el plan vive solo en tu navegador."
        actions={
          <Link href="/pasaporte" className="btn-outline text-xs">
            <Stamp className="h-3.5 w-3.5" aria-hidden />
            Pasaporte cofrade
          </Link>
        }
      />

      {montado && enlace && (
        <Card as="section" className="border-gold-400/25 bg-gold-400/[0.05]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-2xl">
              <p className="eyebrow flex items-center gap-2">
                <Link2 className="h-3.5 w-3.5" aria-hidden />
                Plan compartido
              </p>
              <h2 className="mt-1 font-display text-xl text-cream">
                {enlace.slugs.length}{" "}
                {enlace.slugs.length === 1 ? "hermandad en este enlace" : "hermandades en este enlace"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-cream/55">
                {nombresEnlace}. Añádelas a tu plan cuando quieras: el enlace no modifica nada
                hasta que lo confirmes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={aceptarEnlace} className="btn-primary text-xs">
                <Heart className="h-3.5 w-3.5" aria-hidden />
                Añadir a mi plan
              </button>
              <button type="button" onClick={descartarEnlace} className="btn-ghost text-xs">
                Descartar
              </button>
            </div>
          </div>
        </Card>
      )}

      {!montado ? (
        <div className="space-y-4" aria-busy="true" aria-label="Cargando tu plan">
          <div className="grid gap-3 sm:grid-cols-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : favoritas.length === 0 ? (
        <div className="space-y-6">
          <EmptyState
            icon={<Heart className="h-5 w-5" aria-hidden />}
            title="Tu plan está vacío"
            description="Aún no has guardado ninguna hermandad. Entra en el listado, abre las fichas que te interesen y pulsa «Añadir a mi plan». Aquí verás tu semana ordenada con las horas de cada salida."
            action={
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <Link href="/cofradias" className="btn-primary">
                  <Sparkles className="h-4 w-4" aria-hidden />
                  Explorar hermandades
                </Link>
                <Link href="/guia" className="btn-outline">
                  Leer la guía práctica
                </Link>
              </div>
            }
          />

          <section className="card p-5">
            <p className="eyebrow">Para empezar</p>
            <h2 className="mt-1 font-display text-2xl text-cream">
              Cuatro clásicos de la semana
            </h2>
            <p className="mt-1 text-sm text-cream/50">
              Añádelos con un toque y luego decide qué más quieres ver.
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SUGERENCIAS.map((slug) => cofradias.find((cofradia) => cofradia.slug === slug))
                .filter((cofradia): cofradia is CofradiaResumen => Boolean(cofradia))
                .map((cofradia) => {
                  const dia = getDay(cofradia.dia);
                  return (
                    <li
                      key={cofradia.id}
                      className="flex flex-col gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3"
                    >
                      <div className="flex items-center gap-2">
                        <CofradiaEmblema cofradia={cofradia} tamano="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-display text-base text-cream">
                            {cofradia.nombreCorto}
                          </p>
                          <p className="truncate text-[0.6875rem] text-cream/40">
                            {dia.nombre} · {cofradia.horario.salida}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          anadirAlPlan(cofradia.slug);
                          setAviso({
                            tono: "ok",
                            texto: `${cofradia.nombreCorto} añadida a tu plan`,
                          });
                        }}
                        className="btn-outline mt-auto w-full px-3 py-1.5 text-xs"
                      >
                        <Heart className="h-3.5 w-3.5" aria-hidden />
                        Añadir al plan
                      </button>
                    </li>
                  );
                })}
            </ul>
          </section>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Resumen y acciones */}
          <section className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="card px-4 py-3">
                <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cream/40">
                  Cofradías
                </dt>
                <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-cream">
                  {favoritas.length}
                </dd>
                <dd className="text-[0.6875rem] text-cream/35">
                  {favoritas.length === 1 ? "hermandad guardada" : "hermandades guardadas"}
                </dd>
              </div>
              <div className="card px-4 py-3">
                <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cream/40">
                  Días
                </dt>
                <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-cream">
                  {porDia.length}
                </dd>
                <dd className="text-[0.6875rem] text-cream/35">jornadas con plan</dd>
              </div>
              <div className="card col-span-2 px-4 py-3">
                <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cream/40">
                  Próxima cita
                </dt>
                <dd className="mt-1 truncate font-display text-xl font-semibold text-cream">
                  {proxima ? proxima.cofradia.nombreCorto : "Toda la semana por delante"}
                </dd>
                <dd className="text-[0.6875rem] text-cream/35">
                  {proxima
                    ? `${proxima.hito.etiqueta} · ${fmtRelativo(proxima.hito.minutos)}`
                    : "El reloj ya ha pasado por todas tus cofradías"}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={compartir} className="btn-primary">
                <Share2 className="h-4 w-4" aria-hidden />
                Compartir mi plan
              </button>
              <a
                href={`/api/calendario?cofradias=${favoritas.map((cofradia) => cofradia.slug).join(",")}`}
                download="mi-plan-semana-santa-jerez.ics"
                className="btn-outline"
              >
                <CalendarDays className="h-4 w-4" aria-hidden />
                Calendario
              </a>
              <button type="button" onClick={copiarEnlace} className="btn-outline">
                <Link2 className="h-4 w-4" aria-hidden />
                Copiar enlace
              </button>

              <details className="group ml-auto">
                <summary className="focus-ring inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-3 py-2 text-xs text-cream/60 transition hover:text-cream [&::-webkit-details-marker]:hidden">
                  Más opciones
                  <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" aria-hidden />
                </summary>
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <button
                    type="button"
                    onClick={() => copiar(planComoTexto(favoritas, dias), "Plan en texto")}
                    className="btn-outline text-xs"
                  >
                    <ClipboardCopy className="h-4 w-4" aria-hidden />
                    Copiar texto
                  </button>
                  <button
                    type="button"
                    onClick={guardarOffline}
                    disabled={favoritas.length === 0}
                    className="btn-outline text-xs"
                  >
                    <Download className="h-4 w-4" aria-hidden />
                    Guardar offline
                  </button>
                  {confirmarVaciado ? (
                    <>
                      <button
                        type="button"
                        onClick={vaciar}
                        className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-400/10 px-4 py-2 text-xs font-medium text-red-200 transition hover:bg-red-400/20"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                        Confirmar vaciado
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmarVaciado(false)}
                        className="btn-ghost text-xs"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmarVaciado(true)}
                      className="btn-ghost text-xs text-red-200/70 hover:text-red-200"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Vaciar plan
                    </button>
                  )}
                </div>
              </details>
            </div>

            <p
              className={
                aviso
                  ? aviso.tono === "ok"
                    ? "flex items-center gap-1.5 text-xs text-emerald-300"
                    : "flex items-center gap-1.5 text-xs text-red-300"
                  : "sr-only"
              }
              role="status"
              aria-live="polite"
            >
              {aviso?.tono === "ok" && <Check className="h-3.5 w-3.5" aria-hidden />}
              {aviso?.texto ?? ""}
            </p>

            <p className="flex flex-wrap items-center gap-2 text-[0.6875rem] text-cream/40">
              <Clock3 className="h-3.5 w-3.5" aria-hidden />
              {isDemo ? "Reloj de demostración" : "Reloj en directo"} · {label}
              <span className="text-cream/25">
                · Cambia la hora desde el panel de tiempo para ver las cuentas atrás.
              </span>
            </p>
          </section>

          <CalendarSubscribe slugs={favoritas.map((cofradia) => cofradia.slug)} />

          <CercaDeMi favoritos={favoritas} dia={day} hora={clock} />

          {/* Mi semana */}
          <section>
            <SectionTitle
              eyebrow="Mi semana"
              title="Tus hermandades, día a día"
              description="Ordenadas por hora de salida. Cada tarjeta te dice qué está pasando y cuánto falta para el siguiente hito."
            />
            <div className="mt-5 space-y-8">
              {porDia.map((grupo) => {
                const siguiente = proximosDelDia(grupo.cofradias);
                return (
                  <section
                    key={grupo.dayId}
                    aria-labelledby={`plan-${grupo.dayId}`}
                    className="scroll-mt-24"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className="h-9 w-1.5 rounded-full"
                        style={{ backgroundColor: grupo.info.color }}
                        aria-hidden
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3
                            id={`plan-${grupo.dayId}`}
                            className="font-display text-xl text-cream sm:text-2xl"
                          >
                            {grupo.info.nombre}
                          </h3>
                          <Badge tone="outline">{fechaCorta(grupo.info.fecha)}</Badge>
                          {siguiente && (
                            <Badge tone="gold">
                              <CalendarClock className="h-3 w-3" aria-hidden />
                              {fmtRelativo(siguiente.minutos)}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-cream/45">
                          {grupo.cofradias.length}{" "}
                          {grupo.cofradias.length === 1 ? "hermandad" : "hermandades"} en tu plan
                        </p>
                      </div>
                    </div>

                    <ul className="mt-3 grid gap-3 lg:grid-cols-2">
                      {grupo.cofradias.map((cofradia) => {
                        const status = getCofradiaStatus(cofradia, now);
                        const vivo = getEstadoResumen(cofradia, now);
                        const hito = proximoHito(cofradia, now);
                        const enMarcha =
                          vivo.estado === "en-la-calle" ||
                          vivo.estado === "en-carrera" ||
                          vivo.estado === "volviendo";
                        return (
                          <li key={cofradia.id} className="card p-4">
                            <div className="flex items-start gap-3">
                              <CofradiaEmblema cofradia={cofradia} tamano="sm" />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <Link
                                    href={`/cofradias/${cofradia.slug}`}
                                    className="font-display text-lg leading-tight text-cream transition hover:text-gold-200"
                                  >
                                    {cofradia.nombreCorto}
                                  </Link>
                                  <StatusChip
                                    status={status}
                                    className="py-0.5 text-[0.625rem]"
                                  />
                                </div>
                                <p className="mt-0.5 truncate text-xs text-cream/45">
                                  {cofradia.templo}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => quitarDelPlan(cofradia.slug)}
                                className="focus-ring rounded-full p-1.5 text-cream/35 transition hover:bg-white/5 hover:text-red-200"
                                aria-label={`Quitar ${cofradia.nombreCorto} de mi plan`}
                                title="Quitar del plan"
                              >
                                <X className="h-4 w-4" aria-hidden />
                              </button>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] text-cream/45">
                              <span className="inline-flex items-center gap-1">
                                <Clock3 className="h-3 w-3" aria-hidden />
                                Cruz {cofradia.horario.salida}
                              </span>
                              <span aria-hidden>·</span>
                              <span>Último paso {cofradia.horario.salidaUltimoPaso}</span>
                              <span aria-hidden>·</span>
                              <span>Encierra {cofradia.horario.encierro}</span>
                              <span aria-hidden>·</span>
                              <span>
                                {cofradia.numeroPasos}{" "}
                                {cofradia.numeroPasos === 1 ? "paso" : "pasos"}
                              </span>
                            </div>

                            <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2">
                              {hito ? (
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-[0.6875rem] text-cream/60">
                                    {hito.etiqueta} ·{" "}
                                    <span className="tabular-nums text-gold-200">
                                      {String(hito.hora.getHours()).padStart(2, "0")}:
                                      {String(hito.hora.getMinutes()).padStart(2, "0")}
                                    </span>
                                  </p>
                                  <p className="text-[0.6875rem] font-medium text-gold-300">
                                    {fmtRelativo(hito.minutos)}
                                  </p>
                                </div>
                              ) : (
                                <p className="text-[0.6875rem] text-cream/45">
                                  Esta cofradía ya ha completado su recorrido según el reloj.
                                </p>
                              )}
                              {enMarcha && (
                                <Progress
                                  value={vivo.progreso}
                                  label={`Progreso de ${cofradia.nombreCorto}`}
                                  tone={vivo.estado === "en-carrera" ? "plum" : "gold"}
                                  className="mt-2"
                                />
                              )}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-3 text-[0.6875rem]">
                              <Link
                                href={`/cofradias/${cofradia.slug}`}
                                className="inline-flex items-center gap-1 font-medium text-gold-300/85 transition hover:text-gold-200"
                              >
                                Ver ficha <ArrowRight className="h-3 w-3" aria-hidden />
                              </Link>
                              <Link
                                href={`/mapa?cofradia=${cofradia.slug}`}
                                className="inline-flex items-center gap-1 text-cream/45 transition hover:text-cream"
                              >
                                <MapPinned className="h-3 w-3" aria-hidden />
                                En el mapa
                              </Link>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          </section>

          {/* Itinerario sugerido */}
          <section>
            <SectionTitle
              eyebrow="Itinerario sugerido"
              title="Cómo moverte entre tus cofradías"
              description="Una propuesta de recorrido para cada jornada, con el paseo estimado entre templos, el margen tras cada salida y aviso cuando no llegas."
            />
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {porDia.map((grupo) => {
                const primera = grupo.cofradias[0];
                const ultima = grupo.cofradias[grupo.cofradias.length - 1];
                const { tramos } = grupo.itinerario;
                const resumenTramos = resumirItinerario(grupo.itinerario);
                return (
                  <Card as="article" key={grupo.dayId}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-xl text-cream">{grupo.info.nombre}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="outline">{fechaCorta(grupo.info.fecha)}</Badge>
                        {resumenTramos.imposibles > 0 && (
                          <Badge tone="wine">
                            {resumenTramos.imposibles}{" "}
                            {resumenTramos.imposibles === 1 ? "tramo no llega" : "tramos no llegan"}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <ol className="mt-3 space-y-2">
                      {grupo.cofradias.map((cofradia, indice) => (
                        <li key={cofradia.id} className="flex items-start gap-2.5">
                          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold-400/15 text-[0.625rem] font-semibold text-gold-200">
                            {indice + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-cream/80">
                              <span className="tabular-nums text-gold-200/90">
                                {cofradia.horario.salida}
                              </span>{" "}
                              · {cofradia.nombreCorto}
                            </p>
                            <p className="truncate text-[0.6875rem] text-cream/40">
                              {cofradia.templo}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>

                    {tramos.length > 0 && (
                      <div className="mt-4">
                        <p className="flex flex-wrap items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                          <Footprints className="h-3 w-3" aria-hidden />
                          Tramos a pie
                        </p>
                        <ul className="mt-2 space-y-2">
                          {tramos.map((tramo) => {
                            const tono: "green" | "gold" | "wine" | "outline" =
                              tramo.veredicto === "holgado"
                                ? "green"
                                : tramo.veredicto === "justo"
                                  ? "gold"
                                  : tramo.veredicto === "no-llega"
                                    ? "wine"
                                    : "outline";
                            const margen = tramo.margenMin ?? 0;
                            const kilometros =
                              tramo.distanciaKm == null
                                ? null
                                : tramo.distanciaKm.toLocaleString("es-ES", {
                                    minimumFractionDigits: 1,
                                    maximumFractionDigits: 1,
                                  });
                            return (
                              <li
                                key={`${tramo.desde.slug}-${tramo.hasta.slug}`}
                                className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-[0.7188rem] text-cream/70">
                                    <span className="font-medium text-cream/90">
                                      {tramo.desde.nombreCorto}
                                    </span>{" "}
                                    →{" "}
                                    <span className="font-medium text-cream/90">
                                      {tramo.hasta.nombreCorto}
                                    </span>
                                  </p>
                                  <Badge tone={tono}>
                                    {etiquetaVeredicto(tramo.veredicto)}
                                  </Badge>
                                </div>
                                {tramo.veredicto === "sin-datos" ? (
                                  <p className="mt-1 text-[0.6563rem] text-cream/40">
                                    Falta la ubicación del templo para estimar el paseo.
                                  </p>
                                ) : (
                                  <p className="mt-1 text-[0.6563rem] leading-relaxed text-cream/45">
                                    {kilometros} km · ~{tramo.paseoMin} min a pie ·{" "}
                                    {tramo.disponibleMin} min entre salidas ·{" "}
                                    <span
                                      className={
                                        margen >= 10
                                          ? "text-emerald-200"
                                          : margen >= 0
                                            ? "text-gold-200"
                                            : "text-red-200"
                                      }
                                    >
                                      {margen >= 0 ? "+" : "−"}
                                      {Math.abs(margen)} min de margen
                                    </span>
                                  </p>
                                )}
                                <Link
                                  href={`/rutas?from=${tramo.desde.temploId}&to=${tramo.hasta.temploId}&modo=peatonal`}
                                  className="mt-1.5 inline-flex items-center gap-1 text-[0.6563rem] font-medium text-gold-300/85 transition hover:text-gold-200"
                                >
                                  <Route className="h-3 w-3" aria-hidden />
                                  Calcular ruta real
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    <p className="mt-3 text-xs leading-relaxed text-cream/50">
                      {grupo.cofradias.length === 1
                        ? `Dedícale la jornada a ${primera.nombreCorto}: la cruz de guía sale de ${primera.templo} a las ${primera.horario.salida} y el último paso encierra a las ${primera.horario.encierro}.`
                        : `Empieza con la cruz de ${primera.nombreCorto} a las ${primera.horario.salida} y cierra con el último paso de ${ultima.nombreCorto} hacia las ${ultima.horario.encierro}. Calcula el paseo entre templos y guarda margen por los cortes de calle.`}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href="/rutas" className="btn-outline px-4 py-2 text-xs">
                        <Route className="h-3.5 w-3.5" aria-hidden />
                        Planificar ruta
                      </Link>
                      <Link
                        href={`/mapa?cofradia=${primera.slug}`}
                        className="btn-ghost px-3 py-2 text-xs"
                      >
                        <MapPinned className="h-3.5 w-3.5" aria-hidden />
                        Abrir el mapa
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-cream/50">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-300/70" aria-hidden />
                Los recorridos y horarios son datos de demostración. Los tramos a pie son una
                estimación prudente (línea recta × 1,3 a 4,2 km/h) y no incluyen esperas ni cortes:
                abre la ruta real el mismo día para el cálculo con calles.
              </p>
              <Link href="/rutas" className="btn-primary shrink-0">
                Calcular mi ruta <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </section>
        </div>
      )}

      <DemoNotice />
    </div>
  );
}
