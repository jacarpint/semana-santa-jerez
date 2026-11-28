"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  MapPinned,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { saveCofradiaAction } from "@/app/admin/actions";
import type { Cofradia, ControlHorario, Paso, TipoControlHorario } from "@/lib/types";

const INPUT = "field text-sm";
const LABEL = "label mb-2 block";

const minutos = (hora: string): number => {
  const [h, m] = hora.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : 0;
};

const ajustar = (hora: string, salida: string): number => {
  const value = minutos(hora);
  const start = minutos(salida);
  return value < start ? value + 1440 : value;
};

const TIPOS_CONTROL: TipoControlHorario[] = ["salida", "carrera", "estacion", "encierro"];

export function CofradiaEditor({ cofradia }: { cofradia: Cofradia }) {
  const [data, setData] = useState<Cofradia>(cofradia);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const patch = (partial: Partial<Cofradia>) => setData((prev) => ({ ...prev, ...partial }));

  const updateHorario = (key: keyof Cofradia["horario"], value: string | boolean) => {
    setData((prev) => {
      const horario = { ...prev.horario, [key]: value } as Cofradia["horario"];
      let controles = prev.controles;
      if (key === "salida" && typeof value === "string") {
        controles = prev.controles.map((control) => ({
          ...control,
          minutoCabeza: ajustar(control.horaCabeza, value),
          minutoCola: control.horaCola ? ajustar(control.horaCola, value) : null,
        }));
      }
      return { ...prev, horario, controles };
    });
  };

  const updateControl = (index: number, partial: Partial<ControlHorario>) => {
    setData((prev) => {
      const controles = prev.controles.map((control, i) =>
        i === index ? { ...control, ...partial } : control,
      );
      const current = controles[index];
      if (partial.horaCabeza !== undefined) {
        current.minutoCabeza = ajustar(partial.horaCabeza, prev.horario.salida);
      }
      if (partial.horaCola !== undefined) {
        current.minutoCola = partial.horaCola
          ? ajustar(partial.horaCola, prev.horario.salida)
          : null;
      }
      return { ...prev, controles };
    });
  };

  const addControl = () => {
    const control: ControlHorario = {
      id: `control-${Date.now()}`,
      nombre: "Nuevo control",
      tipo: "carrera",
      horaCabeza: data.horario.salida,
      horaCola: null,
      minutoCabeza: minutos(data.horario.salida),
      minutoCola: null,
    };
    setData((prev) => ({ ...prev, controles: [...prev.controles, control] }));
  };

  const removeControl = (index: number) => {
    setData((prev) => ({ ...prev, controles: prev.controles.filter((_, i) => i !== index) }));
  };

  const updatePaso = (index: number, partial: Partial<Paso>) => {
    setData((prev) => ({
      ...prev,
      pasos: prev.pasos.map((paso, i) => (i === index ? { ...paso, ...partial } : paso)),
    }));
  };

  const moverPaso = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setData((prev) => {
      if (target < 0 || target >= prev.pasos.length) return prev;
      const pasos = [...prev.pasos];
      [pasos[index], pasos[target]] = [pasos[target], pasos[index]];
      return { ...prev, pasos };
    });
  };

  const addPaso = () => {
    const paso: Paso = {
      id: `${data.slug}-paso-${Date.now()}`,
      nombre: "Nuevo paso",
      tipo: "cristo",
      autor: "No consta",
      año: 0,
      descripcion: "",
    };
    setData((prev) => ({ ...prev, pasos: [...prev.pasos, paso] }));
  };

  const removePaso = (index: number) => {
    setData((prev) => ({ ...prev, pasos: prev.pasos.filter((_, i) => i !== index) }));
  };

  const guardar = () => {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      try {
        await saveCofradiaAction(data);
        setMessage("Cambios guardados. Publica para actualizar la app pública.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No se pudo guardar");
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/admin" className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full pr-3 text-sm text-cream/75 transition hover:text-gold-200">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver al panel
          </Link>
          <h1 className="display mt-3 text-4xl text-cream sm:text-5xl">{data.nombreCorto}</h1>
          <p className="mt-2 text-body">{data.templo} · {data.nombre}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/admin/cofradias/${data.slug}/recorrido`} className="btn-outline">
            <MapPinned className="h-4 w-4" aria-hidden />
            Editar trazado
          </Link>
          <Link href={`/cofradias/${data.slug}`} className="btn-outline" target="_blank">
            <ExternalLink className="h-4 w-4" aria-hidden />
            Ver ficha
          </Link>
          <button type="button" onClick={guardar} disabled={pending} className="btn-primary">
            <Save className="h-4 w-4" aria-hidden />
            {pending ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </div>

      {(message || error) && (
        <p
          className={
            error
              ? "surface border-red-400/30 bg-red-400/[0.08] px-5 py-4 text-sm text-red-200"
              : "surface border-emerald-400/25 bg-emerald-400/[0.07] px-5 py-4 text-sm text-emerald-100"
          }
        >
          {error ?? message}
        </p>
      )}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Horario</p>
            <p className="display mt-2 text-2xl text-cream">Cruz de guía y último paso</p>
          </div>
          <Badge tone={data.horario.estimado ? "wine" : "green"}>
            {data.horario.estimado ? "Carrera estimada" : "Controles oficiales"}
          </Badge>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ["salida", "Salida de la cruz"],
              ["salidaUltimoPaso", "Salida del último paso"],
              ["carreraInicio", "Carrera · Plaza Aladro"],
              ["carreraAsuncion", "Carrera · Asunción"],
              ["estacion", "Estación de penitencia"],
              ["carreraFin", "Salida de la carrera"],
              ["recogidaCruz", "Recogida de la cruz"],
              ["encierro", "Encierro del último paso"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              <span className={LABEL}>{label}</span>
              <input
                type="time"
                value={data.horario[key] ?? ""}
                onChange={(event) => updateHorario(key, event.target.value)}
                className={INPUT}
              />
            </label>
          ))}
        </div>

        <label className="mt-6 flex min-h-11 items-center gap-3 text-sm text-cream/80">
          <input
            type="checkbox"
            checked={data.horario.estimado === true}
            onChange={(event) => updateHorario("estimado", event.target.checked)}
            className="h-4 w-4 shrink-0 accent-[#d4af37]"
          />
          La carrera oficial es estimada (faltan controles oficiales)
        </label>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Controles</p>
            <p className="display mt-2 text-2xl text-cream">Cabeza y cola en cada punto</p>
          </div>
          <button type="button" onClick={addControl} className="btn-outline">
            <Plus className="h-4 w-4" aria-hidden />
            Añadir control
          </button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="label">
              <tr>
                <th className="px-2 py-3 font-semibold">Nombre</th>
                <th className="px-2 py-3 font-semibold">Tipo</th>
                <th className="px-2 py-3 font-semibold">Cruz</th>
                <th className="px-2 py-3 font-semibold">Último paso</th>
                <th className="px-2 py-3 font-semibold">Min. desde salida</th>
                <th className="px-2 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.controles.map((control, index) => (
                <tr key={control.id} className="border-t border-white/[0.07] transition hover:bg-white/[0.02]">
                  <td className="px-2 py-2">
                    <input
                      value={control.nombre}
                      onChange={(event) => updateControl(index, { nombre: event.target.value })}
                      className={INPUT}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={control.tipo}
                      onChange={(event) =>
                        updateControl(index, { tipo: event.target.value as TipoControlHorario })
                      }
                      className={INPUT}
                    >
                      {TIPOS_CONTROL.map((tipo) => (
                        <option key={tipo} value={tipo}>
                          {tipo}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="time"
                      value={control.horaCabeza}
                      onChange={(event) =>
                        updateControl(index, { horaCabeza: event.target.value })
                      }
                      className={INPUT}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="time"
                      value={control.horaCola ?? ""}
                      onChange={(event) =>
                        updateControl(index, { horaCola: event.target.value || null })
                      }
                      className={INPUT}
                    />
                  </td>
                  <td className="stat-tile px-3 py-2 tabular-nums text-cream">
                    {control.minutoCabeza - minutos(data.horario.salida)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeControl(index)}
                      className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/75 transition hover:bg-red-400/10 hover:text-red-200"
                      aria-label={`Eliminar control ${control.nombre}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-small mt-4">
          La hora de la cruz es la de la cabeza; la del último paso es la de la cola. Los minutos se
          recalculan al cambiar la hora de salida.
        </p>
      </Card>

      <Card className="p-5 sm:p-6">
        <p className="eyebrow">Cortejo</p>
        <p className="display mt-2 text-2xl text-cream">Nazarenos y pasos</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <label>
            <span className={LABEL}>Nazarenos</span>
            <input
              type="number"
              min={0}
              value={data.nazarenos}
              onChange={(event) => patch({ nazarenos: Number(event.target.value) })}
              className={INPUT}
            />
          </label>
          <label>
            <span className={LABEL}>Hermanos</span>
            <input
              type="number"
              min={0}
              value={data.hermanos}
              onChange={(event) => patch({ hermanos: Number(event.target.value) })}
              className={INPUT}
            />
          </label>
          <label>
            <span className={LABEL}>Tiempo de paso (min)</span>
            <input
              type="number"
              min={1}
              value={data.tiempoPasoMin ?? 0}
              onChange={(event) => patch({ tiempoPasoMin: Number(event.target.value) })}
              className={INPUT}
            />
          </label>
        </div>

        <div className="mt-6 space-y-2">
          {data.pasos.map((paso, index) => (
            <div
              key={paso.id}
              className="surface grid gap-2 p-3 sm:grid-cols-[1fr_8rem_1fr_auto]"
            >
              <input
                value={paso.nombre}
                onChange={(event) => updatePaso(index, { nombre: event.target.value })}
                className={INPUT}
                aria-label={`Nombre del paso ${index + 1}`}
              />
              <select
                value={paso.tipo}
                onChange={(event) =>
                  updatePaso(index, { tipo: event.target.value as Paso["tipo"] })
                }
                className={INPUT}
              >
                <option value="cristo">Cristo</option>
                <option value="misterio">Misterio</option>
                <option value="virgen">Virgen</option>
                <option value="palio">Palio</option>
              </select>
              <input
                value={paso.autor}
                onChange={(event) => updatePaso(index, { autor: event.target.value })}
                className={INPUT}
                aria-label={`Autor del paso ${index + 1}`}
              />
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => moverPaso(index, -1)}
                  disabled={index === 0}
                  className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/75 transition hover:bg-white/[0.06] hover:text-cream disabled:opacity-30"
                  aria-label="Subir paso"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => moverPaso(index, 1)}
                  disabled={index === data.pasos.length - 1}
                  className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/75 transition hover:bg-white/[0.06] hover:text-cream disabled:opacity-30"
                  aria-label="Bajar paso"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => removePaso(index)}
                  className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/75 transition hover:bg-red-400/10 hover:text-red-200"
                  aria-label="Eliminar paso"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          ))}
          <button type="button" onClick={addPaso} className="btn-outline">
            <Plus className="h-4 w-4" aria-hidden />
            Añadir paso
          </button>
        </div>
        <p className="text-small mt-4">
          El orden importa: la cruz de guía abre el cortejo y el último paso lo cierra. El último
          paso se pinta en la cola.
        </p>
      </Card>

      <Card className="p-5 sm:p-6">
        <p className="eyebrow">Itinerario oficial</p>
        <p className="display mt-2 text-2xl text-cream">Calles y plazas publicadas</p>
        <p className="mt-2 text-body">
          Una calle por línea, en orden. Se muestra en la ficha pública y se conserva separado del
          trazado georreferenciado.
        </p>
        <textarea
          value={data.recorrido.callesOficiales.join("\n")}
          onChange={(event) =>
            setData((prev) => ({
              ...prev,
              recorrido: {
                ...prev.recorrido,
                callesOficiales: event.target.value.split("\n"),
              },
            }))
          }
          rows={12}
          className="field mt-4 font-mono text-sm leading-relaxed"
        />
      </Card>

      <div className="flex justify-end">
        <button type="button" onClick={guardar} disabled={pending} className="btn-primary">
          <Save className="h-4 w-4" aria-hidden />
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}
