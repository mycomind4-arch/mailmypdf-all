import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { RefreshCw, Star } from "lucide-react";
import {
  getWorkflowPerformance,
  reviewTestimonial,
  type WorkflowPerformance,
  type WorkflowPerformanceReport,
} from "@/lib/workflow-performance.functions";

function dollars(cents: number): string {
  return (cents / 100).toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: cents >= 100_000 ? 0 : 2 });
}

function percent(value: number | null): string {
  return value === null ? "–" : `${Math.round(value * 1000) / 10}%`;
}

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div className="rounded-xl border border-rule bg-card p-4">
    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
    <div className="mt-1 font-serif text-3xl">{value}</div>
    {detail && <div className="mt-0.5 text-xs text-muted-foreground">{detail}</div>}
  </div>;
}

function Funnel({ row }: { row: WorkflowPerformance }) {
  const stages: [string, number][] = [["Started", row.started], ["Drafted", row.drafted], ["Approved", row.approved], ["Paid", row.paid]];
  const max = Math.max(1, row.started);
  return <div className="space-y-1" aria-label={`Funnel for ${row.label}`}>
    {stages.map(([label, value]) => <div key={label} className="flex items-center gap-2 text-[11px]">
      <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
      <span className="h-2 rounded-full bg-cobalt/70" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
      <span className="tabular-nums">{value}</span>
    </div>)}
  </div>;
}

function PerformancePage() {
  const [days, setDays] = useState(90);
  const load = useServerFn(getWorkflowPerformance);
  const review = useServerFn(reviewTestimonial);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = useQuery<WorkflowPerformanceReport>({
    queryKey: ["workflow-performance", days],
    queryFn: () => load({ data: { days } }),
    retry: false,
  });

  async function decide(ratingId: string, status: "approved" | "rejected") {
    setBusy(ratingId); setActionError(null);
    try { await review({ data: { ratingId, status } }); await query.refetch(); }
    catch (cause) { setActionError(cause instanceof Error ? cause.message : "Could not update the comment."); }
    finally { setBusy(null); }
  }

  const data = query.data;
  return <main className="mx-auto max-w-[1300px] px-4 py-8 sm:px-8">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="postmark w-fit">Studio / Performance</div>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">What each workflow earns</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          Real results from cases, paid orders and customer ratings, with an estimated profit after Stripe fees, postage and AI cost. The optimizer uses these numbers to re-rank the factory queue and to decide what to fix; none of them are written to the public repository.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="performance-days" className="text-xs font-semibold">Period</label>
        <select id="performance-days" value={days} onChange={(event) => setDays(Number(event.target.value))} className="rounded-full border border-rule bg-card px-3 py-2 text-xs">
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 12 months</option>
        </select>
        <button type="button" onClick={() => void query.refetch()} disabled={query.isFetching} className="inline-flex items-center gap-2 rounded-full border border-rule bg-card px-4 py-2 text-xs font-semibold disabled:opacity-50"><RefreshCw className={"h-3.5 w-3.5 " + (query.isFetching ? "animate-spin" : "")} />Refresh</button>
      </div>
    </div>

    {query.isError && <div role="alert" className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">{query.error instanceof Error ? query.error.message : "Could not load performance."}</div>}
    {actionError && <div role="alert" className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">{actionError}</div>}
    {query.isPending && <p className="mt-8 text-sm text-muted-foreground">Loading performance…</p>}

    {data && <>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Revenue" value={dollars(data.totals.revenueCents)} detail={`${data.totals.paid} paid orders`} />
        <Metric label="Estimated profit" value={dollars(data.totals.estimatedMarginCents)} detail="after Stripe, postage and AI" />
        <Metric label="Start → paid" value={percent(data.totals.started ? data.totals.paid / data.totals.started : null)} detail={`${data.totals.started} cases started`} />
        <Metric label="Rating" value={data.totals.ratingAverage === null ? "–" : `${data.totals.ratingAverage} / 5`} detail={`${data.totals.ratings} ratings`} />
      </div>

      <section className="mt-6">
        <h2 className="font-serif text-2xl">By workflow</h2>
        {data.workflows.length === 0
          ? <p className="mt-3 rounded-xl border border-rule bg-card p-6 text-sm text-muted-foreground">No workflow activity in this period yet.</p>
          : <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {data.workflows.map((row) => <article key={row.id} className="rounded-xl border border-rule bg-card p-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{row.id.split("/")[0]}{row.canonical ? "" : " · not in registry"}</div>
                <h3 className="mt-1 font-medium leading-6">{row.label}</h3>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div><div className="text-muted-foreground">Profit</div><div className="font-semibold">{dollars(row.estimatedMarginCents)}</div></div>
                  <div><div className="text-muted-foreground">Revenue</div><div className="font-semibold">{dollars(row.revenueCents)}</div></div>
                  <div><div className="text-muted-foreground">Avg order</div><div className="font-semibold">{row.averageOrderCents === null ? "–" : dollars(row.averageOrderCents)}</div></div>
                  <div><div className="text-muted-foreground">Start → paid</div><div className="font-semibold">{percent(row.startToPaid)}</div></div>
                  <div><div className="text-muted-foreground">Visitor → start</div><div className="font-semibold">{percent(row.visitorToStart)}</div></div>
                  <div><div className="text-muted-foreground">Rating</div><div className="font-semibold">{row.ratingAverage === null ? "–" : `${row.ratingAverage} (${row.ratings})`}</div></div>
                </div>
                <div className="mt-3"><Funnel row={row} /></div>
                {row.biggestDropOff && row.biggestDropOff.lostShare >= 0.3 && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {percent(row.biggestDropOff.lostShare)} of customers stop between {row.biggestDropOff.from} and {row.biggestDropOff.to}.
                </p>}
                {(row.solvedYes + row.solvedNo) > 0 && <p className="mt-2 text-xs text-muted-foreground">Solved: {row.solvedYes} yes · {row.solvedNo} no{row.failed ? ` · ${row.failed} mailing failures` : ""}</p>}
              </article>)}
            </div>}
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-2xl">Recent feedback</h2>
        <p className="mt-1 text-xs text-muted-foreground">Comments are private. Only comments whose author ticked the quote box can be approved for the website, and they are shown without a name.</p>
        {data.feedback.length === 0
          ? <p className="mt-3 rounded-xl border border-rule bg-card p-6 text-sm text-muted-foreground">No ratings in this period yet.</p>
          : <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {data.feedback.map((entry) => <li key={entry.id} className="rounded-xl border border-rule bg-card p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-0.5" aria-label={`${entry.rating} out of 5`}>{[1, 2, 3, 4, 5].map((value) => <Star key={value} className={"h-4 w-4 " + (value <= entry.rating ? "fill-amber-400 text-amber-500" : "text-muted-foreground")} aria-hidden />)}</span>
                  <span className="text-xs text-muted-foreground">{entry.verticalId && entry.workflowId ? `${entry.verticalId}/${entry.workflowId}` : "plain mailing"} · {new Date(entry.createdAt).toLocaleDateString()}</span>
                </div>
                {entry.solved && <div className="mt-1 text-xs text-muted-foreground">Solved: {entry.solved.replace("_", " ")}</div>}
                {entry.comment && <p className="mt-2 whitespace-pre-wrap leading-6">{entry.comment}</p>}
                {entry.testimonialConsent && entry.comment && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-paper-deep px-2 py-1">Testimonial: {entry.testimonialStatus}</span>
                  {entry.testimonialStatus !== "approved" && <button type="button" disabled={busy === entry.id} onClick={() => void decide(entry.id, "approved")} className="rounded-full border border-rule px-3 py-1 font-semibold hover:bg-paper-deep disabled:opacity-50">Approve quote</button>}
                  {entry.testimonialStatus !== "rejected" && <button type="button" disabled={busy === entry.id} onClick={() => void decide(entry.id, "rejected")} className="rounded-full border border-rule px-3 py-1 text-muted-foreground hover:bg-paper-deep disabled:opacity-50">Keep private</button>}
                </div>}
              </li>)}
            </ul>}
      </section>

      <section className="mt-8 rounded-xl border border-rule bg-paper-deep p-5 text-xs leading-5 text-muted-foreground">
        <h2 className="text-sm font-semibold text-foreground">How these numbers are made</h2>
        <ul className="mt-2 list-disc space-y-1 pl-4">{data.limitations.map((line) => <li key={line}>{line}</li>)}</ul>
        <p className="mt-2"><Link to="/studio/build-queue" className="font-semibold text-cobalt">Open the factory queue</Link> · <Link to="/studio" className="font-semibold text-cobalt">Command Center</Link></p>
      </section>
    </>}
  </main>;
}

export const Route = createFileRoute("/_authenticated/studio/performance")({
  head: () => ({ meta: [{ title: "Performance — MailMyPDF Studio" }, { name: "robots", content: "noindex" }] }),
  component: PerformancePage,
});
