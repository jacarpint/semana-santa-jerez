import { describe, expect, it } from "vitest";
import { COFRADIAS, getCofradia } from "../data/cofradias";
import { duracionCortejoMin, getVentana } from "../horario";
import {
  callesDisponibles,
  esNombreDeCalle,
  normalizarCalle,
  pasosPorCalle,
  type PasoPorCalle,
} from "../calle";

/** Cofradía real del dataset; falla con un mensaje claro si se renombra. */
function cofradiaReal(slug: string) {
  const cofradia = getCofradia(slug);
  if (!cofradia) throw new Error(`No existe la cofradía de prueba «${slug}»`);
  return cofradia;
}

function primerPaso(pasos: PasoPorCalle[]): PasoPorCalle {
  const paso = pasos[0];
  if (!paso) throw new Error("Se esperaba al menos un paso por la calle");
  return paso;
}

describe("normalizarCalle", () => {
  it("descarta controles del cortejo que no son calles", () => {
    expect(esNombreDeCalle("Recogida de la cruz")).toBe(false);
    expect(esNombreDeCalle("Salida de la Catedral")).toBe(false);
    expect(esNombreDeCalle("Último paso en el templo")).toBe(false);
    expect(esNombreDeCalle("Capilla de Santa Marta")).toBe(false);
    expect(esNombreDeCalle("Catedral")).toBe(false);
    expect(esNombreDeCalle("Pl. del Mercado")).toBe(true);
    expect(esNombreDeCalle("Eguiluz")).toBe(true);
    expect(esNombreDeCalle("Puerta de Sevilla")).toBe(true);
  });

  it("ignora mayúsculas, tildes y espacios sobrantes", () => {
    expect(normalizarCalle("  ENCARNACIÓN  ")).toBe("encarnacion");
    expect(normalizarCalle("Encarnacion")).toBe("encarnacion");
    expect(normalizarCalle("  Manuel   María   González ")).toBe("manuel maria gonzalez");
  });

  it("quita los prefijos y abreviaturas de la vía", () => {
    expect(normalizarCalle("Calle Eguiluz")).toBe("eguiluz");
    expect(normalizarCalle("Plaza de la Asunción")).toBe("asuncion");
    expect(normalizarCalle("Pl. de la Asunción")).toBe("asuncion");
    expect(normalizarCalle("Pza. del Arroyo")).toBe("arroyo");
    expect(normalizarCalle("Avenida de Europa")).toBe("europa");
    expect(normalizarCalle("C/ Eguiluz")).toBe("eguiluz");
    expect(normalizarCalle("C. Eguiluz")).toBe("eguiluz");
    expect(normalizarCalle("La Calle de la Rosa")).toBe("rosa");
  });

  it("trata las abreviaturas del santoral como el nombre completo", () => {
    expect(normalizarCalle("Sto. Domingo")).toBe(normalizarCalle("Santo Domingo"));
    expect(normalizarCalle("Sta. Cecilia")).toBe(normalizarCalle("Santa Cecilia"));
    expect(normalizarCalle("S. Juan")).toBe("san juan");
  });

  it("elimina signos y colapsa espacios intermedios", () => {
    expect(normalizarCalle("  Av.   de   Europa, 2 ")).toBe("europa 2");
  });

  it("devuelve cadena vacía cuando no queda nombre de vía", () => {
    expect(normalizarCalle("Calle")).toBe("");
    expect(normalizarCalle("   ")).toBe("");
    expect(normalizarCalle("")).toBe("");
  });
});

describe("callesDisponibles", () => {
  const calles = callesDisponibles(COFRADIAS);

  it("deduplica las variantes del mismo nombre", () => {
    const claves = calles.map((calle) => normalizarCalle(calle.nombre));
    expect(claves.length).toBeGreaterThan(50);
    expect(new Set(claves).size).toBe(claves.length);
  });

  it("conserva la grafía original más frecuente del programa", () => {
    // «Pl. Aladro» (277 apariciones) supera a «Plaza Aladro» (201).
    const aladro = calles.find((calle) => normalizarCalle(calle.nombre) === "aladro");
    expect(aladro?.nombre).toBe("Pl. Aladro");
  });

  it("ordena alfabéticamente y genera slugs únicos", () => {
    const nombres = calles.map((calle) => calle.nombre);
    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b, "es")));
    expect(calles.every((calle) => calle.slug.length > 0)).toBe(true);
    expect(new Set(calles.map((calle) => calle.slug)).size).toBe(calles.length);
  });

  it("incluye calles reales del itinerario", () => {
    const claves = new Set(calles.map((calle) => normalizarCalle(calle.nombre)));
    expect(claves.has("eguiluz")).toBe(true);
    expect(claves.has("porvera")).toBe(true);
    expect(claves.has("plateros")).toBe(true);
  });
});

describe("pasosPorCalle", () => {
  const cofradia = cofradiaReal("el-consuelo");
  const calle = "Eguiluz";
  const hito = cofradia.recorrido.hitos.find((item) => item.nombre === calle)!;
  const ventana = getVentana(cofradia);
  const duracion = duracionCortejoMin(cofradia);
  const cabeza = new Date(ventana.salida.getTime() + hito.minuto * 60_000);
  const cola = new Date(cabeza.getTime() + duracion * 60_000);

  it("calcula la cabeza desde la salida y la cola sumando la duración del cortejo", () => {
    const paso = primerPaso(pasosPorCalle([cofradia], new Date(2027, 2, 21, 18, 0), calle));

    expect(paso.cofradia.slug).toBe("el-consuelo");
    expect(paso.hito.nombre).toBe(calle);
    expect(paso.hito.minuto).toBe(hito.minuto);
    expect(paso.cabeza.getTime()).toBe(cabeza.getTime());
    expect(paso.cola.getTime()).toBe(cola.getTime());
    expect(paso.cola.getTime() - paso.cabeza.getTime()).toBe(duracion * 60_000);
  });

  it("marca como pasando el intervalo entre la cabeza y la cola", () => {
    const cuando = new Date(cabeza.getTime() + (duracion / 2) * 60_000);
    const paso = primerPaso(pasosPorCalle([cofradia], cuando, calle));
    expect(paso.estado).toBe("pasando");
    expect(paso.minutosParaCabeza).toBeLessThan(0);
    expect(paso.minutosParaCola).toBeGreaterThan(0);
  });

  it("marca como próxima la cofradía que aún no ha llegado", () => {
    const cuando = new Date(cabeza.getTime() - 30 * 60_000);
    const paso = primerPaso(pasosPorCalle([cofradia], cuando, calle));
    expect(paso.estado).toBe("proxima");
    expect(paso.minutosParaCabeza).toBe(30);
    expect(paso.minutosParaCola).toBe(30 + duracion);
  });

  it("marca como pasada la cofradía cuyo último paso ya se ha ido", () => {
    const cuando = new Date(cola.getTime() + 10 * 60_000);
    const paso = primerPaso(pasosPorCalle([cofradia], cuando, calle));
    expect(paso.estado).toBe("pasada");
    expect(paso.minutosParaCabeza).toBe(-duracion - 10);
    expect(paso.minutosParaCola).toBe(-10);
  });

  it("ordena primero las que están pasando, luego las próximas y al final las pasadas", () => {
    const pasos = pasosPorCalle(COFRADIAS, new Date(2027, 2, 27, 21, 10), calle);
    const rango = { pasando: 0, proxima: 1, pasada: 2 } as const;
    const rangos = pasos.map((paso) => rango[paso.estado]);

    expect(rangos).toEqual([...rangos].sort((a, b) => a - b));

    // Entre las pasadas, la más reciente va primero.
    const pasadas = pasos.filter((paso) => paso.estado === "pasada");
    for (let i = 1; i < pasadas.length; i++) {
      expect(pasadas[i - 1]!.cabeza.getTime()).toBeGreaterThanOrEqual(
        pasadas[i]!.cabeza.getTime(),
      );
    }
  });

  it("limita las próximas a la ventana consultada", () => {
    // 290 minutos antes de la cabeza: fuera de la ventana por defecto (240)
    // y dentro de una ventana de 300.
    const cuando = new Date(cabeza.getTime() - 290 * 60_000);
    expect(pasosPorCalle([cofradia], cuando, calle)).toEqual([]);
    expect(pasosPorCalle([cofradia], cuando, calle, { ventanaMin: 300 })).toHaveLength(1);
  });

  it("devuelve una lista vacía si la calle no está en el itinerario", () => {
    expect(
      pasosPorCalle(COFRADIAS, new Date(2027, 2, 27, 21, 10), "Calle Inventada"),
    ).toEqual([]);
    expect(pasosPorCalle(COFRADIAS, new Date(2027, 2, 27, 21, 10), "")).toEqual([]);
  });
});
