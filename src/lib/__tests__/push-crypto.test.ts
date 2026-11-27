import { createECDH, randomBytes } from "node:crypto";
import { generateRequestDetails, generateVAPIDKeys } from "web-push";
import { describe, expect, it } from "vitest";

describe("cifrado Web Push", () => {
  it("firma con VAPID y cifra el payload para una suscripción", () => {
    const vapid = generateVAPIDKeys();
    const receptor = createECDH("prime256v1");
    receptor.generateKeys();

    const detalles = generateRequestDetails(
      {
        endpoint: "https://push.example.test/suscripcion",
        keys: {
          p256dh: receptor.getPublicKey().toString("base64url"),
          auth: randomBytes(16).toString("base64url"),
        },
      },
      JSON.stringify({ title: "Prueba", body: "Aviso de prueba" }),
      {
        vapidDetails: {
          subject: "mailto:test@carrera-oficial.local",
          publicKey: vapid.publicKey,
          privateKey: vapid.privateKey,
        },
      },
    );

    const headers = detalles.headers as Record<string, string>;
    const autorizacion = headers["authorization"] ?? headers["Authorization"];
    const codificacion = Object.entries(headers).find(
      ([clave]) => clave.toLowerCase() === "content-encoding",
    )?.[1];

    expect(autorizacion).toContain("vapid t=");
    expect(codificacion).toBe("aes128gcm");
    expect(detalles.body?.length ?? 0).toBeGreaterThan(0);
  });
});
