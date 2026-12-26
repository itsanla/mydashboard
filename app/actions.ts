"use server";

import { redirect } from "next/navigation";
import { checkCredentials } from "@/lib/auth";
import { endSession, startSession } from "@/lib/session";

export type LoginState = { error?: string; username?: string };

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!checkCredentials(username, password)) {
    return { error: "Username atau password salah.", username };
  }

  await startSession(username);
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
