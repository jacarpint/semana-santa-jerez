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
      <div className="space-y-4">
        <p className="flex items-start gap-3 text-sm leading-relaxed text-emerald-100">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <span>
            Token creado para <strong className="font-semibold text-cream">{estado.nombre}</strong>. Cópialo
            ahora: no se volverá a mostrar.
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <code
            data-token
            className="max-w-full overflow-x-auto rounded-xl border border-gold-400/25 bg-night-950/70 px-4 py-3 text-sm text-gold-200"
          >
            {estado.token}
          </code>
          <button type="button" onClick={copiar} className="btn-outline">
            {copiado ? (
              <>
                <Check className="h-4 w-4" aria-hidden />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden />
                Copiar token
              </>
            )}
          </button>
        </div>
        <p className="text-sm leading-[1.7] text-cream/75">
          Guárdalo en un gestor de secretos. En la base de datos solo queda su hash; si lo pierdes,
          revócalo y crea otro.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <div>
          <label htmlFor="token-nombre" className="label">Nombre o medio</label>
          <input
            id="token-nombre"
            name="nombre"
            required
            minLength={3}
            maxLength={60}
            placeholder="p. ej. Diario de Jerez"
            className="field mt-2"
          />
        </div>
        <div>
          <label htmlFor="token-limite" className="label">Límite por minuto</label>
          <input
            id="token-limite"
            name="limitePorMinuto"
            type="number"
            min={LIMITE_TOKEN_MIN}
            max={LIMITE_TOKEN_MAX}
            defaultValue={LIMITE_TOKEN_DEFECTO}
            className="field mt-2 tabular-nums"
          />
        </div>
      </div>

      {estado.error && (
        <p role="alert" className="surface border-red-400/30 bg-red-400/[0.08] px-4 py-3 text-sm text-red-200">
          {estado.error}
        </p>
      )}

      <button type="submit" disabled={pendiente} className="btn-primary">
        <KeyRound className="h-4 w-4" aria-hidden />
        {pendiente ? "Creando…" : "Crear token"}
      </button>
    </form>
  );
}
