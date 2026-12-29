export const STATUS_LABEL = {
  dikerjakan: "Dikerjakan",
  direview: "Direview",
  selesai: "Selesai",
} as const;

export type Status = keyof typeof STATUS_LABEL;
export const isStatus = (value: string): value is Status => Object.hasOwn(STATUS_LABEL, value);

export type Task = {
  id: string;
  title: string;
  status: Status;
  projectId?: string;
  due?: string;
  doneAt?: string;
};

export type Db = {
  sample: boolean;
  displayName: string;
  tasks: Task[];
  projects: { id: string; name: string }[];
  colleagues: { id: string; name: string; color: string }[];
  notes: { id: string; text: string }[];
  links: { id: string; title: string; url: string }[];
  /** anggota yang dipantau, id user ActiveCollab */
  team: { id: number; name: string }[];
};

/** Tanggal WIB berbentuk YYYY-MM-DD, digeser `offset` hari dari hari ini. */
export function dateKey(offset = 0) {
  const date = new Date(Date.now() + offset * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(date);
}

export const isOverdue = (task: Task) =>
  task.status !== "selesai" && !!task.due && task.due < dateKey();
