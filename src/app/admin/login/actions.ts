"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ipDeCabeceras, permitir } from "@/lib/rate-limit";
import { verifyPassword } from "@/lib/auth/password";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth/session";

export async function loginAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const expectedEmail = process.env.ADMIN_EMAIL ?? "admin@carrera-oficial.local";
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const devPassword = process.env.ADMIN_PASSWORD ?? "admin";
  const isDevelopment = process.env.NODE_ENV === "development";

  const passwordOk = hash
    ? verifyPassword(password, hash)
    : isDevelopment && password === devPassword;

  if (email !== expectedEmail || !passwordOk) {
    // Solo cuentan los fallos: un administrador que entra bien nunca se bloquea
    // y la suite E2E puede iniciar sesión en varias pruebas seguidas.
    const ip = ipDeCabeceras(await headers());
    // Dos capas: por IP (5/15 min) y global (20/15 min). La segunda evita que
    // rotar X-Forwarded-For convierta el límite en decorativo.
    const bloqueado =
      !permitir(`login-fallos:${ip}`, 5, 15 * 60_000) ||
      !permitir("login-fallos:global", 20, 15 * 60_000);
    if (bloqueado) {
      redirect("/admin/login?error=rate");
    }
    redirect("/admin/login?error=1");
  }

  await setSessionCookie(email);
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}
