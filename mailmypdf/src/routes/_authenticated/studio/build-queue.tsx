import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, CircleAlert, CircleHelp, ExternalLink, Pause, Play, RefreshCw, RotateCcw, SkipForward, Hammer, Microscope } from "lucide-react";
import { authenticatedHeaders } from "@/lib/authenticated-client";
import type {
  EvidenceQueueItem,
  EvidenceQueueKind,
  EvidenceQueueSnapshot,
  EvidenceQueueStatus,
} from "@/studio/evidence-queue-types";

const PAGE = 24;

const STATUS_STYLE: Record<EvidenceQueueStatus, string> = {
  queued: "bg-slate-100 text-slate-700",
  building: "bg-sky-50 text-sky-800",
  partial: "bg-amber-50 text-amber-900",
  built: "bg-emerald-50 text-emerald-800",
  failed: "bg-red-50 text-red-800",
  stale: "bg-violet-50 text-violet-800",
  skipped: "bg-slate-100 text-slate-500",
};

const KIND_LABEL: Record<EvidenceQueueKind, string> = {
  research: "Research",
  build: "Build",
  refresh: "Re-check",
  discover: "Discovery",
};

function statusLabel(item: EvidenceQueueItem, running: boolean): string {
  if (running) return item.kind === "build" ? "Building" : "Working";
  switch (item.status) {
    case "queued": return "Waiting";
    case "building": return "Working";
    case "partial": return "Partly built";
    case "built": return item.kind === "build" ? "Built" : item.kind === "research" ? "Researched" : "Done";
    case "failed": return "Needs a look";
    case "stale": return "Needs rebuild";
    case "skipped": return "Skipped";
  }
}

function stageOf(item: EvidenceQueueItem): "build" | "research" {
  return item.kind === "build" ? "build" : "research";
}

function money(value: number): string {
  return value >= 100 ? `$${Math.round(value).toLocaleString()}` : `$${value.toFixed(2)}`;
}

type Action =
  | { action: "build-next"; stage: "build" | "research" }
  | { action: "pause" | "resume" }
  | { action: "build-item"; item: string; stage: "build" | "research" }
  | { action: "retry" | "skip" | "unskip"; item: string };

function SetupRow({ label, state, detail }: { label: string; state: boolean | null; detail: ReactNode }) {
  const Icon = state === true ? CheckCircle2 : state === false ? CircleAlert : CircleHelp;
  const tone = state === true ? "text-emerald-700" : state === false ? "text-amber-800" : "text-muted-foreground";
  return <div className="flex items-start gap-3 border-b border-rule/60 py-3 last:border-0">
    <Icon className={"mt-0.5 h-4 w-4 shrink-0 " + tone} aria-hidden />
    <div className="min-w-0"><div className="text-sm font-medium">{label}</div><div className="mt-0.5 text-xs leading-5 text-muted-foreground">{detail}</div></div>
  </div>;
}

function ItemCard({ item, busy, onAction, running }: { item: EvidenceQueueItem; busy: boolean; onAction: (action: Action) => void; running: boolean }) {
  const passed = item.gateSummary?.filter((gate) => gate.ok).length ?? 0;
  const total = item.gateSummary?.length ?? 0;
  const failedGates = item.gateSummary?.filter((gate) => !gate.ok) ?? [];
  const basis = item.scoreBasis;
  const runLabel = item.kind === "build" ? "Build now" : item.kind === "research" ? "Research now" : "Run now";
  return <article className="rounded-xl border border-rule bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{KIND_LABEL[item.kind]} · {item.vertical}{item.origin === "discovered" ? " · discovered" : ""}</div>
        <h3 className="mt-1 font-medium leading-6">{item.title}</h3>
        <div className="mt-0.5 break-all font-mono text-[11px] text-muted-foreground">{item.id}</div>
      </div>
      <span className={"shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider " + (running ? STATUS_STYLE.building : STATUS_STYLE[item.status])}>{statusLabel(item, running)}</span>
    </div>
    {item.score !== null && basis && <div className="mt-3 rounded-lg bg-paper-deep px-3 py-2 text-xs">
      <span className="font-semibold">Est. {money(item.score)}/month</span>
      <span className="text-muted-foreground"> · {basis.searches.toLocaleString()} searches/mo ({basis.demandSource}) · {money(basis.unitMarginCents / 100)} profit per order{basis.priced ? "" : " (no price yet, vertical median)"}{basis.multiplier !== 1 ? ` · ×${basis.multiplier}` : ""}</span>
    </div>}
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span>Runs {item.runs}</span>
      {total > 0 && <span>Gates {passed}/{total}</span>}
      {item.review && <span>Review: {item.review.verdict}{item.review.checkedFacts?.length ? ` (${item.review.checkedFacts.length} facts checked)` : ""}</span>}
      {item.history?.research && <span>Researched {item.history.research.lastRunAt ? new Date(item.history.research.lastRunAt).toLocaleDateString() : ""}</span>}
      {item.dueOn && <span>Review was due {item.dueOn}</span>}
      {item.lastRunAt && <span>Last run {new Date(item.lastRunAt).toLocaleString()}</span>}
      {item.lastRunUrl && <a href={item.lastRunUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-cobalt">Run log <ExternalLink className="h-3 w-3" /></a>}
      {item.commitSha && <span className="font-mono">{item.commitSha.slice(0, 8)}</span>}
    </div>
    {item.reason && <p className="mt-3 text-sm text-foreground">{item.reason}</p>}
    {item.report?.summary && <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.report.summary}</p>}
    {failedGates.length > 0 && <ul className="mt-2 space-y-1 text-xs text-red-800">{failedGates.map((gate) => <li key={gate.id}><strong>{gate.id}</strong>: {gate.note}</li>)}</ul>}
    {item.review && item.review.verdict !== "accept" && item.review.problems.length > 0 && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-amber-900">{item.review.problems.slice(0, 5).map((problem) => <li key={problem}>{problem}</li>)}</ul>}
    {(item.report?.remaining?.length ?? 0) > 0 && <details className="mt-2 text-xs"><summary className="cursor-pointer font-semibold">Still to build ({item.report!.remaining!.length})</summary><ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">{item.report!.remaining!.map((entry) => <li key={entry}>{entry}</li>)}</ul></details>}
    {item.followUps.length > 0 && <details className="mt-2 text-xs"><summary className="cursor-pointer font-semibold text-amber-900">Needs a human ({item.followUps.length})</summary><ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">{item.followUps.map((entry) => <li key={entry}>{entry}</li>)}</ul></details>}
    <div className="mt-4 flex flex-wrap gap-2">
      {item.status !== "skipped" && <button type="button" disabled={busy || running} onClick={() => onAction({ action: "build-item", item: item.id, stage: stageOf(item) })} className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep disabled:opacity-50">{item.kind === "build" ? <Hammer className="h-3.5 w-3.5" /> : <Microscope className="h-3.5 w-3.5" />}{runLabel}</button>}
      {(item.status === "failed" || item.status === "built" || item.status === "partial") && <button type="button" disabled={busy} onClick={() => onAction({ action: "retry", item: item.id })} className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep disabled:opacity-50"><RotateCcw className="h-3.5 w-3.5" />Back in queue</button>}
      {item.status === "skipped"
        ? <button type="button" disabled={busy} onClick={() => onAction({ action: "unskip", item: item.id })} className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep disabled:opacity-50"><Play className="h-3.5 w-3.5" />Unskip</button>
        : <button type="button" disabled={busy} onClick={() => onAction({ action: "skip", item: item.id })} className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-paper-deep disabled:opacity-50"><SkipForward className="h-3.5 w-3.5" />Skip</button>}
    </div>
  </article>;
}

function BuildQueuePage() {
  const [data, setData] = useState<EvidenceQueueSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<"build" | "research" | "all">("build");
  const [filter, setFilter] = useState<EvidenceQueueStatus | "all">("all");
  const [shownCount, setShownCount] = useState(PAGE);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/studio/evidence-queue", { headers: await authenticatedHeaders(), cache: "no-store" });
      const body = await response.json() as EvidenceQueueSnapshot & { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not load the build queue.");
      setData(body);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load the build queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setShownCount(PAGE); }, [line, filter]);

  async function act(action: Action) {
    setBusy(true); setNotice(null); setError(null);
    try {
      const response = await fetch("/api/studio/evidence-queue", {
        method: "POST",
        headers: { ...(await authenticatedHeaders()), "content-type": "application/json" },
        body: JSON.stringify(action),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "The action failed.");
      setNotice(action.action === "build-next" || action.action === "build-item"
        ? "Cloud run started. It appears under Recent runs within a minute; research takes 20–60 minutes, a build 30–120."
        : "Queue updated.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The action failed.");
    } finally {
      setBusy(false);
    }
  }

  const items = data?.queue.items ?? [];
  const activeRuns = data?.runs.filter((run) => run.status === "in_progress" || run.status === "queued") ?? [];
  const runningIds = new Set(items.filter((item) => activeRuns.some((run) => run.title.includes(item.id))).map((item) => item.id));
  const inLine = useMemo(() => line === "all" ? items : items.filter((item) => stageOf(item) === line), [items, line]);
  const counts = useMemo(() => {
    const result: Partial<Record<EvidenceQueueStatus, number>> = {};
    for (const item of inLine) result[item.status] = (result[item.status] ?? 0) + 1;
    return result;
  }, [inLine]);
  const filtered = filter === "all" ? inLine : inLine.filter((item) => item.status === filter);
  const spend = data?.queue.spend?.month === new Date().toISOString().slice(0, 7) ? data.queue.spend.usd : 0;
  const ready = data ? data.setup.githubTokenConfigured && data.setup.workflowOnMain === true && data.setup.claudeSecretConfigured === true && data.setup.queueFileOnMain : false;
  const builds = items.filter((item) => item.kind === "build");
  const research = items.filter((item) => item.kind === "research");
  const pipelineValue = builds.filter((item) => item.status !== "skipped").reduce((sum, item) => sum + (item.score ?? 0), 0);

  return <main className="mx-auto max-w-[1300px] px-4 py-8 sm:px-8">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="postmark w-fit">Studio / Build Queue</div>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Workflow factory queue</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          Every workflow in the registry moves through two lines in GitHub Actions, your computer off. <strong>Research</strong> writes a sourced evidence file that an independent reviewer agent must accept. <strong>Build</strong> turns it into working code that lands on main only if every check passes. Both lines work the highest estimated monthly profit first. Landed work is not deployed until you deploy.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-full border border-rule bg-card px-4 py-2 text-xs font-semibold disabled:opacity-50"><RefreshCw className={"h-3.5 w-3.5 " + (loading ? "animate-spin" : "")} />Refresh</button>
        {data && (data.queue.paused
          ? <button type="button" disabled={busy} onClick={() => void act({ action: "resume" })} className="inline-flex items-center gap-2 rounded-full border border-rule bg-card px-4 py-2 text-xs font-semibold disabled:opacity-50"><Play className="h-3.5 w-3.5" />Resume schedule</button>
          : <button type="button" disabled={busy} onClick={() => void act({ action: "pause" })} className="inline-flex items-center gap-2 rounded-full border border-rule bg-card px-4 py-2 text-xs font-semibold disabled:opacity-50"><Pause className="h-3.5 w-3.5" />Pause schedule</button>)}
        <button type="button" disabled={busy || !ready} onClick={() => void act({ action: "build-next", stage: "research" })} className="inline-flex items-center gap-2 rounded-full border border-cobalt px-4 py-2 text-xs font-semibold text-cobalt disabled:opacity-50"><Microscope className="h-3.5 w-3.5" />Research next</button>
        <button type="button" disabled={busy || !ready} onClick={() => void act({ action: "build-next", stage: "build" })} className="inline-flex items-center gap-2 rounded-full bg-cobalt px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"><Hammer className="h-3.5 w-3.5" />Build next</button>
      </div>
    </div>

    {error && <div role="alert" className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
    {notice && <div role="status" className="mt-5 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</div>}

    {data && <>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-rule bg-card p-4"><div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Built</div><div className="mt-1 font-serif text-3xl">{builds.filter((item) => item.status === "built").length}<span className="text-base text-muted-foreground"> / {builds.length} evidence files</span></div></div>
        <div className="rounded-xl border border-rule bg-card p-4"><div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Waiting for research</div><div className="mt-1 font-serif text-3xl">{research.filter((item) => item.status === "queued").length}</div><div className="mt-0.5 text-xs text-muted-foreground">{research.filter((item) => item.status === "skipped").length} rejected or skipped</div></div>
        <div className="rounded-xl border border-rule bg-card p-4"><div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Build line value</div><div className="mt-1 font-serif text-3xl">{money(pipelineValue)}</div><div className="mt-0.5 text-xs text-muted-foreground">estimated profit/month, before real traffic data</div></div>
        <div className="rounded-xl border border-rule bg-card p-4"><div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Agent spend this month</div><div className="mt-1 font-serif text-3xl">${spend.toFixed(2)}</div><div className="mt-0.5 text-xs text-muted-foreground">{data.config.monthlyBudgetUsd ? `cap $${data.config.monthlyBudgetUsd}` : "no cap"} · {data.config.model ?? "model not set"}</div></div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Queue line">
            {([["build", `Build line (${builds.length})`], ["research", `Research line (${items.length - builds.length})`], ["all", `All (${items.length})`]] as const).map(([value, label]) =>
              <button key={value} type="button" role="tab" aria-selected={line === value} onClick={() => setLine(value)} className={"rounded-lg border px-3 py-1.5 text-sm font-semibold " + (line === value ? "border-foreground bg-foreground text-background" : "border-rule bg-card")}>{label}</button>)}
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
            {(["all", "queued", "partial", "stale", "failed", "built", "skipped"] as const).filter((status) => status === "all" || counts[status]).map((status) =>
              <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)} className={"rounded-full border px-3 py-1 text-xs font-semibold " + (filter === status ? "border-foreground bg-foreground text-background" : "border-rule bg-card")}>
                {status === "all" ? `All (${inLine.length})` : `${status} (${counts[status] ?? 0})`}
              </button>)}
          </div>
          {data.queue.paused && <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">The schedule is paused. "Run now" on an item still runs it.</div>}
          <div className="grid gap-3 md:grid-cols-2">
            {filtered.slice(0, shownCount).map((item) => <ItemCard key={item.id} item={item} busy={busy || !ready} running={runningIds.has(item.id)} onAction={(action) => void act(action)} />)}
          </div>
          {filtered.length > shownCount && <button type="button" onClick={() => setShownCount((count) => count + PAGE)} className="mt-4 w-full rounded-lg border border-rule bg-card px-4 py-2 text-sm font-semibold hover:bg-paper-deep">Show more ({filtered.length - shownCount} left)</button>}
          {filtered.length === 0 && <p className="rounded-xl border border-rule bg-card p-6 text-sm text-muted-foreground">{items.length ? "No items here." : "The queue is empty. Run node scripts/evidence-build.mjs import."}</p>}
        </section>

        <aside className="space-y-6">
          <section className="rounded-xl border border-rule bg-card p-5">
            <h2 className="font-serif text-2xl">Setup</h2>
            <div className="mt-2">
              <SetupRow label="Studio can reach GitHub" state={data.setup.githubTokenConfigured} detail={data.setup.githubTokenConfigured ? `Using ${data.setup.repository}.` : "Set GITHUB_ACCESS_TOKEN on the server (repo contents + actions access)."} />
              <SetupRow label="Factory workflow is on main" state={data.setup.workflowOnMain} detail={data.setup.workflowOnMain === false ? "Push main so GitHub sees .github/workflows/evidence-build.yml." : data.setup.workflowOnMain ? "evidence-build.yml found." : "Unknown until Studio can reach GitHub."} />
              <SetupRow label="Queue file is on main" state={data.setup.queueFileOnMain} detail={data.source === "local" ? "Showing the local file (development fallback)." : data.setup.queueFileOnMain ? "build-queue.json found." : "Push main to publish the queue."} />
              <SetupRow label="Claude key added to GitHub" state={data.setup.claudeSecretConfigured} detail={<>
                {data.setup.claudeSecretConfigured === true ? "ANTHROPIC_API_KEY or CLAUDE_CODE_OAUTH_TOKEN is set." : "Add ANTHROPIC_API_KEY (or CLAUDE_CODE_OAUTH_TOKEN from `claude setup-token`) as a repository secret. Only you should handle the key."}
                {" "}<a href={data.setup.secretsUrl} target="_blank" rel="noreferrer" className="font-semibold text-cobalt">Open GitHub secrets →</a>
                {data.setup.claudeSecretConfigured === null && " (Studio's token cannot list secrets, so this is unknown.)"}
              </>} />
              <SetupRow label="Keyword demand (optional)" state={null} detail="Add DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD secrets to rank research by real search volume (about $0.15 a month). Without them, research is ranked by margin and readiness only." />
            </div>
          </section>

          <section className="rounded-xl border border-rule bg-card p-5">
            <h2 className="font-serif text-2xl">Recent runs</h2>
            {data.runs.length === 0
              ? <p className="mt-3 text-sm text-muted-foreground">{data.source === "local" ? "Run history needs GITHUB_ACCESS_TOKEN." : "No runs yet."}</p>
              : <ul className="mt-3 space-y-3">{data.runs.map((run) => <li key={run.id} className="text-sm">
                  <a href={run.url} target="_blank" rel="noreferrer" className="font-medium hover:text-cobalt">{run.title}</a>
                  <div className="mt-0.5 text-xs text-muted-foreground">{run.status === "completed" ? run.conclusion : run.status.replace("_", " ")} · {run.event.replace("_", " ")} · {new Date(run.createdAt).toLocaleString()}</div>
                </li>)}</ul>}
          </section>

          <section className="rounded-xl border border-rule bg-paper-deep p-5 text-xs leading-5 text-muted-foreground">
            <h2 className="text-sm font-semibold text-foreground">What the agents may not do</h2>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>Change an existing price, or make a new workflow chargeable.</li>
              <li>Touch login, approval, checkout, payment or database migrations.</li>
              <li>Edit the rules, the checks or this queue; research may only add to shared evidence.</li>
              <li>Invent demand numbers, or land research the reviewer did not accept.</li>
              <li>Push on their own or deploy. Landed work waits for your deploy.</li>
            </ul>
            <p className="mt-2">Estimated profit uses public inputs only (pricing catalog, sourced search volume, assumed capture and conversion rates). Real results adjust it later without being written to the public repository. <Link to="/studio" className="font-semibold text-cobalt">Back to Command Center</Link></p>
          </section>
        </aside>
      </div>
    </>}
    {!data && !error && <p className="mt-8 text-sm text-muted-foreground">Loading the build queue…</p>}
  </main>;
}

export const Route = createFileRoute("/_authenticated/studio/build-queue")({
  head: () => ({ meta: [{ title: "Build Queue — MailMyPDF Studio" }, { name: "robots", content: "noindex" }] }),
  component: BuildQueuePage,
});
