import type { Metadata } from "next";
import { CloudRain, Wind } from "lucide-react";
import { getWeather } from "@/lib/weather";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui";
import { AvisoLluvia } from "@/components/weather/AvisoLluvia";
import { PanelMeteo } from "@/components/weather/PanelMeteo";
import { WeatherCard } from "@/components/home/WeatherCard";

export const metadata: Metadata = {
  title: "Lluvia y viento en Jerez",
  description:
    "Previsión de lluvia en las próximas horas, viento y rachas en Jerez, con radar observado y avisos para la Semana Santa.",
};

export const dynamic = "force-dynamic";

/**
 * Meteo real de Jerez. No se mezcla con el calendario simulado de 2027: la
 * previsión y el radar son los de ahora, y la interfaz lo dice.
 */
export default async function MeteoPage() {
  const weather = await getWeather();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Meteo real"
        title="Lluvia y viento"
        description="Si se prevé lluvia en las próximas horas, cuándo llega, cuánto puede caer y cómo sopla el viento. Con radar y avisos."
        className="mb-0"
      />

      <AvisoLluvia />

      <PanelMeteo />

      <section aria-labelledby="meteo-semana">
        <Card className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-2">
            <CloudRain className="h-3.5 w-3.5" aria-hidden />
            Qué significa para la Semana Santa
          </p>
          <h2 id="meteo-semana" className="display mt-1 text-2xl text-cream">
            La lluvia y el viento deciden la calle
          </h2>
          <div className="mt-3 space-y-2 text-sm leading-relaxed text-cream/85">
            <p>
              Una lluvia débil puede no suspender una estación de penitencia, pero moja pasos,
              cirios y nazarenos. Con rachas fuertes, el riesgo para un palio o una candelería sube
              aunque llueva poco.
            </p>
            <p>
              La decisión de retrasar, acortar o suspender la salida corresponde a cada hermandad y
              a los avisos oficiales. Esta previsión es orientativa y se actualiza cada pocos
              minutos.
            </p>
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-[0.75rem] text-cream/70">
            <Wind className="h-3.5 w-3.5 text-gold-300" aria-hidden />
            Fuente: Open-Meteo (previsión) y AEMET (radar observado). Sin claves ni servicios de pago.
          </p>
        </Card>
      </section>

      <WeatherCard weather={weather} />

      <p className="text-small">
        Datos reales de ahora. Si el reloj de la app está en «Vista previa», muestra la Semana
        Santa de 2027 y no se corresponde con esta previsión.
      </p>
    </div>
  );
}
