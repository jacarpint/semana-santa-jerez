"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Copy, KeyRound, ShieldAlert } from "lucide-react";
import { AdminField, AdminNotice } from "@/components/admin/AdminUI";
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
  const copiadoTimeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copiadoTimeoutRef.current !== null) window.clearTimeout(copiadoTimeoutRef.current);
    },
    [],
  );

  const copiar = async () => {
    if (!estado.token) return;
    try {
      await navigator.clipboard.writeText(estado.token);
      setCopiado(true);
      if (copiadoTimeoutRef.current !== null) window.clearTimeout(copiadoTimeoutRef.current);
      copiadoTimeoutRef.current = window.setTimeout(() => setCopiado(false), 2200);
    } catch {
      // Si no hay portapapeles, el token sigue visible para copiarlo a mano.
    }
  };

  if (estado.ok && estado.token) {
    return (
      <div className="space-y-5">
        <AdminNotice tone="success" title="Cópialo ahora">
          Creado para <strong className="font-semibold text-cream">{estado.nombre}</strong>: este
          token no se volverá a mostrar.
        </AdminNotice>
        <div className="flex flex-wrap items-center gap-3">
          <code
            data-token
            className="max-w-full overflow-x-auto rounded-xl border border-gold-400/30 bg-night-950/80 px-4 py-3 text-sm text-gold-200"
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
        <p className="flex items-start gap-2 text-sm leading-[1.7] text-cream/80">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          Guárdalo en un gestor de secretos. En la base de datos solo queda su hash; si lo pierdes,
          revócalo y crea otro.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-[1fr_11rem_11rem]">
        <AdminField
          id="token-nombre"
          label="Nombre o medio"
          help="Así aparecerá en el listado y en la auditoría."
        >
          <input
            id="token-nombre"
            name="nombre"
            required
            minLength={3}
            maxLength={60}
            placeholder="p. ej. Diario de Jerez"
            aria-describedby="token-nombre-help"
            className="field"
          />
        </AdminField>
        <AdminField
          id="token-limite"
          label="Límite por minuto"
          help={`Entre ${LIMITE_TOKEN_MIN} y ${LIMITE_TOKEN_MAX}.`}
        >
          <input
            id="token-limite"
            name="limitePorMinuto"
            type="number"
            min={LIMITE_TOKEN_MIN}
            max={LIMITE_TOKEN_MAX}
            defaultValue={LIMITE_TOKEN_DEFECTO}
            aria-describedby="token-limite-help"
            className="field tabular-nums"
          />
        </AdminField>
        <AdminField
          id="token-dias"
          label="Caducidad (días)"
          help="180 por defecto; 0 = sin caducidad."
        >
          <input
            id="token-dias"
            name="diasValidez"
            type="number"
            min={0}
            max={730}
            defaultValue={180}
            aria-describedby="token-dias-help"
            className="field tabular-nums"
          />
        </AdminField>
      </div>

      {estado.error && (
        <AdminNotice tone="danger" title="No se pudo crear el token">
          {estado.error}
        </AdminNotice>
      )}

      <button type="submit" disabled={pendiente} className="btn-primary">
        <KeyRound className="h-4 w-4" aria-hidden />
        {pendiente ? "Creando…" : "Crear token"}
      </button>
    </form>
  );
}
