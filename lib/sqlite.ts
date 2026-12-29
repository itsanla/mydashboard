import "server-only";
import { chmodSync, mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const folder = path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
const file = path.join(folder, "dashboard.db");

/** Buka, pastikan tabelnya ada, jalankan, tutup. */
export function withDb<T>(schema: string, run: (db: DatabaseSync) => T) {
  mkdirSync(folder, { recursive: true });
  const db = new DatabaseSync(file);
  try {
    chmodSync(file, 0o600);
    db.exec(schema);
    return run(db);
  } finally {
    db.close();
  }
}
