import "server-only";
import { seal, unseal } from "./secret";
import { withDb } from "./sqlite";

export type TelegramConfig = { token: string; chatId: string };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS telegram_config (id INTEGER PRIMARY KEY CHECK (id = 1), chat_id TEXT NOT NULL, token TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS deadline_sent (task_id INTEGER NOT NULL, due TEXT NOT NULL, PRIMARY KEY (task_id, due));
`;

export function readTelegram(): TelegramConfig | null {
  const row = withDb(SCHEMA, (db) => db.prepare("SELECT chat_id, token FROM telegram_config").get());
  if (!row) return null;
  try {
    return { chatId: String(row.chat_id), token: unseal("telegram", String(row.token)) };
  } catch {
    // AUTH_SECRET sudah diganti
    return null;
  }
}

export function saveTelegram({ token, chatId }: TelegramConfig) {
  withDb(SCHEMA, (db) =>
    db.prepare("INSERT OR REPLACE INTO telegram_config (id, chat_id, token) VALUES (1, ?, ?)").run(chatId, seal("telegram", token)),
  );
}

export function removeTelegram() {
  withDb(SCHEMA, (db) => db.prepare("DELETE FROM telegram_config").run());
}

export function wasSent(taskId: number, due: string) {
  return !!withDb(SCHEMA, (db) => db.prepare("SELECT 1 FROM deadline_sent WHERE task_id = ? AND due = ?").get(taskId, due));
}

export function markSent(taskIds: number[], due: string) {
  withDb(SCHEMA, (db) => {
    const insert = db.prepare("INSERT OR IGNORE INTO deadline_sent (task_id, due) VALUES (?, ?)");
    for (const id of taskIds) insert.run(id, due);
  });
}

async function call<T>(token: string, method: string, body: object = {}): Promise<T> {
  let response;
  try {
    response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    // pesan galat aslinya bisa memuat alamat yang berisi token
    throw new Error("Telegram tidak bisa dihubungi.");
  }
  const data = await response.json().catch(() => null);
  if (!data?.ok) throw new Error(`Telegram menolak: ${data?.description ?? `HTTP ${response.status}`}.`);
  return data.result;
}

export async function sendMessage({ token, chatId }: TelegramConfig, text: string) {
  await call(token, "sendMessage", { chat_id: chatId, text, link_preview_options: { is_disabled: true } });
}

/** Chat ID dari pesan pribadi terakhir yang dikirim ke bot. */
export async function findChatId(token: string) {
  const updates = await call<{ message?: { chat: { id: number; type: string } } }[]>(token, "getUpdates");
  const chat = updates.findLast((u) => u.message?.chat.type === "private")?.message?.chat;
  return chat ? String(chat.id) : "";
}
