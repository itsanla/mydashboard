#!/usr/bin/env node
// Klien tipis: logika dan token ada di mydashboard. Hanya trivy yang jalan di host.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const SERVER = process.env.ITSTRACK_URL || "http://127.0.0.1:6540";
const BANTUAN = `itstrack lotus [slug]            skor semua project, atau rincian satu project
itstrack sonar [key] [--all]     daftar project, atau quality gate + issue (--all: termasuk code smell)
itstrack sentry [project]        daftar project, atau issue unresolved
itstrack trivy [folder]          jalankan baris trivy dari .gitlab-ci.yml di lokal

Config lotus, sonar, sentry diisi di https://dash.harpanda.com/pengaturan`;

function gagal(pesan) {
  console.error(pesan);
  process.exit(1);
}

// Flag diambil dari CI supaya tidak ada salinan aturan yang bisa basi.
function trivy(folder = ".") {
  const dir = resolve(folder);
  const ci = join(dir, ".gitlab-ci.yml");
  if (!existsSync(ci)) gagal(`tidak ada .gitlab-ci.yml di ${dir}`);
  const baris = [...readFileSync(ci, "utf8").matchAll(/^\s*- (trivy .+)$/gm)].map((m) => m[1]);
  if (!baris.length) gagal('tidak ada baris "- trivy ..." di .gitlab-ci.yml (mungkin lewat include)');
  const env = { ...process.env, PATH: `${join(homedir(), "bin")}:${process.env.PATH}` };
  let status = 0;
  for (const b of baris) {
    const perintah = b.replace(/ --output \S+/, "");
    console.log(`$ ${perintah}`);
    status ||= spawnSync(perintah, { cwd: dir, shell: true, stdio: "inherit", env }).status ?? 1;
  }
  console.log(status ? "GAGAL" : "LOLOS");
  process.exit(status);
}

async function server(platform, target, all) {
  let key;
  try {
    key = readFileSync(join(import.meta.dirname, "../data/itstrack-key"), "utf8").trim();
  } catch {
    gagal("key CLI belum ada, jalankan ./install.sh di repo mydashboard");
  }
  const query = new URLSearchParams();
  if (target) query.set("target", target);
  if (all) query.set("all", "1");
  const r = await fetch(`${SERVER}/api/itstrack/${encodeURIComponent(platform)}?${query}`, {
    headers: { authorization: `Bearer ${key}` },
    redirect: "manual",
    signal: AbortSignal.timeout(90_000),
  }).catch(() => gagal(`mydashboard tidak menjawab di ${SERVER}, jalankan ./install.sh`));
  const teks = (await r.text()).trimEnd();
  if (!r.ok) gagal(teks || `HTTP ${r.status}`);
  console.log(teks);
}

const [cmd, ...argumen] = process.argv.slice(2);
const target = argumen.find((a) => !a.startsWith("--"));
if (!cmd || cmd === "help" || cmd === "--help") console.log(BANTUAN);
else if (cmd === "trivy") trivy(target);
else await server(cmd, target, argumen.includes("--all"));
