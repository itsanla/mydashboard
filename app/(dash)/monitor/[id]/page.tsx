import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { collabToken, isLate, isSoon, monthView, SOON_DAYS, teamWork } from "@/lib/collab";
import { loadDb } from "@/lib/db";
import { MemberProgress, shortDate, TaskList, TeamStats } from "../../../_dashboard/team";
import { Page } from "../../../_dashboard/ui";

export const metadata: Metadata = { title: "Task anggota" };

export default async function MemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ bulan?: string }>;
}) {
  const db = await loadDb();
  const { id } = await params;
  const connection = await collabToken();
  if (!connection) redirect("/monitor");

  const work = await teamWork(connection.token, db.team);
  const { members, month } = monthView(work.members, (await searchParams).bulan);
  const member = members.find((m) => m.id === Number(id));
  if (!member) notFound();

  const groups = [
    { title: "Lewat tenggat", tasks: member.open.filter(isLate) },
    { title: `Jatuh tempo ${SOON_DAYS} hari ke depan`, tasks: member.open.filter(isSoon) },
    { title: "Berikutnya", tasks: member.open.filter((t) => !isLate(t) && !isSoon(t)) },
    { title: "Selesai", tasks: member.done },
  ];

  return (
    <Page title={member.name}>
      <Link href={`/monitor?bulan=${month}`} className="mt-2 inline-block font-semibold text-plum underline">
        Kembali ke semua anggota
      </Link>
      <TeamStats members={[member]} />
      <div className="mt-4">
        <MemberProgress member={member} />
      </div>

      {groups.map(({ title, tasks }) => (
        <section key={title} className="mt-8">
          <h2 className="text-xl font-bold">
            {title} ({tasks.length})
          </h2>
          <TaskList tasks={tasks} />
          {tasks.length === 0 && <p className="text-pencil">Tidak ada.</p>}
        </section>
      ))}

      {member.subtasks.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Subtask ({member.subtasks.length})</h2>
          <ul className="mt-3 flex flex-col gap-3">
            {member.subtasks.map((subtask) => (
              <li key={subtask.id} className="rounded-3xl border-2 border-line px-5 py-3">
                <a href={subtask.url} target="_blank" rel="noopener noreferrer" className="font-semibold break-words hover:underline">
                  {subtask.name}
                </a>
                <p className="text-sm text-pencil">
                  {subtask.parent}
                  {subtask.due && ` · tenggat ${shortDate(subtask.due)}`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
