"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BellOff, BellRing, CheckCircle2, Loader2 } from "lucide-react";

type Estado = "loading" | "unsupported" | "denied" | "idle" | "subscribed" | "error";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const normalizado = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalizado);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** Presets grandes y legibles: mejor que un desplegable y un campo de texto. */
function AjustesAvisos({
  leadMinutes,
  onLeadMinutes,
  quietHours,
  onQuietHours,
}: {
  leadMinutes: number;
  onLeadMinutes: (value: number) => void;
  quietHours: string;
  onQuietHours: (value: string) => void;
}) {
  const boton = "focus-ring inline-flex min-h-11 items-center rounded-lg border px-2.5 text-[0.75rem] transition";
  const activo = "border-gold-400/50 bg-gold-400/15 text-gold-200";
  const inactivo = "border-white/10 bg-white/[0.03] text-cream/80 hover:text-cream";

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.75rem] text-cream/90">Avisar antes</span>
        <div className="flex gap-1" role="group" aria-label="Antelación del aviso">
          {[30, 60, 90].map((minutos) => (
            <button
              key={minutos}
              type="button"
              onClick={() => onLeadMinutes(minutos)}
              aria-pressed={leadMinutes === minutos}
              className={`${boton} ${leadMinutes === minutos ? activo : inactivo}`}
            >
              {minutos === 60 ? "1 h" : `${minutos} min`}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.75rem] text-cream/90">No molestar</span>
        <div className="flex gap-1" role="group" aria-label="Franja de no molestar">
          <button
            type="button"
            onClick={() => onQuietHours("02:00-07:00")}
            aria-pressed={quietHours === "02:00-07:00"}
            className={`${boton} ${quietHours === "02:00-07:00" ? activo : inactivo}`}
          >
            02–07 h
          </button>
          <button
            type="button"
            onClick={() => onQuietHours("")}
            aria-pressed={!quietHours}
            className={`${boton} ${!quietHours ? activo : inactivo}`}
          >
            Sin franja
          </button>
        </div>
      </div>
    </div>
  );
}

async function obtenerRegistro(
  actual: ServiceWorkerRegistration | null,
): Promise<ServiceWorkerRegistration> {
  const reg = actual ?? (await navigator.serviceWorker.getRegistration());
  if (!reg) throw new Error("Service worker no disponible");
  return reg;
}

export function PushSettings({ favoritos }: { favoritos: readonly string[] }) {
  const [estado, setEstado] = useState<Estado>("loading");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [leadMinutes, setLeadMinutes] = useState(60);
  const [quietHours, setQuietHours] = useState("02:00-07:00");
  const [registro, setRegistro] = useState<ServiceWorkerRegistration | null>(null);

  const sincronizar = async (subscription: PushSubscription) => {
    const respuesta = await fetch("/api/push/suscribir", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        favoritos,
        leadMinutes,
        quietHours: quietHours.trim() || null,
      }),
    });
    if (!respuesta.ok) throw new Error("No se pudo guardar la suscripción en el servidor");
  };

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setEstado("unsupported");
      return;
    }
    if (!VAPID) {
      setEstado("unsupported");
      setMensaje("Los avisos push no están disponibles en esta versión. Puedes seguir usando los avisos dentro de la app.");
      return;
    }

    let activo = true;
    // `ready` no resuelve si no hay registro activo: usar getRegistration()
    // evita que el panel se quede para siempre en «Comprobando…».
    navigator.serviceWorker.getRegistration()
      .then(async (registroActual) => {
        if (!activo) return;
        if (!registroActual) {
          setEstado("unsupported");
          setMensaje("Instala la app en la pantalla de inicio o recarga la página para activar los avisos push.");
          return;
        }
        const reg = registroActual;
        setRegistro(reg);
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          if (activo) setEstado("subscribed");
        } else {
          setEstado(Notification.permission === "denied" ? "denied" : "idle");
        }
      })
      .catch(() => {
        if (activo) setEstado("error");
      });

    return () => {
      activo = false;
    };
  }, []);

  // Si el usuario añade o quita cofradías de Mi Semana, actualiza la suscripción.
  useEffect(() => {
    if (estado !== "subscribed" || !registro) return;
    let activo = true;
    registro.pushManager
      .getSubscription()
      .then((sub) => {
        if (!activo || !sub) return;
        return sincronizar(sub);
      })
      .catch(() => {
        // Si falla la actualización, la suscripción anterior sigue activa.
      });
    return () => {
      activo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoritos, leadMinutes, quietHours, estado, registro]);

  const activar = async () => {
    setMensaje(null);
    setConfirmando(false);
    if (favoritos.length === 0) {
      setMensaje("Añade cofradías a Mi Semana antes de activar los avisos.");
      return;
    }
    setEstado("loading");
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") {
        setEstado(permiso === "denied" ? "denied" : "idle");
        setMensaje("Sin permiso de notificaciones no se pueden enviar avisos.");
        return;
      }
      const reg = await obtenerRegistro(registro);
      setRegistro(reg);
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64ToBytes(VAPID),
      });
      await sincronizar(sub);
      setEstado("subscribed");
      setMensaje("Avisos push activados.");
    } catch {
      setEstado("error");
      setMensaje("No se han podido activar los avisos push.");
    }
  };

  const desactivar = async () => {
    setMensaje(null);
    try {
      const reg = await obtenerRegistro(registro);
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const datos = sub.toJSON();
        await fetch("/api/push/suscribir", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint, auth: datos.keys?.auth }),
        });
        await sub.unsubscribe();
      }
      setEstado("idle");
      setMensaje("Avisos push desactivados.");
    } catch {
      setEstado("error");
      setMensaje("No se han podido desactivar los avisos push.");
    }
  };

  if (estado === "loading") {
    return (
      <p className="flex items-center gap-1.5 text-[0.75rem] text-cream/90">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
        Comprobando avisos push…
      </p>
    );
  }

  if (estado === "unsupported") {
    return (
      <p className="text-[0.75rem] leading-relaxed text-cream/85">
        {mensaje ?? "Este navegador no soporta avisos push."}
      </p>
    );
  }

  if (estado === "denied") {
    return (
      <p className="text-[0.75rem] leading-relaxed text-cream/85">
        Notificaciones bloqueadas. Actívalas en los ajustes del navegador para recibir avisos con la
        app cerrada.
      </p>
    );
  }

  if (estado === "subscribed") {
    return (
      <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-2.5 py-2">
        <p className="flex items-center gap-1.5 text-[0.75rem] font-medium text-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
          Avisos push activos
        </p>
        <p className="mt-0.5 text-[0.75rem] leading-relaxed text-cream/90">
          Se envían aunque la app esté cerrada. En iOS tienes que instalar la app desde Safari.
        </p>
        <button
          type="button"
          onClick={desactivar}
          className="mt-1.5 inline-flex min-h-11 items-center gap-1 text-[0.75rem] text-cream/90 underline-offset-2 hover:text-cream hover:underline"
        >
          <BellOff className="h-3 w-3" aria-hidden />
          Desactivar
        </button>
        {mensaje && <p className="mt-1 text-[0.75rem] leading-relaxed text-cream/90">{mensaje}</p>}
        <AjustesAvisos
          leadMinutes={leadMinutes}
          onLeadMinutes={setLeadMinutes}
          quietHours={quietHours}
          onQuietHours={setQuietHours}
        />
      </div>
    );
  }

  return (
    <div>
      {confirmando ? (
        <div className="surface mb-2 rounded-xl px-3 py-2.5" role="group" aria-label="Consentimiento para avisos push">
          <p className="text-[0.75rem] leading-relaxed text-cream/90">
            Al activarlos, guardamos en nuestro servidor el identificador de tu navegador, las
            hermandades de Mi Semana, la antelación y la franja de no molestar. Puedes darte de baja
            en un toque. Más detalles en la{" "}
            <Link className="text-gold-300 underline" href="/privacidad">política de privacidad</Link>.
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={activar}
              className="focus-ring btn-primary min-h-11 flex-1 justify-center text-[0.75rem]"
            >
              Aceptar y activar
            </button>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              className="focus-ring btn-outline min-h-11 px-3 text-[0.75rem]"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          disabled={estado === "error"}
          className="focus-ring inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-gold-400/25 bg-gold-400/[0.08] px-2.5 py-2 text-[0.75rem] font-medium text-gold-200 transition hover:border-gold-400/50 hover:bg-gold-400/[0.14] disabled:opacity-50"
        >
          <BellRing className="h-3.5 w-3.5" aria-hidden />
          Activar avisos push
        </button>
      )}
      <AjustesAvisos
        leadMinutes={leadMinutes}
        onLeadMinutes={setLeadMinutes}
        quietHours={quietHours}
        onQuietHours={setQuietHours}
      />
      <p className="mt-1 text-[0.75rem] leading-relaxed text-cream/85">
        Recíbelos con la app cerrada. En iOS, instala primero la app en la pantalla de inicio.
      </p>
      {mensaje && <p className="mt-1 text-[0.75rem] leading-relaxed text-cream/90">{mensaje}</p>}
    </div>
  );
}
