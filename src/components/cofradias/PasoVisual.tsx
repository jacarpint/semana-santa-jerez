import { cn } from "@/lib/cn";
import type { ColoresCofradia, Paso } from "@/lib/types";

const VELAS = [0, 1, 2, 3, 4, 5, 6];

/**
 * "Visual" estilizado de un paso, dibujado solo con CSS y los colores de la
 * hermandad: plataforma con faldón, candelería, cruz o imagen bajo palio.
 * No usa imágenes externas y es puramente decorativo.
 */
export function PasoVisual({
  paso,
  colores,
  className,
}: {
  paso: Paso;
  colores: ColoresCofradia;
  className?: string;
}) {
  const { tunica, capirote, acento } = colores;
  const tienePalio = paso.tipo === "palio" || paso.tipo === "virgen";
  const tieneCruz = paso.tipo === "cristo" || paso.tipo === "misterio";

  return (
    <div
      aria-hidden
      className={cn(
        "relative flex h-44 items-end justify-center overflow-hidden rounded-2xl border border-white/[0.06] bg-gradient-to-b from-night-800 via-night-900 to-night-950",
        className,
      )}
    >
      <div
        className="absolute bottom-12 h-28 w-40 rounded-full blur-2xl"
        style={{ backgroundColor: `color-mix(in srgb, ${acento} 24%, transparent)` }}
      />
      <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

      <div className="relative mb-6 h-36 w-52">
        {tienePalio && (
          <>
            <div
              className="absolute inset-x-4 top-0 h-8 rounded-t-[4rem] border-x border-t"
              style={{
                backgroundColor: `color-mix(in srgb, ${tunica} 42%, transparent)`,
                borderColor: `color-mix(in srgb, ${acento} 65%, transparent)`,
              }}
            />
            <div
              className="absolute inset-x-4 top-8 h-2 border-x"
              style={{
                backgroundColor: `color-mix(in srgb, ${capirote} 58%, transparent)`,
                borderColor: `color-mix(in srgb, ${acento} 65%, transparent)`,
              }}
            />
            {[0, 1, 2, 3].map((indice) => (
              <span
                key={indice}
                className="absolute bottom-10 top-10 w-[2px] rounded-full"
                style={{
                  left: `${14 + indice * 24}%`,
                  backgroundColor: `color-mix(in srgb, ${acento} 55%, transparent)`,
                }}
              />
            ))}
          </>
        )}

        {tieneCruz && (
          <div className="absolute bottom-10 left-1/2 h-24 w-16 -translate-x-1/2">
            <span
              className="absolute bottom-0 left-1/2 h-24 w-[5px] -translate-x-1/2 rounded-full"
              style={{ backgroundColor: `color-mix(in srgb, ${acento} 80%, #6b4d19)` }}
            />
            <span
              className="absolute left-0 top-5 h-[5px] w-16 rounded-full"
              style={{ backgroundColor: `color-mix(in srgb, ${acento} 80%, #6b4d19)` }}
            />
            <span
              className="absolute left-1/2 top-8 h-10 w-2.5 -translate-x-1/2 rounded-full"
              style={{ backgroundColor: `color-mix(in srgb, ${tunica} 72%, #f5efe2)` }}
            />
          </div>
        )}

        {tienePalio && (
          <div className="absolute bottom-10 left-1/2 flex -translate-x-1/2 flex-col items-center">
            <span
              className="h-5 w-5 rounded-full"
              style={{ backgroundColor: `color-mix(in srgb, ${capirote} 45%, #f5efe2)` }}
            />
            <span
              className="mt-0.5 h-12 w-9 rounded-t-[1.4rem]"
              style={{ backgroundColor: `color-mix(in srgb, ${tunica} 68%, transparent)` }}
            />
          </div>
        )}

        <div className="absolute inset-x-8 bottom-9 flex items-end justify-between">
          {VELAS.map((indice) => (
            <span key={indice} className="flex flex-col items-center">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-300 shadow-[0_0_6px_2px_rgba(240,210,122,0.55)]" />
              <span className="mt-0.5 h-5 w-[2px] bg-gradient-to-t from-gold-500 to-gold-200" />
            </span>
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-0">
          <div
            className="h-2 w-full rounded-sm border-t"
            style={{
              backgroundColor: `color-mix(in srgb, ${acento} 45%, #1a1322)`,
              borderColor: `color-mix(in srgb, ${acento} 70%, transparent)`,
            }}
          />
          <div
            className="h-7 w-full rounded-b-[6px] border-x border-b"
            style={{
              backgroundColor: tunica,
              borderColor: `color-mix(in srgb, ${capirote} 70%, transparent)`,
              backgroundImage: `repeating-linear-gradient(90deg, transparent 0 10px, color-mix(in srgb, ${capirote} 55%, transparent) 10px 11px)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
