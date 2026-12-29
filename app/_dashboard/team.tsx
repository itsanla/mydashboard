import { ExternalLink } from "lucide-react";
import { isLate, isSoon, SOON_DAYS, timeLeft, type CollabTask, type MemberWork } from "@/lib/collab";

export const shortDate = (date: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date));

export function TeamStats({ members }: { members: MemberWork[] }) {
  const open = members.flatMap((m) => m.open);
  const stats = [
    { label: "Task terbuka", value: open.length, tone: "bg-tile" },
    { label: "Lewat tenggat", value: open.filter(isLate).length, tone: "bg-blush text-blush-ink" },
    { label: `Tenggat ${SOON_DAYS} hari`, value: open.filter(isSoon).length, tone: "bg-sun" },
    { label: "Selesai", value: members.flatMap((m) => m.done).length, tone: "bg-mint text-mint-ink" },
  ];

  return (
    <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((stat) => (
        <li key={stat.label} className={`rounded-3xl px-4 py-5 text-center ${stat.tone}`}>
          <span className="block text-[1.625rem] font-extrabold">{stat.value}</span>
          <span className="text-[0.8125rem] font-semibold">{stat.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Perbandingan yang selesai baru-baru ini terhadap yang masih terbuka. */
export function MemberProgress({ member }: { member: MemberWork }) {
  const total = member.done.length + member.open.length;
  const percent = total ? Math.round((member.done.length / total) * 100) : 0;

  return (
    <div>
      <div
        role="progressbar"
        aria-label={`Progres ${member.name}`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full bg-track"
      >
        <div className="h-full rounded-full bg-bar" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1.5 text-sm">
        {member.done.length} dari {total} task selesai ({percent} %)
      </p>
    </div>
  );
}

function TimeChip({ task }: { task: CollabTask }) {
  if (task.completedOn) {
    return <Chip tone="bg-mint text-mint-ink">Selesai {shortDate(task.completedOn)}</Chip>;
  }
  if (!task.due) return <Chip tone="bg-tile">Tanpa tenggat</Chip>;
  const tone = isLate(task) ? "bg-blush text-blush-ink" : isSoon(task) ? "bg-sun" : "bg-tile";
  return <Chip tone={tone}>{timeLeft(task.due)}</Chip>;
}

function Chip({ tone, children }: { tone: string; children: React.ReactNode }) {
  return <span className={`rounded-lg px-2.5 py-1 text-[0.8125rem] font-semibold whitespace-nowrap ${tone}`}>{children}</span>;
}

function Labels({ task }: { task: CollabTask }) {
  return (
    <>
      {task.important && <Chip tone="bg-coral text-white">Penting</Chip>}
      {task.labels.map((label) => (
        <Chip key={label} tone="bg-tile">
          {label}
        </Chip>
      ))}
    </>
  );
}

/** Tabel task: task dan project, orang (bila ada), tanggal, status, sisa waktu. Judul satu baris saja. */
export function TaskTable({ tasks }: { tasks: (CollabTask & { owner?: string })[] }) {
  return (
    <ul className="@container mt-3 flex flex-col gap-3">
      {tasks.map((task) => (
        <li
          key={task.id}
          className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-3xl border-2 border-line px-5 py-3 @[50rem]:grid ${
            task.owner
              ? "@[50rem]:grid-cols-[minmax(0,1fr)_9rem_3.75rem_9.5rem_9.5rem]"
              : "@[50rem]:grid-cols-[minmax(0,1fr)_3.75rem_9.5rem_9.5rem]"
          }`}
        >
          <div className="min-w-0 basis-full">
            <a
              href={task.url}
              target="_blank"
              rel="noopener noreferrer"
              title={task.name}
              className="flex w-fit max-w-full items-center gap-1.5 font-semibold hover:underline"
            >
              <span className="truncate">{task.name}</span>
              <ExternalLink aria-hidden className="size-3.5 shrink-0" />
            </a>
            <p title={task.project.trim()} className="truncate text-sm text-pencil">
              {task.project.trim()}
            </p>
          </div>
          {task.owner && <p className="text-sm font-semibold">{task.owner}</p>}
          <p className="text-sm">{task.due ? shortDate(task.due) : "-"}</p>
          <div className="flex flex-wrap gap-1.5">
            <Labels task={task} />
          </div>
          <div className="ml-auto @[50rem]:justify-self-end">
            <TimeChip task={task} />
          </div>
        </li>
      ))}
    </ul>
  );
}
