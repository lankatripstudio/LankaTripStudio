/**
 * Airports for the flight search, from OurAirports (public domain):
 * large and medium airports with scheduled service and a 3-letter IATA code, plus a few city codes
 * (LON, NYC, PAR…) that search every airport of a city. File: prisma/data/airports.json.
 * Refresh: download airports.csv and countries.csv from ourairports.com/data and rebuild the file.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export interface Airport { code: string; name: string; city: string; countryCode: string; country: string; lat: number | null; lng: number | null; kind: "large" | "medium" | "city" }
type Row = [string, string, string, string, string, number | null, number | null, "L" | "M" | "C"];

let airports: Airport[] | null = null;
let byCode: Map<string, Airport> | null = null;

function load() {
  if (airports) return;
  const file = [path.resolve(process.cwd(), "prisma/data/airports.json"), path.resolve(__dirname, "../../prisma/data/airports.json"), path.resolve(__dirname, "../prisma/data/airports.json")]
    .find((candidate) => { try { readFileSync(candidate); return true; } catch { return false; } });
  const rows: Row[] = file ? JSON.parse(readFileSync(file, "utf8")) : [];
  airports = rows.map(([code, name, city, countryCode, country, lat, lng, kind]) => ({
    code, name, city, countryCode, country, lat, lng, kind: kind === "L" ? "large" : kind === "M" ? "medium" : "city",
  }));
  byCode = new Map(airports.map((airport) => [airport.code, airport]));
}

export const IATA = /^[A-Z]{3}$/;

export function findAirport(code: string): Airport | null {
  load();
  const clean = code.trim().toUpperCase();
  return IATA.test(clean) ? byCode!.get(clean) ?? null : null;
}

const fold = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Search by airport code, city, airport name or country. Best matches first. */
export function searchAirports(query: string, limit = 8): Airport[] {
  load();
  const q = fold(query.trim()).slice(0, 60);
  if (q.length < 2) return [];
  const scored: { airport: Airport; score: number }[] = [];
  for (const airport of airports!) {
    const code = airport.code.toLowerCase(), city = fold(airport.city), name = fold(airport.name), country = fold(airport.country);
    let score = 0;
    if (code === q) score = 100;
    else if (city === q) score = 90;
    else if (city.startsWith(q)) score = 75;
    else if (name.startsWith(q)) score = 65;
    else if (country === q || airport.countryCode.toLowerCase() === q) score = 55;
    else if (city.includes(q) || name.includes(q)) score = 45;
    else if (country.startsWith(q)) score = 40;
    if (!score) continue;
    score += airport.kind === "city" ? 6 : airport.kind === "large" ? 4 : 0;
    scored.push({ airport, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.airport.city.localeCompare(b.airport.city)).slice(0, limit).map((item) => item.airport);
}
