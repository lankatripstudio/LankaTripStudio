/**
 * fetch() with a friendly message when the request can't be made at all (offline, server down),
 * instead of the browser's "Failed to fetch". HTTP errors still come back as responses.
 */
export const NETWORK_MESSAGE = "We can't reach our service right now. Check your internet connection and try again in a moment.";

export async function safeFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new Error(typeof navigator !== "undefined" && navigator.onLine === false ? "You're offline. Check your internet connection and try again." : NETWORK_MESSAGE);
  }
}
