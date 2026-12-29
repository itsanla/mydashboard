import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { readConfig } from "@/lib/itstrack/config";
import { type LotusProject, lotusProjects } from "@/lib/itstrack/lotus";
import { Empty, Page } from "../../_dashboard/ui";

export const metadata: Metadata = { title: "Lotus" };

// judul pendek dipakai di layar HP
const COLUMNS = [
  { kind: "sonarqube", label: "SonarQube", short: "Sonar" },
  { kind: "trivy", label: "Trivy", short: "Trivy" },
  { kind: "sentry", label: "Error Tracking", short: "Error" },
  { kind: "gitlab", label: "GitLab", short: "GitLab" },
];

// di HP nama project sebaris penuh, kelima skor berjajar di bawahnya
const ROW = "grid grid-cols-5 sm:table-row";

export default async function LotusPage() {
  await connection();
  const config = readConfig("lotus");
  if (!config) {
    return (
      <Page title="Lotus">
        <div className="mt-6">
          <Empty>
            Token Lotus belum diisi.{" "}
            <Link href="/pengaturan" className="font-semibold text-plum underline">
              Isi di Pengaturan
            </Link>
          </Empty>
        </div>
      </Page>
    );
  }

  let projects: LotusProject[];
  try {
    projects = await lotusProjects(config);
  } catch (error) {
    return (
      <Page title="Lotus">
        <p role="alert" className="mt-6 rounded-3xl bg-blush px-5 py-4 text-blush-ink">
          Skor tidak bisa diambil. {(error as Error).message}{" "}
          <a href="/lotus" className="font-semibold underline">
            Coba lagi
          </a>
        </p>
      </Page>
    );
  }

  return (
    <Page title="Lotus">
      {projects.length ? (
        <div className="mt-6 overflow-hidden rounded-3xl border-2 border-line">
          <table className="block w-full text-sm sm:table sm:table-fixed sm:text-base">
            <thead className="block bg-tile text-xs text-pencil sm:table-header-group sm:text-sm">
              <tr className={ROW}>
                <th scope="col" className="hidden py-3 pl-5 text-left font-semibold sm:table-cell">
                  Project
                </th>
                {[{ label: "Lotus", short: "Lotus" }, ...COLUMNS].map((column) => (
                  <th key={column.label} scope="col" className="py-3 font-semibold sm:w-24 lg:w-28">
                    <span className="sm:hidden">{column.short}</span>
                    <span className="hidden sm:inline">{column.label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="block tabular-nums sm:table-row-group">
              {projects.map((project) => (
                <tr key={project.id} className={`${ROW} border-t-2 border-line`}>
                  <th
                    scope="row"
                    title={project.name}
                    className="col-span-5 break-words px-3 pt-3 text-left font-semibold sm:truncate sm:py-3 sm:pr-0 sm:pl-5"
                  >
                    {project.name}
                  </th>
                  <Score {...project} />
                  {COLUMNS.map((column) => (
                    <Score key={column.kind} {...project.kinds.find((k) => k.kind === column.kind)} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6">
          <Empty>Belum ada project di Lotus.</Empty>
        </div>
      )}
    </Page>
  );
}

function Score({ score, verdict }: { score?: number | null; verdict?: string }) {
  const tone = score == null ? "text-pencil" : verdict === "pass" ? "text-mint-ink" : "text-blush-ink";
  return <td className={`py-2 text-center font-bold sm:py-3 ${tone}`}>{score ?? "-"}</td>;
}
