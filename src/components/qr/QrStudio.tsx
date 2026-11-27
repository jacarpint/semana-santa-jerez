"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, ExternalLink, QrCode } from "lucide-react";
import { cn } from "@/lib/cn";

type TipoQr = "mapa" | "cofradia" | "punto" | "plan" | "pasaporte";
type TemaQr = "oscuro" | "claro";

interface Opcion {
  id: string;
  nombre: string;
}

export function QrStudio({
  cofradias,
  puntos,
  inicial,
}: {
  cofradias: Opcion[];
  puntos: Opcion[];
  inicial?: { tipo: TipoQr; valor: string };
}) {
  const [tipo, setTipo] = useState<TipoQr>(inicial?.tipo ?? "mapa");
  const [cofradia, setCofradia] = useState(
    inicial?.tipo === "cofradia" ? inicial.valor : (cofradias[0]?.id ?? ""),
  );
  const [punto, setPunto] = useState(
    inicial?.tipo === "punto" ? inicial.valor : (puntos[0]?.id ?? ""),
  );
  const [tema, setTema] = useState<TemaQr>("claro");
  const [origen, setOrigen] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    setOrigen(window.location.origin);
  }, []);

  useEffect(() => {
    if (!copiado) return;
    const id = window.setTimeout(() => setCopiado(false), 2600);
    return () => window.clearTimeout(id);
  }, [copiado]);

  const { destino, descripcion } = useMemo(() => {
    if (tipo === "cofradia") {
      const encontrada = cofradias.find((c) => c.id === cofradia);
      return {
        destino: `/cofradias/${cofradia}`,
        descripcion: encontrada ? `Ficha de ${encontrada.nombre}` : "Ficha de hermandad",
      };
    }
    if (tipo === "punto") {
      const encontrado = puntos.find((p) => p.id === punto);
      return {
        destino: `/mapa?point=${punto}`,
        descripcion: encontrado ? `Mapa en ${encontrado.nombre}` : "Punto del mapa",
      };
    }
    if (tipo === "plan") return { destino: "/plan", descripcion: "Mi plan de Semana Santa" };
    if (tipo === "pasaporte") {
      return { destino: "/pasaporte", descripcion: "Pasaporte cofrade" };
    }
    return { destino: "/mapa", descripcion: "Mapa en vivo de la Semana Santa" };
  }, [tipo, cofradia, punto, cofradias, puntos]);

  const qrSrc = `/api/qr?url=${encodeURIComponent(destino)}&tema=${tema}&size=512`;
  const descarga = `${qrSrc}&download=1`;
  const absoluta = origen ? `${origen}${destino}` : destino;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(origen ? `${origen}${destino}` : destino);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
      <div className="space-y-4">
        <div>
          <label htmlFor="tipo-qr" className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
            ¿Qué quieres enlazar?
          </label>
          <select
            id="tipo-qr"
            value={tipo}
            onChange={(event) => setTipo(event.target.value as TipoQr)}
            className="w-full rounded-xl border border-white/10 bg-night-950/80 px-3 py-2.5 text-sm text-cream outline-none focus:border-gold-400/50"
          >
            <option value="mapa">Mapa en vivo</option>
            <option value="cofradia">Ficha de una hermandad</option>
            <option value="punto">Punto del mapa</option>
            <option value="plan">Mi plan</option>
            <option value="pasaporte">Pasaporte cofrade</option>
          </select>
        </div>

        {tipo === "cofradia" && (
          <div>
            <label htmlFor="cofradia-qr" className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
              Hermandad
            </label>
            <select
              id="cofradia-qr"
              value={cofradia}
              onChange={(event) => setCofradia(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-night-950/80 px-3 py-2.5 text-sm text-cream outline-none focus:border-gold-400/50"
            >
              {cofradias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>
        )}

        {tipo === "punto" && (
          <div>
            <label htmlFor="punto-qr" className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
              Punto
            </label>
            <select
              id="punto-qr"
              value={punto}
              onChange={(event) => setPunto(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-night-950/80 px-3 py-2.5 text-sm text-cream outline-none focus:border-gold-400/50"
            >
              {puntos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>
        )}

        <fieldset>
          <legend className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
            Tema
          </legend>
          <div className="flex gap-2">
            {(["claro", "oscuro"] as const).map((opcion) => (
              <button
                key={opcion}
                type="button"
                onClick={() => setTema(opcion)}
                aria-pressed={tema === opcion}
                className={cn(
                  "focus-ring rounded-full border px-3 py-1.5 text-xs transition",
                  tema === opcion
                    ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                    : "border-white/10 bg-white/[0.03] text-cream/65 hover:text-cream",
                )}
              >
                {opcion === "claro" ? "Para imprimir (claro)" : "Para pantalla (oscuro)"}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
            Destino
          </p>
          <code className="mt-1 block break-all font-mono text-[0.6875rem] text-cream/75">
            {absoluta}
          </code>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={descarga} className="btn-outline text-xs" download>
              <Download className="h-3.5 w-3.5" aria-hidden />
              Descargar SVG
            </a>
            <button type="button" onClick={copiar} className="btn-outline text-xs">
              {copiado ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
              {copiado ? "Copiada" : "Copiar URL"}
            </button>
            <a href={destino} className="btn-ghost text-xs">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              Abrir destino
            </a>
          </div>
          <p className="mt-1 text-[0.625rem] text-cream/40" role="status" aria-live="polite">
            {copiado ? "URL copiada al portapapeles" : ""}
          </p>
        </div>
      </div>

      <div className="card p-4">
        <p className="eyebrow flex items-center gap-2">
          <QrCode className="h-3.5 w-3.5" aria-hidden />
          Vista previa
        </p>
        <div className="mt-3 flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrSrc}
            alt={`Código QR para ${descripcion}`}
            width={220}
            height={220}
            className="h-[220px] w-[220px] rounded-xl border border-white/10"
          />
        </div>
        <p className="mt-2 text-center text-xs leading-relaxed text-cream/60">{descripcion}</p>
        <p className="mt-2 text-center text-[0.625rem] text-cream/40">
          El QR apunta a una ruta interna del sitio. Descarga el SVG para imprimirlo sin pérdida.
        </p>
      </div>
    </div>
  );
}
