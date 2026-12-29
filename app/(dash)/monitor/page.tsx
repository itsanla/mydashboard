import type { Metadata } from "next";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { collabToken, isLate, isSoon, monthView, teamWork } from "@/lib/collab";
import { loadDb } from "@/lib/db";
import { DeleteButton } from "../../_dashboard/controls";
import { MemberPicker } from "../../_dashboard/member-picker";
import { MonthSelect } from "../../_dashboard/month-select";
import { MemberProgress, TeamStats, UrgentList } from "../../_dashboard/team";
import { clickable, Empty, Page, primary } from "../../_dashboard/ui";
import { refreshTeam, removeMember } from "../actions";

export const metadata: Metadata = { title: "Monitor Team" };

export default async function MonitorPage({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  const db = await loadDb();
  const connection = await collabToken();

  if (!connection) {
    return (
      <Page title="Monitor Team">
        <div className="mt-6">
          <Empty>
            ActiveCollab belum terhubung.{" "}
            <Link href="/pengaturan" className="font-semibold underline">
              Isi token di Pengaturan
            </Link>
            .
          </Empty>
        </div>
      </Page>
    );
  }

  let work;
  try {
    work = await teamWork(connection.token, db.team);
  } catch (error) {
    return (
      <Page title="Monitor Team">
        <p role="alert" className="mt-6 rounded-3xl bg-blush px-5 py-4 text-blush-ink">
          Data tim tidak bisa diambil. {(error as Error).message}
        </p>
        <form action={refreshTeam} className="mt-4">
          <button type="submit" className={primary}>
            Coba lagi
          </button>
        </form>
      </Page>
    );
  }

  const { at } = work;
  const { members, month, options } = monthView(work.members, (await searchParams).bulan);
  // daftar mendesak tidak ikut saringan bulan, supaya tenggat besok di bulan depan tetap terlihat
  const urgent = work.members
    .flatMap((m) => m.open.filter((t) => t.daysLeft !== null && t.daysLeft < 2).map((t) => ({ ...t, owner: m.name })))
    .sort((a, b) => a.due!.localeCompare(b.due!));
  const time = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(at);

  return (
    <Page title="Monitor Team">
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <form action={refreshTeam} className="flex items-center gap-3 text-sm">
          <span>Diambil dari ActiveCollab pukul {time}</span>
          <button type="submit" className="flex h-11 cursor-pointer items-center gap-2 rounded-xl px-3 font-semibold whitespace-nowrap text-plum hover:bg-tile">
            <RefreshCw aria-hidden className="size-4" />
            Muat ulang
          </button>
        </form>
        <MonthSelect value={month} options={options} />
      </div>

      <TeamStats members={members} />

      <div className="mt-8 flex justify-end">
        <MemberPicker taken={db.team.map((m) => m.id)} />
      </div>

      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {members.map((member) => (
          <li key={member.id} className={`flex items-start gap-2 rounded-3xl bg-tile p-3 ${clickable}`}>
            <Link href={`/monitor/${member.id}?bulan=${month}`} className="min-w-0 flex-1 rounded-2xl p-2">
              <h2 className="text-lg font-bold break-words">{member.name}</h2>
              <p className="mb-3 text-sm">
                {member.open.length} terbuka · {member.open.filter(isLate).length} lewat · {member.open.filter(isSoon).length} segera
              </p>
              <MemberProgress member={member} />
            </Link>
            <DeleteButton
              action={removeMember.bind(null, member.id)}
              question={`Berhenti memantau ${member.name}?`}
              label={`Berhenti memantau ${member.name}`}
            />
          </li>
        ))}
      </ul>

      {members.length === 0 ? (
        <Empty>Belum ada anggota. Klik Tambah anggota.</Empty>
      ) : (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Jatuh tempo kurang dari 2 hari</h2>
          <UrgentList tasks={urgent} />
          {urgent.length === 0 && (
            <div className="mt-3">
              <Empty>Tidak ada task yang jatuh tempo kurang dari 2 hari.</Empty>
            </div>
          )}
        </section>
      )}
    </Page>
  );
}
