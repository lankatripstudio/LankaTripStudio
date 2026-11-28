import type { GeneratedPlanPayload } from "@/lib/generatedItinerary";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5158";

export async function downloadItineraryPdf(plan: GeneratedPlanPayload): Promise<void> {
  const response = await fetch(`${API_BASE}/api/planning/itinerary-pdf`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(plan),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "Could not generate the itinerary PDF. Please try again.");
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = "LankaTripStudio-Itinerary.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
