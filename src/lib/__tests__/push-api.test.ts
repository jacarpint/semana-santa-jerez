import { afterAll, describe, expect, it } from "vitest";
import { createECDH, randomBytes } from "node:crypto";
import { generateVAPIDKeys } from "web-push";

// Base de datos y claves aisladas para no tocar las del panel.
process.env.PGLITE_DATA_DIR = ".data/pglite-push-test";
const vapid = generateVAPIDKeys();
process.env.VAPID_PUBLIC_KEY = vapid.publicKey;
process.env.VAPID_PRIVATE_KEY = vapid.privateKey;

function suscripcionDePrueba(endpoint: string) {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    endpoint,
    keys: {
      p256dh: ecdh.getPublicKey().toString("base64url"),
      auth: randomBytes(16).toString("base64url"),
    },
  };
}

describe("API de suscripciones push", () => {
  afterAll(() => {
    // Las claves viven solo en este proceso de test.
  });

  it("guarda una suscripción válida", async () => {
    const { POST } = await import("../../app/api/push/suscribir/route");
    const { listarSuscripciones } = await import("../push/store");
    // Endpoint de un servicio push real: la ruta valida el host (anti-SSRF).
    const endpoint = "https://fcm.googleapis.com/fcm/send/suscripcion-guardada";

    const res = await POST(
      new Request("http://localhost/api/push/suscribir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: suscripcionDePrueba(endpoint),
          favoritos: ["las-angustias"],
          leadMinutes: 30,
          quietHours: "02:00-07:00",
        }),
      }),
    );

    expect(res.status).toBe(200);
    const guardadas = await listarSuscripciones();
    const guardada = guardadas.find((s) => s.endpoint === endpoint);
    expect(guardada?.leadMinutes).toBe(30);
    expect(guardada?.quietHours).toBe("02:00-07:00");
  });

  it("rechaza endpoints que no son de un servicio push conocido", async () => {
    const { POST } = await import("../../app/api/push/suscribir/route");
    for (const endpoint of [
      "https://192.168.1.10/push",
      "http://fcm.googleapis.com/fcm/send/x",
      "https://evil.example.test/push",
      "https://localhost:3000/push",
    ]) {
      const res = await POST(
        new Request("http://localhost/api/push/suscribir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: suscripcionDePrueba(endpoint) }),
        }),
      );
      expect(res.status, endpoint).toBe(400);
    }
  });

  it("rechaza una suscripción incompleta", async () => {
    const { POST } = await import("../../app/api/push/suscribir/route");
    const res = await POST(
      new Request("http://localhost/api/push/suscribir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: { endpoint: "https://fcm.googleapis.com/fcm/send/x" } }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("la prueba rechaza endpoints que no están registrados", async () => {
    const { POST } = await import("../../app/api/push/prueba/route");
    const res = await POST(
      new Request("http://localhost/api/push/prueba", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: "https://fcm.googleapis.com/fcm/send/desconocido" }),
      }),
    );
    expect(res.status).toBe(404);
  });

  it("la prueba exige el auth de la suscripción", async () => {
    const { POST: suscribir } = await import("../../app/api/push/suscribir/route");
    const { POST: probar } = await import("../../app/api/push/prueba/route");
    const endpoint = "https://fcm.googleapis.com/fcm/send/prueba-propiedad";
    const sub = suscripcionDePrueba(endpoint);

    const alta = await suscribir(
      new Request("http://localhost/api/push/suscribir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub }),
      }),
    );
    expect(alta.status).toBe(200);

    for (const cuerpo of [{ endpoint }, { endpoint, auth: "otra-clave" }]) {
      const res = await probar(
        new Request("http://localhost/api/push/prueba", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cuerpo),
        }),
      );
      expect(res.status, JSON.stringify(cuerpo)).toBe(404);
    }
  });

  it("solo el dueño puede borrar su suscripción", async () => {
    const { POST, DELETE } = await import("../../app/api/push/suscribir/route");
    const { listarSuscripciones } = await import("../push/store");
    const endpoint = "https://fcm.googleapis.com/fcm/send/borrado-propiedad";
    const sub = suscripcionDePrueba(endpoint);

    await POST(
      new Request("http://localhost/api/push/suscribir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub }),
      }),
    );

    const ajeno = await DELETE(
      new Request("http://localhost/api/push/suscribir", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint, auth: "otra-clave" }),
      }),
    );
    expect(ajeno.status).toBe(404);
    expect((await listarSuscripciones()).some((s) => s.endpoint === endpoint)).toBe(true);

    const propio = await DELETE(
      new Request("http://localhost/api/push/suscribir", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint, auth: sub.keys.auth }),
      }),
    );
    expect(propio.status).toBe(200);
    expect((await listarSuscripciones()).some((s) => s.endpoint === endpoint)).toBe(false);
  });

  it("rechaza una franja de no molestar con formato inválido", async () => {
    const { POST } = await import("../../app/api/push/suscribir/route");
    const res = await POST(
      new Request("http://localhost/api/push/suscribir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: suscripcionDePrueba("https://fcm.googleapis.com/fcm/send/franja-invalida"),
          quietHours: "por la noche",
        }),
      }),
    );
    expect(res.status).toBe(400);
  });
});
