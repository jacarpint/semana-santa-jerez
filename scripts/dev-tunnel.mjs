#!/usr/bin/env node
/**
 * Arranca el servidor de desarrollo y publica su puerto con OpenTunnel.
 *
 * - Elige un puerto libre a partir de PORT (3000 por defecto).
 * - Espera a que Next responda y crea una ruta temporal de OpenTunnel.
 * - Al pulsar Ctrl+C (o si el servidor termina) elimina la ruta.
 *
 * Uso:
 *   npm run dev:tunnel
 *   PORT=4000 npm run dev:tunnel
 *
 * OpenTunnel se usa desde el CLI si está instalado; si no, se ejecuta con
 * `npx -y opentunnel@latest`. La primera vez crea la identidad del perfil
 * `dev-preview` y puede tardar un poco en validar el certificado.
 */

import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import net from "node:net";
import { setTimeout as delay } from "node:timers/promises";

const PERFIL = process.env.OPENTUNNEL_PROFILE ?? "dev-preview";
const PUERTO_INICIAL = Number.parseInt(process.env.PORT ?? "3000", 10);
const NPM = process.platform === "win32" ? "npm.cmd" : "npm";

let hijo = null;
let rutaTunel = null;
let urlTunel = null;
let limpiando = false;

function puertoLibre(puerto) {
  return new Promise((resolve) => {
    const servidor = net.createServer();
    servidor.once("error", () => resolve(false));
    servidor.once("listening", () => servidor.close(() => resolve(true)));
    servidor.listen(puerto, "127.0.0.1");
  });
}

async function elegirPuerto(inicial) {
  for (let puerto = inicial; puerto < inicial + 50; puerto += 1) {
    if (await puertoLibre(puerto)) return puerto;
  }
  throw new Error(`No he encontrado un puerto libre entre ${inicial} y ${inicial + 49}.`);
}

function comandoOpenTunnel() {
  const local = spawnSync("opentunnel", ["--version"], { stdio: "ignore" });
  if (local.status === 0) return { comando: "opentunnel", base: [] };
  return { comando: "npx", base: ["-y", "opentunnel@latest"] };
}

const OT = comandoOpenTunnel();

function ejecutarOT(args, { silencioso = false } = {}) {
  const proceso = spawn(OT.comando, [...OT.base, ...args], {
    stdio: silencioso ? ["ignore", "pipe", "pipe"] : ["inherit", "pipe", "pipe"],
  });
  let salida = "";
  proceso.stdout?.on("data", (trozo) => {
    salida += trozo;
    if (!silencioso) process.stdout.write(trozo);
  });
  proceso.stderr?.on("data", (trozo) => {
    salida += trozo;
    if (!silencioso) process.stderr.write(trozo);
  });
  return { proceso, salida: () => salida };
}

async function esperarServidor(puerto, intentos = 180) {
  const url = `http://127.0.0.1:${puerto}/`;
  for (let intento = 0; intento < intentos; intento += 1) {
    if (hijo?.exitCode !== null) {
      throw new Error("El servidor se ha cerrado antes de estar listo.");
    }
    try {
      const respuesta = await fetch(url, { signal: AbortSignal.timeout(1200) });
      if (respuesta.status < 500) return;
    } catch {
      // Todavía compilando o arrancando.
    }
    await delay(500);
  }
  throw new Error(`El servidor no respondió en ${url} después de 90 s.`);
}

/** Limpia rutas antiguas del mismo puerto que quedaron de un cierre forzado. */
async function limpiarRutasAntiguas(puerto) {
  const { proceso, salida } = ejecutarOT(
    ["route", "list", "--profile", PERFIL],
    { silencioso: true },
  );
  try {
    await once(proceso, "close");
  } catch {
    return;
  }
  const texto = salida();
  const prefijo = `→ 127.0.0.1:${puerto}`;
  for (const linea of texto.split("\n")) {
    if (!linea.includes(prefijo)) continue;
    const nombre = linea.trim().split(/\s+/)[0];
    if (!nombre || nombre.includes("→")) continue;
    console.log(`Limpiando ruta antigua ${nombre} del puerto ${puerto}…`);
    const limpieza = ejecutarOT(["route", "remove", nombre, "--profile", PERFIL], {
      silencioso: true,
    });
    await once(limpieza.proceso, "close").catch(() => undefined);
  }
}

async function crearTunel(puerto) {
  await limpiarRutasAntiguas(puerto);
  const { proceso, salida } = ejecutarOT([
    "route",
    "add",
    String(puerto),
    "--profile",
    PERFIL,
  ]);
  const [codigo] = await once(proceso, "close");
  if (codigo !== 0) {
    throw new Error("OpenTunnel no pudo crear la ruta. Revisa la salida de arriba.");
  }
  const texto = salida();
  rutaTunel = texto.match(/Added route (\S+)/)?.[1] ?? null;
  urlTunel = texto.match(/https:\/\/\S+/)?.[0] ?? null;
  if (!rutaTunel || !urlTunel) {
    throw new Error("OpenTunnel no devolvió una URL reconocible.");
  }
}

function matarArbol(senal) {
  if (!hijo?.pid) return;
  try {
    if (process.platform !== "win32") process.kill(-hijo.pid, senal);
    else hijo.kill(senal);
  } catch {
    try {
      hijo.kill(senal);
    } catch {
      // Ya estaba cerrado.
    }
  }
}

async function limpiar(codigo = 0) {
  if (limpiando) return;
  limpiando = true;

  if (rutaTunel) {
    console.log(`\nCerrando el túnel ${rutaTunel}…`);
    const { proceso } = ejecutarOT(
      ["route", "remove", rutaTunel, "--profile", PERFIL],
      { silencioso: true },
    );
    await Promise.race([once(proceso, "close"), delay(8000)]);
    rutaTunel = null;
  }

  if (hijo && hijo.exitCode === null) {
    matarArbol("SIGINT");
    await Promise.race([once(hijo, "close"), delay(5000)]);
    if (hijo.exitCode === null) matarArbol("SIGKILL");
  }

  process.exit(codigo);
}

process.on("SIGINT", () => void limpiar(0));
process.on("SIGTERM", () => void limpiar(0));
process.on("SIGHUP", () => void limpiar(0));
process.on("SIGQUIT", () => void limpiar(0));
process.on("uncaughtException", (error) => {
  console.error(error);
  void limpiar(1);
});
process.on("unhandledRejection", (error) => {
  console.error(error);
  void limpiar(1);
});
process.on("exit", () => {
  // Último recurso si el proceso sale sin pasar por limpiar().
  if (rutaTunel) {
    spawnSync(
      OT.comando,
      [...OT.base, "route", "remove", rutaTunel, "--profile", PERFIL],
      { stdio: "ignore" },
    );
  }
});

try {
  const puerto = await elegirPuerto(
    Number.isFinite(PUERTO_INICIAL) ? PUERTO_INICIAL : 3000,
  );

  if (puerto !== PUERTO_INICIAL) {
    console.log(
      `El puerto ${PUERTO_INICIAL} está ocupado; usando el ${puerto}.\n`,
    );
  }

  hijo = spawn(NPM, ["run", "dev", "--", "--port", String(puerto)], {
    stdio: "inherit",
    env: { ...process.env, PORT: String(puerto) },
    // Grupo propio para poder parar también los procesos nietos de npm/Next.
    detached: process.platform !== "win32",
  });
  hijo.on("close", (codigo) => void limpiar(codigo ?? 0));

  await esperarServidor(puerto);
  console.log(`\nServidor listo en http://localhost:${puerto}`);
  console.log("Creando una ruta temporal de OpenTunnel…\n");

  await crearTunel(puerto);

  console.log(`\n  App local:  http://localhost:${puerto}`);
  console.log(`  Túnel:      ${urlTunel}`);
  console.log("  Abre la URL del túnel en el móvil.");
  console.log("  Pulsa Ctrl+C para parar el servidor y destruir la ruta.\n");
} catch (error) {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  await limpiar(1);
}
