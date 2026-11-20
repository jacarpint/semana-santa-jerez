import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mapa en vivo",
  description:
    "Sigue la posición de cada cofradía de la Semana Santa de Jerez, los cortes de calle activos y los puntos recomendados para ver los pasos.",
};

export default function MapaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
