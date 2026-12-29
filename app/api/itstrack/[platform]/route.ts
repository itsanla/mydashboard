import { createHash, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { readConfig } from "@/lib/itstrack/config";
import { type LotusAction, lotusWrite } from "@/lib/itstrack/lotus";
import { type Config, isPlatform, type PlatformId, PLATFORMS, report } from "@/lib/itstrack/platforms";

const keyFile = path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "itstrack-key");

const reply = (text: string, status = 200) =>
  new Response(`${text}\n`, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

async function allowed(request: Request) {
  const key = (await readFile(keyFile, "utf8").catch(() => "")).trim();
  if (!key) return false;
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash(`Bearer ${key}`));
}

type Context = { params: Promise<{ platform: string }> };

async function handle(request: Request, { params }: Context, run: (platform: PlatformId, config: Config) => Promise<string>) {
  // hanya dari host: lewat Traefik, Host-nya selalu dash.harpanda.com
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.get("host") ?? "")) return reply("Tidak ditemukan", 404);
  if (!(await allowed(request))) return reply("Key CLI salah. Jalankan ./install.sh di repo mydashboard.", 401);

  const { platform } = await params;
  if (!isPlatform(platform)) return reply(`Platform tidak dikenal: ${platform}`, 404);

  const config = readConfig(platform);
  if (!config) {
    return reply(`Config ${PLATFORMS[platform].label} belum diinputkan. Isi di https://dash.harpanda.com/pengaturan`, 409);
  }

  try {
    return reply(await run(platform, config));
  } catch (error) {
    return reply((error as Error).message, 502);
  }
}

export function GET(request: Request, context: Context) {
  const query = new URL(request.url).searchParams;
  return handle(request, context, (platform, config) =>
    report(platform, config, query.get("target") ?? undefined, query.has("all")),
  );
}

// satu-satunya yang menulis: menyiapkan project, component, dan sumber skor di Lotus
export function POST(request: Request, context: Context) {
  return handle(request, context, async (platform, config) => {
    const body: LotusAction = await request.json();
    const valid =
      platform === "lotus" &&
      ["init", "add", "link"].includes(body.action) &&
      Boolean(body.repo) &&
      (body.action !== "link" || (["sonar", "sentry"].includes(body.integration ?? "") && Boolean(body.resource)));
    if (!valid) throw new Error("Permintaan tidak lengkap.");
    return lotusWrite(config, body);
  });
}
