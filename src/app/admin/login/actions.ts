"use server";

import { redirect } from "next/navigation";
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
    redirect("/admin/login?error=1");
  }

  await setSessionCookie(email);
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}
