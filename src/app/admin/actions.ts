"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { cofradiaSchema, formatearErroresZod } from "@/lib/data/schema";
import { saveCofradia, listCofradias, logAudit } from "@/lib/db/cofradias";
import { moderarReporte } from "@/lib/db/reportes";
import { parsearCofradiasJson } from "@/lib/data/import";
import { importarCofradiasCsv } from "@/lib/data/csv";
import { publicarTemporada } from "@/lib/db/publish";
import type { Cofradia, ControlHorario } from "@/lib/types";

const HORA = /^\d{2}:\d{2}$/;

function normalizar(data: Cofradia): Cofradia {
  if (!data.slug) throw new Error("Falta el slug de la cofradía");

  for (const campo of [
    "salida",
    "salidaUltimoPaso",
    "carreraInicio",
    "estacion",
    "carreraFin",
    "recogidaCruz",
    "recogida",
  ] as const) {
    if (!HORA.test(data.horario[campo])) {
      throw new Error(`Hora inválida en ${campo}: ${data.horario[campo]}`);
    }
  }

  const hitos = [...data.recorrido.hitos]
    .map((hito) => ({
      ...hito,
      minuto: Math.max(0, Math.round(hito.minuto)),
    }))
    .sort((a, b) => a.minuto - b.minuto);
  if (hitos.length < 2) throw new Error("El recorrido necesita al menos dos hitos");

  const callesOficiales = data.recorrido.callesOficiales
    .map((calle) => calle.trim())
    .filter(Boolean);
  if (callesOficiales.length === 0) {
    throw new Error("El itinerario oficial necesita al menos una calle");
  }

  const nombresCalles: string[] = [];
  for (const hito of hitos) {
    if (nombresCalles[nombresCalles.length - 1] !== hito.nombre) {
      nombresCalles.push(hito.nombre);
    }
  }

  const controles: ControlHorario[] = [...data.controles]
    .map((control) => ({
      ...control,
      horaCola: control.horaCola?.trim() ? control.horaCola : null,
      minutoCabeza: Math.max(0, Math.round(control.minutoCabeza)),
      minutoCola:
        control.minutoCola == null ? null : Math.max(0, Math.round(control.minutoCola)),
    }))
    .sort((a, b) => a.minutoCabeza - b.minutoCabeza);

  return {
    ...data,
    recorrido: {
      ...data.recorrido,
      hitos,
      nombresCalles,
      callesOficiales,
      duracionTotalMin: hitos[hitos.length - 1].minuto,
    },
    controles,
  };
}

export async function saveCofradiaAction(data: Cofradia): Promise<{ ok: true; slug: string }> {
  const session = await requireSession();
  const normalizada = normalizar(data);
  const validacion = cofradiaSchema.safeParse(normalizada);
  if (!validacion.success) {
    throw new Error(`Datos inválidos: ${formatearErroresZod(validacion.error)}`);
  }
  await saveCofradia(normalizada.slug, normalizada, session.email);
  revalidatePath("/admin");
  revalidatePath(`/admin/cofradias/${normalizada.slug}`);
  revalidatePath("/cofradias");
  revalidatePath(`/cofradias/${normalizada.slug}`);
  revalidatePath("/mapa");
  return { ok: true, slug: normalizada.slug };
}

export async function importarCofradiasAction(formData: FormData): Promise<void> {
  const session = await requireSession();

  const archivo = formData.get("archivo");
  let texto = String(formData.get("contenido") ?? "").trim();
  const nombreArchivo =
    archivo instanceof File ? archivo.name.toLowerCase() : "";
  if (archivo instanceof File && archivo.size > 0) {
    if (archivo.size > 5_000_000) {
      redirect("/admin/importar?error=El+archivo+supera+5+MB");
    }
    texto = (await archivo.text()).trim();
  }
  if (!texto) {
    redirect("/admin/importar?error=Pega+un+JSON/CSV+o+selecciona+un+archivo");
  }

  const esCsv =
    nombreArchivo.endsWith(".csv") ||
    (!texto.startsWith("{") && !texto.startsWith("["));

  if (esCsv) {
    const existentes = await listCofradias();
    const resultado = importarCofradiasCsv(texto, existentes);
    if (resultado.errores.length > 0) {
      redirect(`/admin/importar?error=${encodeURIComponent(resultado.errores[0])}`);
    }
    for (const cofradia of resultado.cofradias) {
      await saveCofradia(cofradia.slug, cofradia, session.email);
    }
    revalidatePath("/admin");
    revalidatePath("/admin/importar");
    revalidatePath("/cofradias");
    revalidatePath("/");
    redirect(`/admin/importar?actualizadas=${resultado.actualizadas}`);
  }

  const resultado = parsearCofradiasJson(texto);
  if (resultado.errores.length > 0) {
    redirect(`/admin/importar?error=${encodeURIComponent(resultado.errores[0])}`);
  }

  for (const cofradia of resultado.cofradias) {
    await saveCofradia(cofradia.slug, cofradia, session.email);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/importar");
  revalidatePath("/cofradias");
  revalidatePath("/");
  redirect(`/admin/importar?importadas=${resultado.cofradias.length}`);
}

export async function moderarReporteAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const estado = String(formData.get("estado") ?? "");

  if (!id || (estado !== "aprobado" && estado !== "rechazado")) {
    redirect("/admin/reportes?error=Aviso+inválido");
  }

  const ok = await moderarReporte(id, estado, session.email);
  if (!ok) {
    redirect("/admin/reportes?error=No+se+encontró+el+aviso");
  }

  await logAudit({
    actor: session.email,
    accion: estado === "aprobado" ? "aprobar" : "rechazar",
    entidad: "reporte",
    entidadId: id,
  });

  revalidatePath("/admin/reportes");
  revalidatePath("/reportes");
  revalidatePath("/mapa");
  redirect("/admin/reportes?ok=1");
}

export async function publicarAction(formData?: FormData): Promise<void> {  const session = await requireSession();
  const nota = formData ? String(formData.get("nota") ?? "").trim() : "";
  const resultado = await publicarTemporada(session.email, nota || undefined);
  revalidatePath("/");
  revalidatePath("/cofradias");
  revalidatePath("/mapa");
  revalidatePath("/admin");
  redirect(`/admin?publicado=${resultado.version}`);
}
