import { describe, expect, it } from "vitest";
import { posicionEspectador, posicionVuelo, puntoGuiaRuta } from "../three-d/camera";

describe("cámara de espectador 3D", () => {
  it("se coloca detrás y al lado del cortejo, a la altura de los ojos", () => {
    // Cortejo caminando hacia el norte en una calle que va de sur a norte.
    const head = { lat: 36.68, lon: -6.14, angle: 0 };
    const pose = posicionEspectador(head);

    // Detrás (al sur) y a la derecha del sentido de marcha (al este).
    expect(pose.lat).toBeLessThan(head.lat);
    expect(pose.lon).toBeGreaterThan(head.lon);
    const metrosEste = (pose.lon - head.lon) * 110_540 * Math.cos((head.lat * Math.PI) / 180);
    const metrosNorte = (pose.lat - head.lat) * 110_540;
    expect(metrosEste).toBeCloseTo(3.4, 1);
    expect(metrosNorte).toBeCloseTo(-14, 1);
    expect(pose.alturaM).toBe(2.5);
    // Mira al cortejo: desde el sureste, hacia el noroeste (≈344°).
    expect(pose.heading).toBeGreaterThan(270);
    expect(pose.heading).toBeLessThan(360);
    expect(pose.pitch).toBeLessThan(0);
  });

  it("respeta el lado, la distancia y el cabeceo pedidos", () => {
    const head = { lat: 0, lon: 0, angle: 90 }; // marcha hacia el este
    const pose = posicionEspectador(head, { atrasM: 5, lateralM: 5, pitchGrados: -10 });
    // Detrás (al oeste) y a la derecha (al sur).
    expect(pose.lon).toBeLessThan(0);
    expect(pose.lat).toBeLessThan(0);
    expect(pose.pitch).toBe(-10);
  });
});

describe("cámara de vuelo 3D", () => {
  it("sitúa la cámara detrás y por encima mirando al norte", () => {
    const pose = posicionVuelo({ lat: 36.68, lon: -6.14, angle: 0 });
    expect(pose.lat).toBeLessThan(36.68);
    expect(pose.lon).toBeCloseTo(-6.14, 6);
    expect(pose.heading).toBe(0);
    expect(pose.pitch).toBeLessThan(0);
    expect(pose.alturaM).toBe(30);
  });

  it("gira el desplazamiento con el rumbo del cortejo", () => {
    const pose = posicionVuelo(
      { lat: 0, lon: 0, angle: 90 },
      { distanciaM: 111.32, alturaM: 12, pitchGrados: -20 },
    );
    expect(pose.lat).toBeCloseTo(0, 6);
    expect(pose.lon).toBeCloseTo(-0.001, 4);
    expect(pose.heading).toBe(90);
    expect(pose.alturaM).toBe(12);
    expect(pose.pitch).toBe(-20);
  });

  it("coloca la cámara guiada por delante y mirando al cortejo", () => {
    const ruta = [
      { lat: 0, lon: 0 },
      { lat: 0.01, lon: 0 },
    ];
    const pose = puntoGuiaRuta(
      ruta,
      { lat: 0.001, lon: 0, angle: 0 },
      { distanciaM: 100, alturaM: 18 },
    );
    expect(pose).not.toBeNull();
    expect(pose!.lat).toBeGreaterThan(0.001);
    expect(pose!.lat).toBeCloseTo(0.0019, 4);
    expect(pose!.heading).toBeCloseTo(180, 0);
    expect(pose!.alturaM).toBe(18);
  });

  it("se detiene al final del trazado si la distancia pedida es mayor", () => {
    const ruta = [
      { lat: 0, lon: 0 },
      { lat: 0.01, lon: 0 },
    ];
    const pose = puntoGuiaRuta(
      ruta,
      { lat: 0.008, lon: 0, angle: 0 },
      { distanciaM: 900 },
    );
    expect(pose!.lat).toBeCloseTo(0.01, 6);
    expect(pose!.heading).toBeCloseTo(180, 0);
  });

  it("sin trazado suficiente no inventa una cámara", () => {
    expect(puntoGuiaRuta([], { lat: 0, lon: 0, angle: 0 })).toBeNull();
    expect(puntoGuiaRuta([{ lat: 0, lon: 0 }], { lat: 0, lon: 0, angle: 0 })).toBeNull();
  });
});
