"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, RefreshCw, CheckCircle2 } from "lucide-react";

import { refineRecommendations, type TradeoffAnswer } from "@/lib/api";

type TradeoffQuestion = { id: string; question: string; improves: string; cost: string };

type RefinePanelProps = {
  recommendationId: string;
  questions: TradeoffQuestion[];
};

/**
 * Lets the user accept/decline the AI's compromise questions and re-run the
 * recommendation graph with adjusted priority weights (backend §5 Step 6).
 * On success it refreshes the server component so the ranked cards update in place.
 */
export function RefinePanel({ recommendationId, questions }: RefinePanelProps) {
  const router = useRouter();
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  function toggle(id: string) {
    setAccepted((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function refine() {
    setLoading(true);
    setStatus(null);
    const answers: TradeoffAnswer[] = questions.map((q) => ({
      question_id: q.id,
      accepted: Boolean(accepted[q.id])
    }));
    try {
      await refineRecommendations(recommendationId, answers);
      setStatus("Recommendations refined. Updating cards…");
      router.refresh();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not refine recommendations.");
    } finally {
      setLoading(false);
    }
  }

  if (!questions.length) return null;

  return (
    <section className="glass-card glass-hi mt-8 p-6 reveal" style={{ animationDelay: "200ms" }}>
      <div className="mb-1 flex items-center gap-2">
        <span className="pill">
          <RefreshCw size={11} className="text-accent" aria-hidden="true" />
          Compromise questions
        </span>
      </div>
      <h2 className="mt-3 font-display text-2xl font-700 text-white">Refine your results</h2>
      <p className="mt-2 text-sm text-muted">
        Tick the compromises you would accept, then refine. The AI re-weighs your priorities and re-ranks the cards.
      </p>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {questions.map((item, i) => {
          const active = Boolean(accepted[item.id]);
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => toggle(item.id)}
              className={`reveal rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                active
                  ? "border-accent/50 bg-accent/10 ring-1 ring-accent/30"
                  : "border-white/10 bg-white/5 hover:bg-white/8 hover:border-white/20"
              }`}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-white">{item.question}</p>
                {active && <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />}
              </div>
              <p className="mt-2 text-sm leading-6 text-muted">
                Improves <span className="text-white">{item.improves}</span>. Cost: {item.cost}.
              </p>
              <p className={`mt-3 text-xs font-semibold uppercase ${active ? "text-accent" : "text-faint"}`}>
                {active ? "Accepted" : "Tap to accept"}
              </p>
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex items-center gap-4">
        <button
          onClick={refine}
          disabled={loading}
          className="btn-primary disabled:opacity-60"
        >
          {loading ? <Loader2 className="animate-spin" size={16} aria-hidden="true" /> : <RefreshCw size={16} aria-hidden="true" />}
          {loading ? "Refining…" : "Refine recommendations"}
        </button>
        {status ? (
          <p className="text-sm text-muted" role="status" aria-live="polite">{status}</p>
        ) : null}
      </div>
    </section>
  );
}