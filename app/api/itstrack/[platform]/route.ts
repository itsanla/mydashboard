import { createHash, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { readConfig } from "@/lib/itstrack/config";
import { isPlatform, PLATFORMS, report } from "@/lib/itstrack/platforms";

const keyFile = path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "itstrack-key");

const reply = (text: string, status = 200) =>
  new Response(`${text}\n`, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

async function allowed(request: Request) {
  const key = (await readFile(keyFile, "utf8").catch(() => "")).trim();
  if (!key) return false;
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash(`Bearer ${key}`));
}

export async function GET(request: Request, { params }: { params: Promise<{ platform: string }> }) {
  // hanya dari host: lewat Traefik, Host-nya selalu dash.harpanda.com
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.get("host") ?? "")) return reply("Tidak ditemukan", 404);
  if (!(await allowed(request))) return reply("Key CLI salah. Jalankan ./install.sh di repo mydashboard.", 401);

  const { platform } = await params;
  if (!isPlatform(platform)) return reply(`Platform tidak dikenal: ${platform}`, 404);

  const config = readConfig(platform);
  if (!config) {
    return reply(`Config ${PLATFORMS[platform].label} belum diinputkan. Isi di https://dash.harpanda.com/pengaturan`, 409);
  }

  const query = new URL(request.url).searchParams;
  try {
    return reply(await report(platform, config, query.get("target") ?? undefined, query.has("all")));
  } catch (error) {
    return reply((error as Error).message, 502);
  }
}
