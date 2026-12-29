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

function DueChip({ task }: { task: CollabTask }) {
  if (task.completedOn) {
    return <Chip tone="bg-mint text-mint-ink">Selesai {shortDate(task.completedOn)}</Chip>;
  }
  if (!task.due || task.daysLeft === null) return <Chip tone="bg-tile">Tanpa tenggat</Chip>;
  if (isLate(task)) return <Chip tone="bg-blush text-blush-ink">Lewat {-task.daysLeft} hari</Chip>;
  if (isSoon(task)) {
    return <Chip tone="bg-sun">{task.daysLeft === 0 ? "Hari ini" : `${task.daysLeft} hari lagi`}</Chip>;
  }
  return <Chip tone="bg-tile">{shortDate(task.due)}</Chip>;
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

export function TaskList({ tasks }: { tasks: CollabTask[] }) {
  return (
    <ul className="mt-3 flex flex-col gap-3">
      {tasks.map((task) => (
        <li key={task.id} className="flex flex-wrap items-center gap-3 rounded-3xl border-2 border-line px-5 py-3">
          <div className="min-w-48 flex-1">
            <a href={task.url} target="_blank" rel="noopener noreferrer" className="font-semibold break-words hover:underline">
              {task.name}
              <ExternalLink aria-hidden className="ml-1.5 inline size-3.5" />
            </a>
            <p className="text-sm text-pencil">
              {[task.project.trim(), task.list, task.subtasks.total ? `subtask ${task.subtasks.done}/${task.subtasks.total}` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <Labels task={task} />
          <DueChip task={task} />
        </li>
      ))}
    </ul>
  );
}

/** Daftar mendesak berkolom: task dan project, orang, tanggal, status, sisa waktu. Judul satu baris saja. */
export function UrgentList({ tasks }: { tasks: (CollabTask & { owner: string })[] }) {
  return (
    <ul className="@container mt-3 flex flex-col gap-3">
      {tasks.map((task) => (
        <li
          key={task.id}
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-3xl border-2 border-line px-5 py-3 @[50rem]:grid @[50rem]:grid-cols-[minmax(0,1fr)_9rem_3.75rem_9.5rem_9.5rem]"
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
            <p className="text-sm text-pencil">{task.project.trim()}</p>
          </div>
          <p className="text-sm font-semibold">{task.owner}</p>
          <p className="text-sm">{shortDate(task.due!)}</p>
          <div className="flex flex-wrap gap-1.5">
            <Labels task={task} />
          </div>
          <div className="ml-auto @[50rem]:justify-self-end">
            <Chip tone={isLate(task) ? "bg-blush text-blush-ink" : "bg-sun"}>{timeLeft(task.due!)}</Chip>
          </div>
        </li>
      ))}
    </ul>
  );
}
