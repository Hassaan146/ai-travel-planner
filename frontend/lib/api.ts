export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

// Auth token is stored by the auth layer under this key (see lib/authClient.ts).
const TOKEN_KEY = "atp_token";

function authHeaders(base: Record<string, string> = {}): Record<string, string> {
  const headers = { ...base };
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

/** Error carrying the HTTP status so callers can route (401 -> login, 402 -> upgrade). */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function parseError(response: Response, fallback: string): Promise<ApiError> {
  let message = fallback;
  try {
    const body = await response.json();
    message = body.error || body.detail || fallback;
  } catch {
    /* ignore */
  }
  if (response.status === 401) message = "Please sign in to continue.";
  if (response.status === 402) message = message || "Daily limit reached. Upgrade to Pro.";
  return new ApiError(response.status, message);
}

export type TravelRequestPayload = {
  email?: string;
  passport_country: string;
  visa_country?: string;
  start_date?: string;
  end_date?: string;
  total_people?: number;
  male_count?: number;
  female_count?: number;
  child_count?: number;
  budget_min: number;
  budget_max: number;
  budget_currency?: string;
  local_currency?: string;
  budget_flexibility: "strict" | "plus_10" | "plus_20" | "flexible";
  preferred_continents: string[];
  interests: string[];
  travel_style?: string;
  accommodation_preference?: string;
  food_preference?: string;
  accessibility_needs?: string;
  special_requirements?: string;
  priority_weights: Record<string, number>;
  travel_month?: string;
};

export async function createTravelRequest(payload: TravelRequestPayload) {
  const response = await fetch(`${API_BASE_URL}/api/travel-requests`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw await parseError(response, "Could not create travel request");
  return response.json();
}

export async function runRecommendations(requestId: string) {
  const response = await fetch(`${API_BASE_URL}/api/recommendations/run/${requestId}`, {
    method: "POST",
    headers: authHeaders()
  });
  if (!response.ok) throw await parseError(response, "Could not run recommendations");
  return response.json();
}

export async function getRecommendations(requestId: string) {
  const response = await fetch(`${API_BASE_URL}/api/recommendations/${requestId}`, {
    headers: authHeaders(),
    cache: "no-store"
  });
  if (!response.ok) throw await parseError(response, "Recommendations not found");
  return response.json();
}

export async function sendConfirmationEmail(recipientEmail: string, recommendationId?: string) {
  const response = await fetch(`${API_BASE_URL}/api/email/send-confirmation`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      recipient_email: recipientEmail,
      recommendation_id: recommendationId,
      email_type: "recommendation_confirmation"
    })
  });
  if (!response.ok) throw await parseError(response, "Could not send email");
  return response.json();
}

export type TradeoffAnswer = { question_id: string; accepted: boolean };

export async function refineRecommendations(
  recommendationId: string,
  answers: TradeoffAnswer[],
  priorityAdjustments: Record<string, number> = {}
) {
  const response = await fetch(`${API_BASE_URL}/api/recommendations/${recommendationId}/refine`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ answers, priority_adjustments: priorityAdjustments })
  });
  if (!response.ok) throw await parseError(response, "Could not refine recommendations");
  return response.json();
}

export type TripAlertType =
  | "flight_disruption"
  | "hotel_disruption"
  | "stale_data"
  | "itinerary_warning";

export async function checkTripAlerts(
  recommendationId: string,
  alertType: TripAlertType = "flight_disruption",
  options: { severity?: "low" | "medium" | "high"; notifyEmail?: string } = {}
) {
  const response = await fetch(`${API_BASE_URL}/api/trip-alerts/check`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      recommendation_id: recommendationId,
      alert_type: alertType,
      severity: options.severity ?? "medium",
      notify_email: options.notifyEmail
    })
  });
  if (!response.ok) throw await parseError(response, "Could not run trip alert check");
  return response.json();
}
