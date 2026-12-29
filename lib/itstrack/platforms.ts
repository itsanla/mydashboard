// Hanya membaca. Tanpa impor, supaya bisa diuji langsung dengan node.
export type Config = { url: string; org: string; token: string };

export const PLATFORMS = {
  lotus: {
    label: "Lotus",
    url: "https://lotus.javan.id",
    org: "",
    hint: "Personal access token dari Settings, Tokens.",
  },
  sonar: {
    label: "SonarQube",
    url: "https://sonar.javan.co.id",
    org: "",
    hint: "User Token (awalan squ_) dari My Account, Security.",
  },
  sentry: {
    label: "Sentry",
    url: "https://sentry.cloud.javan.co.id",
    org: "javan",
    hint: "Personal Token (awalan sntryu_) dengan scope org:read, project:read, event:read.",
  },
};

export type PlatformId = keyof typeof PLATFORMS;

export const isPlatform = (value: string): value is PlatformId => Object.hasOwn(PLATFORMS, value);

type Kind = { label: string; score: number | null; count_value?: number; count_label?: string };
type LotusProject = { slug: string; score: number | null; verdict: string; kinds: Kind[]; components?: LotusComponent[] };
type LotusComponent = { name: string; score: number | null; kinds: Kind[] };
type SonarGate = { status: string; conditions: { status: string; metricKey: string; comparator: string; errorThreshold: string; actualValue: string }[] };
type SonarIssues = { total: number; issues: { severity: string; type: string; component: string; line?: number; rule: string; message: string }[] };
type SentryIssue = { shortId: string; level: string; count: string; title: string; culprit: string };

export async function get<T>(config: Config, path: string, authorization = `Bearer ${config.token}`): Promise<T> {
  const response = await fetch(config.url + path, {
    headers: {
      authorization,
      "user-agent": "itstrack",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    const sebab = response.status === 401 || response.status === 403 ? " Token ditolak atau scope kurang." : "";
    throw new Error(`HTTP ${response.status} dari ${new URL(config.url).host}.${sebab}`);
  }
  return response.json();
}

// SonarQube memakai token sebagai username Basic auth
const sonarGet = <T>(config: Config, path: string) =>
  get<T>(config, path, `Basic ${Buffer.from(`${config.token}:`).toString("base64")}`);

const nilai = (score: number | null) => String(score ?? "-").padStart(3);

/** Dipakai sebelum menyimpan, supaya token yang salah langsung ketahuan. */
export async function check(platform: PlatformId, config: Config) {
  if (platform === "lotus") await get(config, "/api/v1/me");
  if (platform === "sentry") await get(config, `/api/0/organizations/${encodeURIComponent(config.org)}/projects/`);
  if (platform === "sonar") {
    const { valid } = await sonarGet<{ valid: boolean }>(config, "/api/authentication/validate");
    if (!valid) throw new Error("Token ditolak SonarQube.");
  }
}

async function lotus(config: Config, slug: string | undefined) {
  if (!slug) {
    const { projects } = await get<{ projects: LotusProject[] }>(config, "/api/v1/projects");
    return projects.map((p) => `${nilai(p.score)}  ${p.slug}`);
  }
  const p = await get<LotusProject>(config, `/api/v1/projects/${encodeURIComponent(slug)}`);
  const rincian = (k: Kind) => `  ${nilai(k.score)}  ${k.label}${k.count_label ? `: ${k.count_value} ${k.count_label}` : ""}`;
  return [
    `${p.slug}: ${p.score} (${p.verdict})`,
    ...p.kinds.map((k) => `  ${nilai(k.score)}  ${k.label}`),
    ...(p.components ?? []).flatMap((c) => [`${c.name}: ${c.score}`, ...c.kinds.map(rincian)]),
  ];
}

async function sonar(config: Config, key: string | undefined, all: boolean) {
  if (!key) {
    const d = await sonarGet<{ components: { key: string }[] }>(config, "/api/components/search?qualifiers=TRK&ps=500");
    return d.components.map((c) => c.key);
  }
  const k = encodeURIComponent(key);
  const { projectStatus: gate } = await sonarGet<{ projectStatus: SonarGate }>(config, `/api/qualitygates/project_status?projectKey=${k}`);
  const jenis = all ? "" : "&types=BUG,VULNERABILITY";
  const d = await sonarGet<SonarIssues>(config, `/api/issues/search?componentKeys=${k}&resolved=false&ps=100&s=SEVERITY&asc=false${jenis}`);
  return [
    `quality gate: ${gate.status}`,
    ...gate.conditions.map((c) => {
      const batas = `${c.comparator === "LT" ? "minimal" : "maksimal"} ${c.errorThreshold}`;
      return `  ${c.status === "OK" ? "ok   " : "GAGAL"} ${c.metricKey} = ${c.actualValue} (${batas})`;
    }),
    `issue: ${d.total}${d.total > 100 ? " (100 teratas)" : ""}`,
    ...d.issues.map((i) => `  ${i.severity} ${i.type} ${i.component.split(":").pop()}:${i.line ?? 0} ${i.rule} ${i.message}`),
  ];
}

async function sentry(config: Config, project: string | undefined) {
  const org = encodeURIComponent(config.org);
  if (!project) {
    const projects = await get<{ slug: string }[]>(config, `/api/0/organizations/${org}/projects/`);
    return projects.map((p) => p.slug);
  }
  const issues = await get<SentryIssue[]>(config, `/api/0/projects/${org}/${encodeURIComponent(project)}/issues/?query=is:unresolved`);
  return [
    `unresolved: ${issues.length}${issues.length === 100 ? " (100 pertama)" : ""}`,
    ...issues.map((i) => `  ${i.shortId} ${i.level} x${i.count} ${i.title} (${i.culprit})`),
  ];
}

export async function report(platform: PlatformId, config: Config, target: string | undefined, all: boolean) {
  const lines =
    platform === "lotus" ? await lotus(config, target)
    : platform === "sonar" ? await sonar(config, target, all)
    : await sentry(config, target);
  return lines.join("\n");
}
