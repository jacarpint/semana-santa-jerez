import { describe, expect, it } from "vitest";
import {
  MARGEN_CORTE_DEFECTO_MIN,
  margenCorteDesdeEntorno,
} from "../config/cortes";

describe("configuración de cortes", () => {
  it("usa 10 minutos si no hay valor", () => {
    expect(margenCorteDesdeEntorno(undefined)).toBe(MARGEN_CORTE_DEFECTO_MIN);
    expect(margenCorteDesdeEntorno(null)).toBe(MARGEN_CORTE_DEFECTO_MIN);
    expect(margenCorteDesdeEntorno("")).toBe(MARGEN_CORTE_DEFECTO_MIN);
    expect(margenCorteDesdeEntorno("abc")).toBe(MARGEN_CORTE_DEFECTO_MIN);
  });

  it("acepta valores enteros dentro del rango", () => {
    expect(margenCorteDesdeEntorno("0")).toBe(0);
    expect(margenCorteDesdeEntorno("5")).toBe(5);
    expect(margenCorteDesdeEntorno("12")).toBe(12);
    expect(margenCorteDesdeEntorno("15")).toBe(15);
  });

  it("recorta los extremos y redondea", () => {
    expect(margenCorteDesdeEntorno("-5")).toBe(0);
    expect(margenCorteDesdeEntorno("120")).toBe(60);
    expect(margenCorteDesdeEntorno("7,6")).toBe(MARGEN_CORTE_DEFECTO_MIN);
    expect(margenCorteDesdeEntorno("7.6")).toBe(8);
  });
});
