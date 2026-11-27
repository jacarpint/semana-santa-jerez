/**
 * Punto de encuentro familiar compartible.
 *
 * La familia acuerda un sitio y una hora por si se separa entre la gente. El
 * acuerdo se codifica en la propia URL (`/familia?punto=<código>`) para poder
 * enviarlo por WhatsApp sin cuentas ni servidor: el código viaja en base64url y
 * solo contiene el punto, la hora y una etiqueta libre.
 *
 * La forma serializada es deliberadamente corta (`{ v, p, h, e }`): cabe en un
 * mensaje, no se lee a simple vista y la versión permite cambiar el formato en
 * el futuro sin interpretar códigos antiguos como si fueran nuevos.
 */

export interface PuntoEncuentro {
  /** Id de un punto del mapa (`p-arenal`, `r-arenal`…). */
  puntoId: string;
  /** Hora local del acuerdo, `HH:MM`. */
  hora: string;
  /** Etiqueta libre («Fuente del Arenal»). Puede ir vacía. */
  etiqueta: string;
}

/** Forma serializada dentro del código. */
interface PuntoEncuentroCodificado {
  v: 1;
  p: string;
  h: string;
  e: string;
}

export const PUNTO_ENCUENTRO_PARAM = "punto";
export const VERSION_PUNTO_ENCUENTRO = 1;
export const MAX_PUNTO_ID = 60;
export const MAX_ETIQUETA = 60;

/** Hora local de 24 horas, `HH:MM`. */
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function horaDeEncuentroValida(hora: string): boolean {
  return HORA_VALIDA.test(hora);
}

/* -------------------------------------------------------------------------- */
/* base64url sin dependencias                                                 */
/* -------------------------------------------------------------------------- */

function aBase64Url(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let binario = "";
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function desdeBase64Url(codigo: string): string | null {
  try {
    const base64 = codigo.replace(/-/g, "+").replace(/_/g, "/");
    const binario = atob(base64);
    const bytes = Uint8Array.from(binario, (caracter) => caracter.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    // `atob` lanza con caracteres fuera del alfabeto base64.
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Codec                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Codifica un punto de encuentro.
 *
 * La etiqueta se recorta (es texto libre y no debe romper el enlace), pero el
 * punto y la hora se validan: codificar algo que luego no se puede leer sería
 * peor que fallar en el sitio donde se genera.
 */
export function codificarPuntoEncuentro(punto: PuntoEncuentro): string {
  const puntoId = punto.puntoId.trim();
  const hora = punto.hora.trim();
  const etiqueta = punto.etiqueta.trim().slice(0, MAX_ETIQUETA);

  if (!puntoId || puntoId.length > MAX_PUNTO_ID) {
    throw new RangeError(`El punto debe tener entre 1 y ${MAX_PUNTO_ID} caracteres`);
  }
  if (!HORA_VALIDA.test(hora)) {
    throw new RangeError("La hora del punto de encuentro debe tener el formato HH:MM");
  }

  const codificado: PuntoEncuentroCodificado = { v: 1, p: puntoId, h: hora, e: etiqueta };
  return aBase64Url(JSON.stringify(codificado));
}

/**
 * Decodifica un punto de encuentro de la URL.
 *
 * Devuelve `null` ante cualquier cosa que no sea un código íntegro de la
 * versión 1: basura, JSON roto, horas imposibles, etiquetas o puntos
 * demasiado largos y versiones desconocidas.
 */
export function decodificarPuntoEncuentro(codigo: string | null | undefined): PuntoEncuentro | null {
  if (!codigo) return null;
  const limpio = codigo.trim();
  if (!limpio) return null;

  const texto = desdeBase64Url(limpio);
  if (texto === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;

  const forma = parsed as Record<string, unknown>;
  // Versión distinta (incluida una futura 2): no se interpreta.
  if (forma.v !== VERSION_PUNTO_ENCUENTRO) return null;
  if (typeof forma.p !== "string" || typeof forma.h !== "string" || typeof forma.e !== "string") {
    return null;
  }

  const puntoId = forma.p.trim();
  if (!puntoId || puntoId.length > MAX_PUNTO_ID) return null;
  if (!HORA_VALIDA.test(forma.h)) return null;
  if (forma.e.length > MAX_ETIQUETA) return null;

  return { puntoId, hora: forma.h, etiqueta: forma.e.trim() };
}

/* -------------------------------------------------------------------------- */
/* URL                                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Código de punto de encuentro de una URL, aceptando `?punto=` y `#punto=`.
 * Acepta rutas relativas porque se usa con `window.location.href` y en tests.
 */
export function codigoDeEncuentroEnUrl(href: string): string | null {
  try {
    const url = new URL(href, "http://localhost");
    const enQuery = url.searchParams.get(PUNTO_ENCUENTRO_PARAM);
    if (enQuery) return enQuery;

    const hash = url.hash.replace(/^#/, "");
    if (!hash) return null;
    return new URLSearchParams(hash).get(PUNTO_ENCUENTRO_PARAM);
  } catch {
    return null;
  }
}

/** Punto de encuentro de una URL ya decodificado (o `null`). */
export function leerPuntoDeUrl(href: string): PuntoEncuentro | null {
  return decodificarPuntoEncuentro(codigoDeEncuentroEnUrl(href));
}

/** URL de `/familia` con el código, para compartir. */
export function enlacePuntoEncuentro(origen: string, punto: PuntoEncuentro): string {
  const base = origen.replace(/\/+$/, "");
  return `${base}/familia?${PUNTO_ENCUENTRO_PARAM}=${codificarPuntoEncuentro(punto)}`;
}

/** Quita el punto de encuentro de una URL, conservando el resto (ruta relativa). */
export function urlSinPuntoEncuentro(href: string): string {
  try {
    const url = new URL(href, "http://localhost");
    url.searchParams.delete(PUNTO_ENCUENTRO_PARAM);

    const hash = url.hash.replace(/^#/, "");
    // Solo se reescribe el hash si es una lista de parámetros: un ancla normal
    // (`#top`) no debe convertirse en `#top=`.
    if (hash.includes("=")) {
      const params = new URLSearchParams(hash);
      params.delete(PUNTO_ENCUENTRO_PARAM);
      const resto = params.toString();
      url.hash = resto ? `#${resto}` : "";
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}
