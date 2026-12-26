import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

function env(name: "AUTH_USERNAME" | "AUTH_PASSWORD" | "AUTH_SECRET") {
  const value = process.env[name];
  if (!value) throw new Error(`${name} belum diisi di .env`);
  return value;
}

// Dibandingkan lewat hash supaya panjangnya sama dan waktunya konstan.
function same(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function checkCredentials(username: string, password: string) {
  const usernameOk = same(username, env("AUTH_USERNAME"));
  const passwordOk = same(password, env("AUTH_PASSWORD"));
  return usernameOk && passwordOk;
}

function sign(payload: string) {
  return createHmac("sha256", env("AUTH_SECRET")).update(payload).digest("base64url");
}

export function createToken(username: string) {
  const expiresAt = Date.now() + SESSION_MAX_AGE * 1000;
  const payload = `${Buffer.from(username).toString("base64url")}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

/** Mengembalikan username kalau token asli dan belum kedaluwarsa. */
export function readToken(token: string | undefined) {
  const [username, expiresAt, signature] = token?.split(".") ?? [];
  if (!username || !expiresAt || !signature) return null;
  if (!same(signature, sign(`${username}.${expiresAt}`))) return null;
  if (Date.now() > Number(expiresAt)) return null;
  return Buffer.from(username, "base64url").toString();
}
