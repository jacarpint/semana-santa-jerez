/**
 * Verificación operativa contra un despliegue real.
 *
 * Pensada para cron/uptime: comprueba salud, configuración mínima, temporada
 * publicada y que el estado de datos responda. No necesita dependencias.
 *
 * Uso:
 *   SALUD_URL=https://tu-dominio/api/salud npm run salud
 *
 * Códigos de salida: 0 todo correcto; 1 cualquier comprobación fallida.
 */

const SALUD_URL = process.env.SALUD_URL ?? "http://127.0.0.1:3000/api/salud";
const BASE = new URL(SALUD_URL).origin;
const TIMEOUT = Number(process.env.SALUD_TIMEOUT_MS ?? 8000);

const fallos = [];

async function json(url) {
  const respuesta = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT),
    headers: { "user-agent": "carrera-oficial-operacion" },
  });
  const datos = await respuesta.json().catch(() => null);
  return { status: respuesta.status, datos };
}

try {
  const salud = await json(SALUD_URL);
  if (salud.status !== 200) fallos.push(`/api/salud respondió ${salud.status}`);
  if (!salud.datos?.ok) fallos.push("la salud no está en ok");
  if (salud.datos?.baseDeDatos?.ok !== true) fallos.push("la base de datos no responde");
  const faltantes = salud.datos?.baseDeDatos?.tablasFaltantes ?? [];
  if (faltantes.length > 0) fallos.push(`faltan tablas: ${faltantes.join(", ")}`);
  if (salud.datos?.configuracion?.authSecret !== true) fallos.push("falta AUTH_SECRET");
  if (salud.datos?.configuracion?.adminPasswordHash !== true) {
    fallos.push("falta ADMIN_PASSWORD_HASH");
  }
  if ((salud.datos?.configuracion?.trustProxyHops ?? 0) < 1) {
    fallos.push("TRUST_PROXY_HOPS debería ser >= 1 detrás de un proxy");
  }
  if (salud.datos?.push?.habilitado && !salud.datos?.push?.vapidConfigurado) {
    fallos.push("PUSH_ENABLED=true pero faltan claves VAPID");
  }
  for (const problema of salud.datos?.problemas ?? []) fallos.push(problema);

  const estado = await json(`${BASE}/api/estado`);
  if (estado.status !== 200) fallos.push(`/api/estado respondió ${estado.status}`);
  if (estado.datos && salud.datos?.temporada) {
    if (estado.datos.source !== salud.datos.temporada.source) {
      fallos.push("la fuente de /api/estado no coincide con /api/salud");
    }
    if (estado.datos.version !== salud.datos.temporada.version) {
      fallos.push("la versión de /api/estado no coincide con /api/salud");
    }
  }

  const t = salud.datos?.temporada;
  console.log(
    [
      `salud: ${salud.datos?.ok ? "ok" : "fallo"}`,
      `base: ${salud.datos?.baseDeDatos?.ok ? "ok" : "fallo"}`,
      `temporada: ${t?.source ?? "?"}`,
      `versión: ${t?.version ?? "demo"}`,
      `año: ${t?.anio ?? "?"}`,
      `push: ${salud.datos?.push?.habilitado ? "on" : "off"}`,
    ].join(" · "),
  );

  if (t?.source === "demo") {
    console.warn(
      "Aviso: se está sirviendo el dataset de demostración. Tras publicar, activa EXIGIR_DATOS_PUBLICADOS=true.",
    );
  }
} catch (error) {
  fallos.push(
    `no se pudo consultar ${SALUD_URL}: ${error instanceof Error ? error.message : String(error)}`,
  );
}

if (fallos.length > 0) {
  console.error("Fallo de operación:");
  for (const fallo of fallos) console.error("  ✗", fallo);
  process.exit(1);
}

console.log("OK: despliegue operativo.");
