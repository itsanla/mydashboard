import "server-only";
import { collabToken, teamWork } from "./collab";
import { readDb } from "./db";
import { markSent, readTelegram, sendMessage, wasSent } from "./telegram";
import { dateKey } from "./types";

// Jam 16.00 WIB di hari tenggat, task yang masih terbuka dikabarkan sekali lewat Telegram.
const HOUR = 16;
const EVERY = 5 * 60_000;

const wibHour = () =>
  Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(Date.now()));

async function notifyDeadlines() {
  if (wibHour() < HOUR) return;
  const config = readTelegram();
  const connection = await collabToken();
  const { team } = await readDb();
  if (!config || !connection || team.length === 0) return;

  const today = dateKey();
  const { members } = await teamWork(connection.token, team);
  const due = members.flatMap((m) =>
    m.open.filter((t) => t.due === today && !wasSent(t.id, today)).map((t) => ({ ...t, owner: m.name })),
  );

  // satu pesan Telegram maksimal 4096 karakter, jadi dikirim per 10 task
  for (let start = 0; start < due.length; start += 10) {
    const batch = due.slice(start, start + 10);
    const lines = batch.map((t) => {
      const labels = t.labels.length ? ` [${t.labels.join(", ")}]` : "";
      return `${t.owner}: ${t.name.slice(0, 200)}${labels}\n${t.url}`;
    });
    await sendMessage(config, [`Deadline hari ini, belum selesai (${due.length} task)`, ...lines].join("\n\n"));
    markSent(batch.map((t) => t.id), today);
  }
}

const state = globalThis as { deadlineTimer?: NodeJS.Timeout };

export function watchDeadlines() {
  state.deadlineTimer ??= setInterval(() => {
    notifyDeadlines().catch((error) => console.error("Cek tenggat gagal:", (error as Error).message));
  }, EVERY);
}
