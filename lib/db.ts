import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";
import { seed } from "./seed";
import { requireUser } from "./session";
import type { Db } from "./types";

// Satu berkas JSON cukup untuk dashboard satu pengguna.
const folder = path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
const file = path.join(folder, "db.json");

/** Tanpa pemeriksaan sesi, jadi hanya untuk penjadwal di server. Halaman pakai loadDb. */
export async function readDb(): Promise<Db> {
  try {
    // team ditambahkan belakangan, berkas lama belum punya
    return { team: [], ...JSON.parse(await readFile(file, "utf8")) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return seed();
  }
}

/** Untuk halaman: selalu dibaca saat request dan hanya untuk yang sudah login. */
export async function loadDb() {
  await connection();
  await requireUser();
  return readDb();
}

// Penulisan diantrekan supaya dua aksi bersamaan tidak saling menimpa.
let queue: Promise<unknown> = Promise.resolve();

export function updateDb(change: (db: Db) => void) {
  const run = queue.then(async () => {
    const db = await readDb();
    change(db);
    await mkdir(folder, { recursive: true });
    await writeFile(`${file}.tmp`, JSON.stringify(db, null, 2));
    await rename(`${file}.tmp`, file);
  });
  queue = run.catch(() => {});
  return run;
}
