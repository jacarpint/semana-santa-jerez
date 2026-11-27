import { NextResponse } from "next/server";
import { crearOpenApi } from "@/lib/api/openapi";
import { SITE_URL } from "@/lib/site-url";

export const dynamic = "force-dynamic";

/**
 * OpenAPI 3.1 de la API pública.
 *
 * `GET /api/openapi` · también se puede importar en Postman o Insomnia.
 */
export function GET(): NextResponse {
  return NextResponse.json(crearOpenApi(SITE_URL), {
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
