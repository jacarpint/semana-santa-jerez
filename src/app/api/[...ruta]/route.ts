import { NextResponse } from "next/server";
import { buscarManejador, RUTAS_REGISTRADAS } from "@/lib/api/rutas/registro";

/**
 * Única Serverless Function de la API.
 *
 * Vercel Hobby limita el despliegue a 12 funciones y Next.js crea una por
 * `route.ts`. Este catch-all conserva las URLs (`/api/mapa`, `/api/radar`, …)
 * y delega en `src/lib/api/rutas/registro.ts`.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Las rutas y el radar pueden tardar en origen; 60 s es el máximo de Hobby. */
export const maxDuration = 60;

interface Contexto {
  params: Promise<{ ruta?: string[] }>;
}

async function despachar(
  request: Request,
  contexto: Contexto,
  metodo: string,
): Promise<Response> {
  const { ruta = [] } = await contexto.params;
  const manejador = buscarManejador(metodo, ruta);
  if (!manejador) {
    return NextResponse.json(
      {
        error: "ruta_no_encontrada",
        ruta: `/api/${ruta.join("/")}`,
        metodos: RUTAS_REGISTRADAS,
      },
      { status: 404 },
    );
  }
  return manejador(request, contexto);
}

export async function GET(request: Request, contexto: Contexto): Promise<Response> {
  return despachar(request, contexto, "GET");
}

export async function POST(request: Request, contexto: Contexto): Promise<Response> {
  return despachar(request, contexto, "POST");
}

export async function DELETE(request: Request, contexto: Contexto): Promise<Response> {
  return despachar(request, contexto, "DELETE");
}

export function OPTIONS(): Response {
  return new NextResponse(null, {
    status: 204,
    headers: { Allow: "GET, POST, DELETE, OPTIONS" },
  });
}
