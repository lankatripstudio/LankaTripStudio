import { adminJson } from "@/lib/adminCatalogApi";
import type { AirportOption } from "@/lib/flightsShared";

export interface AdminFlightRoute {
  id: string; slug: string; originIata: string; destinationIata: string; title: string; summary: string; description: string; tips: string;
  imageUrl: string; rank: number; isVisible: boolean; createdAt: string; updatedAt: string; origin: AirportOption; destination: AirportOption;
}
export interface FlightSettings { linkMode: "direct" | "cj"; aid: string; pidSet: boolean; bookingEnabled: boolean; base: string }
export interface FlightAdminData { routes: AdminFlightRoute[]; settings: FlightSettings; clicks30d: number }
export interface FlightRouteInput { originIata: string; destinationIata: string; title: string; slug: string; summary: string; description: string; tips: string; imageUrl: string; rank: number; isVisible: boolean }

export const fetchFlights = () => adminJson<FlightAdminData>("/flights");
export const saveFlightRoute = (id: string | null, input: FlightRouteInput) =>
  adminJson<AdminFlightRoute>(id ? `/flights/routes/${id}` : "/flights/routes", { method: id ? "PUT" : "POST", body: JSON.stringify(input) });
export const deleteFlightRoute = (id: string) => adminJson<{ deleted: boolean }>(`/flights/routes/${id}`, { method: "DELETE" });
export const saveFlightSettings = (linkMode: FlightSettings["linkMode"]) =>
  adminJson<{ saved: boolean }>("/flights/settings", { method: "PUT", body: JSON.stringify({ linkMode }) });
export const readFlightLink = (url: string) => adminJson<{ originIata: string; destinationIata: string; date: string; aid: string; origin: AirportOption; destination: AirportOption; suggestedTitle: string }>(
  "/flights/read-link", { method: "POST", body: JSON.stringify({ url }) });
export const testFlightLink = (from: string, to: string, date: string) =>
  adminJson<{ url: string; searchUrl: string; tracked: boolean; mode: string; missing: string[] }>("/flights/test", { method: "POST", body: JSON.stringify({ from, to, date }) });
