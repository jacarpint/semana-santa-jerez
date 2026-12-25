import { describe, expect, it } from "vitest";
import { etiquetaRelojCabecera, modoRelojCabecera } from "../clock-chip";

describe("control de momento de la cabecera", () => {
  it("anuncia vista previa cuando los datos son de demostración", () => {
    const datos = { clock: "21:10", label: "sáb 27 mar · 21:10", isDemo: true };
    expect(modoRelojCabecera(datos.isDemo)).toBe("Vista previa");
    expect(etiquetaRelojCabecera(datos)).toBe(
      "Vista previa, sáb 27 mar · 21:10. Abrir el reloj de la Semana Santa (21:10)",
    );
  });

  it("anuncia directo cuando la fecha real está dentro de la Semana Santa", () => {
    const datos = { clock: "20:45", label: "mié 24 mar · 20:45", isDemo: false };
    expect(modoRelojCabecera(datos.isDemo)).toBe("En directo");
    expect(etiquetaRelojCabecera(datos)).toBe(
      "En directo, mié 24 mar · 20:45. Abrir el reloj de la Semana Santa (20:45)",
    );
  });
});
