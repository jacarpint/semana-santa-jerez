import type { Metadata } from "next";
import { PlanView } from "@/components/plan/PlanView";
import { COFRADIA_DAYS } from "@/lib/data/cofradias";
import { resumirCofradias } from "@/lib/data/resumen";
import { getCofradiasRuntime } from "@/lib/data/runtime";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mi plan de Semana Santa",
  description:
    "Guarda tus cofradías favoritas de la Semana Santa de Jerez y consulta tu semana ordenada por días y horas, con cuenta atrás para cada salida. Se guarda solo en tu dispositivo.",
};

export default async function PlanPage() {
  const cofradias = await getCofradiasRuntime();
  return <PlanView cofradias={resumirCofradias(cofradias)} dias={COFRADIA_DAYS} />;
}
