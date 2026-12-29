import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Token disimpan terenkripsi, terpisah dari data dashboard.
const folder = path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
const file = path.join(folder, "collab-token");

function key(purpose: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET belum diisi di .env");
  return createHash("sha256").update(`${purpose}:${secret}`).digest();
}

export function seal(purpose: string, text: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(purpose), iv);
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

/** Melempar kalau isinya rusak atau AUTH_SECRET sudah diganti. */
export function unseal(purpose: string, sealed: string) {
  const data = Buffer.from(sealed, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(purpose), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8");
}

export async function saveCollabToken(token: string) {
  await mkdir(folder, { recursive: true });
  await writeFile(file, seal("collab-token", token), { mode: 0o600 });
}

export async function readCollabToken() {
  try {
    return unseal("collab-token", await readFile(file, "utf8"));
  } catch {
    // belum pernah disimpan, atau AUTH_SECRET sudah diganti
    return null;
  }
}

export async function removeCollabToken() {
  await rm(file, { force: true });
}
