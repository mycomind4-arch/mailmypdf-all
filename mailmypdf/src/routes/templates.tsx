import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { letterTemplates } from "@/lib/templates";

export const Route = createFileRoute("/templates")({
  head: () => ({
    meta: [
      { title: "Letter Templates — MailMyPDF" },
      { name: "description", content: "Browse 20+ professional letter templates. Legal, personal, business, and official. Customize, print, and mail — no printer needed." },
    ],
  }),
  component: TemplatesPage,
});

const CATEGORIES = ["All", "Legal", "Personal", "Business", "Official"] as const;
type Category = typeof CATEGORIES[number];

function TemplatesPage() {
  const [filter, setFilter] = useState<Category>("All");
  const [query, setQuery] = useState("");

  const templates = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return letterTemplates.filter((template) => {
      const matchesCategory = filter === "All" || template.category === filter;
      const matchesQuery = !normalizedQuery || [template.title, template.description, template.category]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [filter, query]);

  const featured = letterTemplates.slice(0, 3);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-rule pb-8">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-cobalt">
              The letter library · {letterTemplates.length} starting points
            </div>
            <h1 className="mt-4 max-w-3xl text-balance font-serif text-4xl leading-tight md:text-6xl">
              Start with the right words.
            </h1>
            <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-ink-soft">
              Browse practical, editable letters for the moments where tone matters. Choose a
              starting point, make it yours, then review the exact PDF before anything is mailed.
            </p>
          </div>
          <div className="rounded-full border border-rule bg-card px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Editable · reviewable · mail-ready
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <label className="relative block w-full md:max-w-md">
            <span className="sr-only">Search templates</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by situation, tone, or letter type"
              className="w-full rounded-full border border-rule bg-card px-5 py-3 pr-12 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/70 focus:border-stamp focus:ring-4 focus:ring-stamp/15"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">⌕</span>
          </label>
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            {templates.length} result{templates.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Category filters */}
        <div className="mt-5 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
                className={`min-h-10 rounded-full px-4 py-2 text-sm font-medium transition-[background-color,border-color,color,transform] active:scale-[0.98] ${
                filter === cat
                  ? "bg-primary text-primary-foreground"
                  : "border border-rule text-ink-soft hover:border-ink hover:text-foreground"
              }`}
            >
              {cat}
              {cat !== "All" && (
                <span className="ml-1.5 text-xs opacity-60">
                  ({letterTemplates.filter((t) => t.category === cat).length})
                </span>
              )}
            </button>
          ))}
        </div>

        {!query && filter === "All" && (
          <section className="mt-12">
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-cobalt">Curated starting points</div>
                <h2 className="mt-2 font-serif text-3xl">Popular first drafts</h2>
              </div>
              <span className="hidden text-xs text-muted-foreground sm:block">Choose one to open the composer</span>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {featured.map((template, index) => (
                <Link
                  key={template.id}
                  to="/write"
                  search={{ template: template.id }}
                  className="group rounded-xl border border-rule bg-card p-5 transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-stamp hover:shadow-[0_12px_30px_rgba(36,31,24,0.08)]"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    <span>0{index + 1}</span>
                    <span>{template.category}</span>
                  </div>
                  <h3 className="mt-7 font-serif text-2xl leading-tight group-hover:text-cobalt">{template.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{template.description}</p>
                  <span className="mt-5 inline-flex text-xs font-medium text-cobalt">Open in composer →</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Template grid */}
        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((tmpl) => (
            <Link
              key={tmpl.id}
              to="/write"
              search={{ template: tmpl.id }}
              className="group flex min-h-[250px] flex-col rounded-xl border border-rule bg-card p-6 transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-stamp hover:shadow-[0_12px_30px_rgba(36,31,24,0.08)]"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{tmpl.category}</span>
                <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{String(letterTemplates.indexOf(tmpl) + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-7 font-serif text-2xl leading-tight transition-colors group-hover:text-cobalt">{tmpl.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{tmpl.description}</p>
              <div className="mt-5 flex items-center justify-between border-t border-rule pt-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  {tmpl.bodyText.trim().split(/\s+/).length} words · editable
                </span>
                <span className="text-xs font-medium text-cobalt transition-transform group-hover:translate-x-0.5">
                  Use →
                </span>
                <span className="sr-only">
                  {tmpl.category}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {templates.length === 0 && (
          <div className="mt-14 rounded-xl border border-dashed border-rule bg-paper-deep/40 px-6 py-14 text-center">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">No matching letters</div>
            <h2 className="mt-3 font-serif text-3xl">Start with a blank page.</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">Try a broader search or write a custom letter with the AI assistant.</p>
            <Link to="/write" search={{ template: undefined }} className="mt-6 inline-flex rounded-full bg-cobalt px-5 py-3 text-sm font-medium text-white">Write from scratch →</Link>
          </div>
        )}

        {/* Info banner */}
        <div className="mt-12 rounded-lg border border-rule/70 bg-paper-deep/50 p-6">
          <h2 className="font-serif text-2xl">Every template includes</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-2 text-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-stamp" />
              <span>Color or black-and-white printing</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-stamp" />
              <span>Standard, certified, or registered mail</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-stamp" />
              <span>Schedule delivery up to 5 years out</span>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-10 text-center">
          <p className="text-sm text-muted-foreground">Don't see what you need?</p>
          <Link
            to="/write"
            search={{ template: undefined }}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-cobalt px-6 py-3 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
          >
            Write from scratch →
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
