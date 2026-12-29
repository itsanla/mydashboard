import type { Metadata } from "next";
import Link from "next/link";
import { loadDb } from "@/lib/db";
import { DeleteButton } from "../../_dashboard/controls";
import { clickable, Empty, field, Page, primary } from "../../_dashboard/ui";
import { addProject, deleteProject } from "../actions";

export const metadata: Metadata = { title: "Proyek" };

export default async function ProjectsPage() {
  const db = await loadDb();

  return (
    <Page title="Proyek">
      <form action={addProject} className="mt-6 flex gap-3">
        <input name="name" required maxLength={60} aria-label="Nama proyek" placeholder="Nama proyek baru" className={`${field} flex-1`} />
        <button type="submit" className={primary}>
          Tambah
        </button>
      </form>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {db.projects.map((project) => {
          const tasks = db.tasks.filter((t) => t.projectId === project.id);
          const done = tasks.filter((t) => t.status === "selesai").length;
          return (
            <li key={project.id} className={`flex items-start gap-2 rounded-3xl bg-tile p-3 ${clickable}`}>
              <Link href={`/tugas?proyek=${project.id}`} className="min-w-0 flex-1 rounded-2xl p-2">
                <h2 className="text-lg font-bold break-words">{project.name}</h2>
                <p className="text-sm">
                  {done} dari {tasks.length} tugas selesai
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                  <div className="h-full rounded-full bg-bar" style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} />
                </div>
              </Link>
              <DeleteButton
                action={deleteProject.bind(null, project.id)}
                question={`Hapus proyek "${project.name}"? Tugasnya tetap ada tanpa proyek.`}
                label={`Hapus ${project.name}`}
              />
            </li>
          );
        })}
      </ul>
      {db.projects.length === 0 && <Empty>Belum ada proyek. Tambahkan lewat kolom di atas.</Empty>}
    </Page>
  );
}
