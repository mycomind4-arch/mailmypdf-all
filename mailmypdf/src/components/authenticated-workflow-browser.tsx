import { Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useServerFn } from "@tanstack/react-start"
import { ArrowRight, ShieldCheck } from "lucide-react"
import { WorkflowBrowser } from "../../../packages/workflow-ui/src/WorkflowBrowser"
import { isCurrentUserAdmin } from "@/lib/admin.functions"
import {
  WORKFLOW_NAV_COUNT,
  WORKFLOW_NAV_SECTIONS,
  workflowNavigationSection,
} from "@/lib/workflow-navigation"
import { workflowAuthorityForPath } from "@/lib/workflow-authority-registry"
import { workflowExecutionRecord } from "@mailmypdf/workflows"
import { workflowVisual } from "@/lib/workflow-visuals"

const FLAGSHIP_WORKFLOWS = [
  { sectionId: "private-office", workflowId: "probate-estate-administration", promise: "Build the estate record, deadlines, correspondence, and mailing proof in one controlled matter." },
  { sectionId: "private-office", workflowId: "family-trust-distribution-request", promise: "Prepare a documented request for trust distribution information with explicit review gates." },
  { sectionId: "private-office", workflowId: "trust-beneficiary-notice", promise: "Organize beneficiary questions, supporting records, and a clear notice to the trustee." },
  { sectionId: "notice-respond", workflowId: "cp14-response", promise: "Turn an official notice into a reviewed response and a retained mailing record." },
  { sectionId: "immigration-mail", workflowId: "uscis-rfe-response", promise: "Map every RFE request, organize exhibits, and review the exact response packet before submission." },
  { sectionId: "appeal-mail", workflowId: "appeal-ssdi-denial", promise: "Organize a denial notice, confirmed facts, evidence, and a reviewable appeal response." },
] as const

export function AuthenticatedWorkflowBrowser({ sectionId }: { sectionId?: string }) {
  const section = workflowNavigationSection(sectionId)
  const checkAdmin = useServerFn(isCurrentUserAdmin)
  const { data: adminAccess } = useQuery({
    queryKey: ["workflow-browser-admin-access"],
    queryFn: () => checkAdmin(),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
  const isAdmin = adminAccess?.isAdmin === true

  const sourceSections = section ? [section] : WORKFLOW_NAV_SECTIONS
  const items = sourceSections.flatMap((group) =>
    group.workflows.map((workflow) => {
      const authority = workflowAuthorityForPath(workflow.publicHref)
      // Readiness comes from the new-architecture execution registry, never
      // from SEO/authority state -- authority remains admin-only display metadata.
      const ready = workflowExecutionRecord(group.id, workflow.slug)?.executionStatus === "executable"
      const adminMeta = isAdmin
        ? [
            authority?.publicationState ?? "DRAFT",
            authority?.indexable ? "SEO indexable" : "SEO noindex",
            authority?.authorityScore == null ? null : `Authority ${authority.authorityScore}`,
          ].filter(Boolean).join(" · ")
        : undefined

      return {
        id: `${group.id}:${workflow.slug}`,
        title: workflow.label,
        sectionId: group.id,
        sectionLabel: group.label,
        href: workflow.workspaceHref,
        imageSrc: workflowVisual(group.id),
        artworkSeed: `${group.id}:${workflow.slug}`,
        ready,
        meta: adminMeta,
      }
    }),
  )
  const flagshipItems = FLAGSHIP_WORKFLOWS
    .filter((featured) => !sectionId || featured.sectionId === sectionId)
    .flatMap((featured) => {
      const item = items.find((candidate) => candidate.sectionId === featured.sectionId && candidate.id === `${featured.sectionId}:${featured.workflowId}`)
      return item ? [{ ...item, promise: featured.promise as string }] : []
    })

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link
          to="/dashboard"
          className="inline-flex h-10 items-center justify-center rounded-md border border-rule bg-card px-4 text-sm font-medium hover:border-cobalt/40"
        >
          My Cases
        </Link>
      </div>

      {!section && (
        <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label="Workflow families">
          {WORKFLOW_NAV_SECTIONS.map((group) => (
            <a
              key={group.id}
              href={group.workspaceHref}
              className="group flex items-center justify-between rounded-md border border-rule/70 bg-card px-4 py-3 transition hover:border-cobalt/40 hover:bg-paper-deep/40"
            >
              <span>
                <span className="block text-sm font-semibold">{group.label}</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">{group.workflows.length} workflows</span>
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-cobalt" />
            </a>
          ))}
        </section>
      )}

      {flagshipItems.length > 0 && (
        <section aria-labelledby="recommended-workflows" className="rounded-xl border border-cobalt/20 bg-cobalt/[.035] p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[.2em] text-cobalt">Recommended starting points</div>
              <h2 id="recommended-workflows" className="mt-2 font-serif text-2xl">Start with the workflows we know best.</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">These are the most complete guided paths for important correspondence, evidence, review, mailing, and proof.</p>
            </div>
            <ShieldCheck className="hidden h-6 w-6 text-cobalt sm:block" />
          </div>
          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            {flagshipItems.map((item) => (
              <a key={item.id} href={item.href} className="group rounded-lg border border-rule bg-card p-4 transition hover:-translate-y-0.5 hover:border-cobalt/40 hover:shadow-sm">
                <div className="flex items-start justify-between gap-3"><div className="text-sm font-semibold">{item.title}</div><ArrowRight className="h-4 w-4 shrink-0 text-cobalt transition group-hover:translate-x-0.5" /></div>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{item.promise}</p>
                <div className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">Ready to start</div>
              </a>
            ))}
          </div>
        </section>
      )}

      <WorkflowBrowser
        items={items}
        eyebrow={section ? "Workflow family" : "MailMyPDF workspace"}
        title={section ? section.label : "Workflows"}
        description={
          section
            ? `${section.workflows.length} workflows in this family`
            : `${WORKFLOW_NAV_COUNT} workflows across ${WORKFLOW_NAV_SECTIONS.length} products`
        }
        readyLabel="Ready to start"
        unavailableLabel="Runtime not connected"
      />

      {isAdmin && (
        <div className="flex items-start gap-3 rounded-md border border-rule/70 bg-paper-deep/30 p-4">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cobalt" />
          <div>
            <div className="text-sm font-semibold">Admin operational view</div>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Publication, indexing, authority, and runtime status are shown here for maintenance. Customer accounts see only workflow availability.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
