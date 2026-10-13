import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";
import { getOrderRating, submitOrderRating, type OrderRating } from "@/lib/workflow-ratings.functions";

const SOLVED: { value: NonNullable<OrderRating["solved"]>; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "partly", label: "Partly" },
  { value: "not_yet", label: "Too early to tell" },
  { value: "no", label: "No" },
];

/**
 * Asks for a rating once an order has been mailed. Authorized by the same
 * private order link as the page itself. Everyone is asked the same way,
 * whatever they rate: no review gating.
 */
export function OrderRatingCard({ id, token }: { id: string; token: string }) {
  const getRating = useServerFn(getOrderRating);
  const submitRating = useServerFn(submitOrderRating);
  const query = useQuery({
    queryKey: ["order-rating", id, token],
    queryFn: () => getRating({ data: { id, token } }),
    retry: false,
  });
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [solved, setSolved] = useState<OrderRating["solved"]>(null);
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saved = query.data?.rating ?? null;
  useEffect(() => {
    if (!saved) return;
    setRating(saved.rating);
    setSolved(saved.solved);
    setComment(saved.comment ?? "");
    setConsent(saved.testimonialConsent);
  }, [saved]);

  if (query.isPending || query.isError || !query.data?.eligible) return null;

  async function submit() {
    if (!rating || saving) return;
    setSaving(true);
    setError(null);
    try {
      await submitRating({ data: { id, token, rating, solved, comment: comment || null, testimonialConsent: consent } });
      setEditing(false);
      await query.refetch();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn't save your rating.");
    } finally {
      setSaving(false);
    }
  }

  if (saved && !editing) {
    return (
      <section aria-labelledby="order-rating-heading" className="mt-8 rounded-xl border border-rule bg-paper-deep p-5">
        <h2 id="order-rating-heading" className="font-serif text-xl">Thanks for your feedback</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          You rated this {saved.rating} out of 5. It helps us improve this workflow for the next person.
        </p>
        <button type="button" onClick={() => setEditing(true)} className="mt-3 text-sm font-medium text-cobalt underline">
          Change my rating
        </button>
      </section>
    );
  }

  const shown = hover || rating;
  return (
    <section aria-labelledby="order-rating-heading" className="mt-8 rounded-xl border border-rule bg-paper-deep p-5">
      <h2 id="order-rating-heading" className="font-serif text-xl">How did this go?</h2>
      <p className="mt-1 text-sm text-muted-foreground">Your rating helps us improve this workflow. It takes ten seconds.</p>

      <div role="radiogroup" aria-label="Rating out of 5" className="mt-4 flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value} star${value === 1 ? "" : "s"}`}
            onClick={() => setRating(value)}
            onMouseEnter={() => setHover(value)}
            className="rounded p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cobalt"
          >
            <Star className={"h-7 w-7 " + (value <= shown ? "fill-amber-400 text-amber-500" : "text-muted-foreground")} aria-hidden />
          </button>
        ))}
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium">Did it solve the problem you mailed it for?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SOLVED.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={solved === option.value}
              onClick={() => setSolved(solved === option.value ? null : option.value)}
              className={"rounded-full border px-3 py-1.5 text-sm " + (solved === option.value ? "border-foreground bg-foreground text-background" : "border-rule bg-card")}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label htmlFor="order-rating-comment" className="mt-4 block text-sm font-medium">Anything we should improve? (optional)</label>
      <textarea
        id="order-rating-comment"
        value={comment}
        onChange={(event) => setComment(event.target.value.slice(0, 2000))}
        rows={3}
        className="mt-2 w-full rounded-lg border border-rule bg-card p-3 text-sm"
        placeholder="What was confusing, slow or missing?"
      />
      <label className="mt-3 flex items-start gap-2 text-sm">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1" />
        <span>MailMyPDF may quote my comment on its website without my name. Leave unchecked to keep it private.</span>
      </label>

      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void submit()}
          disabled={!rating || saving}
          className="rounded-full bg-cobalt px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : "Send rating"}
        </button>
        {editing && (
          <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-rule px-4 py-2 text-sm">
            Cancel
          </button>
        )}
      </div>
    </section>
  );
}
