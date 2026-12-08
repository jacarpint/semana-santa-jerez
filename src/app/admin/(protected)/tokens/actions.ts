"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { normalizarLimiteToken } from "@/lib/api/token-format";
import { crearToken, revocarToken } from "@/lib/db/tokens";

export interface CrearTokenState {
  ok: boolean;
  token?: string;
  nombre?: string;
  error?: string;
}

export async function crearTokenAction(
  _estado: CrearTokenState,
  formData: FormData,
): Promise<CrearTokenState> {
  const session = await requireSession();
  const nombre = String(formData.get("nombre") ?? "").trim();

  if (nombre.length < 3) {
    return { ok: false, error: "Pon un nombre de al menos 3 caracteres." };
  }

  try {
    const { token, resumen } = await crearToken({
      nombre,
      limitePorMinuto: normalizarLimiteToken(formData.get("limitePorMinuto")),
      diasValidez: formData.get("diasValidez"),
      actor: session.email,
    });
    revalidatePath("/admin/tokens");
    return { ok: true, token, nombre: resumen.nombre };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "No se pudo crear el token.",
    };
  }
}

export async function revocarTokenAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect("/admin/tokens?error=Token+inv%C3%A1lido");
  }

  const ok = await revocarToken(id, session.email);
  revalidatePath("/admin/tokens");
  redirect(
    ok
      ? "/admin/tokens?revocado=1"
      : "/admin/tokens?error=No+se+encontr%C3%B3+el+token",
  );
}
