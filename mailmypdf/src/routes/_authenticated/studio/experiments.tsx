import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { FlaskConical, Pause, Play, RefreshCw, Square } from "lucide-react";
import { lintVariant, type ExperimentSlot } from "@/lib/experiments/engine";
import { createExperiment, listExperiments, updateExperiment, type ExperimentView } from "@/lib/experiments-admin.functions";

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  running: "bg-emerald-50 text-emerald-800",
  paused: "bg-amber-50 text-amber-900",
  concluded: "bg-sky-50 text-sky-800",
};

function percent(value: number | null): string {
  return value === null ? "–" : `${Math.round(value * 100)}%`;
}

function ExperimentCard({ experiment, busy, onAction }: { experiment: ExperimentView; busy: boolean; onAction: (id: string, action: "start" | "pause" | "resume" | "stop") => void }) {
  return <article className="rounded-xl border border-rule bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{experiment.slot === "landing.headline" ? "Headline" : "Button text"}</div>
        <h3 className="mt-1 break-all font-mono text-sm">{experiment.workflowKey}</h3>
      </div>
      <span className={"rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider " + (STATUS_STYLE[experiment.status] ?? "")}>{experiment.status}{experiment.winner ? ` · winner ${experiment.winner}` : ""}</span>
    </div>
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-xs">
        <thead className="text-muted-foreground"><tr><th className="py-1 pr-2 font-medium">Variant</th><th className="py-1 pr-2 font-medium">Views*</th><th className="py-1 pr-2 font-medium">Starts</th><th className="py-1 pr-2 font-medium">Paid</th><th className="py-1 pr-2 font-medium">Profit / 1,000 views</th><th className="py-1 pr-2 font-medium">Traffic</th><th className="py-1 font-medium">Chance best</th></tr></thead>
        <tbody>
          {experiment.variants.map((variant) => <tr key={variant.id} className="border-t border-rule/60 align-top">
            <td className="py-2 pr-2"><div className="font-semibold">{variant.id}</div><div className="mt-0.5 max-w-[260px] text-muted-foreground">{variant.text}</div></td>
            <td className="py-2 pr-2 tabular-nums">{variant.consentedExposures} <span className="text-muted-foreground">/ {variant.exposures}</span></td>
            <td className="py-2 pr-2 tabular-nums">{variant.starts}</td>
            <td className="py-2 pr-2 tabular-nums">{variant.paid}</td>
            <td className="py-2 pr-2 tabular-nums">${(variant.profitPerThousandCents / 100).toFixed(2)}</td>
            <td className="py-2 pr-2 tabular-nums">{percent(variant.allocation || null)}</td>
            <td className="py-2 tabular-nums">{percent(variant.probabilityBest)}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
    <p className="mt-2 text-[11px] text-muted-foreground">*Views from visitors who accepted analytics / all views. Concludes at a 95% chance of being best after {experiment.minExposures} consented views.{experiment.lastOptimizedAt ? ` Last reallocated ${new Date(experiment.lastOptimizedAt).toLocaleString()}.` : ""}</p>
    <div className="mt-3 flex flex-wrap gap-2">
      {experiment.status === "draft" && <button type="button" disabled={busy} onClick={() => onAction(experiment.id, "start")} className="inline-flex items-center gap-1.5 rounded-full bg-cobalt px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"><Play className="h-3.5 w-3.5" />Start test</button>}
      {experiment.status === "running" && <button type="button" disabled={busy} onClick={() => onAction(experiment.id, "pause")} className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 text-xs font-semibold disabled:opacity-50"><Pause className="h-3.5 w-3.5" />Pause</button>}
      {experiment.status === "paused" && <button type="button" disabled={busy} onClick={() => onAction(experiment.id, "resume")} className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 text-xs font-semibold disabled:opacity-50"><Play className="h-3.5 w-3.5" />Resume</button>}
      {experiment.status !== "concluded" && <button type="button" disabled={busy} onClick={() => onAction(experiment.id, "stop")} className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 text-xs text-muted-foreground disabled:opacity-50"><Square className="h-3.5 w-3.5" />End without a winner</button>}
    </div>
  </article>;
}

function ExperimentsPage() {
  const list = useServerFn(listExperiments);
  const create = useServerFn(createExperiment);
  const update = useServerFn(updateExperiment);
  const query = useQuery({ queryKey: ["studio-experiments"], queryFn: () => list(), retry: false });
  const [workflowKey, setWorkflowKey] = useState("");
  const [slot, setSlot] = useState<ExperimentSlot>("landing.headline");
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const candidates = query.data?.candidates ?? [];
  const selected = candidates.find((candidate) => candidate.workflowKey === workflowKey);
  const shownCandidates = useMemo(() => candidates.filter((candidate) => !search || `${candidate.label} ${candidate.workflowKey}`.toLowerCase().includes(search.toLowerCase())).slice(0, 200), [candidates, search]);
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const lint = lines.map((line) => ({ line, problems: lintVariant(slot, line) }));

  async function submit() {
    if (!workflowKey || !lines.length || lint.some((entry) => entry.problems.length)) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      await create({ data: { workflowKey, slot, variants: lines } });
      setText("");
      setNotice("Test created as a draft. Start it when you are ready.");
      await query.refetch();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create the test."); }
    finally { setBusy(false); }
  }

  async function act(id: string, action: "start" | "pause" | "resume" | "stop") {
    setBusy(true); setError(null); setNotice(null);
    try { await update({ data: { id, action } }); await query.refetch(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update the test."); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto max-w-[1300px] px-4 py-8 sm:px-8">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="postmark w-fit">Studio / Experiments</div>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Landing page tests</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          Test a workflow page's headline or button text. Every visitor gets a variant at random, search engines included. The daily optimizer shifts traffic toward the variant that earns the most profit per visitor and ends the test when one is clearly best; the winner keeps being shown. Copy that promises outcomes or claims representation is rejected.
        </p>
      </div>
      <button type="button" onClick={() => void query.refetch()} disabled={query.isFetching} className="inline-flex items-center gap-2 rounded-full border border-rule bg-card px-4 py-2 text-xs font-semibold disabled:opacity-50"><RefreshCw className={"h-3.5 w-3.5 " + (query.isFetching ? "animate-spin" : "")} />Refresh</button>
    </div>

    {query.isError && <div role="alert" className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">{query.error instanceof Error ? query.error.message : "Could not load tests."}</div>}
    {error && <div role="alert" className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
    {notice && <div role="status" className="mt-5 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</div>}
    {query.data && !query.data.enabled && <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Tests are not served yet: set EXPERIMENT_SIGNING_SECRET on the server (after applying migration 20261013130000_site_experiments.sql).</div>}

    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="min-w-0">
        <h2 className="font-serif text-2xl">Tests</h2>
        {query.isPending && <p className="mt-3 text-sm text-muted-foreground">Loading…</p>}
        {query.data && query.data.experiments.length === 0 && <p className="mt-3 rounded-xl border border-rule bg-card p-6 text-sm text-muted-foreground">No tests yet. Create one on the right.</p>}
        <div className="mt-3 grid gap-3">{query.data?.experiments.map((experiment) => <ExperimentCard key={experiment.id} experiment={experiment} busy={busy} onAction={(id, action) => void act(id, action)} />)}</div>
      </section>

      <aside>
        <section className="rounded-xl border border-rule bg-card p-5">
          <h2 className="flex items-center gap-2 font-serif text-2xl"><FlaskConical className="h-5 w-5" />New test</h2>
          <label htmlFor="experiment-search" className="mt-4 block text-sm font-medium">Workflow page</label>
          <input id="experiment-search" className="input-field mt-2 w-full" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search workflows" />
          <select aria-label="Workflow" value={workflowKey} onChange={(event) => setWorkflowKey(event.target.value)} size={6} className="mt-2 w-full rounded-lg border border-rule bg-paper p-2 text-sm">
            {shownCandidates.map((candidate) => <option key={candidate.workflowKey} value={candidate.workflowKey}>{candidate.label}</option>)}
          </select>
          <fieldset className="mt-4">
            <legend className="text-sm font-medium">What to test</legend>
            <div className="mt-2 flex gap-2">
              {(["landing.headline", "landing.cta"] as const).map((value) => <button key={value} type="button" aria-pressed={slot === value} onClick={() => setSlot(value)} className={"rounded-full border px-3 py-1.5 text-xs " + (slot === value ? "border-foreground bg-foreground text-background" : "border-rule")}>{value === "landing.headline" ? "Headline" : "Button text"}</button>)}
            </div>
          </fieldset>
          {selected && <p className="mt-3 rounded-lg bg-paper-deep p-3 text-xs"><span className="font-semibold">Current (control):</span> {slot === "landing.headline" ? selected.headline : selected.cta}</p>}
          <label htmlFor="experiment-variants" className="mt-4 block text-sm font-medium">Variants, one per line (up to 5)</label>
          <textarea id="experiment-variants" rows={4} value={text} onChange={(event) => setText(event.target.value)} className="mt-2 w-full rounded-lg border border-rule bg-paper p-3 text-sm" placeholder={slot === "landing.headline" ? "Respond to your IRS CP2000 notice before the deadline" : "Start my response"} />
          {lint.filter((entry) => entry.problems.length).map((entry) => <p key={entry.line} className="mt-1 text-xs text-red-700">"{entry.line}": {entry.problems.join(" ")}</p>)}
          <button type="button" disabled={busy || !workflowKey || !lines.length || lint.some((entry) => entry.problems.length)} onClick={() => void submit()} className="mt-4 w-full rounded-full bg-cobalt px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Create draft test</button>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Only results from visitors who accepted analytics count toward conversions. <Link to="/studio/performance" className="font-semibold text-cobalt">See workflow performance</Link></p>
        </section>
      </aside>
    </div>
  </main>;
}

export const Route = createFileRoute("/_authenticated/studio/experiments")({
  head: () => ({ meta: [{ title: "Experiments — MailMyPDF Studio" }, { name: "robots", content: "noindex" }] }),
  component: ExperimentsPage,
});
