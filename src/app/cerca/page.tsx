import type { Metadata } from "next";
import { CercaView } from "@/components/cerca/CercaView";

export const metadata: Metadata = {
  title: "Qué tienes cerca · Radar de la Semana Santa",
  description:
    "Ordena las cofradías de la Semana Santa de Jerez que están en la calle por distancia a ti, con el rumbo y el siguiente hito. Tu ubicación no sale del navegador.",
};

export default function CercaPage() {
  return <CercaView />;
}
