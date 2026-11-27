import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Stamp } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { PassportBoard } from "@/components/passport/PassportBoard";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { resumirCofradias } from "@/lib/data/resumen";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pasaporte cofrade",
  description:
    "Sella las hermandades que veas durante la Semana Santa de Jerez, sigue tus logros y comparte tu pasaporte. Se guarda solo en tu dispositivo.",
};

export default async function PasaportePage() {
  const cofradias = await getCofradiasRuntime();
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Pasaporte cofrade · guardado en este dispositivo"
        title="Tu Semana Santa, sello a sello"
        description="Marca las hermandades que hayas visto, sigue el progreso por días y desbloquea logros. Sin cuentas ni registro: el pasaporte vive solo en tu navegador."
        actions={
          <>
            <Link href="/plan" className="btn-outline">
              <Stamp className="h-4 w-4" aria-hidden />
              Mi plan
            </Link>
            <Link href="/cofradias" className="btn-ghost">
              Explorar hermandades
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </>
        }
      />
      <PassportBoard cofradias={resumirCofradias(cofradias)} />
    </div>
  );
}
