import "server-only";
import { seal, unseal } from "../secret";
import { withDb } from "../sqlite";
import type { Config, PlatformId } from "./platforms";

const SCHEMA = "CREATE TABLE IF NOT EXISTS itstrack_config (platform TEXT PRIMARY KEY, url TEXT NOT NULL, org TEXT NOT NULL, token TEXT NOT NULL)";

export function readConfig(platform: PlatformId): Config | null {
  const row = withDb(SCHEMA, (db) => db.prepare("SELECT url, org, token FROM itstrack_config WHERE platform = ?").get(platform));
  if (!row) return null;
  try {
    return { url: String(row.url), org: String(row.org), token: unseal("itstrack", String(row.token)) };
  } catch {
    // AUTH_SECRET sudah diganti
    return null;
  }
}

export function saveConfig(platform: PlatformId, { url, org, token }: Config) {
  withDb(SCHEMA, (db) =>
    db
      .prepare("INSERT OR REPLACE INTO itstrack_config (platform, url, org, token) VALUES (?, ?, ?, ?)")
      .run(platform, url, org, seal("itstrack", token)),
  );
}

export function removeConfig(platform: PlatformId) {
  withDb(SCHEMA, (db) => db.prepare("DELETE FROM itstrack_config WHERE platform = ?").run(platform));
}
