export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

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
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error("Could not create travel request");
  return response.json();
}

export async function runRecommendations(requestId: string) {
  const response = await fetch(`${API_BASE_URL}/api/recommendations/run/${requestId}`, {
    method: "POST"
  });
  if (!response.ok) throw new Error("Could not run recommendations");
  return response.json();
}

export async function getRecommendations(requestId: string) {
  const response = await fetch(`${API_BASE_URL}/api/recommendations/${requestId}`, {
    cache: "no-store"
  });
  if (!response.ok) throw new Error("Recommendations not found");
  return response.json();
}

export async function sendConfirmationEmail(recipientEmail: string, recommendationId?: string) {
  const response = await fetch(`${API_BASE_URL}/api/email/send-confirmation`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      recipient_email: recipientEmail,
      recommendation_id: recommendationId,
      email_type: "recommendation_confirmation"
    })
  });
  if (!response.ok) throw new Error("Could not send email");
  return response.json();
}
