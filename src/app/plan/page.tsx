import type { Metadata } from "next";
import { PlanView } from "@/components/plan/PlanView";

export const metadata: Metadata = {
  title: "Mi plan de Semana Santa",
  description:
    "Guarda tus cofradías favoritas de la Semana Santa de Jerez y consulta tu semana ordenada por días y horas, con cuenta atrás para cada salida. Se guarda solo en tu dispositivo.",
};

export default function PlanPage() {
  return <PlanView />;
}
