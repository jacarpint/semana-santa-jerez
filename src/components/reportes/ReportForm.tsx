"use client";

import { useState } from "react";
import { LocateFixed, Send, ShieldCheck } from "lucide-react";
import { TIPOS_REPORTE } from "@/lib/reportes";
import type { TipoReporte } from "@/lib/types";

export interface PuntoOpcion {
  id: string;
  nombre: string;
  tipo: string;
}

const MAX = 240;

export function ReportForm({ puntos }: { puntos: PuntoOpcion[] }) {
  const [tipo, setTipo] = useState<TipoReporte>("corte");
  const [descripcion, setDescripcion] = useState("");
  const [puntoId, setPuntoId] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [ubicacion, setUbicacion] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const usarUbicacion = () => {
    setError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setUbicacion("Este navegador no permite compartir la ubicación.");
      return;
    }
    setUbicacion("Obteniendo ubicación…");
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setCoords({ lat: posicion.coords.latitude, lon: posicion.coords.longitude });
        setPuntoId("");
        setUbicacion("Ubicación añadida al aviso.");
      },
      () => setUbicacion("No se pudo obtener la ubicación. Elige un punto del mapa."),
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const enviar = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMensaje(null);

    const texto = descripcion.trim();
    if (texto.length < 10) {
      setError("Cuéntanos un poco más: mínimo 10 caracteres.");
      return;
    }
    if (!puntoId && !coords) {
      setError("Elige un punto del mapa o comparte tu ubicación.");
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo,
          descripcion: texto,
          ...(puntoId ? { puntoId } : {}),
          ...(coords ? { lat: coords.lat, lon: coords.lon } : {}),
        }),
      });
      const datos = (await respuesta.json().catch(() => null)) as
        | { mensaje?: string; error?: string; detalles?: string[] }
        | null;
      if (!respuesta.ok) {
        setError(
          [datos?.error ?? "No se pudo enviar el aviso.", ...(datos?.detalles ?? [])]
            .filter(Boolean)
            .join(" "),
        );
        return;
      }
      setMensaje(datos?.mensaje ?? "Aviso recibido. Se publicará tras revisarlo.");
      setDescripcion("");
      setPuntoId("");
      setCoords(null);
      setUbicacion(null);
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div>
        <label htmlFor="tipo-reporte" className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
          ¿Qué quieres avisar?
        </label>
        <select
          id="tipo-reporte"
          value={tipo}
          onChange={(event) => setTipo(event.target.value as TipoReporte)}
          className="w-full rounded-xl border border-white/10 bg-night-950/80 px-3 py-2.5 text-sm text-cream outline-none focus:border-gold-400/50"
        >
          {Object.entries(TIPOS_REPORTE).map(([valor, info]) => (
            <option key={valor} value={valor}>
              {info.nombre}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[0.6875rem] leading-relaxed text-cream/50">
          {TIPOS_REPORTE[tipo].descripcion}
        </p>
      </div>

      <div>
        <label htmlFor="descripcion-reporte" className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
          Cuéntanos qué pasa
        </label>
        <textarea
          id="descripcion-reporte"
          value={descripcion}
          onChange={(event) => setDescripcion(event.target.value.slice(0, MAX))}
          rows={3}
          placeholder="Ejemplo: la calle está cortada y no dejan pasar hacia la plaza."
          className="w-full resize-y rounded-xl border border-white/10 bg-night-950/80 px-3 py-2 text-sm leading-relaxed text-cream outline-none focus:border-gold-400/50"
        />
        <p className="mt-1 text-right text-[0.625rem] tabular-nums text-cream/40">
          {descripcion.length}/{MAX}
        </p>
      </div>

      <div>
        <label htmlFor="punto-reporte" className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
          ¿Dónde?
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            id="punto-reporte"
            value={puntoId}
            onChange={(event) => {
              setPuntoId(event.target.value);
              setCoords(null);
              setUbicacion(null);
            }}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-night-950/80 px-3 py-2.5 text-sm text-cream outline-none focus:border-gold-400/50"
          >
            <option value="">Elige un punto del mapa</option>
            {puntos.map((punto) => (
              <option key={punto.id} value={punto.id}>
                {punto.nombre}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={usarUbicacion}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-xs font-medium text-cream transition hover:border-gold-400/40"
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden />
            Usar mi ubicación
          </button>
        </div>
        {coords && (
          <p className="mt-1 text-[0.6875rem] text-emerald-300">
            Ubicación: {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}
          </p>
        )}
        {ubicacion && <p className="mt-1 text-[0.6875rem] text-cream/55">{ubicacion}</p>}
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 text-[0.6875rem] leading-relaxed text-cream/50">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-300/80" aria-hidden />
        <span>
          Los avisos son anónimos y se revisan antes de publicarse. No sustituyen a los servicios de
          emergencia: si hay peligro, llama al <strong className="text-cream/80">112</strong>.
        </span>
      </div>

      <div role="alert" aria-live="assertive">
        {error && (
          <p className="rounded-xl border border-red-400/30 bg-red-400/[0.08] px-3 py-2 text-xs text-red-100">
            {error}
          </p>
        )}
      </div>
      <div role="status" aria-live="polite">
        {mensaje && (
          <p className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-2 text-xs text-emerald-100">
            {mensaje}
          </p>
        )}
      </div>

      <button type="submit" disabled={enviando} className="btn-primary w-full justify-center text-sm disabled:opacity-60">
        <Send className="h-4 w-4" aria-hidden />
        {enviando ? "Enviando…" : "Enviar aviso"}
      </button>
    </form>
  );
}
