import type { Metadata } from "next";
import { KioscoBoard } from "@/components/kiosco/KioscoBoard";

export const metadata: Metadata = {
  title: "Modo kiosco · Carrera Oficial",
  description:
    "Pantalla para bares y hoteles con las cofradías en la calle, las próximas salidas y el tiempo de Jerez.",
  robots: { index: false, follow: false },
};

export default function KioscoPage() {
  return <KioscoBoard />;
}
