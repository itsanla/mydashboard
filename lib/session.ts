import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createToken, readToken, SESSION_COOKIE, SESSION_MAX_AGE } from "./auth";

export async function startSession(username: string) {
  (await cookies()).set(SESSION_COOKIE, createToken(username), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

// Panggil di setiap halaman dan action yang menyentuh data, jangan hanya mengandalkan proxy.
export async function requireUser() {
  const username = readToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!username) redirect("/login");
  return username;
}
