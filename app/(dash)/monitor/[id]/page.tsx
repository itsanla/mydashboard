import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  collabToken,
  completedArchive,
  completedBy,
  currentMonth,
  inMonth,
  isLate,
  isSoon,
  memberOpen,
  SOON_DAYS,
  storedArchive,
  type Archive,
} from "@/lib/collab";
import { loadDb } from "@/lib/db";
import { Pager, Tabs } from "../../../_dashboard/tabs";
import { MemberProgress, TaskTable, TeamStats } from "../../../_dashboard/team";
import { Empty, Page } from "../../../_dashboard/ui";

export const metadata: Metadata = { title: "Task anggota" };

const PER_PAGE = 10;

export default async function MemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ bulan?: string; tab?: string; halaman?: string }>;
}) {
  const db = await loadDb();
  const { id } = await params;
  const { bulan: month = currentMonth(), tab, halaman } = await searchParams;
  const connection = await collabToken();
  if (!connection) redirect("/monitor");

  const person = db.team.find((m) => m.id === Number(id));
  if (!person) notFound();

  const work = await memberOpen(connection.token, person.id);
  const open = work.open.filter(inMonth(month));
  const doneIn = (archive: Archive) => completedBy(person.id, archive, work.open).filter(inMonth(month));
  // saat dibuka cukup menghitung dari arsip tersimpan; ActiveCollab baru ditanya untuk tab Selesai
  const stored = storedArchive();
  let done = doneIn(stored.tasks.length ? stored : await completedArchive(connection.token));

  const groups = [
    { key: "lewat", title: "Lewat tenggat", tasks: open.filter(isLate) },
    { key: "segera", title: `Jatuh tempo ${SOON_DAYS} hari ke depan`, tasks: open.filter(isSoon) },
    { key: "berikutnya", title: "Berikutnya", tasks: open.filter((t) => !isLate(t) && !isSoon(t)) },
    { key: "selesai", title: "Selesai", tasks: done },
    ...(work.subtasks.length ? [{ key: "subtask", title: "Subtask", tasks: work.subtasks }] : []),
  ];
  const active = groups.find((g) => g.key === tab) ?? groups.find((g) => g.tasks.length) ?? groups[0];
  // nama project hanya ada di arsip yang baru diambil
  if (active.key === "selesai") active.tasks = done = doneIn(await completedArchive(connection.token));

  const total = active.tasks.length;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(1, Math.trunc(Number(halaman)) || 1), pages);
  const start = (page - 1) * PER_PAGE;
  const rows = active.tasks.slice(start, start + PER_PAGE);
  const href = (key: string, to = 1) =>
    `/monitor/${person.id}?${new URLSearchParams({ bulan: month, tab: key, halaman: String(to) })}`;
  const member = { ...person, open, done, subtasks: work.subtasks };

  return (
    <Page title={member.name}>
      <Link href={`/monitor?bulan=${month}`} className="mt-2 inline-block font-semibold text-plum underline">
        Kembali ke semua anggota
      </Link>
      <TeamStats members={[member]} />
      <div className="mt-4">
        <MemberProgress member={member} />
      </div>

      <Tabs
        tabs={groups.map((g) => ({
          label: `${g.title} (${g.tasks.length})`,
          href: href(g.key),
          current: g === active,
        }))}
      />
      <TaskTable tasks={rows} />
      {total === 0 && (
        <div className="mt-3">
          <Empty>Tidak ada task di {active.title.toLowerCase()}.</Empty>
        </div>
      )}
      {total > PER_PAGE && (
        <Pager
          range={`${start + 1}-${start + rows.length} dari ${total}`}
          previous={page > 1 ? href(active.key, page - 1) : null}
          next={page < pages ? href(active.key, page + 1) : null}
        />
      )}
    </Page>
  );
}
