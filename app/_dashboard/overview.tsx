import Link from "next/link";
import { Bell, Link2, NotebookPen } from "lucide-react";
import { dateKey, isOverdue, STATUS_LABEL, type Db, type Status } from "@/lib/types";
import { HeroArt, ProjectArt } from "./art";
import { clickable } from "./ui";

const tools = [
  { label: "Catatan", href: "/tools#catatan", icon: NotebookPen },
  { label: "Tautan", href: "/tools#tautan", icon: Link2 },
];

export function Overview({ db }: { db: Db }) {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "Asia/Jakarta" }).format(new Date());
  const today = `${part({ day: "numeric", month: "long" })}, ${part({ weekday: "long" })}`;

  const recent = db.tasks.filter((t) => t.doneAt && t.doneAt > dateKey(-10)).length;
  const [featured, other] = db.projects;
  const count = (projectId: string, status?: Status) =>
    db.tasks.filter((t) => t.projectId === projectId && (!status || t.status === status)).length;

  return (
    <main className="min-w-0 flex-1 px-5 pt-7 pb-6 lg:pt-[7.1rem] lg:pr-8 lg:pb-4 lg:pl-[1.875rem]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight lg:text-[2.125rem]">
            Selamat datang, {db.displayName}!
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[1.125rem]">
            {today}
            {db.sample && <span className="rounded-full bg-tile px-2.5 py-0.5 text-xs font-semibold text-plum">Data contoh</span>}
          </p>
        </div>
        <Notifications db={db} />
      </div>

      <Link
        href="/tugas?status=selesai"
        className={`mt-6 flex min-h-[11.125rem] items-center justify-between gap-3 rounded-[2.25rem] bg-coral px-6 py-6 text-white lg:mt-[2.1rem] lg:pr-3 lg:pl-9 ${clickable}`}
      >
        <div>
          <h2 className="text-[2rem] leading-tight font-extrabold">
            {recent ? "Kerja bagus!" : "Ayo mulai!"}
          </h2>
          <p className="mt-2 max-w-[18rem] leading-tight font-medium">
            {recent
              ? `Kamu menutup ${recent} tugas dalam 10 hari terakhir. Pertahankan!`
              : "Belum ada tugas yang selesai dalam 10 hari terakhir."}
          </p>
        </div>
        <HeroArt className="w-24 shrink-0 sm:w-[8.5rem]" />
      </Link>

      <ul className="mt-6 grid grid-cols-3 gap-3 sm:gap-[1.5625rem] lg:mt-[2.3rem]">
        {(["selesai", "dikerjakan", "direview"] as const).map((status) => (
          <li key={status}>
            <Link
              href={`/tugas?status=${status}`}
              className={`flex h-[8.625rem] flex-col items-center justify-center rounded-[1.875rem] border-2 border-line ${clickable}`}
            >
              <span className="text-[1.625rem] font-extrabold">
                {db.tasks.filter((t) => t.status === status).length}
              </span>
              <span className="text-[0.8125rem] font-medium">{STATUS_LABEL[status]}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-[1.625rem] font-extrabold lg:mt-[2.2rem]">Proyek terakhir</h2>
      <div className="mt-4 grid gap-[1.625rem] sm:grid-cols-[16.25rem_1fr] lg:mt-[0.9rem]">
        <Link
          href={featured ? `/tugas?proyek=${featured.id}` : "/proyek"}
          className={`relative block h-[13.8125rem] overflow-hidden rounded-[1.75rem] ${clickable}`}
        >
          <ProjectArt className="absolute inset-0 size-full" />
          <div className="absolute bottom-4 left-5">
            <h3 className="font-bold">{featured?.name ?? "Belum ada proyek"}</h3>
            <p className="text-[0.9375rem]">
              {featured ? `${count(featured.id, "selesai")} tugas selesai` : "Tambah proyek"}
            </p>
          </div>
        </Link>
        <div className="flex flex-col gap-[1.625rem]">
          <div className="grid grid-cols-2 gap-3">
            {tools.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-label={label}
                title={label}
                className={`grid h-[6.9375rem] place-items-center rounded-3xl bg-tile ${clickable}`}
              >
                <span className="grid size-[3.625rem] place-items-center rounded-full bg-plum text-white">
                  <Icon aria-hidden className="size-6" />
                </span>
              </Link>
            ))}
          </div>
          <Link
            href={other ? `/tugas?proyek=${other.id}` : "/proyek"}
            className={`flex h-[5.25rem] flex-col justify-center rounded-[1.625rem] bg-dress px-5 text-white ${clickable}`}
          >
            <h3 className="text-[1.125rem] font-bold">{other?.name ?? "Proyek baru"}</h3>
            <p className="mt-1 flex justify-between text-sm font-medium">
              <span>{other ? `${count(other.id)} tugas` : "Tambah proyek"}</span>
              {other && <span>{count(other.id, "selesai")} selesai</span>}
            </p>
          </Link>
        </div>
      </div>
    </main>
  );
}

function Notifications({ db }: { db: Db }) {
  const items = [
    { href: "/tugas?status=tertunda", count: db.tasks.filter(isOverdue).length, text: "tugas lewat tenggat" },
    { href: "/tugas?status=direview", count: db.tasks.filter((t) => t.status === "direview").length, text: "tugas menunggu review" },
  ].filter((item) => item.count > 0);

  return (
    <>
      <button
        type="button"
        popoverTarget="notifikasi"
        aria-label={`Notifikasi (${items.length})`}
        className="relative mt-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-tile"
      >
        <Bell aria-hidden className="size-6" />
        {items.length > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-coral" />}
      </button>
      <div
        id="notifikasi"
        popover="auto"
        className="inset-auto m-0 mt-2 w-72 rounded-2xl border-2 border-line bg-white p-2 text-ink shadow-xl [position-area:bottom_span-left]"
      >
        {items.length === 0 && <p className="p-3 text-sm">Tidak ada yang perlu dicek.</p>}
        {items.map((item) => (
          <Link key={item.href} href={item.href} className="block rounded-xl p-3 text-sm font-semibold hover:bg-tile">
            {item.count} {item.text}
          </Link>
        ))}
      </div>
    </>
  );
}
