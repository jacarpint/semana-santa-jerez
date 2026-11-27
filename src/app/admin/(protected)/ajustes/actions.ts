"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { setAjustes } from "@/lib/db/ajustes";
import { normalizarMargenCorte } from "@/lib/config/cortes";

export async function guardarAjustesAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const margenCorteMin = normalizarMargenCorte(formData.get("margenCorteMin"));

  await setAjustes({ margenCorteMin }, session.email);

  revalidatePath("/admin/ajustes");
  revalidatePath("/mapa");
  revalidatePath("/rutas");
  redirect("/admin/ajustes?guardado=1");
}
