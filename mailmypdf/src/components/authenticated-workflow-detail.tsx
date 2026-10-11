import { Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useServerFn } from "@tanstack/react-start"
import { ArrowLeft, ExternalLink, ShieldCheck, Wrench } from "lucide-react"
import { WorkflowDetailSummary } from "../../../packages/workflow-ui/src/WorkflowDetailSummary"
import { isCurrentUserAdmin } from "@/lib/admin.functions"
import { workflowNavigationItem } from "@/lib/workflow-navigation"
import { workflowDetailGuide } from "@/lib/workflow-detail-guides"
import { workflowAuthorityForPath } from "@/lib/workflow-authority-registry"
import { workflowExecutionRecord } from "@mailmypdf/workflows"
import { workflowVisual } from "@/lib/workflow-visuals"

export function AuthenticatedWorkflowDetail({
  sectionId,
  workflowId,
}: {
  sectionId: string
  workflowId: string
}) {
  const entry = workflowNavigationItem(sectionId, workflowId)
  const checkAdmin = useServerFn(isCurrentUserAdmin)
  const { data: adminAccess } = useQuery({
    queryKey: ["workflow-detail-admin-access"],
    queryFn: () => checkAdmin(),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
  const isAdmin = adminAccess?.isAdmin === true

  if (!entry) {
    return (
      <div className="rounded-md border border-rule bg-card p-8">
        <h1 className="font-serif text-3xl">Workflow not found</h1>
        <Link to="/dashboard/workflows" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-cobalt">
          <ArrowLeft className="h-4 w-4" /> Back to workflows
        </Link>
      </div>
    )
  }

  const { section, workflow } = entry
  const authority = workflowAuthorityForPath(workflow.publicHref)
  // Execution readiness comes from the new-architecture execution registry,
  // never from SEO/authority state -- authority is display-only metadata below.
  const execution = workflowExecutionRecord(section.id, workflow.slug)
  // Authenticated Notice Respond execution stays inside the dashboard, where
  // the reviewed family renderer is checked against its canonical profile.
  const executionHref = execution?.executionStatus === "executable" && section.id === "notice-respond"
    ? `${workflow.workspaceHref}/start`
    : execution?.executionHref ?? undefined
  const guide = workflowDetailGuide(section.id, workflow.slug)

  return (
    <div className="space-y-6">
      <WorkflowDetailSummary
        title={workflow.label}
        sectionLabel={section.label}
        backHref={section.workspaceHref}
        startHref={executionHref}
        guide={guide}
        imageSrc={workflowVisual(section.id)}
        artworkSeed={`${section.id}:${workflow.slug}`}
        metrics={[
          { label: "Start page", value: executionHref ? "Connected" : "Not connected", tone: executionHref ? "success" : "neutral" },
          { label: "Workspace", value: "Available", tone: "success" },
          { label: "Account", value: "Authenticated", tone: "success" },
          { label: "Product", value: section.label },
        ]}
      />

      {executionHref && (
        <p className="rounded-md border border-rule/70 bg-card px-5 py-3 text-xs text-muted-foreground">
          The start page is connected; this does not certify chat execution, end-to-end acceptance, payment, or physical mailing.
        </p>
      )}

      {!guide && (
        <p className="rounded-md border border-rule/70 bg-card px-5 py-4 text-sm text-muted-foreground">
          A workflow-specific preparation guide is still being researched. Read the original notice and instructions before you start.
        </p>
      )}

      {isAdmin && (
        <section className="rounded-md border border-rule/70 bg-card">
          <div className="flex items-center gap-2 border-b border-rule/70 px-5 py-4">
            <Wrench className="h-4 w-4 text-cobalt" />
            <h2 className="text-sm font-semibold">Studio</h2>
          </div>
          <div className="grid gap-px bg-rule/60 sm:grid-cols-2 lg:grid-cols-3">
            <AdminMetric label="Publication" value={authority?.publicationState ?? "DRAFT"} />
            <AdminMetric label="SEO" value={authority?.indexable ? "Indexable" : "Noindex"} />
            <AdminMetric label="Authority score" value={authority?.authorityScore == null ? "Not scored" : String(authority.authorityScore)} />
            <AdminMetric label="Last reviewed" value={authority?.reviewedAt ?? "Not reviewed"} />
            <AdminMetric label="Runtime" value={executionHref ? "Connected" : "Not connected"} />
            <AdminMetric label="Workflow ID" value={workflow.slug} mono />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-rule/70 p-4">
          <a href="/studio" className="inline-flex items-center gap-2 rounded-md border border-rule bg-background px-3 py-2 text-xs font-medium hover:border-cobalt/40">
              <ShieldCheck className="h-3.5 w-3.5" /> Open Studio
            </a>
            <a href={workflow.publicHref} className="inline-flex items-center gap-2 rounded-md border border-rule bg-background px-3 py-2 text-xs font-medium hover:border-cobalt/40">
              <ExternalLink className="h-3.5 w-3.5" /> Preview public SEO page
            </a>
            {executionHref && (
              <a href={executionHref} className="inline-flex items-center gap-2 rounded-md border border-rule bg-background px-3 py-2 text-xs font-medium hover:border-cobalt/40">
                <ExternalLink className="h-3.5 w-3.5" /> Open runtime
              </a>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

function AdminMetric({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-card p-5">
      <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{label}</div>
      <div className={`mt-2 break-words text-sm font-semibold ${mono ? "font-mono text-xs" : ""}`}>{value}</div>
    </div>
  )
}
