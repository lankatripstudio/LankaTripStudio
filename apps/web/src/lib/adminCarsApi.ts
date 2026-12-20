import { adminJson } from "@/lib/adminCatalogApi";

export interface AdminCar {
  id: string; slug: string; cityId: string; cityName: string; citySlug: string; name: string; category: string; carClass: string;
  seats: number | null; bags: number | null; transmission: string; supplier: string; pickupPoint: string; imageUrl: string;
  pickupLat: number; pickupLng: number; pickupName: string; vehicleId: string; note: string; rank: number; isVisible: boolean; sampleLink: string;
}
export interface CarSettings { linkMode: "cj" | "direct"; aid: string; pidSet: boolean; bookingEnabled: boolean }
export interface CarAdminData { cars: AdminCar[]; destinations: { id: string; name: string; region: string; isVisible: boolean }[]; categories: string[]; clicks30d: number; settings: CarSettings }

export const fetchCars = () => adminJson<CarAdminData>("/cars");
export const saveCar = (id: string | null, input: Record<string, unknown>) =>
  adminJson<AdminCar>(id ? `/cars/${id}` : "/cars", { method: id ? "PUT" : "POST", body: JSON.stringify(input) });
export const setCarVisibility = (id: string, isVisible: boolean) =>
  adminJson<{ id: string; isVisible: boolean }>(`/cars/${id}/visibility`, { method: "PATCH", body: JSON.stringify({ isVisible }) });
export const deleteCar = (id: string) => adminJson<{ deleted: boolean }>(`/cars/${id}`, { method: "DELETE" });
export const readCarLink = (url: string) => adminJson<{ lat: number; lng: number; name: string; vehicleId: string; suggestedCityId: string | null; suggestedCityName: string | null }>(
  "/cars/read-link", { method: "POST", body: JSON.stringify({ url }) });
export const saveCarLinkMode = (linkMode: CarSettings["linkMode"]) =>
  adminJson<{ saved: boolean }>("/cars/settings/link-mode", { method: "PUT", body: JSON.stringify({ linkMode }) });
export const testCarLink = (id: string, pickup: string, dropoff: string) =>
  adminJson<{ url: string; searchUrl: string; tracked: boolean; mode: string; missing: string[] }>(`/cars/${id}/test`, { method: "POST", body: JSON.stringify({ pickup, dropoff }) });
