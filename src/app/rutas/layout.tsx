import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rutas sin cortes",
  description:
    "Calcula cómo moverte por el centro de Jerez durante la Semana Santa esquivando las calles cortadas por el paso de las cofradías, también en silla de ruedas.",
};

export default function RutasLayout({ children }: { children: React.ReactNode }) {
  return children;
}
