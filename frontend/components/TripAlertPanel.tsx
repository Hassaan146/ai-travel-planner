"use client";

import { useState } from "react";
import { BellRing, Loader2 } from "lucide-react";

import { checkTripAlerts, type TripAlertType } from "@/lib/api";

const ALERT_TYPES: { value: TripAlertType; label: string }[] = [
  { value: "flight_disruption", label: "Flight disruption" },
  { value: "hotel_disruption", label: "Hotel disruption" },
  { value: "stale_data", label: "Stale data re-check" },
  { value: "itinerary_warning", label: "Itinerary warning" }
];

/**
 * Manually trigger a disruption check for a saved package (backend §14/§15).
 * Creates a trip alert and, when an email is supplied, sends a disruption email.
 */
export function TripAlertPanel({ recommendationId }: { recommendationId: string }) {
  const [alertType, setAlertType] = useState<TripAlertType>("flight_disruption");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setResult(null);
    try {
      const response = await checkTripAlerts(recommendationId, alertType, {
        severity: "high",
        notifyEmail: email || undefined
      });
      const alert = response.alerts?.[0];
      const emailNote = response.email_status ? ` Email ${response.email_status}.` : "";
      setResult(alert ? `${alert.title} (${alert.severity}).${emailNote}` : "No alert created.");
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Could not run trip alert check.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-3">
      <select
        value={alertType}
        onChange={(event) => setAlertType(event.target.value as TripAlertType)}
        className="input-premium"
      >
        {ALERT_TYPES.map((type) => (
          <option key={type.value} value={type.value}>
            {type.label}
          </option>
        ))}
      </select>
      <input
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        type="email"
        placeholder="Email me the alert (optional)"
        className="input-premium"
      />
      <button
        onClick={run}
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#202A36] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229] disabled:opacity-60"
      >
        {loading ? <Loader2 className="animate-spin" size={16} /> : <BellRing size={16} />}
        {loading ? "Checking" : "Run disruption check"}
      </button>
      {result ? <p className="text-sm text-gray-600">{result}</p> : null}
    </div>
  );
}
