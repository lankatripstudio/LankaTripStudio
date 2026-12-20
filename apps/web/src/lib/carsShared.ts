/** Car rental helpers that are safe in the browser. */
export interface CarCard {
  slug: string; name: string; category: string; carClass: string; seats: number | null; bags: number | null;
  transmission: string; supplier: string; pickupPoint: string; image: string;
  destination: { slug: string; name: string; region: string; image: string };
}
export interface CarCatalog { cars: CarCard[]; maxDaysAhead: number; maxRentalDays: number; categories: string[] }
export interface CarDates { pickupDate: string; pickupTime: string; dropoffDate: string; dropoffTime: string }

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
export const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

/** The visitor's own date, `days` from today, as YYYY-MM-DD. */
export function localDay(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const defaultDates = (): CarDates => ({ pickupDate: localDay(7), pickupTime: "10:00", dropoffDate: localDay(10), dropoffTime: "10:00" });

export function rentalDays(d: CarDates) {
  const a = Date.parse(`${d.pickupDate}T${d.pickupTime}:00Z`), b = Date.parse(`${d.dropoffDate}T${d.dropoffTime}:00Z`);
  return Number.isFinite(a) && Number.isFinite(b) && b > a ? Math.ceil((b - a) / 86_400_000) : 0;
}

export function checkDates(d: CarDates, maxDaysAhead: number, maxRentalDays: number): { field: "pickup" | "dropoff"; message: string } | null {
  if (!DATE.test(d.pickupDate) || !TIME.test(d.pickupTime)) return { field: "pickup", message: "Choose your pick-up date." };
  if (!DATE.test(d.dropoffDate) || !TIME.test(d.dropoffTime)) return { field: "dropoff", message: "Choose your drop-off date." };
  if (d.pickupDate < localDay(0)) return { field: "pickup", message: "The pick-up date can't be in the past." };
  if (d.pickupDate > localDay(maxDaysAhead - 2)) return { field: "pickup", message: `Choose a pick-up date within the next ${Math.floor((maxDaysAhead - 2) / 30)} months.` };
  const a = Date.parse(`${d.pickupDate}T${d.pickupTime}:00Z`), b = Date.parse(`${d.dropoffDate}T${d.dropoffTime}:00Z`);
  if (!(b - a >= 3_600_000)) return { field: "dropoff", message: "Drop-off must be after pick-up." };
  if (b - a > maxRentalDays * 86_400_000) return { field: "dropoff", message: `Rentals can be up to ${maxRentalDays} days.` };
  return null;
}

/** Our own address for a car (or all cars at a destination). The server checks it again and adds the tracking. */
export function carHref(target: { car?: string; destination?: string }, d?: CarDates | null, fromPage?: string) {
  const query = new URLSearchParams();
  if (target.car) query.set("car", target.car); else if (target.destination) query.set("destination", target.destination);
  if (d) {
    query.set("pickup", `${d.pickupDate}T${d.pickupTime}`);
    query.set("dropoff", `${d.dropoffDate}T${d.dropoffTime}`);
  }
  if (fromPage) query.set("from_page", fromPage);
  return `/go/car?${query.toString()}`;
}

export const niceDay = (value: string) => {
  if (!DATE.test(value)) return "";
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};
