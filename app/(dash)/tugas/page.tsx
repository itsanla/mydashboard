import type { Metadata } from "next";
import Link from "next/link";
import { loadDb } from "@/lib/db";
import { isOverdue, isStatus, STATUS_LABEL } from "@/lib/types";
import { DeleteButton, StatusSelect } from "../../_dashboard/controls";
import { Empty, field, Page, primary } from "../../_dashboard/ui";
import { addTask, deleteTask, setTaskStatus } from "../actions";

export const metadata: Metadata = { title: "Tugas" };

const filters = { "": "Semua", ...STATUS_LABEL, tertunda: "Tertunda" };

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; proyek?: string }>;
}) {
  const db = await loadDb();
  const { status = "", proyek } = await searchParams;
  const project = db.projects.find((p) => p.id === proyek);

  const tasks = db.tasks
    .filter((t) => !project || t.projectId === project.id)
    .filter((t) => (status === "tertunda" ? isOverdue(t) : !isStatus(status) || t.status === status));

  const href = (key: string) => {
    const query = new URLSearchParams({ ...(key && { status: key }), ...(project && { proyek: project.id }) });
    return query.size ? `/tugas?${query}` : "/tugas";
  };

  return (
    <Page title={project ? `Tugas ${project.name}` : "Tugas"}>
      {project && (
        <Link href="/tugas" className="mt-2 inline-block font-semibold text-plum underline">
          Tampilkan semua proyek
        </Link>
      )}

      <form action={addTask} className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
        <input name="title" required maxLength={200} aria-label="Judul tugas" placeholder="Judul tugas baru" className={field} />
        <select key={project?.id} name="projectId" defaultValue={project?.id ?? ""} aria-label="Proyek" className={field}>
          <option value="">Tanpa proyek</option>
          {db.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <input type="date" name="due" aria-label="Tenggat" className={field} />
        <button type="submit" className={primary}>
          Tambah
        </button>
      </form>

      <nav aria-label="Saring status" className="mt-6 flex flex-wrap gap-2">
        {Object.entries(filters).map(([key, text]) => (
          <Link
            key={key}
            href={href(key)}
            aria-current={status === key ? "true" : undefined}
            className="rounded-full bg-tile px-4 py-2 text-sm font-semibold aria-[current=true]:bg-plum aria-[current=true]:text-white"
          >
            {text}
          </Link>
        ))}
      </nav>

      <ul className="mt-4 flex flex-col gap-3">
        {tasks.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center gap-3 rounded-3xl border-2 border-line px-5 py-3">
            <div className="min-w-48 flex-1">
              <p className={`font-semibold break-words ${task.status === "selesai" ? "line-through opacity-60" : ""}`}>
                {task.title}
              </p>
              <p className="text-sm text-pencil">
                {db.projects.find((p) => p.id === task.projectId)?.name ?? "Tanpa proyek"}
                {task.due && (
                  <span className={isOverdue(task) ? "font-semibold text-blush-ink" : ""}>
                    {" · "}tenggat {task.due}
                    {isOverdue(task) && " (lewat)"}
                  </span>
                )}
              </p>
            </div>
            <StatusSelect action={setTaskStatus.bind(null, task.id)} value={task.status} label={`Status ${task.title}`} />
            <DeleteButton
              action={deleteTask.bind(null, task.id)}
              question={`Hapus tugas "${task.title}"?`}
              label={`Hapus ${task.title}`}
            />
          </li>
        ))}
      </ul>
      {tasks.length === 0 && <Empty>Tidak ada tugas di sini. Tambahkan lewat kolom di atas.</Empty>}
    </Page>
  );
}
