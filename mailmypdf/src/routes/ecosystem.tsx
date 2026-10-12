import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, FileText, Mail, ShieldCheck } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SECTION_REGISTRY, type SectionCategory } from "@/lib/section-registry";

export const Route = createFileRoute("/ecosystem")({
  head: () => ({
    meta: [
      { title: "MailMyPDF Workflows | Turn important documents into action" },
      { name: "description", content: "Choose the MailMyPDF product family that fits your document, notice, claim, dispute, records request, or business matter." },
      { name: "robots", content: "index,follow" },
      { property: "og:title", content: "MailMyPDF Workflows" },
      { property: "og:description", content: "Choose the right guided workspace for the document in front of you." },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "/ecosystem" }],
  }),
  component: EcosystemPage,
});

const categoryOrder: SectionCategory[] = ["government", "appeals", "disputes", "housing", "professional", "legal", "business"];
const categoryIntro: Record<SectionCategory, string> = {
  government: "Notices, agencies, permits, immigration correspondence, and records requests.",
  appeals: "Denials, claims, reconsiderations, evidence, and formal responses.",
  disputes: "Debt, credit, billing, collections, and other written disputes.",
  housing: "Tenant notices, repairs, deposits, and housing correspondence.",
  professional: "Private, high-stakes correspondence with a controlled record.",
  legal: "Evidence-first organization for defense and counsel-ready packets.",
  business: "Commercial correspondence, transactions, compliance, and proof.",
};

function EcosystemPage() {
  const sections = SECTION_REGISTRY.filter((section) => section.enabled);
  const grouped = categoryOrder.map((category) => ({ category, sections: sections.filter((section) => section.category === category) })).filter((group) => group.sections.length > 0);

  return <div className="min-h-screen bg-paper text-foreground"><SiteHeader /><main>
    <section className="relative overflow-hidden border-b border-rule/60 bg-navy text-white"><div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(70,132,190,.28),transparent_34%),linear-gradient(110deg,#081a34_0%,#102f4d_62%,#1d4962_100%)]" aria-hidden="true" /><div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_.95fr] lg:items-end lg:px-[52px]"><div><div className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-white/70">MailMyPDF product families</div><h1 className="mt-5 max-w-3xl font-serif text-5xl leading-[.98] tracking-[-.02em] sm:text-6xl lg:text-7xl">Turn the document in front of you into a next step.</h1><p className="mt-6 max-w-2xl text-lg leading-8 text-white/80">Choose a focused MailMyPDF workspace for the problem you are actually facing. Understand the source, organize the facts, prepare the response, and keep the final record together.</p><div className="mt-8 flex flex-wrap gap-3"><Link to="/mail-a-pdf" className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-brand-hover">Mail a finished PDF <ArrowRight className="h-4 w-4" /></Link><Link to="/chatgpt" className="inline-flex items-center gap-2 rounded-full border border-white/35 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-white/70 hover:bg-white/10">Use MailMyPDF in ChatGPT</Link></div></div><div className="border-l border-white/20 pl-7 lg:mb-2"><div className="font-mono text-[10px] uppercase tracking-[.2em] text-white/55">A connected process</div><div className="mt-5 space-y-4">{[[FileText, "Start with the real document", "Notice, denial, request, agreement, or correspondence."], [ShieldCheck, "Prepare with the right context", "Keep evidence, facts, deadlines, and review in one place."], [Mail, "Send only after review", "Approve the exact packet, price, and mailing details yourself."]].map(([Icon, title, text]) => { const Component = Icon as typeof FileText; return <div key={title as string} className="flex gap-3"><Component className="mt-0.5 h-5 w-5 shrink-0 text-[#c9a66b]" /><div><div className="font-semibold">{title as string}</div><p className="mt-1 text-sm leading-6 text-white/65">{text as string}</p></div></div>; })}</div></div></div></section>
    <section className="border-b border-rule/60"><div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-[52px]"><div className="max-w-2xl"><div className="eyebrow">Choose your starting point</div><h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">Product families for real document problems.</h2><p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">Each family has its own language, evidence model, and next steps. Start with the closest match; you can review the workflow before creating anything private.</p></div><div className="mt-12 space-y-14">{grouped.map(({ category, sections: familySections }) => <div key={category}><div className="flex flex-col gap-2 border-b border-rule pb-3 sm:flex-row sm:items-end sm:justify-between"><h3 className="font-serif text-3xl">{familySections[0].categoryLabel}</h3><p className="max-w-xl text-sm leading-6 text-muted-foreground">{categoryIntro[category]}</p></div><div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">{familySections.map((section) => <Link key={section.id} to={section.path} className="group flex min-h-48 flex-col rounded-2xl border border-rule bg-card p-6 transition-[border-color,transform,box-shadow] hover:-translate-y-0.5 hover:border-cobalt/45 hover:shadow-premium"><div className="flex items-start justify-between gap-4"><div className="font-mono text-[10px] uppercase tracking-[.16em] text-cobalt">{section.status === "live" ? "Available now" : section.status === "beta" ? "Beta" : "In development"}</div><ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-cobalt" /></div><h4 className="mt-5 font-serif text-2xl">{section.name}</h4><p className="mt-2 text-sm font-medium text-ink-soft">{section.tagline}</p><p className="mt-2 text-sm leading-6 text-muted-foreground">{section.description}</p></Link>)}</div></div>)}</div></div></section>
    <section className="border-b border-rule/60 bg-paper-deep/20"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:px-[52px]"><div><div className="eyebrow">What stays connected</div><h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">From source document to proof of progress.</h2></div><div className="grid gap-3 sm:grid-cols-2">{["Understand the document", "Organize facts and evidence", "Prepare and revise the response", "Review the exact mailing packet", "Approve before payment", "Keep available tracking and proof"].map((item) => <div key={item} className="flex items-start gap-3 border border-rule bg-card p-4 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-cobalt" />{item}</div>)}</div></div></section>
    <section><div className="mx-auto max-w-4xl px-5 py-16 text-center sm:px-8 sm:py-24"><div className="eyebrow">Start where you are</div><h2 className="mt-4 font-serif text-4xl leading-tight sm:text-6xl">Have the document already?</h2><p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">Mail a finished PDF directly, or choose a family above when you need help understanding, preparing, or responding to what it says.</p><div className="mt-8 flex flex-wrap justify-center gap-3"><Link to="/mail-a-pdf" className="inline-flex items-center gap-2 rounded-full bg-cobalt px-7 py-3.5 text-sm font-semibold text-white shadow-stamp hover:bg-cobalt/90">Mail a PDF <ArrowRight className="h-4 w-4" /></Link><Link to="/" className="inline-flex items-center gap-2 rounded-full border border-rule bg-card px-7 py-3.5 text-sm font-medium hover:bg-paper-deep">Back to MailMyPDF home</Link></div></div></section>
  </main><SiteFooter /></div>;
}
