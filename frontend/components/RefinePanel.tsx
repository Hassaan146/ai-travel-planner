"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";

import { refineRecommendations, type TradeoffAnswer } from "@/lib/api";

type TradeoffQuestion = { id: string; question: string; improves: string; cost: string };

type RefinePanelProps = {
  // The recommendation the refine pivots from (the current top package).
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
    <section className="mt-8 rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
      <h2 className="text-2xl font-semibold text-[#202A36]">Compromise questions</h2>
      <p className="mt-2 text-sm text-gray-500">
        Tick the compromises you would accept, then refine. The AI re-weighs your priorities and re-ranks the cards.
      </p>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {questions.map((item) => {
          const active = Boolean(accepted[item.id]);
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => toggle(item.id)}
              className={`rounded-2xl border p-4 text-left transition-colors ${
                active ? "border-[#202A36] bg-[#202A36] text-white" : "border-gray-200 bg-gray-50 text-[#202A36] hover:bg-gray-100"
              }`}
            >
              <p className="font-semibold">{item.question}</p>
              <p className={`mt-2 text-sm leading-6 ${active ? "text-white/75" : "text-gray-600"}`}>
                Improves {item.improves}. Cost: {item.cost}.
              </p>
              <p className={`mt-3 text-xs font-semibold uppercase ${active ? "text-white/80" : "text-gray-400"}`}>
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
          className="inline-flex items-center gap-2 rounded-full bg-[#202A36] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229] disabled:opacity-60"
        >
          {loading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
          {loading ? "Refining" : "Refine recommendations"}
        </button>
        {status ? <p className="text-sm text-gray-600">{status}</p> : null}
      </div>
    </section>
  );
}
