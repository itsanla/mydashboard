import { Suspense } from "react";
import { logout } from "@/app/actions";
import { requireUser } from "@/lib/session";

export default function DashboardPage() {
  return (
    <Suspense fallback={<div aria-busy="true" aria-label="Memuat dashboard" className="flex-1" />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const username = await requireUser();
  const today = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <>
      <header className="border-b border-rule bg-sheet">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <p className="font-display text-lg font-bold">MyDashboard</p>
          <div className="flex min-w-0 items-center gap-4">
            <span className="truncate text-sm text-pencil">{username}</span>
            <form action={logout}>
              <button
                type="submit"
                className="h-11 cursor-pointer rounded-md border border-rule px-4 text-sm font-medium hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marker"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        <div aria-hidden className="h-1.5 w-10 bg-marker" />
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl">{today}</h1>

        <div className="mt-10 grid gap-8 lg:grid-cols-[2fr_1fr]">
          <Section title="Rangkuman" empty="Belum ada rangkuman pekerjaan." />
          <Section title="Tools" empty="Belum ada tools." />
        </div>
      </main>
    </>
  );
}

function Section({ title, empty }: { title: string; empty: string }) {
  return (
    <section>
      <h2 className="border-b-2 border-ink pb-2 font-display text-xl font-bold">{title}</h2>
      <p className="mt-4 rounded-lg border border-dashed border-rule px-5 py-12 text-center text-pencil">
        {empty}
      </p>
    </section>
  );
}
