#!/usr/bin/env node
// Klien tipis: logika dan token ada di mydashboard. Di host hanya trivy dan membaca repo di folder ini.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";

const SERVER = process.env.ITSTRACK_URL || "http://127.0.0.1:6540";
const KINDS = ["backend", "frontend", "fullstack", "mobile", "service", "library"];
const BANTUAN = `itstrack lotus [slug]               skor semua project, atau rincian satu project
itstrack sonar [key] [--all]        daftar project, atau quality gate + issue (--all: termasuk code smell)
itstrack sentry [project]           daftar project, atau issue unresolved
itstrack trivy [folder]             jalankan baris trivy dari .gitlab-ci.yml di lokal

Di dalam folder repo (mengubah data di Lotus; --dry-run hanya menampilkan rencananya):
itstrack lotus init [nama]          project baru untuk repo ini, hubungkan GitLab + Trivy
itstrack lotus add <project>        repo ini jadi component di project yang sudah ada
itstrack lotus link sonar <key>     hubungkan SonarQube
itstrack lotus link sentry <slug>   hubungkan Sentry (--env <nama>, bawaan production)
  --kind ${KINDS.join("|")}
  --project <slug>                  kalau repo ada di beberapa project (untuk link)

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

const git = (...args) => spawnSync("git", args, { encoding: "utf8" }).stdout?.trim() ?? "";

// jenis component tidak bisa diubah lewat API, jadi bisa ditimpa dengan --kind
function jenis(folder, nama) {
  if (/[-_](be|backend|api)$/i.test(nama)) return "backend";
  if (/[-_](fe|frontend|web)$/i.test(nama)) return "frontend";
  let deps = {};
  try {
    const paket = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
    deps = { ...paket.dependencies, ...paket.devDependencies };
  } catch {}
  if (deps["react-native"] || deps.expo || existsSync(join(folder, "pubspec.yaml"))) return "mobile";
  if (deps.next || deps.nuxt) return "fullstack";
  if (deps.react || deps.vue || deps.svelte) return "frontend";
  return "backend";
}

function permintaanLotus([action, ...sisa], flags) {
  const url = git("remote", "get-url", "origin");
  if (!url) gagal("folder ini bukan repo git dengan remote origin");
  // yang dikirim hanya path repo, bukan URL-nya (bisa memuat token)
  const repo = url.replace(/^[a-z+]+:\/\/[^/]+\/|^[^/]+:/i, "").replace(/\.git\/?$|\/$/, "");
  const dasar = { action, repo, dryRun: Boolean(flags["dry-run"]) };
  if (action === "link") {
    const [integration, resource] = sisa;
    if (!["sonar", "sentry"].includes(integration) || !resource) gagal("pakai: itstrack lotus link sonar <key> | sentry <slug>");
    return { ...dasar, integration, resource, project: flags.project, environment: flags.env };
  }
  const project = sisa.join(" ") || undefined;
  if (action === "add" && !project) gagal("pakai: itstrack lotus add <project>");
  const kind = flags.kind ?? jenis(git("rev-parse", "--show-toplevel"), basename(repo));
  if (!KINDS.includes(kind)) gagal(`--kind harus salah satu dari: ${KINDS.join(", ")}`);
  return { ...dasar, project, kind };
}

async function server(platform, target, all, permintaan) {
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
    method: permintaan ? "POST" : "GET",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: permintaan && JSON.stringify(permintaan),
    redirect: "manual",
    signal: AbortSignal.timeout(180_000),
  }).catch(() => gagal(`mydashboard tidak menjawab di ${SERVER}, jalankan ./install.sh`));
  const teks = (await r.text()).trimEnd();
  if (!r.ok) gagal(teks || `HTTP ${r.status}`);
  console.log(teks);
}

const [cmd, ...argumen] = process.argv.slice(2);
const flags = {};
const posisi = [];
for (let i = 0; i < argumen.length; i++) {
  const a = argumen[i];
  if (["--kind", "--env", "--project"].includes(a)) flags[a.slice(2)] = argumen[++i];
  else if (a.startsWith("--")) flags[a.slice(2)] = true;
  else posisi.push(a);
}

if (!cmd || cmd === "help" || flags.help) console.log(BANTUAN);
else if (cmd === "trivy") trivy(posisi[0]);
else if (cmd === "lotus" && ["init", "add", "link"].includes(posisi[0])) {
  await server(cmd, undefined, false, permintaanLotus(posisi, flags));
} else await server(cmd, cmd === "lotus" && posisi[0] === "list" ? undefined : posisi[0], flags.all);
