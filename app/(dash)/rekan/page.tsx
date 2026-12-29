import type { Metadata } from "next";
import { loadDb } from "@/lib/db";
import { DeleteButton } from "../../_dashboard/controls";
import { Empty, field, Page, primary } from "../../_dashboard/ui";
import { addColleague, deleteColleague } from "../actions";

export const metadata: Metadata = { title: "Rekan kerja" };

export default async function ColleaguesPage() {
  const db = await loadDb();

  return (
    <Page title="Rekan kerja">
      <form action={addColleague} className="mt-6 flex gap-3">
        <input name="name" required maxLength={40} aria-label="Nama rekan" placeholder="Nama rekan" className={`${field} flex-1`} />
        <button type="submit" className={primary}>
          Tambah
        </button>
      </form>
      <ul className="mt-6 flex flex-col gap-3">
        {db.colleagues.map((colleague) => (
          <li key={colleague.id} className="flex items-center gap-4 rounded-3xl border-2 border-line px-5 py-3">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full font-bold text-white" style={{ backgroundColor: colleague.color }}>
              {colleague.name.split(" ").at(-1)?.[0]?.toUpperCase()}
            </span>
            <p className="min-w-0 flex-1 font-semibold break-words">{colleague.name}</p>
            <DeleteButton action={deleteColleague.bind(null, colleague.id)} question={`Hapus ${colleague.name}?`} label={`Hapus ${colleague.name}`} />
          </li>
        ))}
      </ul>
      {db.colleagues.length === 0 && <Empty>Belum ada rekan. Tambahkan lewat kolom di atas.</Empty>}
    </Page>
  );
}
