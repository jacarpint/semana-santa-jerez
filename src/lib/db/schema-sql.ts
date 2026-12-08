/**
 * DDL de arranque para PGlite. Es SQL estándar de Postgres: el mismo esquema
 * se puede aplicar a un Postgres gestionado cuando se migre.
 */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS cofradias (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  nombre text NOT NULL,
  nombre_corto text NOT NULL,
  dia text NOT NULL,
  templo text NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);

CREATE TABLE IF NOT EXISTS cortes (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);

CREATE TABLE IF NOT EXISTS ajustes (
  clave text PRIMARY KEY,
  valor jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);

CREATE TABLE IF NOT EXISTS publicaciones (
  id text PRIMARY KEY,
  year integer NOT NULL,
  version integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by text NOT NULL,
  nota text,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS suscripciones (
  id text PRIMARY KEY,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  cofradias jsonb NOT NULL,
  lead_minutes integer NOT NULL,
  quiet_hours text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS envios (
  id text PRIMARY KEY,
  suscripcion_id text NOT NULL,
  notificacion_id text NOT NULL,
  enviado_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS envios_suscripcion_idx ON envios (suscripcion_id);

CREATE TABLE IF NOT EXISTS auditoria (
  id text PRIMARY KEY,
  actor text NOT NULL,
  accion text NOT NULL,
  entidad text NOT NULL,
  entidad_id text,
  antes jsonb,
  despues jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cofradias_dia_idx ON cofradias (dia);

-- (year, version) identifica una publicación: dos filas con la misma
-- temporada y versión romperían el historial y las restauraciones. El índice
-- se crea dentro de un bloque tolerante a errores porque una base creada antes
-- de esta regla puede contener duplicados: un CREATE UNIQUE INDEX normal
-- fallaría y dejaría la app sin arrancar. Si no se puede crear, se avisa y se
-- sigue sirviendo; publish.ts calcula la versión con max+1 y reintenta si la
-- fila choca, de modo que el uso normal sigue sin duplicar versiones.
DO $$
BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS publicaciones_year_version_uidx
    ON publicaciones (year, version);
EXCEPTION WHEN unique_violation THEN
  RAISE NOTICE 'publicaciones: hay versiones duplicadas; no se crea el índice único';
END $$;

CREATE TABLE IF NOT EXISTS reportes (
  id text PRIMARY KEY,
  tipo text NOT NULL,
  descripcion text NOT NULL,
  lat double precision,
  lon double precision,
  punto_id text,
  cofradia_slug text,
  estado text NOT NULL DEFAULT 'pendiente',
  creado_en timestamptz NOT NULL DEFAULT now(),
  moderado_por text,
  moderado_en timestamptz
);

CREATE INDEX IF NOT EXISTS reportes_estado_idx ON reportes (estado, creado_en DESC);

CREATE TABLE IF NOT EXISTS api_tokens (
  id text PRIMARY KEY,
  nombre text NOT NULL,
  prefijo text NOT NULL,
  hash text NOT NULL UNIQUE,
  limite_por_minuto integer NOT NULL DEFAULT 300,
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamptz NOT NULL DEFAULT now(),
  creado_por text NOT NULL,
  ultimo_uso timestamptz,
  usos integer NOT NULL DEFAULT 0,
  expira_en timestamptz,
  revocado_en timestamptz
);

-- Migración para bases creadas antes de la caducidad de tokens.
ALTER TABLE api_tokens ADD COLUMN IF NOT EXISTS expira_en timestamptz;
`;
