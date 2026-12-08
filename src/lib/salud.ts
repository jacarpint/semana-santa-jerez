import fs from "node:fs/promises";
import { sql } from "drizzle-orm";
import { getDb } from "./db/client";
import { latestFile } from "./data/paths";
import { getRuntimeInfo } from "./data/runtime";

/**
 * Comprobación integral de salud para monitorización y `HEALTHCHECK`.
 *
 * Reúne en una sola respuesta lo que puede impedir servir la app: la base
 * PGlite, su esquema, el snapshot de temporada y la configuración de push. No
 * requiere autenticación y no devuelve rutas absolutas, secretos ni datos de
 * usuarios: solo booleanos, tamaños, versiones y códigos de error.
 */

/** Tablas que crea `SCHEMA_SQL`; si falta alguna, el esquema no está listo. */
const TABLAS_REQUERIDAS = [
  "cofradias",
  "cortes",
  "ajustes",
  "publicaciones",
  "suscripciones",
  "envios",
  "auditoria",
  "reportes",
  "api_tokens",
] as const;

export interface ComprobacionBaseDatos {
  ok: boolean;
  /** `true` si `getDb()` ha podido aplicar el DDL y están todas las tablas. */
  esquemaListo: boolean;
  /** Tablas del esquema que no existen (vacío si todo está bien). */
  tablasFaltantes: string[];
  /** Código de error del sistema de ficheros/SQL, si lo hay. */
  codigo: string | null;
}

export interface ComprobacionTemporada {
  source: "published" | "demo";
  version: number | null;
  publishedAt: string | null;
  /** Año declarado dentro del `latest.json`, si existe y es legible. */
  anio: number | null;
  latest: {
    existe: boolean;
    bytes: number | null;
    modificadoEn: string | null;
  };
}

export interface ComprobacionPush {
  habilitado: boolean;
  vapidConfigurado: boolean;
  /**
   * Última pasada conocida, si algún planificador la publica en el hook
   * global. El planificador actual no expone su estado interno; en ese caso
   * queda `null` y la salud no lo considera un fallo.
   */
  ultimaEjecucion: string | null;
}

export interface ComprobacionConfiguracion {
  authSecret: boolean;
  adminPasswordHash: boolean;
  publishSecret: boolean;
  trustProxyHops: number;
}

export interface EstadoSalud {
  ok: boolean;
  comprobadoEn: string;
  baseDeDatos: ComprobacionBaseDatos;
  temporada: ComprobacionTemporada;
  push: ComprobacionPush;
  configuracion: ComprobacionConfiguracion;
  problemas: string[];
}

/**
 * El planificador de `src/lib/push/scheduler.ts` no publica su última
 * ejecución. Para no inventar un timestamp, aceptamos este hook opcional: un
 * planificador o un cron futuro puede escribirlo y `/api/salud` lo mostrará.
 */
interface GlobalSalud {
  __carreraPushUltimaEjecucion?: unknown;
}

function codigoError(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const codigo = (error as { code?: unknown }).code;
    if (typeof codigo === "string") return codigo;
  }
  return null;
}

function ultimaEjecucionPush(): string | null {
  const valor = (globalThis as GlobalSalud).__carreraPushUltimaEjecucion;
  if (typeof valor === "string") return valor;
  if (typeof valor === "number" && Number.isFinite(valor)) {
    return new Date(valor).toISOString();
  }
  return null;
}

async function comprobarBaseDatos(): Promise<{
  estado: ComprobacionBaseDatos;
  problemas: string[];
}> {
  try {
    const db = await getDb();
    // `getDb()` aplica el DDL al arrancar; este SELECT confirma que la conexión
    // responde de verdad y no solo que el objeto está creado.
    await db.execute<{ ok: number }>(sql`select 1 as ok`);

    const tablas = await db.execute<{ tabla: string }>(
      sql`select table_name as tabla
          from information_schema.tables
          where table_schema = 'public'`,
    );
    const presentes = new Set(tablas.rows.map((fila) => fila.tabla));
    const tablasFaltantes = TABLAS_REQUERIDAS.filter((tabla) => !presentes.has(tabla));

    return {
      estado: {
        ok: tablasFaltantes.length === 0,
        esquemaListo: tablasFaltantes.length === 0,
        tablasFaltantes,
        codigo: null,
      },
      problemas:
        tablasFaltantes.length === 0
          ? []
          : [`El esquema está incompleto: faltan ${tablasFaltantes.join(", ")}`],
    };
  } catch (error) {
    const codigo = codigoError(error);
    return {
      // Los detalles del error pueden incluir rutas del volumen; solo se
      // expone el código (ENOENT, EACCES, SQLSTATE…) para diagnosticar.
      estado: { ok: false, esquemaListo: false, tablasFaltantes: [], codigo },
      problemas: [
        `La base de datos no responde${codigo ? ` (${codigo})` : ""}`,
      ],
    };
  }
}

async function comprobarTemporada(): Promise<{
  estado: ComprobacionTemporada;
  problemas: string[];
}> {
  const problemas: string[] = [];
  const latest: ComprobacionTemporada["latest"] = {
    existe: false,
    bytes: null,
    modificadoEn: null,
  };
  let anio: number | null = null;

  try {
    const infoArchivo = await fs.stat(latestFile());
    latest.existe = true;
    latest.bytes = infoArchivo.size;
    latest.modificadoEn = infoArchivo.mtime.toISOString();
  } catch (error) {
    const codigo = codigoError(error);
    // Un despliegue recién creado sirve el dataset de demostración y todavía
    // no tiene `latest.json`: no es un fallo. Cualquier otro error sí.
    if (codigo !== "ENOENT") {
      problemas.push(
        `No se pudo leer el snapshot de temporada${codigo ? ` (${codigo})` : ""}`,
      );
    }
  }

  if (latest.existe) {
    try {
      const datos = JSON.parse(await fs.readFile(latestFile(), "utf8")) as {
        year?: unknown;
        cofradias?: unknown;
      };
      anio = typeof datos.year === "number" ? datos.year : null;
      const esperado = Number(process.env.SEASON_YEAR ?? 2027);
      if (anio !== esperado) {
        problemas.push(
          `latest.json es de ${anio ?? "un año desconocido"}; se esperaba ${esperado}`,
        );
      }
      if (!Array.isArray(datos.cofradias) || datos.cofradias.length === 0) {
        problemas.push("latest.json no contiene cofradías");
      }
    } catch {
      problemas.push("latest.json existe pero no es JSON válido");
    }
  }

  const info = await getRuntimeInfo();
  if (latest.existe && info.source !== "published") {
    problemas.push(
      "latest.json existe pero no es válido; se está sirviendo el dataset de demostración",
    );
  }
  if (latest.existe && latest.bytes === 0) {
    problemas.push("latest.json está vacío");
  }
  if (process.env.EXIGIR_DATOS_PUBLICADOS === "true" && info.source !== "published") {
    problemas.push(
      "EXIGIR_DATOS_PUBLICADOS=true y se está sirviendo el dataset de demostración",
    );
  }

  return {
    estado: {
      source: info.source,
      version: info.version,
      publishedAt: info.publishedAt,
      anio,
      latest,
    },
    problemas,
  };
}

function comprobarPush(): { estado: ComprobacionPush; problemas: string[] } {
  const habilitado = process.env.PUSH_ENABLED === "true";
  const vapidConfigurado = Boolean(
    process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY,
  );
  const estado: ComprobacionPush = {
    habilitado,
    vapidConfigurado,
    ultimaEjecucion: habilitado ? ultimaEjecucionPush() : null,
  };
  // Con PUSH_ENABLED=true pero sin claves, el planificador arranca y no envía
  // nada: preferimos que la monitorización lo vea como un fallo de config.
  const problemas =
    habilitado && !vapidConfigurado
      ? ["PUSH_ENABLED=true pero faltan VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY"]
      : [];
  return { estado, problemas };
}

/** Configuración mínima que debe estar presente en un despliegue público. */
function comprobarConfiguracion(): {
  estado: ComprobacionConfiguracion;
  problemas: string[];
} {
  const estado: ComprobacionConfiguracion = {
    authSecret: Boolean(process.env.AUTH_SECRET),
    adminPasswordHash: Boolean(process.env.ADMIN_PASSWORD_HASH),
    publishSecret: Boolean(process.env.ADMIN_PUBLISH_SECRET),
    trustProxyHops: Number(process.env.TRUST_PROXY_HOPS ?? 0),
  };
  const problemas: string[] = [];
  if (process.env.NODE_ENV === "production") {
    if (!estado.authSecret) problemas.push("Falta AUTH_SECRET");
    if (!estado.adminPasswordHash) problemas.push("Falta ADMIN_PASSWORD_HASH");
    if (!estado.publishSecret) problemas.push("Falta ADMIN_PUBLISH_SECRET (cron de publicación)");
    if (estado.trustProxyHops < 1) problemas.push("TRUST_PROXY_HOPS debería ser >= 1 detrás de un proxy");
  }
  return { estado, problemas };
}

/** Ejecuta todas las comprobaciones sin lanzar: los fallos van en `problemas`. */
export async function comprobarSalud(): Promise<EstadoSalud> {
  const [baseDatos, temporada, push] = await Promise.all([
    comprobarBaseDatos(),
    comprobarTemporada(),
    Promise.resolve(comprobarPush()),
  ]);
  const configuracion = comprobarConfiguracion();

  const problemas = [
    ...baseDatos.problemas,
    ...temporada.problemas,
    ...push.problemas,
    ...configuracion.problemas,
  ];

  return {
    ok: problemas.length === 0,
    comprobadoEn: new Date().toISOString(),
    baseDeDatos: baseDatos.estado,
    temporada: temporada.estado,
    push: push.estado,
    configuracion: configuracion.estado,
    problemas,
  };
}
