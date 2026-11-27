import { NextResponse, type NextRequest } from "next/server";

/**
 * CORS de la API pública.
 *
 * Los endpoints de lectura y el planificador se pueden consumir desde medios,
 * hostelería o integraciones. Los de administración y push quedan fuera: usan
 * cookie de sesión o secreto y no deben anunciarse como API abierta.
 */
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
};

const API_PUBLICA = /^\/api\/(?!admin\/|push\/)/;

export function proxy(request: NextRequest) {
  if (!API_PUBLICA.test(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: { ...CORS, "Cache-Control": "no-store" },
    });
  }

  const response = NextResponse.next();
  for (const [clave, valor] of Object.entries(CORS)) {
    response.headers.set(clave, valor);
  }
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
