"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { restaurarTemporada } from "@/lib/db/publish";

export async function restaurarAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const version = Number(formData.get("version"));

  if (!Number.isInteger(version) || version < 1) {
    redirect("/admin/publicaciones?error=La+versi%C3%B3n+no+es+v%C3%A1lida");
  }

  const resultado = await restaurarTemporada(version, session.email).catch((error) => {
    const mensaje =
      error instanceof Error ? error.message : "No se pudo restaurar la versión";
    redirect(`/admin/publicaciones?error=${encodeURIComponent(mensaje)}`);
  });

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/publicaciones");
  revalidatePath("/cofradias");
  revalidatePath("/mapa");
  redirect(`/admin/publicaciones?restaurado=${resultado.version}&origen=${version}`);
}
