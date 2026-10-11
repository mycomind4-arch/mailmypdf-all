import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, Clock3, GitCompareArrows, Mail, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState } from "react";

type GuideContext = {
  eyebrow: string;
  title: string;
  description: string;
};

function contextFor(pathname: string): GuideContext {
  if (pathname === "/write") {
    return {
      eyebrow: "Mailroom guide",
      title: "Let’s make this worth sending.",
      description: "I can help shape the draft, check the details, and get the right pages ready for review.",
    };
  }
  if (pathname.includes("orders") || pathname.includes("checkout")) {
    return {
      eyebrow: "Mailroom guide",
      title: "Your mailing has a paper trail.",
      description: "Review the approved version, provider events, and evidence kept with this mailing.",
    };
  }
  if (pathname.includes("workflow") || pathname.includes("notice") || pathname.includes("appeal")) {
    return {
      eyebrow: "Mailroom guide",
      title: "Keep the important dates in view.",
      description: "Workflows can preserve source notices, surface missing details, and keep response timing visible.",
    };
  }
  return {
    eyebrow: "Mailroom guide",
    title: "From first line to proof of delivery.",
    description: "A quiet layer of checks, approvals, deadlines, and mailing evidence follows every important letter.",
  };
}

export function MailroomGuide() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const context = contextFor(pathname);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Mailroom Guide"
        className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-full border border-[#d9c8b2] bg-[#fffaf3] px-3 py-2 text-xs font-semibold text-[#243247] shadow-[0_10px_28px_rgba(36,50,71,0.14)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(36,50,71,0.18)]"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d8654b] text-white">
          <Mail size={14} />
        </span>
        <span className="hidden sm:inline">Mailroom Guide</span>
        <Sparkles size={13} className="text-[#b47b4d]" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Mailroom Guide">
          <button
            type="button"
            aria-label="Close Mailroom Guide"
            className="absolute inset-0 cursor-default bg-[#243247]/15 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute bottom-4 right-4 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-[#d9c8b2] bg-[#fffaf3] text-[#243247] shadow-[0_24px_70px_rgba(36,50,71,0.24)] sm:bottom-6 sm:right-6">
            <div className="relative overflow-hidden bg-[#f3e8d9] px-6 pb-5 pt-5">
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="absolute right-4 top-4 rounded-full p-1.5 text-[#6d6259] transition hover:bg-white/60 hover:text-[#243247]"
              >
                <X size={17} />
              </button>
              <div className="relative z-10 max-w-[68%]">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8a5b43]">{context.eyebrow}</div>
                <h2 className="mt-2 font-serif text-2xl leading-tight">{context.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#6d6259]">{context.description}</p>
              </div>
              <img
                src="/homepage/mail-carrier.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 right-1 h-56 w-auto object-contain"
              />
            </div>

            <div className="space-y-4 px-6 py-5">
              <div className="grid gap-2 sm:grid-cols-3">
                <Capability icon={<GitCompareArrows size={15} />} label="Versioned approval" />
                <Capability icon={<ShieldCheck size={15} />} label="Evidence dossier" />
                <Capability icon={<Clock3 size={15} />} label="Deadline watch" />
              </div>

              <div className="rounded-2xl border border-[#e3d8ca] bg-white/70 p-4">
                <div className="text-sm font-semibold">What would you like to do?</div>
                <p className="mt-1 text-xs leading-relaxed text-[#6d6259]">Start with a letter, find a guided template, or inspect a mailing record.</p>
                <div className="mt-3 grid gap-2">
                  <GuideLink to="/write" onClick={() => setOpen(false)}>Write a letter</GuideLink>
                  <GuideLink to="/templates" onClick={() => setOpen(false)}>Browse templates</GuideLink>
                  <GuideLink to="/dashboard/orders" onClick={() => setOpen(false)}>Review mailings</GuideLink>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-[#8a7b6d]">
                Consequential changes stay behind review. A mailed document keeps the exact approved version and its provider evidence.
              </p>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}

function Capability({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-[#eadfd3] bg-white/60 px-2.5 py-2 text-[11px] font-medium text-[#6d6259]">
      <span className="text-[#b47b4d]">{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function GuideLink({ to, onClick, children }: { to: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="group flex items-center justify-between rounded-xl border border-[#eadfd3] bg-[#fffaf3] px-3.5 py-2.5 text-sm font-medium transition hover:border-[#d9c8b2] hover:bg-[#f3e8d9]"
    >
      {children}
      <ArrowRight size={15} className="text-[#b47b4d] transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
