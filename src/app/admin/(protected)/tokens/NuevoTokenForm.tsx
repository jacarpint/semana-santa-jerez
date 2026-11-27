"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import {
  LIMITE_TOKEN_DEFECTO,
  LIMITE_TOKEN_MAX,
  LIMITE_TOKEN_MIN,
} from "@/lib/api/token-constants";
import { crearTokenAction, type CrearTokenState } from "./actions";

const INICIAL: CrearTokenState = { ok: false };

export function NuevoTokenForm() {
  const [estado, formAction, pendiente] = useActionState(crearTokenAction, INICIAL);
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    if (!estado.token) return;
    try {
      await navigator.clipboard.writeText(estado.token);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2200);
    } catch {
      // Si no hay portapapeles, el token sigue visible para copiarlo a mano.
    }
  };

  if (estado.ok && estado.token) {
    return (
      <div className="space-y-3">
        <p className="flex items-start gap-2 text-sm text-emerald-100">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Token creado para <strong className="font-semibold">{estado.nombre}</strong>. Cópialo
          ahora: no se volverá a mostrar.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <code
            data-token
            className="max-w-full overflow-x-auto rounded-xl border border-gold-400/25 bg-night-950/70 px-3 py-2 text-[0.75rem] text-gold-100"
          >
            {estado.token}
          </code>
          <button type="button" onClick={copiar} className="btn-outline text-xs">
            {copiado ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden />
                Copiar token
              </>
            )}
          </button>
        </div>
        <p className="text-[0.6875rem] leading-relaxed text-cream/45">
          Guárdalo en un gestor de secretos. En la base de datos solo queda su hash; si lo pierdes,
          revócalo y crea otro.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <div>
          <label htmlFor="token-nombre" className="block text-[0.6875rem] font-medium text-cream/60">
            Nombre o medio
          </label>
          <input
            id="token-nombre"
            name="nombre"
            required
            minLength={3}
            maxLength={60}
            placeholder="p. ej. Diario de Jerez"
            className="mt-1 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-cream outline-none focus:border-gold-400/50"
          />
        </div>
        <div>
          <label
            htmlFor="token-limite"
            className="block text-[0.6875rem] font-medium text-cream/60"
          >
            Límite por minuto
          </label>
          <input
            id="token-limite"
            name="limitePorMinuto"
            type="number"
            min={LIMITE_TOKEN_MIN}
            max={LIMITE_TOKEN_MAX}
            defaultValue={LIMITE_TOKEN_DEFECTO}
            className="mt-1 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm tabular-nums text-cream outline-none focus:border-gold-400/50"
          />
        </div>
      </div>

      {estado.error && (
        <p role="alert" className="text-xs text-red-200">
          {estado.error}
        </p>
      )}

      <button type="submit" disabled={pendiente} className="btn-primary text-xs">
        <KeyRound className="h-3.5 w-3.5" aria-hidden />
        {pendiente ? "Creando…" : "Crear token"}
      </button>
    </form>
  );
}
