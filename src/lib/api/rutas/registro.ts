/**
 * Registro de la API pública y del panel.
 *
 * En Vercel Hobby solo se permiten 12 Serverless Functions por despliegue.
 * Next.js crea una función por cada `route.ts`, así que todas las rutas se
 * sirven desde un único catch-all (`/api/[...ruta]`) y aquí se decide cuál
 * atender. En local el comportamiento es idéntico al de las rutas separadas.
 */

import * as adminExportar from "./admin-exportar";
import * as adminPublicar from "./admin-publicar";
import * as calendario from "./calendario";
import * as closures from "./closures";
import * as cofradias from "./cofradias";
import * as configuracion from "./configuracion";
import * as estado from "./estado";
import * as horarios from "./horarios";
import * as mapa from "./mapa";
import * as notificaciones from "./notificaciones";
import * as openapi from "./openapi";
import * as positions from "./positions";
import * as pushEnviar from "./push-enviar";
import * as pushPrueba from "./push-prueba";
import * as pushSuscribir from "./push-suscribir";
import * as qr from "./qr";
import * as radarImagen from "./radar-imagen";
import * as radar from "./radar";
import * as reportes from "./reportes";
import * as rutas from "./rutas";
import * as salud from "./salud";
import * as viento from "./viento";
import * as weather from "./weather";

type Manejador = (
  request: Request,
  // Cada handler declara su propio contexto (`params` para la imagen del
  // radar); el catch-all lo pasa tal cual.
  contexto?: any,
) => Promise<Response> | Response;

const GET: Record<string, Manejador> = {
  "admin/exportar": adminExportar.GET,
  calendario: calendario.GET,
  closures: closures.GET,
  cofradias: cofradias.GET,
  configuracion: configuracion.GET,
  estado: estado.GET,
  horarios: horarios.GET,
  mapa: mapa.GET,
  openapi: openapi.GET,
  positions: positions.GET,
  "push/enviar": pushEnviar.GET,
  qr: qr.GET,
  radar: radar.GET,
  reportes: reportes.GET,
  salud: salud.GET,
  viento: viento.GET,
  weather: weather.GET,
};

const POST: Record<string, Manejador> = {
  "admin/publicar": adminPublicar.POST,
  notificaciones: notificaciones.POST,
  "push/enviar": pushEnviar.POST,
  "push/prueba": pushPrueba.POST,
  "push/suscribir": pushSuscribir.POST,
  reportes: reportes.POST,
  rutas: rutas.POST,
};

const DELETE: Record<string, Manejador> = {
  "push/suscribir": pushSuscribir.DELETE,
};

const POR_METODO: Record<string, Record<string, Manejador>> = { GET, POST, DELETE };

/** Resuelve un handler para una ruta y método, o `null` si no existe. */
export function buscarManejador(
  metodo: string,
  ruta: readonly string[],
): Manejador | null {
  // La imagen del radar usa un segmento dinámico (`/api/radar/imagen/[file]`).
  if (
    metodo === "GET" &&
    ruta[0] === "radar" &&
    ruta[1] === "imagen" &&
    typeof ruta[2] === "string" &&
    ruta[2].length > 0
  ) {
    const file = ruta[2];
    return (request) =>
      radarImagen.GET(request, {
        params: Promise.resolve({ file }),
      });
  }

  return POR_METODO[metodo]?.[ruta.join("/")] ?? null;
}

/** Rutas registradas, para tests y documentación. */
export const RUTAS_REGISTRADAS = {
  GET: Object.keys(GET),
  POST: Object.keys(POST),
  DELETE: Object.keys(DELETE),
} as const;
