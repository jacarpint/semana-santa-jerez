import { boolean, doublePrecision, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { Cofradia, Corte } from "@/lib/types";

/**
 * Esquema de edición del panel.
 *
 * La ficha completa de la cofradía se guarda en `data` (JSONB) para que el
 * editor pueda evolucionar sin migraciones por cada campo. Las columnas
 * indexadas (`slug`, `dia`, etc.) sirven para listar y filtrar. El esquema es
 * Postgres estándar: el día que se cambie PGlite por Postgres solo cambia el
 * driver de Drizzle.
 */
export const cofradias = pgTable("cofradias", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nombre: text("nombre").notNull(),
  nombreCorto: text("nombre_corto").notNull(),
  dia: text("dia").notNull(),
  templo: text("templo").notNull(),
  data: jsonb("data").$type<Cofradia>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  updatedBy: text("updated_by"),
});

export const cortes = pgTable("cortes", {
  id: text("id").primaryKey(),
  data: jsonb("data").$type<Corte>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  updatedBy: text("updated_by"),
});

/** Ajustes de la aplicación editables desde el panel (clave → valor). */
export const ajustes = pgTable("ajustes", {
  clave: text("clave").primaryKey(),
  valor: jsonb("valor").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  updatedBy: text("updated_by"),
});

export const publicaciones = pgTable("publicaciones", {  id: text("id").primaryKey(),
  year: integer("year").notNull(),
  version: integer("version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  createdBy: text("created_by").notNull(),
  nota: text("nota"),
  payload: jsonb("payload").$type<Cofradia[]>().notNull(),
});

/**
 * Suscripciones Web Push preparadas para la siguiente fase. La app actual solo
 * usa avisos in-app; esta tabla permite guardar el endpoint y las preferencias
 * sin cambiar el modelo cuando se active el envío.
 */
export const suscripciones = pgTable("suscripciones", {
  id: text("id").primaryKey(),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  cofradias: jsonb("cofradias").$type<string[]>().notNull(),
  leadMinutes: integer("lead_minutes").notNull(),
  quietHours: text("quiet_hours"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Registro de avisos ya enviados por push, para no duplicar. */
export const envios = pgTable("envios", {
  id: text("id").primaryKey(),
  suscripcionId: text("suscripcion_id").notNull(),
  notificacionId: text("notificacion_id").notNull(),
  enviadoAt: timestamp("enviado_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditoria = pgTable("auditoria", {
  id: text("id").primaryKey(),
  actor: text("actor").notNull(),
  accion: text("accion").notNull(),
  entidad: text("entidad").notNull(),
  entidadId: text("entidad_id"),
  antes: jsonb("antes"),
  despues: jsonb("despues"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Avisos ciudadanos pendientes de moderación y ya publicados. */
export const reportes = pgTable("reportes", {
  id: text("id").primaryKey(),
  tipo: text("tipo").notNull(),
  descripcion: text("descripcion").notNull(),
  lat: doublePrecision("lat"),
  lon: doublePrecision("lon"),
  puntoId: text("punto_id"),
  cofradiaSlug: text("cofradia_slug"),
  estado: text("estado").notNull().default("pendiente"),
  creadoEn: timestamp("creado_en", { withTimezone: true }).defaultNow().notNull(),
  moderadoPor: text("moderado_por"),
  moderadoEn: timestamp("moderado_en", { withTimezone: true }),
});

/**
 * Tokens de lectura de la API pública para medios y hostelería.
 *
 * Solo se guarda el hash SHA-256: el token completo se enseña una vez al
 * crearlo. La revocación es inmediata y queda auditada.
 */
export const apiTokens = pgTable("api_tokens", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  prefijo: text("prefijo").notNull(),
  hash: text("hash").notNull().unique(),
  limitePorMinuto: integer("limite_por_minuto").notNull().default(300),
  activo: boolean("activo").notNull().default(true),
  creadoEn: timestamp("creado_en", { withTimezone: true }).defaultNow().notNull(),
  creadoPor: text("creado_por").notNull(),
  ultimoUso: timestamp("ultimo_uso", { withTimezone: true }),
  usos: integer("usos").notNull().default(0),
  /** null = sin caducidad (tokens anteriores a la migración o explícitos). */
  expiraEn: timestamp("expira_en", { withTimezone: true }),
  revocadoEn: timestamp("revocado_en", { withTimezone: true }),
});
