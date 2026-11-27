import { NextResponse } from "next/server";
import { esTokenValido } from "./token-format";
import { LIMITE_ANONIMO_POR_MINUTO } from "./token-constants";
import { ipDe, permitir } from "@/lib/rate-limit";
import { registrarUso, validarToken } from "@/lib/db/tokens";

/**
 * Control de acceso a los endpoints públicos de lectura.
 *
 * Sin cabecera `Authorization` se aplica un límite anónimo por IP y endpoint.
 * Con `Authorization: Bearer <token>` se valida el token en PGlite, se aplica
 * su límite propio y se anota el uso para el panel. El uso se acumula en
 * memoria y se vuelca por lotes, así que una lectura de la API no provoca una
 * escritura en la base. Un token inválido o revocado devuelve 401 en lugar de
 * degradar a anónimo.
 */

export interface AccesoApi {
  tokenId: string | null;
  nombre: string | null;
  limite: number;
}

export type ResultadoAcceso =
  | { response: NextResponse }
  | { acceso: AccesoApi };

function error(status: number, mensaje: string, extra?: Record<string, string>): NextResponse {
  return NextResponse.json(
    { error: mensaje },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...extra,
      },
    },
  );
}

export async function comprobarAccesoApi(
  request: Request,
  ambito: string,
): Promise<ResultadoAcceso> {
  const cabecera = request.headers.get("authorization");

  if (cabecera) {
    const coincidencia = cabecera.match(/^Bearer\s+(.+)$/i);
    const token = coincidencia?.[1]?.trim();
    if (!token || !esTokenValido(token)) {
      return {
        response: error(401, "Token de API inválido", {
          "WWW-Authenticate": 'Bearer realm="carrera-oficial"',
        }),
      };
    }

    try {
      const registro = await validarToken(token);
      if (!registro) {
        return {
          response: error(401, "Token de API revocado o inexistente", {
            "WWW-Authenticate": 'Bearer realm="carrera-oficial"',
          }),
        };
      }

      if (!permitir(`token:${registro.id}:${ambito}`, registro.limitePorMinuto, 60_000)) {
        return {
          response: error(429, "Límite del token alcanzado; prueba en un minuto", {
            "Retry-After": "60",
            "X-RateLimit-Limit": String(registro.limitePorMinuto),
          }),
        };
      }

      void registrarUso(registro.id).catch(() => {
        // El uso es telemetría: si falla no debe romper la respuesta.
      });

      return {
        acceso: {
          tokenId: registro.id,
          nombre: registro.nombre,
          limite: registro.limitePorMinuto,
        },
      };
    } catch {
      return {
        response: error(503, "El servicio de tokens no está disponible"),
      };
    }
  }

  const ip = ipDe(request);
  if (!permitir(`anon:${ip}:${ambito}`, LIMITE_ANONIMO_POR_MINUTO, 60_000)) {
    return {
      response: error(429, "Límite anónimo alcanzado; usa un token para más peticiones", {
        "Retry-After": "60",
        "X-RateLimit-Limit": String(LIMITE_ANONIMO_POR_MINUTO),
      }),
    };
  }

  return {
    acceso: {
      tokenId: null,
      nombre: null,
      limite: LIMITE_ANONIMO_POR_MINUTO,
    },
  };
}
