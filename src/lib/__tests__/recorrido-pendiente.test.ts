import { describe, expect, it } from "vitest";
import type { Cofradia, CofradiaEnVivo } from "../types";
import { consolidarIdaVuelta, unirSaltosCortos } from "../geo";
import { recorridosGeoJSON } from "../live/geojson";

const hitos = [
  { nombre: "Salida", lat: 36.68, lon: -6.14, minuto: 0 },
  { nombre: "Plaza", lat: 36.681, lon: -6.139, minuto: 10 },
  { nombre: "Catedral", lat: 36.682, lon: -6.138, minuto: 20 },
  { nombre: "Vuelta", lat: 36.68105, lon: -6.139, minuto: 30 },
  { nombre: "Templo", lat: 36.68, lon: -6.14, minuto: 40 },
];

const cofradia = {
  id: "prueba",
  slug: "prueba",
  nombreCorto: "La Prueba",
  colores: { tunica: "#7a2a2a", acento: "#d4af37", capirote: "#7a2a2a" },
  recorrido: { hitos, duracionTotalMin: 40 },
} as unknown as Cofradia;

function vivoEn(minuto: number): CofradiaEnVivo {
  return {
    cofradia,
    minuto,
    progreso: minuto / 40,
    posicion: { lat: 36.6815, lon: -6.1385 },
    estado: "en-la-calle",
  } as unknown as CofradiaEnVivo;
}

describe("ruta pendiente", () => {
  it("dibuja solo lo que queda desde la posición actual", () => {
    const completo = recorridosGeoJSON([cofradia], null);
    const pendiente = recorridosGeoJSON([cofradia], null, [vivoEn(15)]);

    expect(completo.features).toHaveLength(1);
    expect(pendiente.features).toHaveLength(1);
    const linea = pendiente.features[0];
    expect(linea.properties?.pendiente).toBe(true);
    const coords = linea.geometry.coordinates as [number, number][];
    // La línea empieza en el punto interpolado a mitad del tramo 10-20 min.
    expect(coords[0][1]).toBeCloseTo(36.6815, 4);
    expect(coords[0][0]).toBeCloseTo(-6.1385, 4);
    // Y termina en el último hito del itinerario.
    expect(coords.at(-1)?.[1]).toBeCloseTo(36.68, 4);
  });

  it("conserva el itinerario completo cuando no se pasan cortejos", () => {
    const completo = recorridosGeoJSON([cofradia], null);
    expect(completo.features[0].properties?.pendiente).toBe(false);
    const coords = completo.features[0].geometry.coordinates as [number, number][];
    expect(coords[0][1]).toBeCloseTo(36.68, 4);
  });
});

describe("geometría de dibujo", () => {
  it("reutiliza la ida cuando la vuelta pasa por el mismo sitio", () => {
    const puntos = [
      { lat: 36.68, lon: -6.142 },
      { lat: 36.68, lon: -6.141 },
      { lat: 36.68, lon: -6.14 },
      { lat: 36.68, lon: -6.139 },
      { lat: 36.680001, lon: -6.14101 }, // ~1 m de la ida, rumbo oeste
      { lat: 36.680001, lon: -6.14201 },
    ];
    const salida = consolidarIdaVuelta(puntos, 18, 2);
    expect(salida[4].lat).toBeCloseTo(puntos[1].lat, 6);
    expect(salida[4].lon).toBeCloseTo(puntos[1].lon, 6);
    // Un tramo sin equivalente anterior no se toca (parque, zona irregular).
    expect(salida[3]).toEqual(puntos[3]);
  });

  it("cierra saltos cortos pero no dibuja líneas entre puntos muy lejanos", () => {
    const corto = unirSaltosCortos([
      { lat: 36.68, lon: -6.14 },
      { lat: 36.6805, lon: -6.14 },
    ]);
    expect(corto.length).toBeGreaterThan(2);

    const largo = unirSaltosCortos([
      { lat: 36.68, lon: -6.14 },
      { lat: 36.69, lon: -6.14 },
    ]);
    expect(largo).toHaveLength(2);
  });
});
