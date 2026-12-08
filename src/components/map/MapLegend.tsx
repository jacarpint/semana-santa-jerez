"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Layers, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  COLOR_CARRERA,
  COLOR_CORTE_DINAMICO,
  COLOR_CORTE_FIJO,
  COLORES_RUTA,
} from "@/lib/map/palette";
import { ESTILOS_MAPA } from "./estilos";
import type { CapasVisibles } from "@/lib/map-view/capas";
import type { Cofradia } from "@/lib/types";
import { ContenidoCofradias } from "./CofradiaLegend";

type MuestraTipo =
  | "linea"
  | "cabeza"
  | "paso"
  | "nazareno"
  | "cola"
  | "corte"
  | "carrera"
  | "templo"
  | "servicio"
  | "pmr"
  | "punto"
  | "radar"
  | "viento";

interface FilaCapa {
  clave: keyof CapasVisibles;
  etiqueta: string;
  muestra: MuestraTipo;
}

const FILAS: FilaCapa[] = [
  { clave: "cortejo", etiqueta: "Cortejos en la calle", muestra: "cabeza" },
  { clave: "recorridos", etiqueta: "Recorridos de hermandades", muestra: "linea" },
  { clave: "carrera", etiqueta: "Carrera oficial", muestra: "carrera" },
  { clave: "cortes", etiqueta: "Cortes de calle", muestra: "corte" },
  { clave: "puntos", etiqueta: "Puntos recomendados", muestra: "punto" },
  { clave: "templos", etiqueta: "Templos", muestra: "templo" },
  { clave: "servicios", etiqueta: "Servicios y desfibriladores", muestra: "servicio" },
  { clave: "pmr", etiqueta: "Zonas y aparcamientos PMR", muestra: "pmr" },
  { clave: "radar", etiqueta: "Radar de lluvia (AEMET)", muestra: "radar" },
  { clave: "viento", etiqueta: "Viento (Open-Meteo)", muestra: "viento" },
];

const FILA_POR_CLAVE = new Map(FILAS.map((fila) => [fila.clave, fila]));

/** Las capas se agrupan por la pregunta que resuelven, no por orden técnico. */
const GRUPOS: { titulo: string; claves: (keyof CapasVisibles)[] }[] = [
  { titulo: "Cortejos", claves: ["cortejo", "recorridos"] },
  { titulo: "Calles y cortes", claves: ["carrera", "cortes"] },
  { titulo: "Puntos y servicios", claves: ["puntos", "templos", "servicios", "pmr"] },
  { titulo: "Meteo", claves: ["radar", "viento"] },
];

const LEYENDA: { tipo: MuestraTipo; etiqueta: string }[] = [
  { tipo: "cabeza", etiqueta: "Cruz de guía (cabeza)" },
  { tipo: "paso", etiqueta: "Pasos del cortejo" },
  { tipo: "nazareno", etiqueta: "Nazarenos" },
  { tipo: "cola", etiqueta: "Último paso (cola)" },
  { tipo: "linea", etiqueta: "Recorrido pendiente" },
  { tipo: "carrera", etiqueta: "Carrera oficial" },
  { tipo: "corte", etiqueta: "Cortes de calle" },
  { tipo: "punto", etiqueta: "Punto recomendado" },
  { tipo: "templo", etiqueta: "Templo" },
  { tipo: "servicio", etiqueta: "Servicio / desfibrilador" },
  { tipo: "pmr", etiqueta: "Punto PMR" },
  { tipo: "radar", etiqueta: "Radar observado (AEMET)" },
  { tipo: "viento", etiqueta: "Viento (hacia dónde sopla)" },
];

export function cuentaCapasActivas(capas: CapasVisibles): number {
  return Object.values(capas).filter(Boolean).length;
}

function Muestra({ tipo }: { tipo: MuestraTipo }) {
  if (tipo === "linea")
    return (
      <span
        className="h-0.5 w-5 rounded-full"
        style={{
          background: `linear-gradient(90deg, ${COLORES_RUTA[0]}, ${COLORES_RUTA[1]}, ${COLORES_RUTA[2]})`,
        }}
        aria-hidden
      />
    );
  if (tipo === "carrera")
    return (
      <span
        className="h-0.5 w-5 border-t-2 border-dashed"
        style={{ borderColor: COLOR_CARRERA }}
        aria-hidden
      />
    );
  if (tipo === "corte")
    return (
      <span className="flex items-center gap-0.5" aria-hidden>
        <span
          className="h-0.5 w-2.5 rounded-full"
          style={{ backgroundColor: COLOR_CORTE_FIJO }}
        />
        <span
          className="h-0.5 w-2.5 border-t-2 border-dashed"
          style={{ borderColor: COLOR_CORTE_DINAMICO }}
        />
      </span>
    );
  if (tipo === "cabeza")
    return (
      <span className="relative grid h-3.5 w-3.5 place-items-center" aria-hidden>
        <span
          className="absolute inset-0 rounded-full opacity-25"
          style={{ backgroundColor: COLOR_CARRERA }}
        />
        <span
          className="h-2 w-2 rounded-full border-2 border-night-950"
          style={{ backgroundColor: COLOR_CARRERA }}
        />
      </span>
    );
  if (tipo === "paso")
    return (
      <span
        className="h-2.5 w-2.5 rounded-full border border-night-950"
        style={{
          background: `conic-gradient(${COLORES_RUTA[0]}, ${COLORES_RUTA[1]}, ${COLORES_RUTA[2]}, ${COLORES_RUTA[3]}, ${COLORES_RUTA[0]})`,
        }}
        aria-hidden
      />
    );
  if (tipo === "nazareno")
    return (
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{
          background: `conic-gradient(${COLORES_RUTA[4]}, ${COLORES_RUTA[5]}, ${COLORES_RUTA[6]}, ${COLORES_RUTA[4]})`,
        }}
        aria-hidden
      />
    );
  if (tipo === "cola")
    return (
      <span className="h-2 w-2 rounded-full border border-night-950 bg-cream" aria-hidden />
    );
  if (tipo === "templo")
    return <span className="h-2.5 w-2.5 rounded-full border border-plum-300 bg-plum-500" aria-hidden />;
  if (tipo === "servicio")
    return <span className="h-2.5 w-2.5 rounded-full border border-sky-300 bg-sky-500" aria-hidden />;
  if (tipo === "pmr")
    return (
      <span
        className="h-2.5 w-2.5 rounded-full border border-violet-300"
        style={{ backgroundColor: "#a78bfa" }}
        aria-hidden
      />
    );
  if (tipo === "punto")
    return (
      <span
        className="h-2.5 w-2.5 rotate-45 rounded-[2px] border border-plum-300"
        style={{ backgroundColor: "#70429f" }}
        aria-hidden
      />
    );
  if (tipo === "radar")
    return (
      <span
        className="h-2.5 w-2.5 rounded-[2px]"
        style={{ background: "linear-gradient(135deg, #7dd3fc, #22d3ee, #a3e635, #facc15, #fb923c, #ef4444)" }}
        aria-hidden
      />
    );
  if (tipo === "viento")
    return (
      <span className="relative h-2.5 w-5" aria-hidden>
        <span className="absolute left-0 top-1/2 h-0.5 w-4 -translate-y-1/2 rounded-full bg-gold-300" />
        <span className="absolute right-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 border-r-2 border-t-2 border-gold-300" />
      </span>
    );
  return (
    <span
      className="h-2 w-2 rounded-full"
      style={{ backgroundColor: COLOR_CARRERA, boxShadow: `0 0 6px 1px ${COLOR_CARRERA}80` }}
      aria-hidden
    />
  );
}

/** Interruptor de una capa: 44 px de alto y estado legible sin abrir nada. */
function FilaInterruptor({
  fila,
  activa,
  onToggle,
}: {
  fila: FilaCapa;
  activa: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={activa}
      className="focus-ring flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left transition hover:bg-white/[0.06]"
    >
      <Muestra tipo={fila.muestra} />
      <span
        className={cn(
          "flex-1 text-sm leading-tight",
          activa ? "text-cream/90" : "text-cream/55 line-through",
        )}
      >
        {fila.etiqueta}
      </span>
      <span
        aria-hidden
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full border transition",
          activa
            ? "border-gold-400/60 bg-gold-400/70"
            : "border-white/25 bg-white/[0.08]",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-3.5 w-3.5 rounded-full transition-[left,background-color]",
            activa ? "left-[1.125rem] bg-night-950" : "left-0.5 bg-cream/70",
          )}
        />
      </span>
    </button>
  );
}

/** Contenido compartido por el panel de escritorio y la pestaña «Capas». */
function ContenidoCapas({
  capas,
  onToggle,
  estiloIndex,
  onEstilo,
  vista3d,
  onVista3d,
  cofradias = [],
  ocultas = [],
  onAlternar,
  onRestablecer,
  idCofradias,
}: {
  capas: CapasVisibles;
  onToggle: (clave: keyof CapasVisibles) => void;
  estiloIndex: number;
  onEstilo: (indice: number) => void;
  vista3d: boolean;
  onVista3d?: (activo: boolean) => void;
  cofradias?: Cofradia[];
  ocultas?: string[];
  onAlternar?: (id: string) => void;
  onRestablecer?: () => void;
  idCofradias?: string;
}) {
  const estiloActivo = ESTILOS_MAPA[estiloIndex] ?? ESTILOS_MAPA[0];
  const activas = cuentaCapasActivas(capas);
  const total = FILAS.length;

  return (
    <div className="space-y-4">
      <section aria-label="Capas del mapa">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">Capas</p>
          <span className="rounded-full border border-white/15 px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-cream/75">
            {activas} de {total} activas
          </span>
        </div>

        <div className="mt-2 space-y-3">
          {GRUPOS.map((grupo) => (
            <div key={grupo.titulo}>
              <p className="px-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-cream/55">
                {grupo.titulo}
              </p>
              <ul className="mt-0.5 space-y-0.5">
                {grupo.claves.map((clave) => {
                  const fila = FILA_POR_CLAVE.get(clave);
                  if (!fila) return null;
                  return (
                    <li key={clave}>
                      <FilaInterruptor
                        fila={fila}
                        activa={capas[clave]}
                        onToggle={() => onToggle(clave)}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {onRestablecer && (
          <button
            type="button"
            onClick={onRestablecer}
            className="focus-ring mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-medium text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
          >
            <RotateCcw className="h-4 w-4 text-gold-300" aria-hidden />
            Restablecer capas
          </button>
        )}
      </section>

      <div className="divider" />

      {onVista3d && (
        <>
          <section aria-label="Vista 3D">
            <p className="eyebrow">Vista 3D</p>
            <p className="text-small mt-1.5">
              {vista3d
                ? "Los edificios son las huellas reales de OpenStreetMap, extruidas a su altura. Inclina y gira el mapa para recorrer las calles."
                : "Levanta el caserío real de Jerez sobre el mapa. Sin claves ni geometría inventada."}
            </p>
            <button
              type="button"
              onClick={() => onVista3d(!vista3d)}
              aria-pressed={vista3d}
              className="btn-outline mt-2 min-h-11 px-4"
            >
              <Box className="h-4 w-4" aria-hidden />
              {vista3d ? "Volver al mapa 2D" : "Ver la ciudad en 3D"}
            </button>
          </section>
          <div className="divider" />
        </>
      )}

      <section aria-label="Mapa base">
        <p className="eyebrow">Mapa base</p>
        <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Estilo del mapa base">
          {ESTILOS_MAPA.map((estilo, indice) => (
            <button
              key={estilo.id}
              type="button"
              onClick={() => onEstilo(indice)}
              aria-pressed={indice === estiloIndex}
              className={cn(
                "focus-ring min-h-11 rounded-xl border px-2 text-sm font-medium transition",
                indice === estiloIndex
                  ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                  : "border-white/15 bg-white/[0.04] text-cream/90 hover:text-cream",
              )}
            >
              {estilo.label}
            </button>
          ))}
        </div>
        <p className="text-small mt-2">
          {estiloActivo.label}. Si un estilo público no carga, la app cambia sola al siguiente.
        </p>
      </section>

      {cofradias.length > 0 && onAlternar && (
        <>
          <div className="divider" />
          <ContenidoCofradias
            id={idCofradias}
            cofradias={cofradias}
            ocultas={ocultas}
            onToggle={onAlternar}
          />
        </>
      )}

      <div className="divider" />

      <section aria-label="Leyenda">
        <p className="eyebrow">Leyenda</p>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-[0.75rem] leading-tight text-cream/85">
          {LEYENDA.map((item) => (
            <li key={item.etiqueta} className="flex items-center gap-2">
              <Muestra tipo={item.tipo} />
              <span className="min-w-0">{item.etiqueta}</span>
            </li>
          ))}
        </ul>
        <p className="text-small mt-2.5">
          La ruta más brillante es la cofradía seleccionada. Solo el tramo que ocupa ahora el
          cortejo, sus pasos y los puntos responden al toque. Las posiciones son estimadas a
          partir del horario, no GPS.
        </p>
      </section>
    </div>
  );
}

export function MapLegend({
  capas,
  onToggle,
  estiloIndex,
  onEstilo,
  vista3d = false,
  onVista3d,
  cofradias = [],
  ocultas = [],
  onAlternar,
  onRestablecer,
  className,
  /** En la hoja del mapa se muestra siempre abierto, sin botón flotante. */
  inline = false,
}: {
  capas: CapasVisibles;
  onToggle: (clave: keyof CapasVisibles) => void;
  estiloIndex: number;
  onEstilo: (indice: number) => void;
  vista3d?: boolean;
  onVista3d?: (activo: boolean) => void;
  cofradias?: Cofradia[];
  ocultas?: string[];
  onAlternar?: (id: string) => void;
  onRestablecer?: () => void;
  className?: string;
  inline?: boolean;
}) {
  const [abierta, setAbierta] = useState(false);
  const botonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const activas = cuentaCapasActivas(capas);

  // El panel flotante se cierra con Escape o tocando fuera, como un popover.
  useEffect(() => {
    if (!abierta || inline) return;
    const alPulsar = (evento: PointerEvent) => {
      const destino = evento.target as Node | null;
      if (!destino) return;
      if (panelRef.current?.contains(destino) || botonRef.current?.contains(destino)) return;
      setAbierta(false);
    };
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      setAbierta(false);
      botonRef.current?.focus();
    };
    document.addEventListener("pointerdown", alPulsar);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("pointerdown", alPulsar);
      document.removeEventListener("keydown", alTeclear);
    };
  }, [abierta, inline]);

  if (inline) {
    return (
      <div className={cn("w-full", className)}>
        <ContenidoCapas
          capas={capas}
          onToggle={onToggle}
          estiloIndex={estiloIndex}
          onEstilo={onEstilo}
          vista3d={vista3d}
          onVista3d={onVista3d}
          cofradias={cofradias}
          ocultas={ocultas}
          onAlternar={onAlternar}
          onRestablecer={onRestablecer}
          idCofradias="leyenda-cofradias-movil"
        />
      </div>
    );
  }

  return (
    <div className={cn("relative flex w-full flex-col items-end gap-2", className)}>
      <div className="flex items-center gap-2">
        {onVista3d && (
          <button
            type="button"
            onClick={() => onVista3d(!vista3d)}
            aria-label="Ciudad en 3D"
            aria-pressed={vista3d}
            title={vista3d ? "Volver al mapa en 2D" : "Ver los edificios de Jerez en 3D"}
            className={cn(
              "focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-lg shadow-black/40 backdrop-blur transition",
              vista3d
                ? "border-gold-400/50 bg-gold-400/20 text-gold-100"
                : "border-white/15 bg-night-900/95 text-cream/90 hover:border-gold-400/40 hover:text-cream",
            )}
          >
            <Box className="h-4 w-4" aria-hidden />
            3D
          </button>
        )}
        <button
          ref={botonRef}
          type="button"
          onClick={() => setAbierta((valor) => !valor)}
          aria-expanded={abierta}
          aria-controls="mapa-capas-panel"
          title="Ver y activar las capas del mapa"
          className={cn(
            "focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-lg shadow-black/40 backdrop-blur transition",
            abierta
              ? "border-gold-400/45 bg-gold-400/15 text-gold-200"
              : "border-white/15 bg-night-900/95 text-cream/90 hover:border-gold-400/40 hover:text-cream",
          )}
        >
          <Layers className="h-4 w-4" aria-hidden />
          Capas
          <span
            className={cn(
              "grid min-w-5 place-items-center rounded-full px-1 text-[0.6875rem] font-semibold tabular-nums",
              abierta ? "bg-gold-400/25 text-gold-100" : "bg-white/15 text-cream/90",
            )}
            aria-hidden
          >
            {activas}
          </span>
        </button>
      </div>

      {abierta && (
        <div
          ref={panelRef}
          id="mapa-capas-panel"
          className="surface-strong absolute right-0 top-[calc(100%+0.5rem)] z-50 max-h-[min(72vh,calc(100dvh-9rem))] w-[min(22rem,calc(100vw-3rem))] overflow-y-auto rounded-2xl border-white/15 p-4 text-sm shadow-2xl shadow-black/60"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="eyebrow">Mapa</p>
            <button
              type="button"
              onClick={() => {
                setAbierta(false);
                botonRef.current?.focus();
              }}
              className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/90 transition hover:bg-white/5 hover:text-cream"
              aria-label="Cerrar el panel de capas"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <ContenidoCapas
            capas={capas}
            onToggle={onToggle}
            estiloIndex={estiloIndex}
            onEstilo={onEstilo}
            vista3d={vista3d}
            onVista3d={onVista3d}
            cofradias={cofradias}
            ocultas={ocultas}
            onAlternar={onAlternar}
            onRestablecer={onRestablecer}
            idCofradias="leyenda-cofradias"
          />
        </div>
      )}
    </div>
  );
}
