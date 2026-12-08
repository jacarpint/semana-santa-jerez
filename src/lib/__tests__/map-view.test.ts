import { describe, expect, it } from "vitest";
import {
  estadoInicialMapa,
  parsearParametrosMapa,
  reducerVistaMapa,
} from "../map-view/store";

describe("estado de la vista del mapa", () => {
  it("la pestaña de puntos abre la hoja sin cambiar la selección", () => {
    const inicial = estadoInicialMapa();
    const conPuntos = reducerVistaMapa(inicial, {
      tipo: "setPestañaHoja",
      pestaña: "puntos",
    });
    expect(conPuntos.pestañaHoja).toBe("puntos");
    expect(conPuntos.hojaSnap).toBe("media");
    expect(conPuntos.seleccionadaId).toBeNull();

    const vuelta = reducerVistaMapa(conPuntos, {
      tipo: "setPestañaHoja",
      pestaña: "cortejos",
    });
    expect(vuelta.pestañaHoja).toBe("cortejos");
    expect(vuelta.hojaSnap).toBe("media");
  });

  it("seleccionar una cofradía abre su ficha pero no mueve la cámara", () => {
    const seleccionado = reducerVistaMapa(estadoInicialMapa(), {
      tipo: "seleccionar",
      id: "la-piedad",
    });
    expect(seleccionado.seleccionadaId).toBe("la-piedad");
    // El seguimiento es explícito: tocar un cortejo o una ruta no debe lanzar
    // la cámara a la cruz de guía.
    expect(seleccionado.seguir).toBe(false);
    expect(seleccionado.hojaSnap).toBe("media");
    expect(seleccionado.pestañaHoja).toBe("cortejos");

    // Re-seleccionar la misma cofradía conserva el seguimiento si estaba activo.
    const siguiendo = { ...seleccionado, seguir: true };
    expect(
      reducerVistaMapa(siguiendo, { tipo: "seleccionar", id: "la-piedad" }).seguir,
    ).toBe(true);
    // Elegir otra cofradía lo desactiva.
    expect(
      reducerVistaMapa(siguiendo, { tipo: "seleccionar", id: "la-caridad" }).seguir,
    ).toBe(false);

    const cerrado = reducerVistaMapa(seleccionado, { tipo: "seleccionar", id: null });
    expect(cerrado.seguir).toBe(false);
    expect(cerrado.hojaSnap).toBe("peek");
  });

  it("la vista 3D inclina la cámara y volver a 2D la aplana", () => {
    const tresD = reducerVistaMapa(estadoInicialMapa(), {
      tipo: "setVista3d",
      activa: true,
    });
    expect(tresD.vista3d).toBe(true);
    expect(tresD.pitch).toBe(56);

    const dosD = reducerVistaMapa(tresD, { tipo: "setVista3d", activa: false });
    expect(dosD.pitch).toBe(0);
  });

  it("fijar la misma inclinación no cambia el estado", () => {
    const estado = { ...estadoInicialMapa(), pitch: 56 };
    expect(reducerVistaMapa(estado, { tipo: "setPitch", pitch: 56 })).toBe(estado);
  });

  it("ocultar la cofradía seleccionada deja de seguirla", () => {
    const estado = reducerVistaMapa(estadoInicialMapa(), {
      tipo: "seleccionar",
      id: "la-piedad",
    });
    const oculto = reducerVistaMapa(estado, { tipo: "alternarOculta", id: "la-piedad" });
    expect(oculto.ocultas).toContain("la-piedad");
    expect(oculto.seleccionadaId).toBeNull();
    expect(oculto.seguir).toBe(false);
  });

  it("cambiar de día descarta una selección que ya no existe", () => {
    const estado = { ...estadoInicialMapa(), seleccionadaId: "el-nazareno", seguir: true };
    const validado = reducerVistaMapa(estado, {
      tipo: "validarSeleccion",
      idsDelDia: ["la-caridad"],
    });
    expect(validado.seleccionadaId).toBeNull();
    expect(validado.seguir).toBe(false);
  });

  it("alternar capas no toca el resto del estado", () => {
    const estado = estadoInicialMapa(1024);
    const otro = reducerVistaMapa(estado, { tipo: "alternarCapa", clave: "cortes" });
    expect(otro.capas.cortes).toBe(true);
    expect(otro.capas.recorridos).toBe(estado.capas.recorridos);
  });

  it("restablecer capas sustituye solo el mapa de capas", () => {
    const estado = {
      ...estadoInicialMapa(1024),
      capas: { ...estadoInicialMapa(1024).capas, cortes: true, radar: true, puntos: false },
    };
    const restablecido = reducerVistaMapa(estado, {
      tipo: "setCapas",
      capas: estadoInicialMapa(1024).capas,
    });
    expect(restablecido.capas).toEqual(estadoInicialMapa(1024).capas);
    expect(restablecido.hojaSnap).toBe(estado.hojaSnap);
    expect(restablecido.seleccionadaId).toBe(estado.seleccionadaId);
  });

  it("valida los parametros compartidos", () => {
    const params = new URLSearchParams("dia=madrugada&hora=06:50&vista=3d&point=p-arenal");
    expect(parsearParametrosMapa(params)).toEqual({
      dia: "madrugada",
      hora: "06:50",
      cofradia: undefined,
      point: "p-arenal",
      vista3d: true,
    });
    const malos = new URLSearchParams("hora=25:99&vista=2d");
    expect(parsearParametrosMapa(malos).hora).toBeUndefined();
    expect(parsearParametrosMapa(malos).vista3d).toBe(false);
  });
});
