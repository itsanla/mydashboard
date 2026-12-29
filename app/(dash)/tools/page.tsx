import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { loadDb } from "@/lib/db";
import { DeleteButton } from "../../_dashboard/controls";
import { Empty, field, Page, primary } from "../../_dashboard/ui";
import { addLink, addNote, deleteLink, deleteNote } from "../actions";

export const metadata: Metadata = { title: "Tools" };

export default async function ToolsPage() {
  const db = await loadDb();

  return (
    <Page title="Tools">
      <section id="catatan" className="mt-8 scroll-mt-6">
        <h2 className="text-xl font-bold">Catatan</h2>
        <form action={addNote} className="mt-3 flex flex-col items-end gap-3">
          <textarea name="text" required maxLength={2000} rows={3} aria-label="Isi catatan" placeholder="Tulis catatan" className={`${field} h-auto w-full py-2`} />
          <button type="submit" className={primary}>
            Simpan catatan
          </button>
        </form>
        <ul className="mt-4 flex flex-col gap-3">
          {db.notes.map((note) => (
            <li key={note.id} className="flex items-start gap-3 rounded-3xl border-2 border-line px-5 py-3">
              <p className="min-w-0 flex-1 py-2 break-words whitespace-pre-wrap">{note.text}</p>
              <DeleteButton action={deleteNote.bind(null, note.id)} question="Hapus catatan ini?" label="Hapus catatan" />
            </li>
          ))}
        </ul>
        {db.notes.length === 0 && <Empty>Belum ada catatan.</Empty>}
      </section>

      <section id="tautan" className="mt-10 scroll-mt-6">
        <h2 className="text-xl font-bold">Tautan</h2>
        <form action={addLink} className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
          <input name="title" maxLength={80} aria-label="Nama tautan" placeholder="Nama (boleh kosong)" className={field} />
          <input name="url" required inputMode="url" aria-label="Alamat tautan" placeholder="contoh.com/halaman" className={field} />
          <button type="submit" className={primary}>
            Simpan tautan
          </button>
        </form>
        <ul className="mt-4 flex flex-col gap-3">
          {db.links.map((link) => (
            <li key={link.id} className="flex items-center gap-3 rounded-3xl border-2 border-line px-5 py-3">
              <a href={link.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 rounded-xl hover:underline">
                <span className="flex items-center gap-2 font-semibold">
                  {link.title}
                  <ExternalLink aria-hidden className="size-4 shrink-0" />
                </span>
                <span className="block truncate text-sm text-pencil">{link.url}</span>
              </a>
              <DeleteButton action={deleteLink.bind(null, link.id)} question={`Hapus tautan "${link.title}"?`} label={`Hapus ${link.title}`} />
            </li>
          ))}
        </ul>
        {db.links.length === 0 && <Empty>Belum ada tautan.</Empty>}
      </section>
    </Page>
  );
}
