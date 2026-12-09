/**
 * Lanka Trip Studio — Expert System Engine
 * ----------------------------------------
 * Rule-based "brain" shared by Model A and Model B. It decides:
 *   1. WHICH destinations to visit  → interests + Haversine distance + destination priority
 *   2. HOW MANY destinations        → trip length + pace (Relaxed / Moderate / Fast)
 *   3. HOW MANY DAYS in each city   → day-based priority queue (each city's ideal stay)
 *   4. WHAT to do each day          → interest-ranked places, spread across the stay by pace
 *
 * "I know cities" (destination mode): the user's picks are always kept. If they picked fewer
 * cities than the trip should have, the engine fills the rest with the best-scoring cities.
 *
 * All logic is local and deterministic (no external API), so the same inputs always give the same plan.
 */
import type { CityData, CityPlace, PaceType } from "@/types/travel";
import { assessRoute, CMB, COLOMBO, estimateLeg, haversineKm, maxDestinations, type RouteCity } from "@/lib/routeFeasibility";

/* ------------------------------------------------------------------ */
/* 1. Destination knowledge: day-based priority for each city          */
/* ------------------------------------------------------------------ */

export interface StayProfile {
  /** Fewest nights that still make the visit worthwhile. */
  minNights: number;
  /** "Day priority": how many days tourists normally spend here. */
  idealNights: number;
  /** Most nights that still feel good (beach towns allow long stays). */
  maxNights: number;
  /** 1–5: how important this destination is for a first Sri Lanka trip. */
  popularity: number;
}

/**
 * Fallback only (used by the tests and for destinations saved before day priority existed).
 * Live destinations carry their own day priority from the admin console (see `city.stay`).
 */
export const CITY_STAY_PROFILES: Record<string, StayProfile> = {
  kandy: { minNights: 1, idealNights: 2, maxNights: 3, popularity: 5 },
  sigiriya: { minNights: 1, idealNights: 2, maxNights: 3, popularity: 5 },
  ella: { minNights: 1, idealNights: 2, maxNights: 3, popularity: 5 },
  galle: { minNights: 1, idealNights: 2, maxNights: 3, popularity: 5 },
  "nuwara eliya": { minNights: 1, idealNights: 2, maxNights: 2, popularity: 4 },
  yala: { minNights: 1, idealNights: 2, maxNights: 2, popularity: 4 },
  mirissa: { minNights: 1, idealNights: 2, maxNights: 4, popularity: 4 },
  anuradhapura: { minNights: 1, idealNights: 2, maxNights: 2, popularity: 4 },
  trincomalee: { minNights: 2, idealNights: 3, maxNights: 4, popularity: 4 },
  "arugam bay": { minNights: 2, idealNights: 3, maxNights: 5, popularity: 4 },
  dambulla: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 3 },
  polonnaruwa: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 3 },
  negombo: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 2 },
  bentota: { minNights: 1, idealNights: 2, maxNights: 4, popularity: 3 },
  hikkaduwa: { minNights: 1, idealNights: 2, maxNights: 4, popularity: 3 },
  unawatuna: { minNights: 1, idealNights: 2, maxNights: 4, popularity: 3 },
  weligama: { minNights: 1, idealNights: 2, maxNights: 4, popularity: 3 },
  tangalle: { minNights: 1, idealNights: 2, maxNights: 4, popularity: 3 },
  pasikudah: { minNights: 2, idealNights: 3, maxNights: 4, popularity: 3 },
  jaffna: { minNights: 2, idealNights: 2, maxNights: 3, popularity: 3 },
  kitulgala: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 3 },
  udawalawe: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 3 },
  wilpattu: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 3 },
  hatton: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 3 },
  haputale: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 2 },
  ratnapura: { minNights: 1, idealNights: 1, maxNights: 2, popularity: 2 },
  "southern coast": { minNights: 1, idealNights: 2, maxNights: 4, popularity: 4 },
};

export function stayProfile(city: CityData): StayProfile {
  // Day priority set by the admin for this destination always wins.
  if (city.stay) return city.stay;
  const known = CITY_STAY_PROFILES[city.name.trim().toLowerCase()];
  if (known) return known;
  // New destination added by admin without a profile: estimate from how much there is to do.
  const hours = city.places.reduce((sum, place) => sum + (place.durationHours || 2), 0);
  const ideal = Math.min(3, Math.max(1, Math.round(hours / 7)));
  return { minNights: 1, idealNights: ideal, maxNights: ideal + 1, popularity: 3 };
}

/* ------------------------------------------------------------------ */
/* 2. Pace rules                                                        */
/* ------------------------------------------------------------------ */

interface PaceRule {
  /** Name shown to travellers ("Fast" is stored, "Packed" is shown). */
  label: string;
  /** Share of the duration-based destination cap this pace uses (fewer, longer stays when relaxed). */
  destinationShare: number;
  /**
   * Days per city before leftover days are shared out. Starts from the city's day priority and
   * moves by one day when the city matches the traveller's interests strongly (≥ 0.6) or weakly (< 0.3).
   */
  stay: (profile: StayProfile, interest: number) => number;
  /** Sights per full day. */
  placesPerDay: number;
  /** Fewest sights that still make a full day worthwhile (used to judge how many days a city can fill). */
  fullDaySights: number;
  /** Haversine detour (km) at which a candidate loses ~63% of its distance score. Smaller = stricter about driving. */
  detourScaleKm: number;
  /** A single drive longer than this (hours) is penalised for this pace. */
  comfortableDriveHours: number;
  /** Scoring weights used to choose destinations for this pace. */
  weights: { interest: number; coverage: number; proximity: number; priority: number; longStay: number };
}

const clampStay = (profile: StayProfile, days: number) => Math.max(profile.minNights, Math.min(profile.maxNights, days));
const strong = (interest: number) => interest >= 0.6;
const weak = (interest: number) => interest < 0.3;

export const PACE_RULES: Record<PaceType, PaceRule> = {
  // Relaxed: stay the city's full day priority (Galle 2 → Day 1 Galle, Day 2 Galle, Day 3 next place),
  // one more day where the city strongly matches the interests. Few cities, short drives.
  Relaxed: {
    label: "Relaxed", destinationShare: 0.6, placesPerDay: 2, fullDaySights: 1, detourScaleKm: 100, comfortableDriveHours: 3.5,
    stay: (p, interest) => clampStay(p, p.idealNights + (strong(interest) ? 1 : 0)),
    weights: { interest: 0.36, coverage: 0.08, proximity: 0.22, priority: 0.26, longStay: 0.08 },
  },
  // Moderate: the city's day priority, one day less where the city barely matches the interests.
  Moderate: {
    label: "Moderate", destinationShare: 0.8, placesPerDay: 3, fullDaySights: 2, detourScaleKm: 140, comfortableDriveHours: 4.5,
    stay: (p, interest) => clampStay(p, p.idealNights - (weak(interest) ? 1 : 0)),
    weights: { interest: 0.4, coverage: 0.12, proximity: 0.22, priority: 0.26, longStay: 0 },
  },
  // Packed: the shortest worthwhile stay so more cities fit; a city the traveller loves still keeps 2 days.
  Fast: {
    label: "Packed", destinationShare: 1, placesPerDay: 4, fullDaySights: 2, detourScaleKm: 200, comfortableDriveHours: 5.5,
    stay: (p, interest) => clampStay(p, strong(interest) && p.idealNights > p.minNights ? p.minNights + 1 : p.minNights),
    weights: { interest: 0.38, coverage: 0.16, proximity: 0.18, priority: 0.28, longStay: 0 },
  },
};

export function paceLabel(pace: PaceType | undefined): string {
  return paceRule(pace).label;
}

function paceRule(pace: PaceType | undefined): PaceRule {
  return PACE_RULES[pace ?? "Moderate"] ?? PACE_RULES.Moderate;
}

/** How many destinations (beyond Colombo) this trip should have for the chosen pace. */
export function targetDestinationCount(totalDays: number, pace: PaceType | undefined): number {
  const cap = maxDestinations(totalDays);
  return Math.max(1, Math.min(cap, Math.round(cap * paceRule(pace).destinationShare)));
}

/** Days available for destinations: day 1 is Colombo arrival, the last day is departure. */
export function destinationDaySlots(totalDays: number): number {
  return Math.max(0, totalDays - 2);
}

/* ------------------------------------------------------------------ */
/* 3. Interest scoring                                                  */
/* ------------------------------------------------------------------ */

const INTEREST_TERMS: Record<string, string[]> = {
  "Cultural & Heritage": ["cultur", "heritage", "temple", "fort", "ancient", "museum", "kingdom"],
  "Nature & Scenery": ["nature", "scenic", "scenery", "tea", "waterfall", "hike", "view", "garden", "train"],
  "Wildlife & Safari": ["wildlife", "safari", "animal", "leopard", "elephant", "whale", "bird"],
  "Beaches & Relaxation": ["beach", "coast", "surf", "relax", "bay", "snorkel"],
  "Adventure & Sports": ["adventure", "sport", "hike", "rafting", "climb", "surf", "trek", "zip"],
  "Food & Culinary": ["food", "culinary", "dining", "cooking", "spice", "seafood", "tea"],
  "Gem and Jewelleries": ["gem", "jewel", "sapphire", "mine"],
  // Interest names used by the destinations guide (December 2026)
  "History & Culture": ["histor", "cultur", "heritage", "temple", "fort", "ancient", "museum", "palace", "ruins"],
  "Beach & Relaxation": ["beach", "coast", "relax", "bay", "sunset", "nightlife"],
  "Wildlife": ["wildlife", "safari", "elephant", "leopard", "bird", "turtle", "national park"],
  "Adventure": ["adventure", "hike", "rafting", "climb", "surf", "trek", "zip", "mining"],
  "Food": ["food", "market", "bazaar", "spice", "culinary"],
};

function termsFor(interest: string): string[] {
  return INTEREST_TERMS[interest] ?? [interest.toLowerCase().split(/[\s&]+/)[0]];
}

export function placeMatchesInterest(place: CityPlace, interest: string): boolean {
  const text = `${place.category} ${place.name} ${place.description ?? ""}`.toLowerCase();
  return place.category === interest || termsFor(interest).some((term) => text.includes(term));
}

/**
 * 0..1 — how strongly a city serves ONE interest.
 * The destination's own interest list counts most (the first one listed is its main draw), then the
 * share of its activities that match. Using a share, not a count, keeps places with long activity
 * lists from outranking must-see places that have one big sight (Sigiriya's rock, for example).
 */
function cityInterestStrength(city: CityData, interest: string): number {
  const position = city.primaryInterests.indexOf(interest);
  const primary = position < 0 ? 0 : [0.7, 0.55, 0.45][position] ?? 0.4;
  const total = city.places.length;
  const matching = city.places.filter((place) => placeMatchesInterest(place, interest)).length;
  const share = total ? matching / total : 0;
  // A city not listed for the interest can still qualify through its activities (e.g. one safari).
  return Math.min(1, primary + (primary ? 0.3 : 0.6) * share + (matching > 0 && !primary ? 0.15 : 0));
}

/** Weighted interests. In "I know cities" mode we also learn from the cities the user picked. */
export function interestWeights(explicit: string[], pickedCities: CityData[]): Map<string, number> {
  const weights = new Map<string, number>();
  for (const interest of explicit) weights.set(interest, (weights.get(interest) ?? 0) + 1);
  for (const city of pickedCities)
    for (const interest of city.primaryInterests) weights.set(interest, (weights.get(interest) ?? 0) + 0.5);
  return weights;
}

/** 0..1 — how well a city matches the traveller's weighted interests. */
export function interestScore(city: CityData, weights: Map<string, number>): number {
  let total = 0, score = 0;
  for (const [interest, weight] of weights) { total += weight; score += weight * cityInterestStrength(city, interest); }
  return total ? score / total : 0;
}

function coveredInterests(city: CityData, weights: Map<string, number>): string[] {
  return [...weights.keys()].filter((interest) => cityInterestStrength(city, interest) >= 0.4);
}

/* ------------------------------------------------------------------ */
/* 4. Haversine geography                                               */
/* ------------------------------------------------------------------ */

const toRoute = (city: CityData): RouteCity => ({ id: city.id, name: city.name, lat: city.lat, lng: city.lng });

/** Colombo → current stops (shortest order) → CMB, used to measure how far a new city pulls the route. */
function insertionChain(selected: CityData[]): RouteCity[] {
  return [COLOMBO, ...orderForInsertion(selected), CMB];
}

/** Extra Haversine km the route gains if `candidate` is added at its cheapest position. */
function detourOnChain(chain: RouteCity[], candidate: CityData): number {
  let best = Infinity;
  for (let i = 0; i < chain.length - 1; i++) {
    const added = haversineKm(chain[i], toRoute(candidate)) + haversineKm(toRoute(candidate), chain[i + 1]) - haversineKm(chain[i], chain[i + 1]);
    best = Math.min(best, added);
  }
  return Math.max(0, best);
}

function orderForInsertion(selected: CityData[]): RouteCity[] {
  if (!selected.length) return [];
  return assessRoute(selected.map(toRoute), 60).ordered.slice(1);
}

function nearestSelected(selected: CityData[], candidate: CityData): { name: string; km: number } {
  const options = [{ name: "Colombo", km: haversineKm(COLOMBO, toRoute(candidate)) },
    ...selected.map((city) => ({ name: city.name, km: haversineKm(toRoute(city), toRoute(candidate)) }))];
  return options.sort((a, b) => a.km - b.km)[0];
}

/* ------------------------------------------------------------------ */
/* 5. Destination selection — priority queue                            */
/* ------------------------------------------------------------------ */

export interface ScoredDestination {
  city: CityData;
  score: number;
  interest: number;
  detourKm: number;
  nearestKm: number;
  reasons: string[];
  pinned: boolean;
}

function scoreCandidate(city: CityData, selected: CityData[], chain: RouteCity[], weights: Map<string, number>,
  hasInterests: boolean, rule: PaceRule): ScoredDestination {
  const W = rule.weights;
  const interest = interestScore(city, weights);
  const alreadyCovered = new Set(selected.flatMap((item) => coveredInterests(item, weights)));
  const newlyCovered = coveredInterests(city, weights).filter((item) => !alreadyCovered.has(item));
  const coverage = weights.size ? newlyCovered.length / weights.size : 0;
  const detour = detourOnChain(chain, city);
  const near = nearestSelected(selected, city);
  const profile = stayProfile(city);
  const proximity = Math.exp(-detour / rule.detourScaleKm);
  const priority = profile.popularity / 5;
  // Relaxed trips favour places worth staying in (beach towns, highland retreats) over one-night stops.
  const longStay = Math.min(1, (profile.maxNights - 1) / 3);
  const driveHours = Math.round(near.km * 1.35 / 42 * 10) / 10;
  const drivePenalty = driveHours > rule.comfortableDriveHours ? 0.15 : 0;
  // A famous place only gets its full importance bonus when it also matches what the traveller loves.
  const relevance = hasInterests ? 0.3 + 0.7 * interest : 1;
  const score = (hasInterests ? W.interest * interest + W.coverage * coverage : 0)
    + W.proximity * proximity + W.priority * priority * relevance + W.longStay * longStay - drivePenalty;
  const matched = [...weights.keys()].filter((key) => cityInterestStrength(city, key) >= 0.4);
  const reasons: string[] = [];
  if (matched.length) reasons.push(`Picked for ${matched.slice(0, 2).join(" and ")}`);
  else reasons.push("Popular stop that fits your route");
  reasons.push(`about ${Math.round(near.km)} km from ${near.name}`);
  return { city, score, interest, detourKm: detour, nearestKm: near.km, reasons, pinned: false };
}

export interface DestinationPlan {
  /** Destinations in visiting order (Colombo excluded). */
  stops: { city: CityData; nights: number; pinned: boolean; reason: string }[];
  /** Cities the engine added on top of the user's picks. */
  autoAdded: CityData[];
  targetCount: number;
  totalKm: number;
  /** Empty when the final route is feasible. */
  errors: string[];
}

export interface ExpertInput {
  totalDays: number;
  pace?: PaceType;
  interests: string[];
  /** User-chosen city names ("I know cities"). Empty in interest mode. */
  pinned: string[];
  /** In interest mode cities that match no interest are only used as a last resort. */
  mode: "experience" | "destination";
}

/** How many days a city can fill with real sightseeing for this pace (at least 1). */
function contentDays(city: CityData, rule: PaceRule): number {
  return Math.max(1, Math.ceil(city.places.length / rule.fullDaySights));
}

function routeCheck(cities: CityData[], totalDays: number) {
  const assessment = assessRoute(cities.map(toRoute), totalDays);
  return {
    ok: assessment.errors.length === 0,
    tooMany: assessment.destinationCount > assessment.maxDestinations,
    averageDrive: assessment.legs.length ? assessment.totalDriveHours / assessment.legs.length : 0,
    longestDrive: Math.max(0, ...assessment.legs.map((leg) => leg.driveHours)),
    errors: assessment.errors,
  };
}

/** True when the user picked more cities than the trip length allows (the only case the UI must block). */
export function tooManyPinned(pinned: string[], totalDays: number, catalog: CityData[]): boolean {
  const count = new Set(pinned.map((name) => name.trim().toLowerCase()).filter((name) => name !== "colombo"
    && catalog.some((city) => city.name.toLowerCase() === name))).size;
  return count > maxDestinations(totalDays);
}

const planCache = new WeakMap<CityData[], Map<string, DestinationPlan>>();

/**
 * Chooses destinations with a priority queue that is re-scored after every pick, because each pick
 * changes the Haversine detour of every remaining candidate (nearby cities rise to the top).
 * Results are cached per catalog, because the planning page asks for the same plan several times per render.
 */
export function planDestinations(input: ExpertInput, catalog: CityData[]): DestinationPlan {
  const key = JSON.stringify([input.totalDays, input.pace ?? "Moderate", [...input.interests].sort(), input.pinned, input.mode]);
  let cache = planCache.get(catalog);
  if (!cache) { cache = new Map(); planCache.set(catalog, cache); }
  const cached = cache.get(key);
  if (cached) return cached;
  const plan = computeDestinationPlan(input, catalog);
  if (cache.size > 200) cache.clear();
  cache.set(key, plan);
  return plan;
}

function computeDestinationPlan(input: ExpertInput, catalog: CityData[]): DestinationPlan {
  const isColombo = (city: CityData) => city.name.toLowerCase() === "colombo";
  const pinned = input.pinned
    .map((name) => catalog.find((city) => city.name.toLowerCase() === name.trim().toLowerCase()))
    .filter((city): city is CityData => Boolean(city) && !isColombo(city!))
    .filter((city, index, list) => list.findIndex((item) => item.id === city.id) === index);
  const weights = interestWeights(input.interests, input.mode === "destination" ? pinned : []);
  const hasInterests = weights.size > 0;
  const target = Math.max(pinned.length, targetDestinationCount(input.totalDays, input.pace));
  const slots = destinationDaySlots(input.totalDays);
  const rule = paceRule(input.pace);
  const cap = Math.max(pinned.length, maxDestinations(input.totalDays));

  const selected: CityData[] = [...pinned];
  const scored = new Map<string, ScoredDestination>();
  for (const city of pinned) scored.set(city.id, { ...scoreCandidate(city, pinned.filter((item) => item.id !== city.id),
    insertionChain(pinned.filter((item) => item.id !== city.id)), weights, hasInterests, rule), pinned: true, reasons: ["You chose this destination"] });

  let queue = catalog.filter((city) => !isColombo(city) && !selected.some((item) => item.id === city.id));
  // Days per city react only to interests the traveller actually selected (neutral 0.5 if none).
  const explicitWeights = interestWeights(input.interests, []);
  const interestOf = (city: CityData) => explicitWeights.size ? interestScore(city, explicitWeights) : 0.5;
  const nightsUsed = () => selected.reduce((sum, city) => sum + stayProfile(city).minNights, 0);
  // Keep adding cities while the chosen ones cannot fill the trip with real sightseeing
  // (a city is "full" at its maximum stay or when it runs out of sights for this pace).
  const capacity = () => selected.reduce((sum, city) => sum + Math.min(stayProfile(city).maxNights, contentDays(city, rule)), 0);

  while (queue.length && selected.length < cap) {
    const now = routeCheck(selected, input.totalDays);
    // The user's picks can be too far apart on their own (e.g. only Sigiriya). Add a stop in between.
    const needsRepair = !now.ok && !now.tooMany;
    if (!needsRepair && selected.length >= target && capacity() >= slots) break;
    const chain = insertionChain(selected);
    const ranked = queue.map((city) => scoreCandidate(city, selected, chain, weights, hasInterests, rule))
      .sort((a, b) => b.score - a.score || a.city.name.localeCompare(b.city.name));
    // Interest mode: never pick an unrelated city while an interest-matching one is still available.
    const anyMatch = ranked.some((item) => item.interest > 0);
    let picked: ScoredDestination | undefined;
    let fallback: { candidate: ScoredDestination; drive: number } | undefined;
    let bestRepair: { candidate: ScoredDestination; drive: number } | undefined;
    // A drive is "comfortable" if it stays within this pace's limit (or does not make the longest drive worse).
    const driveLimit = Math.max(rule.comfortableDriveHours, now.longestDrive);
    for (const candidate of ranked) {
      if (!needsRepair && input.mode === "experience" && hasInterests && anyMatch && candidate.interest === 0) continue;
      // Fit check uses the shortest worthwhile stay; the day allocation trims longer stays later.
      if (selected.length > 0 && nightsUsed() + stayProfile(candidate.city).minNights > slots) continue;
      const trial = routeCheck([...selected, candidate.city], input.totalDays);
      if (trial.ok && trial.longestDrive <= driveLimit) { picked = candidate; break; }
      if (trial.ok) {
        if (!fallback || trial.longestDrive < fallback.drive - 0.3) fallback = { candidate, drive: trial.longestDrive };
        continue;
      }
      if (needsRepair && !trial.tooMany && trial.averageDrive < now.averageDrive
        && (!bestRepair || trial.averageDrive < bestRepair.drive)) bestRepair = { candidate, drive: trial.averageDrive };
    }
    // Only when nothing comfortable is left and the trip still needs a city: take the shortest-drive option.
    picked ??= fallback?.candidate;
    picked ??= bestRepair?.candidate;
    if (!picked) break;
    if (needsRepair) picked = { ...picked, reasons: [`Added as a stop between your cities to keep drives short`, ...picked.reasons.slice(1)] };
    selected.push(picked.city);
    scored.set(picked.city.id, picked);
    queue = queue.filter((city) => city.id !== picked!.city.id);
  }

  const nights = allocateNights(selected, scored, slots, rule, interestOf);
  const final = assessRoute(selected.map(toRoute), input.totalDays);
  const ordered = final.ordered.slice(1).map((stop) => selected.find((city) => city.id === stop.id)!).filter(Boolean);
  return {
    stops: ordered.map((city) => ({ city, nights: nights.get(city.id) ?? 1, pinned: Boolean(scored.get(city.id)?.pinned),
      reason: scored.get(city.id)?.reasons.join(", ") ?? "" })),
    autoAdded: selected.filter((city) => !pinned.some((item) => item.id === city.id)),
    targetCount: target,
    totalKm: Math.round(final.legs.reduce((sum, leg) => sum + leg.directKm, 0)),
    errors: final.errors,
  };
}

/* ------------------------------------------------------------------ */
/* 6. Day allocation — priority queue on each city's ideal stay         */
/* ------------------------------------------------------------------ */

function allocateNights(cities: CityData[], scored: Map<string, ScoredDestination>, slots: number, rule: PaceRule,
  interestOf: (city: CityData) => number): Map<string, number> {
  const nights = new Map<string, number>();
  if (!cities.length) return nights;
  // Interest decides who gets extra days first and who loses days first.
  const value = (city: CityData) => interestOf(city) * 2 + (scored.get(city.id)?.score ?? 0) + stayProfile(city).popularity / 10;
  const has = (city: CityData) => nights.get(city.id)!;
  for (const city of cities) nights.set(city.id, Math.max(1, rule.stay(stayProfile(city), interestOf(city))));
  let used = [...nights.values()].reduce((a, b) => a + b, 0);

  // Too many days: take them back first from cities that have more days than sights, then from the
  // least valuable cities (never below 1 day).
  while (used > slots) {
    const candidate = cities.filter((city) => has(city) > 1)
      .sort((a, b) => Number(has(b) > contentDays(b, rule)) - Number(has(a) > contentDays(a, rule)) || value(a) - value(b))[0];
    if (!candidate) break;
    nights.set(candidate.id, has(candidate) - 1); used--;
  }
  // Spare days: give them to the city that most deserves one more day. Cities that still have sights
  // to fill the day come first — up to their ideal stay, then up to their maximum stay.
  while (used < slots) {
    const below = (city: CityData, limit: number) => has(city) < limit;
    const withSights = (city: CityData) => has(city) < contentDays(city, rule);
    const pools = [
      cities.filter((city) => withSights(city) && below(city, stayProfile(city).idealNights)),
      cities.filter((city) => withSights(city) && below(city, stayProfile(city).maxNights)),
      cities.filter((city) => below(city, stayProfile(city).idealNights)),
      cities.filter((city) => below(city, stayProfile(city).maxNights)),
      cities,
    ];
    const pool = pools.find((list) => list.length)!;
    // Relaxed: a spare day in a favourite place is welcome. Other paces: the spare day goes where
    // there is most left to see per day, so it is not spent with nothing to do.
    const sightsPerDay = (city: CityData) => city.places.length / (has(city) + 1);
    const best = [...pool].sort((a, b) => (rule.fullDaySights > 1 ? sightsPerDay(b) - sightsPerDay(a) : 0)
      || value(b) - value(a) || has(a) - has(b))[0];
    nights.set(best.id, has(best) + 1); used++;
  }
  return nights;
}

/* ------------------------------------------------------------------ */
/* 7. Places per day — interest-ranked, no repeats, paced, day trips    */
/* ------------------------------------------------------------------ */

export function rankPlaces(city: CityData, interests: string[]): CityPlace[] {
  const relevance = (place: CityPlace) => interests.filter((interest) => placeMatchesInterest(place, interest)).length;
  return [...city.places].sort((a, b) => relevance(b) - relevance(a) || (a.highlightTag ? 0 : 1) - (b.highlightTag ? 0 : 1)
    || a.name.localeCompare(b.name));
}

export function placesPerDay(pace: PaceType | undefined): number {
  return paceRule(pace).placesPerDay;
}

/**
 * Splits a city's ranked places over its days. Sights are spread evenly so no day in the city is
 * left empty while another is overfull. Transfer days get fewer sights; long drives get one.
 */
export function placesForStay(city: CityData, interests: string[], days: number, pace: PaceType | undefined,
  transferHours: number, exclude: Set<string> = new Set()): CityPlace[][] {
  const perDay = paceRule(pace).placesPerDay;
  const ranked = rankPlaces(city, interests).filter((place) => !exclude.has(place.id) && !exclude.has(place.name.toLowerCase()));
  const result: CityPlace[][] = [];
  let cursor = 0;
  for (let day = 0; day < days; day++) {
    const capacity = day === 0 && transferHours > 0 ? (transferHours > 3.5 ? 1 : Math.max(1, perDay - 1)) : perDay;
    const even = Math.ceil((ranked.length - cursor) / (days - day));
    const take = Math.min(capacity, Math.max(even, 0));
    result.push(ranked.slice(cursor, cursor + take));
    cursor += take;
  }
  return result;
}

/**
 * When a city has no sights left for a day, find the best day trip (Haversine ≤ maxKm) to a nearby
 * destination that is not already on the route, using sights not yet planned.
 */
export function dayTripFrom(base: CityData, catalog: CityData[], routeIds: Set<string>, usedPlaceIds: Set<string>,
  interests: string[], pace: PaceType | undefined, maxKm = 75): { city: CityData; km: number; places: CityPlace[] } | null {
  const options = catalog
    .filter((city) => !routeIds.has(city.id) && city.name.toLowerCase() !== "colombo")
    .map((city) => ({ city, km: haversineKm(toRoute(base), toRoute(city)),
      places: rankPlaces(city, interests).filter((place) => !usedPlaceIds.has(place.id)) }))
    .filter((option) => option.km <= maxKm && option.places.length > 0)
    .sort((a, b) => a.km - b.km);
  const best = options[0];
  if (!best) return null;
  // The drive eats into the day, so plan one sight fewer than a normal day.
  return { ...best, km: Math.round(best.km), places: best.places.slice(0, Math.max(1, paceRule(pace).placesPerDay - 1)) };
}

export function transferHours(from: CityData | RouteCity | null, to: CityData): number {
  if (!from) return 0;
  return estimateLeg({ id: from.id, name: from.name, lat: from.lat, lng: from.lng }, toRoute(to)).driveHours;
}
