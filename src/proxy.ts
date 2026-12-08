import { NextResponse, type NextRequest } from "next/server";

/**
 * CORS de la API pública.
 *
 * Por defecto solo se permite el mismo origen: la app funciona igual y un
 * tercero puede consumir la API desde servidor, que no necesita CORS. Para
 * permitir navegadores de otros dominios, configurar `API_CORS_ORIGINS` con una
 * lista separada por comas. Nunca se anuncia `Authorization` salvo que el
 * origen esté explícitamente autorizado.
 */
const API_PUBLICA = /^\/api\/(?!admin\/|push\/)/;

function cors(request: NextRequest): Record<string, string> {
  const cabeceras: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  const origen = request.headers.get("origin");
  if (!origen) return cabeceras;

  const permitidos = (process.env.API_CORS_ORIGINS ?? "")
    .split(",")
    .map((valor) => valor.trim())
    .filter(Boolean);

  // El comodín ya no se acepta: permitiría que cualquier web llamara a los
  // endpoints de escritura (rutas, reportes) desde el navegador. Hay que
  // listar los orígenes de confianza uno a uno.
  if (permitidos.includes("*")) {
    return cabeceras;
  }
  if (!permitidos.includes(origen)) return cabeceras;

  cabeceras["Access-Control-Allow-Origin"] = origen;
  cabeceras["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
  return cabeceras;
}

export function proxy(request: NextRequest) {
  if (!API_PUBLICA.test(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const cabeceras = cors(request);
  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: { ...cabeceras, "Cache-Control": "no-store" },
    });
  }

  const response = NextResponse.next();
  for (const [clave, valor] of Object.entries(cabeceras)) {
    response.headers.set(clave, valor);
  }
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
