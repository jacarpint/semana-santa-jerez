import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Horarios de paso",
  description:
    "Consulta a qué hora pasa cada cofradía por Aladro, la Asunción, la Catedral, el Arenal o Calle Larga, y el programa completo del día.",
};

export default function HorariosLayout({ children }: { children: React.ReactNode }) {
  return children;
}
