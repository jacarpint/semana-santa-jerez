"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { permitir } from "@/lib/rate-limit";
import { verifyPassword } from "@/lib/auth/password";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth/session";

export async function loginAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const expectedEmail = process.env.ADMIN_EMAIL ?? "admin@carrera-oficial.local";
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const devPassword = process.env.ADMIN_PASSWORD ?? "admin";
  const isProduction = process.env.NODE_ENV === "production";

  const passwordOk = hash
    ? verifyPassword(password, hash)
    : !isProduction && password === devPassword;

  if (email !== expectedEmail || !passwordOk) {
    // Solo cuentan los fallos: un administrador que entra bien nunca se bloquea
    // y la suite E2E puede iniciar sesión en varias pruebas seguidas.
    const cabeceras = await headers();
    const ip =
      cabeceras.get("x-real-ip")?.trim() ||
      cabeceras.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "local";
    if (!permitir(`login-fallos:${ip}`, 5, 15 * 60_000)) {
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
