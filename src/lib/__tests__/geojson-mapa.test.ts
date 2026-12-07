import { describe, expect, it } from "vitest";
import { getCofradia } from "@/lib/data/cofradias";
import { SERVICIOS_2026 } from "@/lib/data/servicios-2026";
import { getCofradiasEnLaCalle } from "@/lib/simulator";
import {
  carreraOficialGeoJSON,
  cortejoGeoJSON,
  serviciosGeoJSON,
  tramosCortejoGeoJSON,
} from "@/lib/live/geojson";

describe("capas del mapa en vivo", () => {
  it("el tramo clicable llega de la posición actual al siguiente hito", () => {
    const cofradia = getCofradia("la-caridad");
    expect(cofradia).toBeDefined();
    const ahora = new Date("2027-03-27T21:10:00+01:00");
    const vivos = getCofradiasEnLaCalle([cofradia!], ahora);
    expect(vivos).toHaveLength(1);

    const tramos = tramosCortejoGeoJSON(vivos);
    expect(tramos.features).toHaveLength(1);
    const feature = tramos.features[0]!;
    expect(feature.properties?.id).toBe("la-caridad");
    const coordenadas = feature.geometry.coordinates;
    expect(coordenadas).toHaveLength(2);
    expect(coordenadas[0]![0]).toBeCloseTo(vivos[0]!.posicion!.lon, 6);
    expect(coordenadas[0]![1]).toBeCloseTo(vivos[0]!.posicion!.lat, 6);
  });

  it("el cuerpo del cortejo termina exactamente en la cruz de guía", () => {
    const cofradia = getCofradia("la-caridad");
    const ahora = new Date("2027-03-27T21:10:00+01:00");
    const vivos = getCofradiasEnLaCalle([cofradia!], ahora);
    const capas = cortejoGeoJSON(vivos, ahora);
    expect(capas.espina.features).toHaveLength(1);
    const cuerpo = capas.espina.features[0]!;
    const fin = cuerpo.geometry.coordinates.at(-1)!;
    expect(fin[0]).toBeCloseTo(vivos[0]!.posicion!.lon, 6);
    expect(fin[1]).toBeCloseTo(vivos[0]!.posicion!.lat, 6);
  });

  it("separa los puntos PMR del resto de servicios", () => {
    const geo = serviciosGeoJSON(SERVICIOS_2026);
    const pmr = geo.features.filter((feature) => feature.properties?.pmr === true);
    expect(pmr.length).toBeGreaterThan(0);
    expect(pmr.length).toBeLessThan(geo.features.length);
    expect(pmr.some((feature) => /pmr/i.test(String(feature.properties?.descripcion)))).toBe(true);
  });

  it("la carrera oficial es una línea propia y no depende de los cortes", () => {
    const carrera = carreraOficialGeoJSON();
    expect(carrera.features).toHaveLength(1);
    expect(carrera.features[0]!.geometry.coordinates.length).toBeGreaterThan(15);
  });
});
