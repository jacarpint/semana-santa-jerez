"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CalendarClock,
  Check,
  ChevronDown,
  Church,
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
  Trash2,
  X,
} from "lucide-react";
import {
  Badge,
  Card,
  DemoNotice,
  EmptyState,
  HeroFoto,
  SectionTitle,
  Skeleton,
} from "@/components/ui";
import { EscudoCofradia } from "@/components/cofradias/EscudoCofradia";
import { ControlStepper } from "@/components/live/ControlStepper";
import { getLineaControl, posicionEnPalabras } from "@/lib/live/linea-control";
import { CercaDeMi } from "@/components/plan/CercaDeMi";
import { CalendarSubscribe } from "@/components/plan/CalendarSubscribe";
import { MiPuntoCard } from "@/components/plan/MiPuntoCard";
import { StatusChip } from "@/components/cofradias/StatusChip";
import { fechaCorta } from "@/components/cofradias/utils";
import { getDay } from "@/lib/demo-clock";
import { useSimClockMinute } from "@/lib/sim-clock";
import { estaEnLaCalle, getEstadoResumen } from "@/lib/simulator";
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
import { fmtHora, fmtRelativo } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PWA_CACHE, refrescarCacheSiCambioVersion } from "@/lib/pwa";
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

/** Próximo hito de la cofradía a partir de `when` (salida, carrera o recogida). */
function proximoHito(cofradia: CofradiaResumen, when: Date): HitoFuturo | null {
  const ventana = getVentana(cofradia);
  const candidatos: { etiqueta: string; hora: Date }[] = [
    { etiqueta: "Salida de la cruz de guía", hora: ventana.salida },
    { etiqueta: "Salida del último paso", hora: ventana.salidaUltimoPaso },
    { etiqueta: "Carrera oficial · Plaza Aladro", hora: ventana.carreraInicio },
    { etiqueta: "Estación de penitencia", hora: ventana.estacion },
    { etiqueta: "Salida de la carrera oficial", hora: ventana.carreraFin },
    { etiqueta: "Recogida de la cruz", hora: ventana.recogidaCruz },
    { etiqueta: "Recogida del último paso", hora: ventana.recogida },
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
        `- ${cofradia.nombreCorto} · ${cofradia.templo} · cruz ${cofradia.horario.salida} · último paso ${cofradia.horario.salidaUltimoPaso} · recogida ${cofradia.horario.recogidaCruz} · recogida del último paso ${cofradia.horario.recogida}`,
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
  const { now, label, isDemo, day, clock } = useSimClockMinute();
  const ids = usePlanIds();
  const [montado, setMontado] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [confirmarVaciado, setConfirmarVaciado] = useState(false);
  const [guardandoOffline, setGuardandoOffline] = useState(false);
  const [enlace, setEnlace] = useState<{
    slugs: string[];
    nombres: string[];
  } | null>(null);

  useEffect(() => {
    setMontado(true);
  }, []);

  // Los enlaces profundos (#plan-sabado-santo, #itinerario-...) llegan antes
  // de que React pinte la agenda; una vez montada, los llevamos a su sitio.
  useEffect(() => {
    if (!montado || !window.location.hash) return;
    const id = decodeURIComponent(window.location.hash.slice(1));
    const destino = document.getElementById(id);
    destino?.scrollIntoView();
  }, [montado]);

  useEffect(() => {
    // Publicar desde el panel no cambia el build: sin esto, las copias offline
    // de las fichas seguirían enseñando la versión anterior indefinidamente.
    void refrescarCacheSiCambioVersion();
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
          title: "Mi Semana Santa de Jerez",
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
          ? "Esas hermandades ya estaban en Mi Semana"
          : `${nuevas.length} ${nuevas.length === 1 ? "hermandad añadida" : "hermandades añadidas"} a Mi Semana`,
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
    if (favoritas.length === 0 || guardandoOffline) return;
    setGuardandoOffline(true);
    await refrescarCacheSiCambioVersion();
    if (typeof caches === "undefined") {
      setAviso({ tono: "error", texto: "Tu navegador no permite guardar datos sin conexión." });
      setGuardandoOffline(false);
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
    } finally {
      setGuardandoOffline(false);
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

  const hayPlan = montado && favoritas.length > 0;

  return (
    <div className="space-y-8">
      {hayPlan ? (
        <header>
          <p className="eyebrow">Mi Semana · guardado en este dispositivo</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="display-title text-balance">Tu Semana Santa</h1>
              <p className="text-lead mt-2">
                {favoritas.length} {favoritas.length === 1 ? "hermandad" : "hermandades"} en{" "}
                {porDia.length} {porDia.length === 1 ? "jornada" : "jornadas"}. Lo próximo, primero.
              </p>
            </div>
            <Link href="/cofradias" className="btn-outline">
              <Church className="h-4 w-4" aria-hidden />
              Añadir hermandades
            </Link>
          </div>
        </header>
      ) : (
        <HeroFoto
          fotoId="consuelo"
          eyebrow="Mi Semana · guardado en este dispositivo"
          titulo="Tu Semana Santa, a tu manera"
          descripcion="Guarda tus hermandades y consulta la semana por días y horas. Sin cuentas: vive en tu navegador."
          compacta
          acciones={
            <Link href="/cofradias" className="btn-primary">
              <Church className="h-4 w-4" aria-hidden />
              Elegir hermandades
            </Link>
          }
        />
      )}

      {montado && enlace && (
        <Card as="section" className="border-gold-400/25 bg-gold-400/[0.05] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-2xl">
              <p className="eyebrow flex items-center gap-2">
                <Link2 className="h-4 w-4" aria-hidden />
                Plan compartido
              </p>
              <h2 className="display mt-2 text-2xl text-cream">
                {enlace.slugs.length}{" "}
                {enlace.slugs.length === 1 ? "hermandad en este enlace" : "hermandades en este enlace"}
              </h2>
              <p className="text-body mt-2">
                {nombresEnlace}. Añádelas a Mi Semana cuando quieras: el enlace no modifica nada
                hasta que lo confirmes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={aceptarEnlace} className="btn-primary">
                <Heart className="h-4 w-4" aria-hidden />
                Añadir a Mi Semana
              </button>
              <button type="button" onClick={descartarEnlace} className="btn-ghost">
                Descartar
              </button>
            </div>
          </div>
        </Card>
      )}

      {!montado ? (
        <div className="space-y-4" role="status">
          <span className="sr-only">Cargando Mi Semana</span>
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
            title="Tu Semana está vacía"
            description="Aún no has guardado ninguna hermandad. Entra en el listado, abre las fichas que te interesen y pulsa «Añadir a Mi Semana». Aquí verás tu semana ordenada con las horas de cada salida."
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

          <section className="card p-5 sm:p-6">
            <p className="eyebrow">Para empezar</p>
            <h2 className="display mt-2 text-3xl text-cream">
              Cuatro clásicos de la semana
            </h2>
            <p className="text-body mt-2">
              Añádelos con un toque y luego decide qué más quieres ver.
            </p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SUGERENCIAS.map((slug) => cofradias.find((cofradia) => cofradia.slug === slug))
                .filter((cofradia): cofradia is CofradiaResumen => Boolean(cofradia))
                .map((cofradia) => {
                  const dia = getDay(cofradia.dia);
                  return (
                    <li
                      key={cofradia.id}
                      className="stat-tile card-hover flex flex-col gap-4 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <EscudoCofradia cofradia={cofradia} tamano="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-display text-lg text-cream">
                            {cofradia.nombreCorto}
                          </p>
                          <p className="text-small truncate">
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
                            texto: `${cofradia.nombreCorto} añadida a Mi Semana`,
                          });
                        }}
                        className="btn-outline mt-auto w-full px-3"
                      >
                        <Heart className="h-4 w-4" aria-hidden />
                        Añadir a Mi Semana
                      </button>
                    </li>
                  );
                })}
            </ul>
          </section>

          <MiPuntoCard />
        </div>
      ) : (
        <div className="space-y-10">
          {/* Resumen y acciones */}
          <section className="space-y-5">
            <section
              className="card overflow-hidden border-gold-400/25 bg-gold-400/[0.055] p-5 sm:p-6"
              aria-label="Próxima cita de Mi Semana"
            >
              {proxima ? (
                <>
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold-400/15 text-gold-200 ring-1 ring-inset ring-gold-400/25">
                        <CalendarClock className="h-6 w-6" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="eyebrow">Próxima cita</p>
                          <Badge tone="gold" className="shrink-0">
                            {fmtRelativo(proxima.hito.minutos)}
                          </Badge>
                        </div>
                        <h2 className="display mt-1 text-3xl leading-tight text-cream sm:text-4xl">
                          {proxima.cofradia.nombreCorto}
                        </h2>
                        <p className="text-body mt-1.5">
                          {proxima.hito.etiqueta} ·{" "}
                          <span className="font-semibold tabular-nums text-gold-200">
                            {fmtHora(proxima.hito.hora)}
                          </span>
                        </p>
                        <p className="text-small mt-1">
                          {getDay(proxima.cofradia.dia).nombreCorto} · {proxima.cofradia.templo}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/cofradias/${proxima.cofradia.slug}`}
                        className="btn-primary"
                      >
                        Ver ficha <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                      <Link
                        href={`/mapa?cofradia=${proxima.cofradia.slug}`}
                        className="btn-outline"
                      >
                        <MapPinned className="h-4 w-4" aria-hidden />
                        En el mapa
                      </Link>
                    </div>
                  </div>
                  <div className="hairline mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-sm text-cream/80">
                    <span>
                      <strong className="font-semibold text-cream">{favoritas.length}</strong>{" "}
                      hermandades
                    </span>
                    <span>
                      <strong className="font-semibold text-cream">{porDia.length}</strong>{" "}
                      {porDia.length === 1 ? "jornada" : "jornadas"}
                    </span>
                    <a
                      href="#mi-semana-dias"
                      className="focus-ring ml-auto inline-flex min-h-11 items-center gap-1.5 font-medium text-gold-300 transition hover:text-gold-200"
                    >
                      Día a día <ArrowRight className="h-4 w-4" aria-hidden />
                    </a>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="eyebrow">Próxima cita</p>
                    <h2 className="display mt-1 text-3xl text-cream">
                      Toda la semana por delante
                    </h2>
                    <p className="text-body mt-1.5">
                      El reloj ya ha pasado por todas tus cofradías. Cambia la hora o añade otra
                      jornada.
                    </p>
                  </div>
                  <Link href="/cofradias" className="btn-outline">
                    Explorar hermandades
                  </Link>
                </div>
              )}
            </section>

            <div className="surface-strong flex flex-wrap items-center gap-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={compartir} className="btn-primary">
                  <Share2 className="h-4 w-4" aria-hidden />
                  Compartir Mi Semana
                </button>
                <a
                  href={`/api/calendario?cofradias=${favoritas.map((cofradia) => cofradia.slug).join(",")}`}
                  download="mi-plan-semana-santa-jerez.ics"
                  className="btn-ghost"
                >
                  <CalendarDays className="h-4 w-4" aria-hidden />
                  Calendario
                </a>
                <button type="button" onClick={copiarEnlace} className="btn-outline">
                  <Link2 className="h-4 w-4" aria-hidden />
                  Copiar enlace
                </button>
                <button
                  type="button"
                  onClick={guardarOffline}
                  disabled={guardandoOffline}
                  className="btn-outline"
                >
                  <Download className="h-4 w-4" aria-hidden />
                  {guardandoOffline ? "Guardando…" : "Guardar sin conexión"}
                </button>
              </div>

              <details className="group ml-auto">
                <summary className="focus-ring inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full px-4 text-sm text-cream/90 transition hover:text-cream [&::-webkit-details-marker]:hidden">
                  Más opciones
                  <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
                </summary>
                <div className="surface mt-2 flex flex-wrap items-center gap-3 p-3">
                  <button
                    type="button"
                    onClick={() => copiar(planComoTexto(favoritas, dias), "Plan en texto")}
                    className="btn-outline"
                  >
                    <ClipboardCopy className="h-4 w-4" aria-hidden />
                    Copiar texto
                  </button>
                  {confirmarVaciado ? (
                    <>
                      <button
                        type="button"
                        onClick={vaciar}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-red-400/40 bg-red-400/10 px-4 text-sm font-medium text-red-200 transition hover:bg-red-400/20"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                        Confirmar vaciado
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmarVaciado(false)}
                        className="btn-ghost"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmarVaciado(true)}
                      className="btn-ghost text-red-200/80 hover:text-red-200"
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
                    ? "flex items-center gap-2 text-sm text-emerald-300"
                    : "flex items-center gap-2 text-sm text-red-300"
                  : "sr-only"
              }
              role="status"
              aria-live="polite"
            >
              {aviso?.tono === "ok" && <Check className="h-3.5 w-3.5" aria-hidden />}
              {aviso?.texto ?? ""}
            </p>

            <p className="text-small flex items-start gap-2">
              <Clock3 className="mt-1 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
              <span>
                <span className="font-medium text-cream/90">
                  {isDemo ? "Vista previa" : "Ahora"} · {label}
                </span>
                <span className="mt-0.5 block text-cream/75">
                  Cambia la hora desde el panel de tiempo para ver las cuentas atrás.
                </span>
              </span>
            </p>
          </section>

          <MiPuntoCard />

          {/* Mi semana */}
          <section id="mi-semana-dias" className="scroll-mt-24">
            <SectionTitle
              eyebrow="Mi semana"
              title="Tus hermandades, día a día"
              description="Ordenadas por hora de salida. Cada tarjeta te dice qué está pasando y cuánto falta para el siguiente hito."
            />

            {porDia.length > 1 && (
              <nav
                aria-label="Ir a un día de Mi Semana"
                className="scroll-fade-x no-scrollbar -mx-4 mt-5 flex snap-x gap-2 overflow-x-auto px-4 pb-1"
              >
                {porDia.map((grupo) => {
                  const activo = grupo.dayId === day;
                  return (
                    <a
                      key={grupo.dayId}
                      href={`#plan-${grupo.dayId}`}
                      className={cn(
                        "focus-ring inline-flex min-h-11 shrink-0 snap-start flex-col items-start rounded-2xl border px-3.5 py-2 text-left transition",
                        activo
                          ? "border-gold-400/55 bg-gold-400/15 text-gold-200"
                          : "border-white/15 bg-white/[0.05] text-cream/85 hover:border-gold-400/35",
                      )}
                      aria-current={activo ? "date" : undefined}
                    >
                      <span className="text-xs font-medium opacity-80">
                        {fechaCorta(grupo.info.fecha)}
                      </span>
                      <span className="text-sm font-semibold">
                        {grupo.info.nombreCorto} · {grupo.cofradias.length}
                      </span>
                    </a>
                  );
                })}
              </nav>
            )}

            <div className="mt-6 space-y-10">
              {porDia.map((grupo) => {
                const siguiente = proximosDelDia(grupo.cofradias);
                const resumenTramos = resumirItinerario(grupo.itinerario);
                const paseoMin = grupo.itinerario.tramos.reduce(
                  (total, tramo) => total + (tramo.paseoMin ?? 0),
                  0,
                );
                return (
                  <section
                    key={grupo.dayId}
                    id={`plan-${grupo.dayId}`}
                    aria-labelledby={`plan-title-${grupo.dayId}`}
                    className="scroll-mt-24"
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <span
                        className="h-12 w-1.5 rounded-full"
                        style={{ backgroundColor: grupo.info.color }}
                        aria-hidden
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <h3
                            id={`plan-title-${grupo.dayId}`}
                            className="display text-3xl text-cream sm:text-4xl"
                          >
                            {grupo.info.nombre}
                          </h3>
                          <Badge tone="outline">{fechaCorta(grupo.info.fecha)}</Badge>
                          {siguiente && (
                            <Badge tone="gold">
                              <CalendarClock className="h-4 w-4" aria-hidden />
                              {fmtRelativo(siguiente.minutos)}
                            </Badge>
                          )}
                          <Link
                            href={`#itinerario-${grupo.dayId}`}
                            title="Ver los tramos a pie de este día"
                            className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-cream/85 transition hover:border-gold-400/40 hover:text-gold-200"
                          >
                            <Footprints className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                            {paseoMin > 0 ? `${paseoMin} min a pie` : "Tramos a pie"}
                            {resumenTramos.imposibles > 0 && (
                              <span className="text-red-300">
                                · {resumenTramos.imposibles}{" "}
                                {resumenTramos.imposibles === 1 ? "no llega" : "no llegan"}
                              </span>
                            )}
                          </Link>
                        </div>
                        <p className="text-small mt-1">
                          {grupo.cofradias.length}{" "}
                          {grupo.cofradias.length === 1 ? "hermandad" : "hermandades"} en Mi Semana
                        </p>
                      </div>
                    </div>

                    <ol className="mt-5 space-y-4 border-l border-white/15 pl-5 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 lg:border-l-0 lg:pl-0">
                      {grupo.cofradias.map((cofradia) => {
                        const status = getCofradiaStatus(cofradia, now);
                        const linea = getLineaControl(cofradia, now);
                        return (
                          <li key={cofradia.id} className="card card-hover relative p-5">
                            <span
                              className="absolute -left-[1.625rem] top-6 h-3 w-3 rounded-full ring-4 ring-night-950 lg:hidden"
                              style={{ backgroundColor: grupo.info.color }}
                              aria-hidden
                            />
                            <div className="flex items-start gap-4">
                              <EscudoCofradia cofradia={cofradia} tamano="sm" />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                                  <span className="rounded-full bg-gold-400/10 px-2 py-0.5 font-sans text-sm font-semibold tabular-nums text-gold-200">
                                    {cofradia.horario.salida}
                                  </span>
                                  <Link
                                    href={`/cofradias/${cofradia.slug}`}
                                    className="font-display text-xl leading-tight text-cream transition hover:text-gold-200"
                                  >
                                    {cofradia.nombreCorto}
                                  </Link>
                                  <StatusChip
                                    status={status}
                                    className="py-0.5 text-xs"
                                  />
                                </div>
                                <p className="text-small mt-1 line-clamp-2">
                                  {cofradia.templo}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => quitarDelPlan(cofradia.slug)}
                                className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-cream/90 transition hover:bg-white/5 hover:text-red-200"
                                aria-label={`Quitar ${cofradia.nombreCorto} de Mi Semana`}
                                title="Quitar de Mi Semana"
                              >
                                <X className="h-4 w-4" aria-hidden />
                              </button>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-cream/85">
                              <span>
                                Último paso{" "}
                                <span className="tabular-nums text-cream">
                                  {cofradia.horario.salidaUltimoPaso}
                                </span>
                              </span>
                              <span>
                                Recogida{" "}
                                <span className="tabular-nums text-cream">
                                  {cofradia.horario.recogida}
                                </span>
                              </span>
                              <span>
                                {cofradia.numeroPasos}{" "}
                                {cofradia.numeroPasos === 1 ? "paso" : "pasos"}
                              </span>
                            </div>

                            <div className="surface mt-4 px-4 py-3">
                              <p className="text-sm font-medium leading-snug text-cream">
                                {posicionEnPalabras(linea)}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                                <span className="text-cream/90">
                                  {linea.pasandoAhora
                                    ? linea.pasandoAhora.tipo === "recogida"
                                      ? `Recogida en curso · hasta las ${linea.pasandoAhora.horaCola}`
                                      : linea.pasandoAhora.tipo === "salida"
                                        ? `Saliendo · hasta las ${linea.pasandoAhora.horaCola}`
                                        : `Pasando por ${linea.pasandoAhora.nombreCorto} · hasta las ${linea.pasandoAhora.horaCola}`
                                    : linea.siguiente
                                      ? `Próximo control: ${linea.siguiente.nombreCorto} · ${linea.siguiente.horaCabeza}`
                                      : linea.estado === "recogida"
                                        ? "Recogida completada"
                                        : "En la calle"}
                                </span>
                                {linea.minutosParaSiguiente !== null &&
                                  linea.minutosParaSiguiente > 0 && (
                                    <span className="font-semibold text-gold-300">
                                      {fmtRelativo(linea.minutosParaSiguiente)}
                                    </span>
                                  )}
                              </div>
                              <ControlStepper linea={linea} className="mt-3" />
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                              <Link
                                href={`/cofradias/${cofradia.slug}`}
                                className="inline-flex min-h-11 items-center gap-1.5 font-medium text-gold-300 transition hover:text-gold-200"
                              >
                                Ver ficha <ArrowRight className="h-4 w-4" aria-hidden />
                              </Link>
                              <Link
                                href={`/mapa?cofradia=${cofradia.slug}`}
                                className="inline-flex min-h-11 items-center gap-1.5 text-cream/90 transition hover:text-cream"
                              >
                                <MapPinned className="h-4 w-4" aria-hidden />
                                En el mapa
                              </Link>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                );
              })}
            </div>
          </section>

          <section>
            <SectionTitle
              eyebrow="Herramientas de Mi Semana"
              title="Calendario y avisos"
              description="Suscríbete a los horarios y recibe un aviso cuando una de tus cofradías pase cerca."
            />
            <div className="mt-6 space-y-5">
              <CalendarSubscribe slugs={favoritas.map((cofradia) => cofradia.slug)} />
              <CercaDeMi favoritos={favoritas} dia={day} hora={clock} />
            </div>
          </section>

          {/* Itinerario sugerido */}
          <section>
            <SectionTitle
              eyebrow="Itinerario sugerido"
              title="Cómo moverte entre tus cofradías"
              description="Una propuesta de recorrido para cada jornada, con el paseo estimado entre templos, el margen tras cada salida y aviso cuando no llegas."
            />
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              {porDia.map((grupo) => {
                const primera = grupo.cofradias[0];
                const ultima = grupo.cofradias[grupo.cofradias.length - 1];
                const { tramos } = grupo.itinerario;
                const resumenTramos = resumirItinerario(grupo.itinerario);
                return (
                  <Card as="article" id={`itinerario-${grupo.dayId}`} key={grupo.dayId} className="scroll-mt-24 card-hover p-5 sm:p-6">
                    <div
                      className={
                        resumenTramos.imposibles > 0
                          ? "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-400/25 bg-red-400/[0.06] px-4 py-3"
                          : "flex flex-wrap items-center justify-between gap-3"
                      }
                    >
                      <h3 className="display text-2xl text-cream">{grupo.info.nombre}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="outline">{fechaCorta(grupo.info.fecha)}</Badge>
                        {resumenTramos.imposibles > 0 && (
                          <Badge tone="wine" className="text-sm">
                            {resumenTramos.imposibles}{" "}
                            {resumenTramos.imposibles === 1 ? "tramo no llega" : "tramos no llegan"}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <ol className="mt-5 space-y-3">
                      {grupo.cofradias.map((cofradia, indice) => (
                        <li key={cofradia.id} className="flex items-start gap-3">
                          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold-400/15 text-sm font-semibold text-gold-200">
                            {indice + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-base text-cream/90">
                              <span className="tabular-nums text-gold-200">
                                {cofradia.horario.salida}
                              </span>{" "}
                              · {cofradia.nombreCorto}
                            </p>
                            <p className="text-small line-clamp-2">{cofradia.templo}</p>
                          </div>
                        </li>
                      ))}
                    </ol>

                    {tramos.length > 0 && (
                      <div className="mt-6 hairline pt-5">
                        <p className="label flex flex-wrap items-center gap-2">
                          <Footprints className="h-4 w-4 text-gold-300" aria-hidden />
                          Tramos a pie
                        </p>
                        <ul className="mt-4 space-y-3">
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
                                className="stat-tile px-4 py-4"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <p className="text-base text-cream/90">
                                    <span className="font-semibold text-cream">
                                      {tramo.desde.nombreCorto}
                                    </span>{" "}
                                    →{" "}
                                    <span className="font-semibold text-cream">
                                      {tramo.hasta.nombreCorto}
                                    </span>
                                  </p>
                                  <Badge tone={tono} className="text-sm">
                                    {etiquetaVeredicto(tramo.veredicto)}
                                  </Badge>
                                </div>
                                {tramo.veredicto === "sin-datos" ? (
                                  <p className="text-small mt-2">
                                    Falta la ubicación del templo para estimar el paseo.
                                  </p>
                                ) : (
                                  <p className="text-small mt-2">
                                    {kilometros} km · ~{tramo.paseoMin} min a pie ·{" "}
                                    {tramo.disponibleMin} min entre salidas ·{" "}
                                    <span
                                      className={
                                        margen >= 10
                                          ? "font-semibold text-emerald-200"
                                          : margen >= 0
                                            ? "font-semibold text-gold-200"
                                            : "font-semibold text-red-200"
                                      }
                                    >
                                      {margen >= 0 ? "+" : "−"}
                                      {Math.abs(margen)} min de margen
                                    </span>
                                  </p>
                                )}
                                <Link
                                  href={`/rutas?from=${tramo.desde.temploId}&to=${tramo.hasta.temploId}&modo=peatonal`}
                                  className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-gold-300 transition hover:text-gold-200"
                                >
                                  <Route className="h-4 w-4" aria-hidden />
                                  Calcular ruta real
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    <p className="text-body mt-5">
                      {grupo.cofradias.length === 1
                        ? `Dedícale la jornada a ${primera.nombreCorto}: la cruz de guía sale de ${primera.templo} a las ${primera.horario.salida} y el último paso se recoge a las ${primera.horario.recogida}.`
                        : `Empieza con la cruz de ${primera.nombreCorto} a las ${primera.horario.salida} y cierra con el último paso de ${ultima.nombreCorto} hacia las ${ultima.horario.recogida}. Calcula el paseo entre templos y guarda margen por los cortes de calle.`}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <Link href="/rutas" className="btn-outline">
                        <Route className="h-4 w-4" aria-hidden />
                        Planificar ruta
                      </Link>
                      <Link
                        href={`/mapa?cofradia=${primera.slug}`}
                        className="btn-ghost"
                      >
                        <MapPinned className="h-4 w-4" aria-hidden />
                        Abrir el mapa
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
            <div className="surface mt-5 flex flex-wrap items-center justify-between gap-4 p-5">
              <p className="text-body flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" aria-hidden />
                Los recorridos y horarios parten del programa de 2026 aplicado a 2027. Los tramos a
                pie son una estimación prudente (línea recta × 1,3 a 4,2 km/h) y no incluyen esperas
                ni cortes: abre la ruta real el mismo día para el cálculo con calles.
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
