import Link from "next/link";
import { ClipboardList, TrendingDown, TrendingUp } from "lucide-react";
import { isOverdue, type Db } from "@/lib/types";
import { clickable } from "./ui";

export function Performance({ db }: { db: Db }) {
  const total = db.tasks.length;
  const done = db.tasks.filter((t) => t.status === "selesai").length;
  const open = total - done;
  const review = db.tasks.filter((t) => t.status === "direview").length;
  const overdue = db.tasks.filter(isOverdue).length;
  const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

  const progress = [
    { title: "Tugas selesai", value: `${done}/${total}`, percent: percent(done, total), tasks: total, good: true, href: "/tugas?status=selesai" },
    { title: "Tertunda", value: `${overdue}`, percent: percent(overdue, open), tasks: open, good: false, href: "/tugas?status=tertunda" },
    { title: "Sedang direview", value: `${review}/${open}`, percent: percent(review, open), tasks: open, good: true, href: "/tugas?status=direview" },
  ];

  return (
    <aside className="m-3 rounded-[2rem] bg-sun px-5 py-7 lg:my-4 lg:mr-4 lg:ml-0 lg:w-[27.5625rem] lg:shrink-0 lg:rounded-[3rem] lg:px-[1.875rem] lg:pt-[3.25rem] lg:pb-2">
      <h2 className="text-[1.75rem] font-extrabold">Performa</h2>

      <div className="mt-8 flex items-baseline justify-between lg:mt-[2.6rem]">
        <h3 className="text-[1.125rem] font-bold">Rekan kerja ({db.colleagues.length})</h3>
        <Link href="/rekan" className="font-semibold hover:underline">
          lihat semua
        </Link>
      </div>
      <ul className="mt-4 flex justify-between gap-2 lg:mt-[1.55rem]">
        {db.colleagues.slice(0, 4).map((colleague) => (
          <li key={colleague.id} className="min-w-0">
            <Link href="/rekan" className={`flex flex-col items-center gap-2 rounded-2xl text-center ${clickable} hover:shadow-none`}>
              <span
                aria-hidden
                className="grid size-[3.625rem] place-items-center rounded-full text-xl font-bold text-white ring-4 ring-white/50"
                style={{ backgroundColor: colleague.color }}
              >
                {colleague.name.split(" ").at(-1)?.[0]?.toUpperCase()}
              </span>
              <span className="max-w-20 truncate text-sm font-medium">{colleague.name}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h3 className="mt-9 text-[1.125rem] font-bold lg:mt-[2.7rem]">Progresmu</h3>
      <ul className="mt-4 flex flex-col gap-8 lg:mt-[1.4rem]">
        {progress.map((item) => {
          const Trend = item.good ? TrendingUp : TrendingDown;
          return (
            <li key={item.title}>
              <Link href={item.href} className={`block h-[8.5625rem] rounded-[1.875rem] bg-white px-[1.875rem] pt-6 ${clickable}`}>
                <p className="flex justify-between font-bold">
                  <span>{item.title}</span>
                  <span>{item.value}</span>
                </p>
                <div
                  role="progressbar"
                  aria-label={item.title}
                  aria-valuenow={item.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-[1.1rem] h-[0.4375rem] overflow-hidden rounded-full bg-track"
                >
                  <div className="h-full rounded-full bg-bar" style={{ width: `${item.percent}%` }} />
                </div>
                <div className="mt-[0.9rem] flex items-center justify-between text-[0.8125rem] font-semibold">
                  <span className="flex items-center gap-2">
                    <ClipboardList aria-hidden className="size-4" />
                    {item.tasks} tugas
                  </span>
                  <span
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 ${item.good ? "bg-mint text-mint-ink" : "bg-blush text-blush-ink"}`}
                  >
                    <Trend aria-hidden className="size-4" />
                    {item.percent} %
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
