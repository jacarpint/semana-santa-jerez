import { setInterval } from "node:timers";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "./client";
import { apiTokens, auditoria } from "./schema";
import {
  generarToken,
  hashToken,
  normalizarLimiteToken,
} from "@/lib/api/token-format";
import { motivo, registrar } from "@/lib/log";

export interface TokenResumen {
  id: string;
  nombre: string;
  prefijo: string;
  limitePorMinuto: number;
  activo: boolean;
  creadoEn: string;
  creadoPor: string;
  ultimoUso: string | null;
  usos: number;
  expiraEn: string | null;
  revocadoEn: string | null;
}

export interface TokenCreado {
  token: string;
  resumen: TokenResumen;
}

const MAX_NOMBRE = 60;
/** Caducidad por defecto de un token nuevo. */
const DIAS_VALIDEZ_DEFECTO = 180;
const DIAS_VALIDEZ_MAX = 730;

function normalizarDiasValidez(valor: unknown): number | null {
  // Omitido ⇒ caducidad por defecto. Vacío o 0 ⇒ sin caducidad explícita.
  if (valor === undefined) return DIAS_VALIDEZ_DEFECTO;
  if (valor === null || valor === "") return null;
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero <= 0) return null;
  return Math.min(DIAS_VALIDEZ_MAX, Math.max(1, Math.round(numero)));
}

/**
 * Usos acumulados en memoria desde el último volcado.
 *
 * Registrar un uso en cada petición autenticada obligaba a un `UPDATE` por
 * lectura de la API. Como el contador es telemetría (no seguridad), se agrupa
 * aquí y se escribe cada pocos segundos o al superar un umbral por token.
 */
interface UsoPendiente {
  usos: number;
  ultimoUso: Date;
}

const usosPendientes = new Map<string, UsoPendiente>();

/** Cada cuánto se vuelca la telemetría si antes no se alcanza el umbral. */
const INTERVALO_VOLCADO_MS = 20_000;

/** Usos de un mismo token que fuerzan un volcado inmediato. */
const USOS_POR_VOLCADO = 25;

let temporizador: NodeJS.Timeout | null = null;
let volcadoEnCurso: Promise<void> | null = null;

/** Arranca el volcado periódico la primera vez que se registra un uso. */
function asegurarVolcadoPeriodico(): void {
  if (temporizador) return;
  temporizador = setInterval(() => {
    void flushUsosTokens().catch((error) => {
      registrar("tokens.volcado_fallido", "warn", { motivo: motivo(error) });
    });
  }, INTERVALO_VOLCADO_MS);
  // No mantiene el proceso vivo solo por telemetría.
  temporizador.unref();
}

async function volcarUsos(): Promise<void> {
  if (usosPendientes.size === 0) return;

  // Copia y vaciado síncronos: los usos que lleguen mientras se escribe la
  // base se acumulan para el siguiente volcado y no se pierden.
  const lote = new Map(usosPendientes);
  usosPendientes.clear();

  try {
    const db = await getDb();
    for (const [id, uso] of lote) {
      await db
        .update(apiTokens)
        .set({
          usos: sql`${apiTokens.usos} + ${uso.usos}`,
          // GREATEST conserva la fecha más reciente si el volcado llega
          // desordenado o el token se ha usado desde otro proceso.
          ultimoUso: sql`greatest(${apiTokens.ultimoUso}, ${uso.ultimoUso})`,
        })
        .where(eq(apiTokens.id, id));
    }
  } catch (error) {
    // Si la base falla, devolvemos los contadores al mapa para reintentarlos.
    for (const [id, uso] of lote) {
      const pendiente = usosPendientes.get(id);
      if (pendiente) {
        pendiente.usos += uso.usos;
        if (uso.ultimoUso > pendiente.ultimoUso) pendiente.ultimoUso = uso.ultimoUso;
      } else {
        usosPendientes.set(id, { ...uso });
      }
    }
    throw error;
  }
}

/**
 * Vuelca ahora los usos acumulados.
 *
 * Exportada para los tests, para un apagado ordenado y para cualquier proceso
 * que quiera sincronizar el contador antes de terminar.
 */
export async function flushUsosTokens(): Promise<void> {
  if (!volcadoEnCurso) {
    volcadoEnCurso = volcarUsos().finally(() => {
      volcadoEnCurso = null;
    });
  }
  return volcadoEnCurso;
}

function resumir(fila: typeof apiTokens.$inferSelect): TokenResumen {
  return {
    id: fila.id,
    nombre: fila.nombre,
    prefijo: fila.prefijo,
    limitePorMinuto: fila.limitePorMinuto,
    activo: fila.activo,
    creadoEn: fila.creadoEn.toISOString(),
    creadoPor: fila.creadoPor,
    ultimoUso: fila.ultimoUso?.toISOString() ?? null,
    usos: fila.usos,
    expiraEn: fila.expiraEn?.toISOString() ?? null,
    revocadoEn: fila.revocadoEn?.toISOString() ?? null,
  };
}

/** Crea un token y devuelve el valor completo una sola vez. */
export async function crearToken({
  nombre,
  limitePorMinuto,
  diasValidez,
  actor,
}: {
  nombre: string;
  limitePorMinuto?: unknown;
  diasValidez?: unknown;
  actor: string;
}): Promise<TokenCreado> {
  const limpio = nombre.trim().slice(0, MAX_NOMBRE);
  if (limpio.length < 3) {
    throw new Error("El nombre del token necesita al menos 3 caracteres");
  }

  const db = await getDb();
  const generado = generarToken();
  const limite = normalizarLimiteToken(limitePorMinuto);
  const dias = normalizarDiasValidez(diasValidez);
  const expiraEn = dias === null ? null : new Date(Date.now() + dias * 24 * 60 * 60 * 1000);

  const filas = await db
    .insert(apiTokens)
    .values({
      id: crypto.randomUUID(),
      nombre: limpio,
      prefijo: generado.prefijo,
      hash: generado.hash,
      limitePorMinuto: limite,
      creadoPor: actor,
      expiraEn,
    })
    .returning();

  await db.insert(auditoria).values({
    id: crypto.randomUUID(),
    actor,
    accion: "crear-token",
    entidad: "api-token",
    entidadId: filas[0].id,
    antes: null,
    despues: {
      nombre: limpio,
      prefijo: generado.prefijo,
      limite,
      expiraEn: expiraEn?.toISOString() ?? null,
    },
  });

  return { token: generado.token, resumen: resumir(filas[0]) };
}

/** Tokens ordenados del más reciente al más antiguo. */
export async function listarTokens(limite = 50): Promise<TokenResumen[]> {
  const db = await getDb();
  const filas = await db
    .select()
    .from(apiTokens)
    .orderBy(desc(apiTokens.creadoEn))
    .limit(Math.min(100, Math.max(1, Math.round(limite))));
  return filas.map(resumir);
}

/** Resuelve un token presentado por un cliente. */
export async function validarToken(
  token: string,
): Promise<{ id: string; nombre: string; limitePorMinuto: number } | null> {
  const db = await getDb();
  const filas = await db
    .select({
      id: apiTokens.id,
      nombre: apiTokens.nombre,
      limitePorMinuto: apiTokens.limitePorMinuto,
      activo: apiTokens.activo,
      expiraEn: apiTokens.expiraEn,
    })
    .from(apiTokens)
    .where(eq(apiTokens.hash, hashToken(token)))
    .limit(1);

  const fila = filas[0];
  if (!fila || !fila.activo) return null;
  if (fila.expiraEn && fila.expiraEn.getTime() <= Date.now()) return null;
  return { id: fila.id, nombre: fila.nombre, limitePorMinuto: fila.limitePorMinuto };
}

/** Suma un uso y actualiza la fecha de último acceso. */
export async function registrarUso(id: string): Promise<void> {
  const fecha = new Date();
  const pendiente = usosPendientes.get(id);
  if (pendiente) {
    pendiente.usos += 1;
    pendiente.ultimoUso = fecha;
  } else {
    usosPendientes.set(id, { usos: 1, ultimoUso: fecha });
  }

  asegurarVolcadoPeriodico();

  // Un token muy activo no espera al temporizador: al llegar al umbral se
  // vuelca en segundo plano sin bloquear la petición que lo ha disparado.
  if ((pendiente?.usos ?? 1) >= USOS_POR_VOLCADO) {
    void flushUsosTokens().catch((error) => {
      registrar("tokens.volcado_fallido", "warn", { motivo: motivo(error) });
    });
  }
}

/** Revoca un token de forma inmediata y auditada. */
export async function revocarToken(id: string, actor: string): Promise<boolean> {
  const db = await getDb();
  const filas = await db
    .select({ nombre: apiTokens.nombre, prefijo: apiTokens.prefijo, activo: apiTokens.activo })
    .from(apiTokens)
    .where(eq(apiTokens.id, id))
    .limit(1);
  const fila = filas[0];
  if (!fila || !fila.activo) return false;

  await db
    .update(apiTokens)
    .set({ activo: false, revocadoEn: new Date() })
    .where(eq(apiTokens.id, id));

  await db.insert(auditoria).values({
    id: crypto.randomUUID(),
    actor,
    accion: "revocar-token",
    entidad: "api-token",
    entidadId: id,
    antes: { nombre: fila.nombre, prefijo: fila.prefijo, activo: true },
    despues: { activo: false },
  });

  return true;
}

/**
 * Número de tokens activos y peticiones acumuladas.
 *
 * El contador refleja el último volcado: puede ir hasta ~20 s por detrás de los
 * usos reales, que es el precio de no escribir en cada petición.
 */
export async function resumenTokens(): Promise<{
  activos: number;
  peticiones: number;
  ultimoUso: string | null;
}> {
  const db = await getDb();
  const filas = await db
    .select({
      activos: sql<number>`count(*) filter (where ${apiTokens.activo})`,
      peticiones: sql<number>`coalesce(sum(${apiTokens.usos}), 0)`,
      ultimoUso: sql<string | null>`max(${apiTokens.ultimoUso})`,
    })
    .from(apiTokens);
  const fila = filas[0];
  const ultimo = fila?.ultimoUso;
  return {
    activos: Number(fila?.activos ?? 0),
    peticiones: Number(fila?.peticiones ?? 0),
    ultimoUso: ultimo ? new Date(ultimo).toISOString() : null,
  };
}
