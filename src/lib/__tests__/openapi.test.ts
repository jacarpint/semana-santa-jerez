import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ENDPOINTS_API } from "../api/catalog";
import { crearOpenApi } from "../api/openapi";

const spec = crearOpenApi("https://carrera-oficial-jerez.es");
const paths = spec.paths as Record<string, Record<string, unknown>>;

/** Raíz del repositorio: vitest se ejecuta desde el directorio del proyecto. */
const RAIZ = process.cwd();

function resolverReferencia(ref: string): unknown {
  if (!ref.startsWith("#/")) return undefined;
  let actual: unknown = spec;
  for (const parte of ref.slice(2).split("/")) {
    if (!actual || typeof actual !== "object") return undefined;
    actual = (actual as Record<string, unknown>)[parte];
  }
  return actual;
}

/** Ruta del `route.ts` que sirve una ruta de la API (`/api/x` → `src/app/api/x/route.ts`). */
function ficheroDeRuta(ruta: string): string {
  return path.join(RAIZ, "src", "app", ruta.replace(/^\//, ""), "route.ts");
}

/** Respuesta 200 de una operación del documento, ya tipada como objeto. */
function respuestaOk(ruta: string, metodo: "get" | "post"): Record<string, unknown> {
  const operacion = paths[ruta]?.[metodo] as
    | { responses?: Record<string, { content?: Record<string, { schema?: unknown }> }> }
    | undefined;
  return (operacion?.responses?.["200"] ?? {}) as Record<string, unknown>;
}

function schemaDeRespuesta(ruta: string, metodo: "get" | "post"): unknown {
  const respuesta = respuestaOk(ruta, metodo);
  const contenido = respuesta.content as
    | Record<string, { schema?: unknown }>
    | undefined;
  return contenido?.["application/json"]?.schema;
}

describe("OpenAPI de la API pública", () => {
  it("es OpenAPI 3.1 con servidor y contacto", () => {
    expect(spec.openapi).toBe("3.1.0");
    expect(spec.servers[0].url).toBe("https://carrera-oficial-jerez.es");
    expect(spec.info.title).toContain("Jerez");
    expect(JSON.stringify(spec).length).toBeGreaterThan(1000);
  });

  it("serializa como JSON válido", () => {
    const texto = JSON.stringify(spec);
    const vuelta = JSON.parse(texto) as { openapi?: string; paths?: object };
    expect(vuelta.openapi).toBe("3.1.0");
    expect(Object.keys(vuelta.paths ?? {}).length).toBeGreaterThan(0);
  });

  it("documenta todos los endpoints anunciados en el catálogo", () => {
    for (const endpoint of ENDPOINTS_API) {
      const operacion = paths[endpoint.ruta]?.[endpoint.metodo.toLowerCase()];
      expect(operacion, `${endpoint.metodo} ${endpoint.ruta}`).toBeTruthy();
    }
  });

  it("cada operación tiene operationId único", () => {
    const ids = new Set<string>();
    for (const [ruta, metodos] of Object.entries(paths)) {
      for (const [metodo, operacion] of Object.entries(metodos)) {
        const id = (operacion as { operationId?: string }).operationId;
        expect(id, `${metodo.toUpperCase()} ${ruta}`).toBeTruthy();
        expect(ids.has(id!), `operationId duplicado: ${id}`).toBe(false);
        ids.add(id!);
      }
    }
  });

  it("todas las referencias internas existen", () => {
    const refs = JSON.stringify(spec).match(/"\$ref":"([^"]+)"/g) ?? [];
    expect(refs.length).toBeGreaterThan(10);
    for (const bruto of refs) {
      const ref = JSON.parse(`{${bruto}}`).$ref as string;
      expect(resolverReferencia(ref), ref).toBeTruthy();
    }
  });

  it("cada ruta declarada tiene su route.ts", () => {
    const rutas = Object.keys(paths);
    expect(rutas.length).toBeGreaterThan(0);
    for (const ruta of rutas) {
      const fichero = ficheroDeRuta(ruta);
      expect(fs.existsSync(fichero), `${ruta} sin ${fichero}`).toBe(true);
    }
  });

  it("el número de rutas documentadas no baja de 12", () => {
    // Si se elimina una ruta del documento, este test obliga a hacerlo a
    // propósito en vez de dejar la API pública sin documentar por descuido.
    expect(Object.keys(paths).length).toBeGreaterThanOrEqual(12);
  });

  it("documenta el detalle de cofradía envuelto y el listado ligero", () => {
    const listado = spec.components.schemas.CofradiaListado;
    const claves = Object.keys(listado.properties);
    expect(claves).not.toContain("recorrido");
    expect(claves).not.toContain("historia");
    expect(claves).not.toContain("tiempoPasoMin");
    expect(claves).toContain("duracionMin");

    const detalle = spec.components.schemas.CofradiaDetalle;
    expect(detalle.required).toContain("cofradia");
    expect(detalle.properties).toHaveProperty("cofradia");
  });

  it("documenta posiciones como objetos planos", () => {
    const posicion = spec.components.schemas.PosicionCofradia;
    expect(posicion.required).toContain("slug");
    expect(posicion.required).toContain("ventana");
    expect(posicion.properties).not.toHaveProperty("cofradia");
    expect(schemaDeRespuesta("/api/positions", "get")).toEqual({
      $ref: "#/components/schemas/Posiciones",
    });
  });

  it("margenCorteMin solo se declara en cortes si la respuesta lo envía", () => {
    const cortes = spec.components.schemas.Cortes;
    expect(cortes.required).toContain("cortes");
    expect(cortes.required).not.toContain("margenCorteMin");
    expect(cortes.properties).toHaveProperty("margenCorteMin");
    expect(schemaDeRespuesta("/api/closures", "get")).toEqual({
      $ref: "#/components/schemas/Cortes",
    });
  });

  it("documenta ETag y 304 en /api/mapa", () => {
    const operacion = paths["/api/mapa"]?.get as {
      parameters?: { $ref?: string }[];
      responses: Record<string, { headers?: Record<string, unknown> }>;
    };
    expect(operacion).toBeTruthy();
    expect(operacion.responses["304"]).toBeTruthy();
    expect(operacion.responses["200"].headers).toHaveProperty("ETag");
    const nombres = (operacion.parameters ?? []).map((parametro) => parametro.$ref);
    expect(nombres).toContain("#/components/parameters/IfNoneMatch");
  });
});
