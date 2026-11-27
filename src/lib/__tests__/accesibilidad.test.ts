import { describe, expect, it } from "vitest";
import { getPoint } from "../data/places";
import {
  ASEOS_ADAPTADOS,
  ESTACIONAMIENTOS_PMR,
  PASOS_PEATONES,
  TOTAL_PLAZAS_ESTACIONAMIENTO,
  ZONAS_PMR,
  plazasDe,
} from "../data/accesibilidad";

describe("datos de accesibilidad municipal", () => {
  it("recoge las zonas reservadas PMR", () => {
    expect(ZONAS_PMR.length).toBe(3);
    for (const zona of ZONAS_PMR) {
      expect(zona.descripcion.toLowerCase()).toContain("pmr");
      expect(getPoint(zona.id).id).toBe(zona.id);
    }
  });

  it("recoge aparcamientos y suma sus plazas", () => {
    expect(ESTACIONAMIENTOS_PMR.length).toBeGreaterThanOrEqual(5);
    expect(TOTAL_PLAZAS_ESTACIONAMIENTO).toBe(71);
    expect(ESTACIONAMIENTOS_PMR.every((p) => p.descripcion.includes("pmr"))).toBe(true);
    expect(ESTACIONAMIENTOS_PMR.some((p) => plazasDe(p) === 35)).toBe(true);
  });

  it("solo incluye aseos con cabina PMR", () => {
    expect(ASEOS_ADAPTADOS.length).toBe(3);
    for (const aseo of ASEOS_ADAPTADOS) {
      expect(aseo.descripcion.toLowerCase()).toContain("pmr");
    }
  });

  it("recoge los pasos de peatones habilitados", () => {
    expect(PASOS_PEATONES.length).toBe(7);
    expect(PASOS_PEATONES.every((p) => p.descripcion.startsWith("paso de peatones"))).toBe(true);
  });

  it("extrae el número de plazas y devuelve null si no hay", () => {
    expect(plazasDe({ ...ESTACIONAMIENTOS_PMR[0], descripcion: "Calle Armas 35 Plazas" })).toBe(35);
    expect(plazasDe({ ...ESTACIONAMIENTOS_PMR[0], descripcion: "Vehículos colectivos" })).toBeNull();
  });
});
