// Baca lewat API v1, tulis lewat alat MCP Lotus (parameternya bisa dicek dengan tools/list).
// API-nya tidak punya hapus: apa pun yang sudah ada dipakai ulang, tidak dibuat dobel.
import { type Config, get } from "./platforms";

export type LotusProject = {
  id: string;
  slug: string;
  name: string;
  archived: boolean;
  score: number | null;
  verdict: string;
  kinds: { kind: string; score: number | null; verdict: string }[];
};
type Component = { id: string; name: string };
type Binding = { kind: string; target: string };
type Match = { project: LotusProject; component: Component; bindings: Binding[] };

export type LotusAction = {
  action: "init" | "add" | "link";
  repo: string;
  project?: string;
  kind?: string;
  integration?: "sonar" | "sentry";
  resource?: string;
  environment?: string;
  dryRun?: boolean;
};

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const named = (p: LotusProject, ref: string) => [p.id, p.slug, p.name].some((value) => same(value, ref));
const fromRepo = (bindings: Binding[]) => bindings.some((b) => b.kind === "gitlab" || b.kind === "trivy");

export async function lotusProjects(config: Config) {
  const { projects } = await get<{ projects: LotusProject[] }>(config, "/api/v1/projects");
  return projects.filter((p) => !p.archived);
}

const components = async (config: Config, project: LotusProject) =>
  (await get<{ components: Component[] }>(config, `/api/v1/projects/${project.id}`)).components;

const bindingsOf = async (config: Config, project: LotusProject, component: Component) =>
  (await get<{ bindings: Binding[] }>(config, `/api/v1/projects/${project.id}/components/${component.id}`)).bindings;

// puluhan component: delapan sekaligus, supaya Lotus tidak dibanjiri
async function inBatches<T, R>(items: T[], run: (item: T) => Promise<R>) {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += 8) results.push(...(await Promise.all(items.slice(i, i + 8).map(run))));
  return results;
}

/** Component yang GitLab atau Trivy-nya menunjuk repo ini. */
async function findByRepo(config: Config, projects: LotusProject[], repo: string): Promise<Match[]> {
  const pairs = await inBatches(projects, async (project) =>
    (await components(config, project)).map((component) => ({ project, component })),
  );
  const all = await inBatches(pairs.flat(), async (pair) => ({
    ...pair,
    bindings: await bindingsOf(config, pair.project, pair.component),
  }));
  return all.filter(({ bindings }) => fromRepo(bindings.filter((b) => same(b.target, repo))));
}

async function tool<T>(config: Config, name: string, args: object): Promise<T> {
  const response = await fetch(`${config.url}/mcp`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "user-agent": "itstrack",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} dari Lotus.`);
  let body = await response.text();
  if (/^(event|data):/.test(body)) body = body.split("\n").filter((line) => line.startsWith("data:")).at(-1)!.slice(5);
  const { result, error } = JSON.parse(body);
  if (error || result.isError) {
    throw new Error(error?.message ?? result.content.map((c: { text: string }) => c.text).join(" "));
  }
  return result.structuredContent;
}

/** Key repo seperti yang dikenal GitLab di Lotus; diperiksa sebelum apa pun dibuat. */
async function gitlabKey(config: Config, projects: LotusProject[], repo: string) {
  // pencarian resource wajib menyebut project; koneksinya milik organisasi, jadi project mana saja
  const found = await tool<{ results: { items: { key: string }[] }[] }>(config, "find_resources", {
    project: projects[0]?.id ?? "",
    integration: "GitLab",
    query: repo,
  });
  const key = found.results.flatMap((r) => r.items).find((item) => same(item.key, repo))?.key;
  if (!key) throw new Error(`Lotus tidak melihat repo ${repo} di GitLab-nya. Tidak ada yang dibuat.`);
  return key;
}

async function refresh(config: Config, project: LotusProject) {
  try {
    await tool(config, "refresh_project", { project: project.id });
    return `Skor menyusul setelah sync: itstrack lotus "${project.slug}"`;
  } catch (error) {
    return `Sync gagal diminta: ${(error as Error).message}`;
  }
}

async function attach(config: Config, { project, component, bindings }: Match, repo: string) {
  const lines = [`${project.slug} / ${component.name}`];
  for (const [integration, kind] of [["GitLab", "gitlab"], ["Trivy", "trivy"]]) {
    if (bindings.some((b) => b.kind === kind)) {
      lines.push(`  ${integration}: sudah terhubung`);
      continue;
    }
    try {
      await tool(config, "bind_metric", { project: project.id, component: component.id, integration, resource: repo });
      lines.push(`  ${integration}: terhubung`);
    } catch (error) {
      lines.push(`  ${integration}: gagal, ${(error as Error).message}`);
    }
  }
  return [...lines, await refresh(config, project)];
}

async function link(config: Config, request: LotusAction, matches: Match[]) {
  const [integration, kind] = request.integration === "sonar" ? ["SonarQube", "sonarqube"] : ["Error Tracking", "sentry"];
  const chosen = matches.filter((m) => !request.project || named(m.project, request.project));
  if (!chosen.length) {
    throw new Error("Repo ini belum ada di Lotus. Jalankan dulu: itstrack lotus init, atau itstrack lotus add <project>");
  }
  if (chosen.length > 1) {
    throw new Error(`Repo ini ada di beberapa project: ${chosen.map((m) => m.project.slug).join(", ")}. Pilih dengan --project <slug>.`);
  }
  const [{ project, component, bindings }] = chosen;
  const where = `${project.slug} / ${component.name}`;
  const bound = bindings.find((b) => b.kind === kind);
  if (bound) return [`${integration} di ${where} sudah terhubung ke ${bound.target}. Menggantinya lewat web Lotus.`];

  const environment = request.environment ?? "production";
  const detail = request.integration === "sentry" ? `, environment ${environment}` : "";
  if (request.dryRun) return [`Akan menghubungkan ${integration} ${request.resource} ke ${where}${detail}.`];
  await tool(config, "bind_metric", {
    project: project.id,
    component: component.id,
    integration,
    resource: request.resource,
    // Error Tracking punya dua koneksi (Sentry dan Rustrak), jadi harus disebut
    ...(request.integration === "sentry" && {
      connection: "Sentry",
      config: { score_environment: environment, mode: "dedicated" },
    }),
  });
  return [`${integration} ${request.resource} terhubung ke ${where}${detail}.`, await refresh(config, project)];
}

async function addRepo(config: Config, request: LotusAction, projects: LotusProject[], matches: Match[]) {
  const name = request.repo.split("/").at(-1)!;
  const wanted = request.project ?? name;
  let project = projects.find((p) => named(p, wanted));

  if (matches.length) {
    const lines = matches.map((m) => `Repo ini sudah ada di ${m.project.slug} / ${m.component.name}.`);
    const own = request.action === "add" ? matches.find((m) => m.project.id === project?.id) : matches[0];
    if (!own) return [...lines, "Tidak ada yang diubah."];
    if (request.dryRun) return [...lines, "Yang belum terhubung di antara GitLab dan Trivy akan dicoba dihubungkan."];
    return [...lines, ...(await attach(config, own, request.repo))];
  }

  const repo = await gitlabKey(config, projects, request.repo);
  if (request.action === "init" && project) {
    throw new Error(`Project ${project.slug} sudah ada. Masukkan repo ini dengan: itstrack lotus add "${project.slug}"`);
  }
  if (request.action === "add" && !project) throw new Error(`Project "${wanted}" tidak ada di Lotus. Lihat: itstrack lotus`);
  if (request.dryRun) {
    const component = `component ${name} (${request.kind})`;
    const plan = project ? `menambah ${component} di ${project.slug}` : `membuat project ${wanted} dengan ${component}`;
    return [`Akan ${plan}, lalu menghubungkan GitLab + Trivy ke ${repo}.`];
  }

  if (!project) {
    await tool(config, "create_project", { name: wanted });
    project = (await lotusProjects(config)).find((p) => named(p, wanted));
    if (!project) throw new Error(`Project ${wanted} sudah diminta dibuat tapi tidak ditemukan. Cek di web Lotus.`);
  }
  const before = await components(config, project);
  // component bernama sama tanpa repo = sisa percobaan yang gagal, dipakai lagi
  let component = before.find((c) => same(c.name, name));
  if (component && fromRepo(await bindingsOf(config, project, component))) component = undefined;
  if (!component) {
    await tool(config, "add_component", { project: project.id, name, kind: request.kind });
    component = (await components(config, project)).find((c) => !before.some((old) => old.id === c.id));
    if (!component) throw new Error(`Component ${name} tidak ditemukan setelah dibuat. Cek di web Lotus.`);
  }
  const bindings = await bindingsOf(config, project, component);
  return attach(config, { project, component, bindings }, repo);
}

export async function lotusWrite(config: Config, request: LotusAction) {
  const projects = await lotusProjects(config);
  const matches = await findByRepo(config, projects, request.repo);
  const lines =
    request.action === "link"
      ? await link(config, request, matches)
      : await addRepo(config, request, projects, matches);
  return lines.join("\n");
}
