import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { mailingStatus } from "@mailmypdf/workflow-ui";
import { getUserOrders } from "@/lib/user.functions";
import { authenticatedHeaders } from "@/lib/authenticated-client";
import { ArrowRight, CheckCircle2, Clock3, FileUp, PenLine, TriangleAlert } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({
    meta: [{ title: "MailMyPDF — Your Mail Desk" }, { name: "robots", content: "noindex" }],
  }),
  component: MailDesk,
});

function MailDesk() {
  const getOrders = useServerFn(getUserOrders);
  const query = useQuery({
    queryKey: ["mail-desk-orders"],
    queryFn: async () =>
      getOrders({ data: { page: 1, limit: 50 }, headers: await authenticatedHeaders() }),
    retry: false,
  });
  const orders = query.data?.orders ?? [];
  const attention = orders.filter((order) => mailingStatus(order.status).needsAttention);
  const inTransit = orders.filter((order) => mailingStatus(order.status).inTransit);
  const confirmed = orders.filter((order) => mailingStatus(order.status).paymentConfirmed);
  return (
    <div className="space-y-8 pb-10">
      <section className="relative overflow-hidden rounded-xl border border-rule bg-card p-6 shadow-card sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-cobalt/[.06] blur-3xl" />
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[43%] lg:block">
          <img
            src="/images/workspace/mail-desk-still-life.png"
            alt=""
            className="h-full w-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-card via-card/65 to-transparent" />
        </div>
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="eyebrow">Your Mail Desk</p>
              <h1 className="mt-4 max-w-2xl font-serif text-3xl leading-tight sm:text-5xl">
                Send something with confidence.
              </h1>
              <p className="mt-4 max-w-2xl text-muted-foreground">
                Prepare a document, review every detail, and keep a clear record from draft to delivery.
              </p>
            </div>
            <Link to="/dashboard/orders" className="hidden items-center gap-2 text-sm text-cobalt underline-offset-4 hover:underline sm:inline-flex">
              View your mailings <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <Link
            to="/send"
            className="flex items-start gap-4 rounded-lg border border-cobalt bg-cobalt p-5 text-white hover:bg-cobalt/90"
          >
            <FileUp className="mt-1 h-6 w-6 shrink-0" aria-hidden="true" />
            <span>
              <span className="block font-serif text-2xl">Send a PDF</span>
              <span className="mt-1 block text-sm">
                Choose or drop your file on the next screen.
              </span>
            </span>
          </Link>
          <Link
            to="/write"
            search={{ template: undefined }}
            className="flex items-start gap-4 rounded-lg border border-rule p-5 hover:bg-paper"
          >
            <PenLine className="mt-1 h-6 w-6 shrink-0" aria-hidden="true" />
            <span>
              <span className="block font-serif text-2xl">Write a letter</span>
              <span className="mt-1 block text-sm text-muted-foreground">
                Start with your own words or a template.
              </span>
            </span>
          </Link>
          </div>
          <p className="mt-5 text-sm text-muted-foreground">
            Review → approve → pay → track. Nothing is sent without your approval.
          </p>
        </div>
      </section>
      <section aria-label="Mail desk summary" className="grid grid-cols-2 overflow-hidden rounded-xl border border-rule bg-card shadow-sm sm:grid-cols-4">
        <div className="border-b border-rule p-4 sm:border-b-0 sm:border-r">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Clock3 className="h-4 w-4 text-cobalt" /> Tracked</div>
          <div className="mt-2 font-serif text-3xl">{orders.length}</div>
          <div className="mt-1 text-[11px] text-muted-foreground">mailings in your desk</div>
        </div>
        <div className="border-b border-rule p-4 sm:border-b-0 sm:border-r">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><TriangleAlert className="h-4 w-4 text-stamp" /> Attention</div>
          <div className="mt-2 font-serif text-3xl">{attention.length}</div>
          <div className="mt-1 text-[11px] text-muted-foreground">records to review</div>
        </div>
        <div className="border-r border-rule p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-emerald-700" /> Confirmed</div>
          <div className="mt-2 font-serif text-3xl">{confirmed.length}</div>
          <div className="mt-1 text-[11px] text-muted-foreground">payment received</div>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><ArrowRight className="h-4 w-4 text-cobalt" /> In motion</div>
          <div className="mt-2 font-serif text-3xl">{inTransit.length}</div>
          <div className="mt-1 text-[11px] text-muted-foreground">reported in transit</div>
        </div>
      </section>
      <section className="envelope-card p-6 sm:p-7" aria-labelledby="mailings-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mailings-heading" className="font-serif text-2xl">
            Your mailings
          </h2>
          <Link to="/dashboard/orders" className="text-sm text-cobalt underline">
            View all orders →
          </Link>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Recent orders beyond the initial draft stage. Unsubmitted work is not saved here.
        </p>
        {query.isPending && (
          <p role="status" className="py-8 text-muted-foreground">
            Loading your mailings…
          </p>
        )}
        {query.isError && (
          <div role="alert" className="mt-5 rounded-lg border border-rule p-5">
            <p>We couldn’t load your mailings. Your documents have not been changed.</p>
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="mt-3 text-cobalt underline"
            >
              Try again
            </button>
          </div>
        )}
        {query.isSuccess && orders.length === 0 && (
          <div className="mt-6 rounded-lg border border-dashed border-rule p-6">
            <h3 className="font-serif text-xl">Your first mailing starts here.</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Choose “Send a PDF” or “Write a letter” above. You’ll review the document, addresses,
              and price before checkout.
            </p>
          </div>
        )}
        {attention.length > 0 && (
          <div className="mt-5 rounded-lg border border-rule bg-paper p-4">
            <h3 className="font-medium">Needs attention · {attention.length}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Among your latest {orders.length} orders. Open the record before retrying a payment or
              mailing.
            </p>
            <ul className="mt-3 space-y-2">
              {attention.map((order) => (
                <li key={order.id}>
                  <Link
                    to="/orders/$id"
                    params={{ id: order.id }}
                    search={{ token: order.lookup_token, paid: false }}
                    className="text-sm text-cobalt underline"
                  >
                    {order.file_name || "Letter"} · {mailingStatus(order.status).label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul className="mt-5 divide-y divide-rule">
          {orders.slice(0, 6).map((order) => (
            <li key={order.id} className="py-4">
              <Link
                to="/orders/$id"
                params={{ id: order.id }}
                search={{ token: order.lookup_token, paid: false }}
                className="flex flex-wrap items-start justify-between gap-3"
              >
                <span className="min-w-0">
                  <span className="block break-words font-medium">
                    {order.file_name || "Letter"}
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {order.recipient_name} · {order.recipient_city}, {order.recipient_state}
                  </span>
                </span>
                <span className="text-sm text-cobalt">{mailingStatus(order.status).label} →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="font-serif text-xl">Keep the mailing record</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Open an order for its recorded status, history, and available downloads. Missing
            receipts or delivery evidence are never presented as proof.
          </p>
        </div>
        <div>
          <h2 className="font-serif text-xl">Need a specialized workflow?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your existing tools are still available.
          </p>
          <Link
            to="/dashboard/workflows"
            className="mt-3 inline-block text-sm text-cobalt underline"
          >
            Explore workflows →
          </Link>
        </div>
      </section>
    </div>
  );
}
