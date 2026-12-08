/**
 * Recoloreado del radar observado de AEMET.
 *
 * AEMET publica el compuesto como PNG indexado con una paleta fija. El fondo
 * (todo el territorio sin lluvia) llega opaco con un gris claro que taparía el
 * mapa, y los colores de lluvia son azules y verdes muy saturados que chocan
 * con el estilo de la app. Esta función, pura y sin canvas, convierte los
 * píxeles decodificados en una rampa propia con alfa: el fondo desaparece y la
 * intensidad manda en la opacidad.
 */

export interface ImagenRgba {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Nivel de intensidad (1 = lluvia débil) de cada color de la paleta AEMET. */
const NIVELES: Record<number, number> = {
  0x0094fc: 1,
  0x0000fc: 2,
  0x00fcfc: 3,
  0x00ff00: 4,
  0x00c000: 5,
  0x438323: 6,
  0xffff00: 7,
  0xffbb00: 8,
  0xff7f00: 9,
  0xff0000: 10,
  0x000000: 11,
};

/** Rampa propia por nivel: r, g, b y alfa. */
const RAMPA: readonly (readonly [number, number, number, number])[] = [
  [125, 211, 252, 105],
  [56, 189, 248, 120],
  [34, 211, 238, 132],
  [74, 222, 128, 128],
  [163, 230, 53, 142],
  [132, 204, 22, 152],
  [250, 204, 21, 162],
  [251, 191, 36, 178],
  [251, 146, 60, 192],
  [239, 68, 68, 202],
  [168, 85, 247, 216],
];

const FONDO_AEMET = 0xeff2f9;
const BLANCO = 0xffffff;

const PALETA = Object.entries(NIVELES).map(([hex, nivel]) => ({
  rgb: Number(hex),
  r: (Number(hex) >> 16) & 0xff,
  g: (Number(hex) >> 8) & 0xff,
  b: Number(hex) & 0xff,
  nivel,
}));

/** Nivel de lluvia del color, o 0 si es fondo. */
function nivelDe(r: number, g: number, b: number): number {
  const clave = (r << 16) | (g << 8) | b;
  if (clave === FONDO_AEMET || clave === BLANCO) return 0;
  const exacto = NIVELES[clave];
  if (exacto !== undefined) return exacto;

  // Los colores grisáceos muy claros son fondo/antialiasing.
  if (r >= 228 && g >= 228 && b >= 228) return 0;

  // Paleta nueva de AEMET: se asigna al color conocido más parecido.
  let mejor = 0;
  let mejorDistancia = Infinity;
  for (const entrada of PALETA) {
    const distancia =
      (entrada.r - r) ** 2 + (entrada.g - g) ** 2 + (entrada.b - b) ** 2;
    if (distancia < mejorDistancia) {
      mejorDistancia = distancia;
      mejor = entrada.nivel;
    }
  }
  return mejor;
}

/**
 * Recolorea la imagen in situ. Devuelve el número de píxeles de lluvia, útil
 * para saber si el marco está vacío sin volver a recorrerlo.
 */
export function recolorearRadar(imagen: ImagenRgba): number {
  const { data } = imagen;
  let lluvia = 0;

  for (let i = 0; i < data.length; i += 4) {
    const alfa = data[i + 3]!;
    if (alfa === 0) continue;

    const nivel = nivelDe(data[i]!, data[i + 1]!, data[i + 2]!);
    if (nivel === 0) {
      data[i + 3] = 0;
      continue;
    }

    const color = RAMPA[nivel - 1]!;
    data[i] = color[0];
    data[i + 1] = color[1];
    data[i + 2] = color[2];
    data[i + 3] = color[3];
    lluvia += 1;
  }

  return lluvia;
}
