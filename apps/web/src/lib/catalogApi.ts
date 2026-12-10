const configuredBase = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const API_BASE = configuredBase || (process.env.NODE_ENV === "development" ? "http://localhost:5000" : "");

export async function fetchCatalog<T>(resource: string, signal: AbortSignal): Promise<T> {
  if (!API_BASE) throw new Error("The live catalog is unavailable because its API address is not configured.");

  const response = await fetch(`${API_BASE}/api/catalog/${resource}`, { cache: "no-store", signal });
  if (!response.ok) throw new Error(`The live catalog could not load ${resource.split("/")[0]} (HTTP ${response.status}).`);

  return response.json() as Promise<T>;
}

export function catalogImageUrl(value: string): string {
  return value.startsWith("/uploads/") ? `${API_BASE}${value}` : value;
}
