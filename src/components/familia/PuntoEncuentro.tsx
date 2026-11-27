"use client";

/**
 * Punto de encuentro familiar.
 *
 * Acuerda un sitio y una hora y los codifica en el enlace de esta misma página
 * (`/familia?punto=…`). Así el acuerdo viaja por WhatsApp sin cuentas ni
 * servidor: quien abre el enlace ve el mismo punto, la hora y un acceso directo
 * al mapa.
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Copy, MapPinned, Share2, Users } from "lucide-react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useSimClock } from "@/lib/sim-clock";
import {
  MAX_ETIQUETA,
  enlacePuntoEncuentro,
  horaDeEncuentroValida,
  leerPuntoDeUrl,
  urlSinPuntoEncuentro,
  type PuntoEncuentro as Acuerdo,
} from "@/lib/meeting-point";

export interface PuntoEncuentroOpcion {
  id: string;
  nombre: string;
}

export function PuntoEncuentro({ puntos }: { puntos: readonly PuntoEncuentroOpcion[] }) {
  const { clock } = useSimClock();
  const [puntoId, setPuntoId] = useState(puntos[0]?.id ?? "");
  const [hora, setHora] = useState("");
  const [etiqueta, setEtiqueta] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [acordado, setAcordado] = useState<Acuerdo | null>(null);
  const [origen, setOrigen] = useState<string | null>(null);
  const [puedeCompartir, setPuedeCompartir] = useState(false);

  useEffect(() => {
    setOrigen(window.location.origin);
    setPuedeCompartir(typeof navigator.share === "function");

    // Enlace recibido: se rellena el formulario con lo que acordó la otra parte.
    const compartido = leerPuntoDeUrl(window.location.href);
    if (compartido) {
      setAcordado(compartido);
      setPuntoId(compartido.puntoId);
      setHora(compartido.hora);
      setEtiqueta(compartido.etiqueta);
    }
  }, []);

  // La hora inicial es la del reloj de la app. Se fija una sola vez para no
  // pisar lo que escriba la persona cuando el reloj avance.
  useEffect(() => {
    setHora((actual) => (actual ? actual : clock));
  }, [clock]);

  const nombreDe = (id: string) => puntos.find((punto) => punto.id === id)?.nombre ?? id;
  const nombrePunto = nombreDe(puntoId);

  // Si el enlace recibido trae un punto que no está en la lista corta, se
  // añade como opción para que el formulario muestre lo que se acordó.
  const opciones = useMemo(
    () =>
      puntoId && !puntos.some((punto) => punto.id === puntoId)
        ? [...puntos, { id: puntoId, nombre: puntoId }]
        : puntos,
    [puntos, puntoId],
  );

  const enlace = useMemo(() => {
    if (!origen || !puntoId || !horaDeEncuentroValida(hora)) return null;
    try {
      return enlacePuntoEncuentro(origen, { puntoId, hora, etiqueta: etiqueta.trim() });
    } catch {
      // Un enlace que no se puede volver a leer no merece compartirse.
      return null;
    }
  }, [origen, puntoId, hora, etiqueta]);

  const copiar = async () => {
    if (!enlace) {
      setAviso("Elige un sitio y una hora válida para crear el enlace.");
      return;
    }
    try {
      await navigator.clipboard.writeText(enlace);
      setAviso("Enlace copiado");
    } catch {
      setAviso("No se pudo copiar. Selecciona el enlace de la caja y cópialo a mano.");
    }
  };

  const compartir = async () => {
    if (!enlace) {
      setAviso("Elige un sitio y una hora válida para crear el enlace.");
      return;
    }
    if (typeof navigator.share !== "function") {
      await copiar();
      return;
    }
    try {
      await navigator.share({
        title: "Punto de encuentro",
        text: `Quedamos a las ${hora} en ${nombrePunto}.`,
        url: enlace,
      });
      setAviso("Enlace compartido");
    } catch (error) {
      // Cancelar el diálogo del sistema no es un error.
      if (error instanceof DOMException && error.name === "AbortError") return;
      await copiar();
    }
  };

  const quitar = () => {
    // No recargamos: el enlace deja de mostrar el punto, nada más.
    window.history.replaceState(null, "", urlSinPuntoEncuentro(window.location.href));
    setAcordado(null);
    setAviso("Punto de encuentro quitado del enlace");
  };

  return (
    <div className="space-y-4">
      {acordado && (
        <Card className="space-y-3 border-gold-400/25 bg-gold-400/[0.06]">
          <p className="eyebrow flex items-center gap-2">
            <Users className="h-3.5 w-3.5" aria-hidden />
            Punto de encuentro acordado
          </p>
          <div>
            <p className="font-display text-xl text-cream">
              {acordado.etiqueta || nombreDe(acordado.puntoId)}
            </p>
            <p className="mt-1 text-sm text-cream/60">
              A las {acordado.hora} · {nombreDe(acordado.puntoId)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/mapa?point=${encodeURIComponent(acordado.puntoId)}`}
              className="btn-outline min-h-11 text-xs"
            >
              <MapPinned className="h-3.5 w-3.5" aria-hidden />
              Ver el punto en el mapa
            </Link>
            <button
              type="button"
              onClick={quitar}
              className="btn-ghost min-h-11 text-xs text-cream/70"
            >
              Quitar este punto
            </button>
          </div>
        </Card>
      )}

      <Card className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_9rem_minmax(0,1fr)]">
          <div>
            <label
              htmlFor="punto-encuentro-sitio"
              className="block text-[0.6875rem] font-medium text-cream/60"
            >
              Sitio
            </label>
            <select
              id="punto-encuentro-sitio"
              value={puntoId}
              onChange={(evento) => setPuntoId(evento.target.value)}
              className="field mt-1 min-h-11"
            >
              {opciones.map((punto) => (
                <option key={punto.id} value={punto.id}>
                  {punto.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="punto-encuentro-hora"
              className="block text-[0.6875rem] font-medium text-cream/60"
            >
              Hora
            </label>
            <input
              id="punto-encuentro-hora"
              type="time"
              value={hora}
              onChange={(evento) => setHora(evento.target.value)}
              className="field mt-1 min-h-11 tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="punto-encuentro-etiqueta"
              className="block text-[0.6875rem] font-medium text-cream/60"
            >
              Etiqueta (opcional)
            </label>
            <input
              id="punto-encuentro-etiqueta"
              type="text"
              value={etiqueta}
              maxLength={MAX_ETIQUETA}
              onChange={(evento) => setEtiqueta(evento.target.value)}
              placeholder={`${nombrePunto}, junto a la fuente`}
              className="field mt-1 min-h-11"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="punto-encuentro-enlace"
            className="block text-[0.6875rem] font-medium text-cream/60"
          >
            Enlace para compartir
          </label>
          <input
            id="punto-encuentro-enlace"
            type="text"
            readOnly
            value={enlace ?? ""}
            placeholder="Elige un sitio y una hora para generar el enlace"
            className="field mt-1 min-h-11 text-[0.6875rem] text-cream/80"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copiar}
            disabled={!enlace}
            className="btn-primary min-h-11 text-xs disabled:opacity-60"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden />
            Copiar enlace
          </button>
          {puedeCompartir && (
            <button
              type="button"
              onClick={compartir}
              disabled={!enlace}
              className="btn-outline min-h-11 text-xs disabled:opacity-60"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden />
              Compartir
            </button>
          )}
          <p
            role="status"
            aria-live="polite"
            className={cn("text-[0.6875rem]", aviso ? "text-emerald-300" : "sr-only")}
          >
            {aviso ?? ""}
          </p>
        </div>

        <p className="text-[0.6875rem] leading-relaxed text-cream/60">
          El enlace guarda solo el sitio, la hora y la etiqueta: no hay cuentas ni se envía nada a
          ningún servidor.
        </p>
      </Card>
    </div>
  );
}
