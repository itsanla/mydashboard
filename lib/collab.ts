import "server-only";
import { readCollabToken } from "./secret";
import { withDb } from "./sqlite";
import { dateKey } from "./types";

// Hanya membaca. Token ActiveCollab tidak punya mode baca saja, jadi jangan tambah
// permintaan POST/PUT/DELETE di sini, dan jangan panggil /users/{id}/api-subscriptions.
const API = "https://work.javan.id/api/v1";
const WEB = new URL(API).origin;
export const SOON_DAYS = 7;

export type CollabTask = {
  id: number;
  name: string;
  url: string;
  project: string;
  list: string | null;
  labels: string[];
  due: string | null;
  daysLeft: number | null;
  important: boolean;
  subtasks: { done: number; total: number };
  completedOn: string | null;
};

export type MemberWork = {
  id: number;
  name: string;
  open: CollabTask[];
  done: CollabTask[];
  /** `project` berisi nama task induknya. */
  subtasks: CollabTask[];
};

type RawTask = {
  id: number;
  name: string;
  url_path: string;
  project_id: number;
  task_list_id: number;
  assignee_id: number;
  due_on: number | null;
  completed_on: number | null;
  labels?: { name: string }[];
  is_important: boolean;
  total_subtasks: number;
  completed_subtasks: number;
};

type Named = { id: number; name: string };
type RawProject = Named & { last_activity_on: number };
type Related = { Project?: Record<string, Named>; TaskList?: Record<string, Named>; Task?: Record<string, Named> };
type RawUserTasks = {
  tasks: RawTask[];
  subtasks?: { id: number; name: string; url_path: string; task_id: number; due_on: number | null }[];
  related?: Related;
};
type RawUser = { id: number; display_name: string; is_archived: boolean };

export async function collabToken() {
  const saved = await readCollabToken();
  if (saved) return { token: saved, source: "pengaturan" as const };
  const fromCred = process.env.COLLAB_PERSONAL_TOKEN;
  return fromCred ? { token: fromCred, source: "cred" as const } : null;
}

async function get<T>(token: string, path: string): Promise<T> {
  const response = await fetch(API + path, {
    headers: {
      ...(/^\d+-/.test(token) ? { "X-Angie-AuthApiToken": token } : { Authorization: `Bearer ${token}` }),
      // WAF di depan ActiveCollab menolak User-Agent bawaan
      "User-Agent": "mydashboard",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    throw new Error(`ActiveCollab menolak permintaan (HTTP ${response.status}). Periksa token di Pengaturan.`);
  }
  return response.json();
}

export async function collabUsers(token: string) {
  const users = await get<RawUser[]>(token, "/users");
  return users
    .filter((u) => !u.is_archived)
    .map((u) => ({ id: u.id, name: u.display_name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function whoAmI(token: string) {
  const session = await get<{ logged_user_id: number }>(token, "/user-session");
  const users = await collabUsers(token);
  return users.find((u) => u.id === session.logged_user_id)?.name ?? "pengguna ActiveCollab";
}

// due_on berupa tengah malam UTC dari tanggalnya; completed_on waktu sebenarnya
const dueDate = (seconds: number | null) =>
  seconds ? new Date(seconds * 1000).toISOString().slice(0, 10) : null;
const daysUntil = (due: string | null) =>
  due ? Math.round((Date.parse(due) - Date.parse(dateKey())) / 86_400_000) : null;
const localDate = (seconds: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(seconds * 1000));

function toTask(raw: RawTask, projects: Map<number, string>, lists: Map<number, string>): CollabTask {
  const due = dueDate(raw.due_on);
  return {
    id: raw.id,
    name: raw.name,
    url: WEB + raw.url_path,
    project: projects.get(raw.project_id) ?? `Project ${raw.project_id}`,
    list: lists.get(raw.task_list_id) ?? null,
    labels: (raw.labels ?? []).map((label) => label.name),
    due,
    daysLeft: daysUntil(due),
    important: raw.is_important,
    subtasks: { done: raw.completed_subtasks, total: raw.total_subtasks },
    completedOn: raw.completed_on ? localDate(raw.completed_on) : null,
  };
}

// Arsip task selesai disimpan di SQLite: pengambilan pertama lama, sesudahnya hanya project yang ada aktivitas baru.
const SCHEMA =
  "CREATE TABLE IF NOT EXISTS collab_archive (project_id INTEGER PRIMARY KEY, activity INTEGER NOT NULL, tasks TEXT NOT NULL)";

// hanya kolom yang dipakai, supaya isi task tidak ikut tersimpan
const slim = (t: RawTask): RawTask => ({
  id: t.id,
  name: t.name,
  url_path: t.url_path,
  project_id: t.project_id,
  task_list_id: t.task_list_id,
  assignee_id: t.assignee_id,
  due_on: t.due_on,
  completed_on: t.completed_on,
  labels: t.labels?.map(({ name }) => ({ name })),
  is_important: t.is_important,
  total_subtasks: t.total_subtasks,
  completed_subtasks: t.completed_subtasks,
});

async function completedTasks(token: string, project: RawProject) {
  const row = withDb(SCHEMA, (db) =>
    db.prepare("SELECT activity, tasks FROM collab_archive WHERE project_id = ?").get(project.id),
  );
  const known = new Map((row ? (JSON.parse(String(row.tasks)) as RawTask[]) : []).map((t) => [t.id, t]));
  if (row && row.activity === project.last_activity_on) return [...known.values()];

  // arsip terurut dari yang terakhir selesai, 30 per halaman
  for (let page = 1; page <= 200; page += 1) {
    const batch = await get<RawTask[]>(token, `/projects/${project.id}/tasks/archive?page=${page}`);
    const fresh = batch.filter((t) => !known.has(t.id)).length;
    for (const task of batch) known.set(task.id, slim(task));
    if (batch.length < 30 || fresh === 0) break;
  }
  // disimpan hanya setelah lengkap, supaya pengambilan yang gagal tidak meninggalkan lubang
  const tasks = [...known.values()];
  withDb(SCHEMA, (db) =>
    db
      .prepare("INSERT OR REPLACE INTO collab_archive (project_id, activity, tasks) VALUES (?, ?, ?)")
      .run(project.id, project.last_activity_on, JSON.stringify(tasks)),
  );
  return tasks;
}

async function inBatches<T, R>(items: T[], run: (item: T) => Promise<R>) {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += 5) {
    results.push(...(await Promise.all(items.slice(start, start + 5).map(run))));
  }
  return results;
}

async function allProjects(token: string) {
  const lists = await Promise.all([get<RawProject[]>(token, "/projects"), get<RawProject[]>(token, "/projects/archive")]);
  return lists.flat();
}

// Disimpan sebentar di memori supaya server kantor tidak ditanya di setiap klik.
const cache = new Map<string, { at: number; value: unknown }>();

async function remember<T>(key: string, load: () => Promise<T>) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit as { at: number; value: T };
  const fresh = { at: Date.now(), value: await load() };
  cache.set(key, fresh);
  return fresh;
}

export function clearTeamCache() {
  cache.clear();
}

/** Saat token diganti: arsip milik token lama ikut dibuang. */
export function forgetCollab() {
  withDb(SCHEMA, (db) => db.exec("DELETE FROM collab_archive"));
  cache.clear();
}

export type Archive = { tasks: RawTask[]; names: Map<number, string> };

/** Task selesai semua project, termasuk yang diarsipkan atau sudah ditinggalkan anggota. */
export async function completedArchive(token: string): Promise<Archive> {
  const { value } = await remember("archive", async () => {
    const projects = await allProjects(token);
    const tasks = (await inBatches(projects, (p) => completedTasks(token, p))).flat();
    return { tasks, names: new Map(projects.map((p) => [p.id, p.name])) };
  });
  return value;
}

/** Arsip yang sudah tersimpan, tanpa menanya ActiveCollab: cukup untuk menghitung, nama project tidak ada. */
export function storedArchive(): Archive {
  const rows = withDb(SCHEMA, (db) => db.prepare("SELECT tasks FROM collab_archive").all());
  return { tasks: rows.flatMap((row) => JSON.parse(String(row.tasks)) as RawTask[]), names: new Map() };
}

export function completedBy(member: number, { tasks, names }: Archive, open: CollabTask[]) {
  // task yang dibuka lagi masih tertinggal di arsip
  const openIds = new Set(open.map((t) => t.id));
  return tasks
    .filter((t) => t.assignee_id === member && !openIds.has(t.id))
    .map((t) => toTask(t, names, new Map()))
    .sort((a, b) => (b.completedOn ?? "").localeCompare(a.completedOn ?? ""));
}

function openWork({ tasks, subtasks = [], related }: RawUserTasks) {
  const projects = new Map(Object.values(related?.Project ?? {}).map((p) => [p.id, p.name]));
  const lists = new Map(Object.values(related?.TaskList ?? {}).map((l) => [l.id, l.name]));
  const parents = new Map(Object.values(related?.Task ?? {}).map((t) => [t.id, t.name]));
  return {
    // tanpa tenggat di paling bawah
    open: tasks
      .map((t) => toTask(t, projects, lists))
      .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999")),
    subtasks: subtasks.map((s): CollabTask => {
      const due = dueDate(s.due_on);
      return {
        id: s.id,
        name: s.name,
        url: WEB + s.url_path,
        project: parents.get(s.task_id) ?? "",
        list: null,
        labels: [],
        due,
        daysLeft: daysUntil(due),
        important: false,
        subtasks: { done: 0, total: 0 },
        completedOn: null,
      };
    }),
  };
}

const userTasks = (token: string, member: number) => get<RawUserTasks>(token, `/users/${member}/tasks`);

/** Task terbuka satu anggota: satu permintaan, tanpa menyentuh arsip. */
export async function memberOpen(token: string, member: number) {
  const { value } = await remember(`member:${member}`, async () => openWork(await userTasks(token, member)));
  return value;
}

async function fetchTeam(token: string, team: Named[]): Promise<MemberWork[]> {
  const [archive, assignments] = await Promise.all([
    completedArchive(token),
    inBatches(team, (member) => userTasks(token, member.id)),
  ]);

  return team.map((member, index) => {
    const work = openWork(assignments[index]);
    return { id: member.id, name: member.name, ...work, done: completedBy(member.id, archive, work.open) };
  });
}

export async function teamWork(token: string, team: Named[]) {
  const ids = team.map((m) => m.id).join(",");
  const { at, value: members } = await remember(`team:${ids}`, () => fetchTeam(token, team));
  return { at, members };
}

export const isLate = (task: CollabTask) => task.daysLeft !== null && task.daysLeft < 0;
export const isSoon = (task: CollabTask) =>
  task.daysLeft !== null && task.daysLeft >= 0 && task.daysLeft <= SOON_DAYS;

/**
 * Sisa atau lewatnya waktu dari tenggat, misalnya "1 hari 12 jam lagi".
 * ActiveCollab hanya menyimpan tanggal tenggat; batasnya dianggap akhir hari itu (WIB).
 */
export function timeLeft(due: string) {
  const ms = Date.parse(`${due}T23:59:59+07:00`) - Date.now();
  const minutes = Math.floor(Math.abs(ms) / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  const text = [days && `${days} hari`, hours && `${hours} jam`].filter(Boolean).join(" ") || `${minutes} menit`;
  return ms < 0 ? `lewat ${text}` : `${text} lagi`;
}

export const ALL_MONTHS = "semua";
const NO_DUE = "tanpa";

/** Bulan sebuah task mengikuti tenggatnya; yang selesai tanpa tenggat ikut bulan selesainya. */
const monthOf = (task: CollabTask) => (task.due ?? task.completedOn)?.slice(0, 7) ?? NO_DUE;

export const currentMonth = () => dateKey().slice(0, 7);
export const inMonth = (month: string) => (task: CollabTask) => month === ALL_MONTHS || monthOf(task) === month;

const monthLabel = (month: string) =>
  month === NO_DUE
    ? "Tanpa tenggat"
    : new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01`));

/** Menyaring ke bulan yang dipilih (bawaan bulan ini), beserta pilihan bulan yang ada datanya. */
export function monthView(members: MemberWork[], wanted: string | undefined) {
  const current = currentMonth();
  const found = new Set([current, ...members.flatMap((m) => [...m.open, ...m.done].map(monthOf))]);
  // terbaru di atas, "tanpa tenggat" paling bawah
  const months = [...found].sort((a, b) => Number(a === NO_DUE) - Number(b === NO_DUE) || b.localeCompare(a));
  const month = wanted === ALL_MONTHS || (wanted && found.has(wanted)) ? wanted : current;
  const shown = inMonth(month);

  return {
    month,
    options: [...months.map((value) => ({ value, label: monthLabel(value) })), { value: ALL_MONTHS, label: "Semua bulan" }],
    members: members.map((m) => ({ ...m, open: m.open.filter(shown), done: m.done.filter(shown) })),
  };
}
