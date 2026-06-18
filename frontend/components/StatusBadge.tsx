"use client";

type SponsorshipStatus = "draft" | "under_review" | "approved" | "rejected";

const CONFIG: Record<SponsorshipStatus, { label: string; className: string }> = {
  draft: {
    label: "Draft",
    className: "pill",
  },
  under_review: {
    label: "Under Review",
    className: "pill pill-gold",
  },
  approved: {
    label: "Approved",
    className: "pill pill-accent",
  },
  rejected: {
    label: "Rejected",
    className:
      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30",
  },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = CONFIG[status as SponsorshipStatus] ?? CONFIG.draft;
  return (
    <span className={cfg.className}>
      {cfg.label}
    </span>
  );
}
