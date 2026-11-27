/**
 * Genera una tarjeta PNG del pasaporte cofrade con Canvas, sin dependencias.
 *
 * Se usa desde el cliente: primero intenta compartir con la Web Share API
 * (incluida la imagen) y, si no está disponible, descarga el PNG.
 */

import {
  textoCompartirPasaporte,
  type EmblemaSellado,
  type ResumenPasaporte,
} from "../passport";

export interface DatosImagenPasaporte {
  resumen: ResumenPasaporte;
  emblemas: EmblemaSellado[];
  url: string;
  fecha?: Date;
}

const ANCHO = 1080;
const ALTO = 1350;
const MARGEN = 80;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Manrope, "Segoe UI", system-ui, sans-serif';

type Ctx = CanvasRenderingContext2D;

function ronda(ctx: Ctx, x: number, y: number, ancho: number, alto: number, radio: number) {
  ctx.beginPath();
  ctx.moveTo(x + radio, y);
  ctx.lineTo(x + ancho - radio, y);
  ctx.quadraticCurveTo(x + ancho, y, x + ancho, y + radio);
  ctx.lineTo(x + ancho, y + alto - radio);
  ctx.quadraticCurveTo(x + ancho, y + alto, x + ancho - radio, y + alto);
  ctx.lineTo(x + radio, y + alto);
  ctx.quadraticCurveTo(x, y + alto, x, y + alto - radio);
  ctx.lineTo(x, y + radio);
  ctx.quadraticCurveTo(x, y, x + radio, y);
  ctx.closePath();
}

function textoAjustado(ctx: Ctx, texto: string, maxAncho: number): string[] {
  const palabras = texto.split(" ");
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of palabras) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width > maxAncho && actual) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

export async function crearImagenPasaporte(datos: DatosImagenPasaporte): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = ANCHO;
  canvas.height = ALTO;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("El navegador no soporta Canvas");

  const { resumen, emblemas, url, fecha = new Date() } = datos;

  // Fondo oscuro con dos halos suaves.
  ctx.fillStyle = "#06040c";
  ctx.fillRect(0, 0, ANCHO, ALTO);
  const haloPlum = ctx.createRadialGradient(120, 60, 0, 120, 60, 780);
  haloPlum.addColorStop(0, "rgba(139,92,246,0.32)");
  haloPlum.addColorStop(1, "rgba(139,92,246,0)");
  ctx.fillStyle = haloPlum;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  const haloOro = ctx.createRadialGradient(980, 1200, 0, 980, 1200, 620);
  haloOro.addColorStop(0, "rgba(212,175,55,0.18)");
  haloOro.addColorStop(1, "rgba(212,175,55,0)");
  ctx.fillStyle = haloOro;
  ctx.fillRect(0, 0, ANCHO, ALTO);

  // Filo superior.
  ctx.fillStyle = "#d4af37";
  ctx.fillRect(0, 0, ANCHO, 6);

  // Cabecera.
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#d4af37";
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText("CARRERA OFICIAL · SEMANA SANTA DE JEREZ", MARGEN, 92);

  ctx.fillStyle = "#f4ead5";
  ctx.font = `600 68px ${SERIF}`;
  ctx.fillText("Mi pasaporte cofrade", MARGEN, 178);

  ctx.fillStyle = "rgba(244,234,213,0.55)";
  ctx.font = `400 24px ${SANS}`;
  ctx.fillText(
    fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }),
    MARGEN,
    218,
  );

  // Cifra principal.
  ctx.fillStyle = "#d4af37";
  ctx.font = `700 150px ${SERIF}`;
  ctx.fillText(String(resumen.selladas), MARGEN, 390);
  const anchoCifra = ctx.measureText(String(resumen.selladas)).width;
  ctx.fillStyle = "rgba(244,234,213,0.5)";
  ctx.font = `400 64px ${SERIF}`;
  ctx.fillText(`/${resumen.total}`, MARGEN + anchoCifra + 10, 382);

  ctx.fillStyle = "rgba(244,234,213,0.72)";
  ctx.font = `500 26px ${SANS}`;
  ctx.fillText("hermandades selladas", MARGEN, 430);

  // Barra de progreso.
  const barraY = 470;
  const barraAncho = ANCHO - MARGEN * 2;
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ronda(ctx, MARGEN, barraY, barraAncho, 16, 8);
  ctx.fill();
  const progreso = Math.max(0, Math.min(1, resumen.porcentaje));
  if (progreso > 0) {
    ctx.fillStyle = "#d4af37";
    ronda(ctx, MARGEN, barraY, Math.max(16, barraAncho * progreso), 16, 8);
    ctx.fill();
  }

  // Datos secundarios.
  const logros = resumen.logros.filter((logro) => logro.conseguido).length;
  const estadisticas: [string, string][] = [
    [`${resumen.pasos}`, "pasos vistos"],
    [`${resumen.diasCompletos}`, resumen.diasCompletos === 1 ? "día completo" : "días completos"],
    [`${logros}/${resumen.logros.length}`, "logros"],
  ];
  let x = MARGEN;
  for (const [valor, etiqueta] of estadisticas) {
    ctx.fillStyle = "#f4ead5";
    ctx.font = `600 40px ${SERIF}`;
    ctx.fillText(valor, x, 570);
    ctx.fillStyle = "rgba(244,234,213,0.55)";
    ctx.font = `400 19px ${SANS}`;
    ctx.fillText(etiqueta, x, 596);
    x += 300;
  }

  // Rejilla de emblemas (18 huecos).
  const columnas = 6;
  const lado = 132;
  const hueco = 18;
  const rejillaAncho = columnas * lado + (columnas - 1) * hueco;
  const inicioX = (ANCHO - rejillaAncho) / 2;
  const inicioY = 660;

  for (let i = 0; i < 18; i++) {
    const columna = i % columnas;
    const fila = Math.floor(i / columnas);
    const cx = inicioX + columna * (lado + hueco);
    const cy = inicioY + fila * (lado + hueco);
    const emblema = emblemas[i];

    if (emblema) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = emblema.tunica;
      ronda(ctx, cx, cy, lado, lado, 26);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = emblema.acento;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 2.5;
      ronda(ctx, cx, cy, lado, lado, 26);
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `52px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.fillStyle = "#f4ead5";
      ctx.fillText(emblema.emblema, cx + lado / 2, cy + lado / 2 + 2);
    } else {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.09)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ronda(ctx, cx, cy, lado, lado, 26);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Logros conseguidos.
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#d4af37";
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText("LOGROS CONSEGUIDOS", MARGEN, 1162);

  const nombres = resumen.logros.filter((logro) => logro.conseguido).map((logro) => logro.nombre);
  ctx.fillStyle = "rgba(244,234,213,0.78)";
  ctx.font = `500 23px ${SANS}`;
  if (nombres.length === 0) {
    ctx.fillText("Todavía no hay sellos. La primera hermandad te espera.", MARGEN, 1200);
  } else {
    const lineas = textoAjustado(ctx, nombres.join(" · "), ANCHO - MARGEN * 2);
    lineas.slice(0, 2).forEach((linea, indice) => {
      ctx.fillText(linea, MARGEN, 1200 + indice * 32);
    });
  }

  // Pie.
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.fillRect(MARGEN, 1252, ANCHO - MARGEN * 2, 1);
  ctx.fillStyle = "rgba(244,234,213,0.45)";
  ctx.font = `400 18px ${SANS}`;
  ctx.fillText("Datos base 2026 · calendario 2027", MARGEN, 1288);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(212,175,55,0.8)";
  ctx.fillText(url.replace(/^https?:\/\//, ""), ANCHO - MARGEN, 1288);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo generar la imagen"));
    }, "image/png");
  });
}

export type ResultadoCompartir = "compartido" | "descargado";

/**
 * Comparte la imagen con la Web Share API o, si no hay soporte, la descarga.
 * Un `AbortError` significa que el usuario cerró el diálogo: se propaga para
 * que la interfaz no muestre un error.
 */
export async function compartirImagenPasaporte(
  datos: DatosImagenPasaporte,
): Promise<ResultadoCompartir> {
  const blob = await crearImagenPasaporte(datos);
  const fecha = (datos.fecha ?? new Date()).toISOString().slice(0, 10);
  const nombre = `pasaporte-cofrade-${fecha}.png`;
  const texto = textoCompartirPasaporte(datos.resumen);
  const archivo = new File([blob], nombre, { type: "image/png" });

  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  if (typeof navigator.share === "function" && nav.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({
        files: [archivo],
        title: "Mi pasaporte cofrade",
        text: texto,
      });
      return "compartido";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      // Si falla el share, seguimos con la descarga.
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = objectUrl;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
  return "descargado";
}
