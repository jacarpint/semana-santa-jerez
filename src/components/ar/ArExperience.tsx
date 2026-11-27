"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  Play,
  Smartphone,
  Sun,
  X,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import {
  evaluarSoporteAR,
  mensajeSoporteAR,
  type EstadoAR,
} from "@/lib/ar/support";
import { PasoPreview } from "./PasoPreview";

/**
 * Prototipo de AR: detecta WebXR, lanza la sesión bajo demanda y muestra una
 * previsualización 3D cuando no hay soporte. three.js se carga solo al pulsar
 * o al montar la previsualización, nunca en SSR.
 */
export function ArExperience({
  modeloUrl = "/models/paso-demo.gltf",
  nombre,
  pasoNombre,
  creditos,
}: {
  modeloUrl?: string;
  nombre?: string;
  pasoNombre?: string;
  creditos?: string;
}) {
  const [estado, setEstado] = useState<EstadoAR>("comprobando");
  const [iniciando, setIniciando] = useState(false);
  const [activo, setActivo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const contenedor = useRef<HTMLDivElement>(null);
  const sesion = useRef<{ terminar: () => Promise<void> } | null>(null);

  useEffect(() => {
    let cancelado = false;
    if (typeof window === "undefined") return;

    if (!window.isSecureContext) {
      setEstado("inseguro");
      return;
    }
    if (!navigator.xr) {
      setEstado("no-soportado");
      return;
    }

    navigator.xr
      .isSessionSupported("immersive-ar")
      .then((soportado) => {
        if (!cancelado) setEstado(soportado ? "disponible" : "no-soportado");
      })
      .catch(() => {
        if (!cancelado) setEstado("error");
      });

    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      void sesion.current?.terminar();
    };
  }, []);

  const iniciar = useCallback(async () => {
    if (!contenedor.current || estado !== "disponible" || iniciando) return;
    setIniciando(true);
    setError(null);
    try {
      const { iniciarAR } = await import("@/lib/ar/webxr");
      sesion.current = await iniciarAR({
        contenedor: contenedor.current,
        modeloUrl,
        onFin: () => setActivo(false),
        onError: (mensaje) => setError(mensaje),
      });
      setActivo(true);
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : "No se pudo iniciar la sesión de AR.",
      );
      setEstado("error");
    } finally {
      setIniciando(false);
    }
  }, [estado, iniciando, modeloUrl]);

  const salir = useCallback(async () => {
    try {
      await sesion.current?.terminar();
    } finally {
      sesion.current = null;
      setActivo(false);
    }
  }, []);

  const mensaje = mensajeSoporteAR(estado);
  const disponible = estado === "disponible";

  return (
    <div className="space-y-6">
      <div ref={contenedor} className="pointer-events-none fixed inset-0 z-[60]" aria-hidden />

      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-400/10 text-gold-200 ring-1 ring-gold-400/20">
              {estado === "comprobando" || iniciando ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              ) : (
                <Smartphone className="h-5 w-5" aria-hidden />
              )}
            </span>
            <div>
              <p className="flex flex-wrap items-center gap-2 font-display text-xl text-cream">
                {mensaje.titulo}
                <Badge tone={disponible ? "green" : "outline"}>WebXR</Badge>
              </p>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-cream/55">
                {mensaje.descripcion}
              </p>
              {(nombre || pasoNombre) && (
                <p className="mt-1 text-xs text-gold-200/90">
                  {pasoNombre ?? "Paso"} · {nombre ?? "hermandad seleccionada"}
                </p>
              )}
            </div>
          </div>

          {disponible && !activo && (
            <button
              type="button"
              onClick={iniciar}
              disabled={iniciando}
              className="btn-primary text-xs"
            >
              {iniciando ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                  Abriendo cámara…
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden />
                  Iniciar AR
                </>
              )}
            </button>
          )}

          {activo && (
            <button type="button" onClick={() => void salir()} className="btn-outline text-xs">
              <X className="h-3.5 w-3.5" aria-hidden />
              Salir de la AR
            </button>
          )}
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2 text-xs leading-relaxed text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        <ul className="grid gap-2 border-t border-white/[0.06] pt-3 text-[0.6875rem] leading-relaxed text-cream/50 sm:grid-cols-3">
          <li className="flex items-start gap-1.5">
            <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300/80" aria-hidden />
            Android con Chrome actualizado y WebXR.
          </li>
          <li className="flex items-start gap-1.5">
            <Sun className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300/80" aria-hidden />
            Luz suficiente y una superficie plana.
          </li>
          <li className="flex items-start gap-1.5">
            <Play className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300/80" aria-hidden />
            Toca el suelo para colocar el paso.
          </li>
        </ul>

        {creditos && (
          <p className="text-[0.625rem] leading-relaxed text-cream/40">
            Modelo: {creditos} · pieza de demostración
          </p>
        )}

        {activo && (
          <p className="text-[0.6875rem] leading-relaxed text-cream/45">
            La sesión está activa. También puedes salir con el gesto de atrás o el botón de
            cerrar del sistema.
          </p>
        )}
      </Card>

      <section aria-labelledby="previsualizacion" className="space-y-3">
        <div>
          <h2 id="previsualizacion" className="font-display text-2xl text-cream">
            Previsualización 3D
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-cream/55">
            Sin gafas ni AR: gira el paso con el ratón o el dedo. Es el mismo modelo glTF que se
            coloca en la calle.
          </p>
        </div>
        <PasoPreview
          modeloUrl={modeloUrl}
          etiqueta={pasoNombre ? `${pasoNombre} · ${nombre ?? ""}` : undefined}
        />
      </section>
    </div>
  );
}
