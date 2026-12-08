import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mapa en vivo (vista previa)",
  description:
    "Seguimiento estimado de los cortejos de la Semana Santa de Jerez a partir de los horarios de 2026: recorridos, cortes estimados y puntos recomendados. Sin GPS.",
};

export default function MapaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
