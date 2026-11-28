"use client";

import { useEffect, useState, type FormEvent } from "react";
import { assignAdminCatalogDomain, createAdminActivity, createAdminDestination, fetchAdminCatalog, updateAdminVisibility, updateDomainVisibility,
  uploadAdminCatalogImage, type AdminCatalog, type AdminCatalogItem } from "@/lib/adminFinanceApi";

const field = "mt-1 w-full rounded-xl border border-[#123a4a]/20 bg-white px-3 py-2 text-sm text-[#0c0f12]";
const initialDestination = { name: "", province: "", latitude: "", longitude: "", description: "", imageUrl: "", isVisible: true, domainKey: "" };
const initialActivity = { title: "", cityId: "", category: "", durationHours: "", priceUsd: "", description: "", imageUrl: "", isVisible: true, domainKey: "" };
const activityDomains = ["Heritage", "Wildlife", "Beaches", "Adventure", "Culinary", "Luxury", "Gem and Jewelleries"];
type Collection = "destinations" | "packages" | "activities" | "listings";

export function AdminCatalogManager({ mode }: { mode: "create" | "visibility" }) {
  const [catalog, setCatalog] = useState<AdminCatalog | null>(null);
  const [tab, setTab] = useState<"domains" | Collection>("domains");
  const [destination, setDestination] = useState(initialDestination);
  const [activity, setActivity] = useState(initialActivity);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function reload() { setCatalog(await fetchAdminCatalog()); }
  useEffect(() => { void fetchAdminCatalog().then(setCatalog).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load catalog.")); }, []);

  async function addDestination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await createAdminDestination({ ...destination, latitude: Number(destination.latitude), longitude: Number(destination.longitude) });
      setDestination(initialDestination); await reload(); setMessage("Destination saved to the database.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save destination."); }
    finally { setBusy(false); }
  }
  async function addActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await createAdminActivity({ ...activity, durationHours: Number(activity.durationHours),
        priceUsd: activity.priceUsd ? Number(activity.priceUsd) : null });
      setActivity(initialActivity); await reload(); setMessage("Activity saved to the database.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save activity."); }
    finally { setBusy(false); }
  }
  async function uploadImage(file: File, target: "destination" | "activity") {
    setBusy(true); setError("");
    try {
      const imageUrl = await uploadAdminCatalogImage(file);
      if (target === "destination") setDestination((current) => ({ ...current, imageUrl }));
      else setActivity((current) => ({ ...current, imageUrl }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Image upload failed."); }
    finally { setBusy(false); }
  }
  async function toggle(type: Collection, item: AdminCatalogItem) {
    setBusy(true); setError(""); setMessage("");
    try { await updateAdminVisibility(type, item.id, !item.isVisible); await reload();
      setMessage(`${item.title || item.name} is now ${item.isVisible ? "hidden" : "visible"}.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update visibility."); }
    finally { setBusy(false); }
  }
  async function toggleDomain(domainKey: string, label: string, isVisible: boolean) {
    setBusy(true); setError(""); setMessage("");
    try { await updateDomainVisibility(domainKey, !isVisible); await reload();
      setMessage(`${label} is now ${isVisible ? "hidden" : "visible"} across the traveler catalog.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update domain visibility."); }
    finally { setBusy(false); }
  }
  async function assignDomain(type: Collection, item: AdminCatalogItem, domainKey: string) {
    setBusy(true); setError(""); setMessage("");
    try { await assignAdminCatalogDomain(type, item.id, domainKey); await reload();
      setMessage(`${item.title || item.name} is now associated with ${catalog?.domains.find((domain) => domain.domainKey === domainKey)?.label}.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not assign domain."); }
    finally { setBusy(false); }
  }

  return <div className="mt-6 space-y-6">
    {message && <p role="status" className="rounded-xl bg-[#b6fce1] p-3 text-sm font-semibold">{message}</p>}
    {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {mode === "create" ? <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={addDestination} className="space-y-4 rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="font-editorial text-xl font-bold">New Destination (City)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Name<input required className={field} value={destination.name} onChange={(e) => setDestination({ ...destination, name: e.target.value })} /></label>
          <label className="text-sm font-semibold">Region / Province<input required className={field} value={destination.province} onChange={(e) => setDestination({ ...destination, province: e.target.value })} /></label>
          <label className="text-sm font-semibold">Latitude<input required type="number" step="any" min={-90} max={90} className={field} value={destination.latitude} onChange={(e) => setDestination({ ...destination, latitude: e.target.value })} /></label>
          <label className="text-sm font-semibold">Longitude<input required type="number" step="any" min={-180} max={180} className={field} value={destination.longitude} onChange={(e) => setDestination({ ...destination, longitude: e.target.value })} /></label>
        </div>
        <label className="block text-sm font-semibold">Short Description<textarea required minLength={10} className={field} rows={3} value={destination.description} onChange={(e) => setDestination({ ...destination, description: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Main domain<select required className={field} value={destination.domainKey} onChange={(e) => setDestination({ ...destination, domainKey: e.target.value })}><option value="">Choose domain</option>{catalog?.domains.map((domain) => <option key={domain.domainKey} value={domain.domainKey}>{domain.label}</option>)}</select></label>
        <label className="block text-sm font-semibold">Cover Image URL or /uploads/ path<input className={field} value={destination.imageUrl} onChange={(e) => setDestination({ ...destination, imageUrl: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Upload cover image<input type="file" accept="image/jpeg,image/png,image/webp" className={field} onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadImage(file, "destination"); }} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={destination.isVisible} onChange={(e) => setDestination({ ...destination, isVisible: e.target.checked })} /> Visible to travelers</label>
        <button disabled={busy} className="rounded-full bg-[#0c0f12] px-5 py-2.5 text-sm font-bold text-[#f6ff52] disabled:opacity-50">Save destination</button>
      </form>
      <form onSubmit={addActivity} className="space-y-4 rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="font-editorial text-xl font-bold">New Activity / Attraction</h2>
        <label className="block text-sm font-semibold">Title<input required className={field} value={activity.title} onChange={(e) => setActivity({ ...activity, title: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Destination / City<select required className={field} value={activity.cityId} onChange={(e) => setActivity({ ...activity, cityId: e.target.value })}><option value="">Choose city</option>{catalog?.destinations.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}</select></label>
          <label className="text-sm font-semibold">Category / Domain<select required className={field} value={activity.category} onChange={(e) => setActivity({ ...activity, category: e.target.value })}><option value="">Choose domain</option>{[...new Set([...activityDomains, ...(catalog?.domains.map((domain) => domain.label) ?? [])])].map((domain) => <option key={domain}>{domain}</option>)}</select></label>
          <label className="text-sm font-semibold">Main platform domain<select required className={field} value={activity.domainKey} onChange={(e) => setActivity({ ...activity, domainKey: e.target.value })}><option value="">Choose domain</option>{catalog?.domains.map((domain) => <option key={domain.domainKey} value={domain.domainKey}>{domain.label}</option>)}</select></label>
          <label className="text-sm font-semibold">Duration / Hours<input required type="number" min="0.25" step="0.25" className={field} value={activity.durationHours} onChange={(e) => setActivity({ ...activity, durationHours: e.target.value })} /></label>
          <label className="text-sm font-semibold">Price / Rate (USD, optional)<input type="number" min="0" step="0.01" className={field} value={activity.priceUsd} onChange={(e) => setActivity({ ...activity, priceUsd: e.target.value })} /></label>
        </div>
        <label className="block text-sm font-semibold">Description<textarea required minLength={10} className={field} rows={3} value={activity.description} onChange={(e) => setActivity({ ...activity, description: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Image URL or /uploads/ path<input className={field} value={activity.imageUrl} onChange={(e) => setActivity({ ...activity, imageUrl: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Upload image<input type="file" accept="image/jpeg,image/png,image/webp" className={field} onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadImage(file, "activity"); }} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={activity.isVisible} onChange={(e) => setActivity({ ...activity, isVisible: e.target.checked })} /> Visible to travelers</label>
        <button disabled={busy} className="rounded-full bg-[#0c0f12] px-5 py-2.5 text-sm font-bold text-[#f6ff52] disabled:opacity-50">Save activity</button>
      </form>
    </div> : <div className="rounded-3xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap gap-2 border-b pb-4">{([ ["domains", "All Domains"], ["destinations", "Destinations"],
        ["packages", "Packages"], ["activities", "Activities/Listings"] ] as const).map(([id, label]) =>
        <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-full px-4 py-2 text-xs font-bold ${tab === id ? "bg-[#0c0f12] text-[#f6ff52]" : "bg-[#d8e3e2]"}`}>{label}</button>)}</div>
      {!catalog && <p className="mt-5 text-sm">Loading database catalog...</p>}
      {tab === "domains" && <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{catalog?.domains.map((domain) => <div key={domain.domainKey} className="flex items-center justify-between gap-3 rounded-2xl border p-4"><span className="text-sm font-bold">{domain.label}</span><button type="button" role="switch" aria-label={`${domain.label} visibility`} aria-checked={domain.isVisible} disabled={busy} onClick={() => void toggleDomain(domain.domainKey, domain.label, domain.isVisible)} className={`rounded-full px-3 py-2 text-xs font-bold disabled:opacity-50 ${domain.isVisible ? "bg-[#b6fce1] text-[#0d2b2a]" : "bg-[#d8e3e2] text-[#46636c]"}`}>{domain.isVisible ? "Visible" : "Hidden"}</button></div>)}</div>}
      {tab !== "domains" && <div className="mt-5 space-y-2">{(tab === "activities" ? [ ...(catalog?.activities ?? []), ...(catalog?.listings ?? []) ] : catalog?.[tab] ?? []).map((item) => {
        const type: Collection = tab === "activities" && item.supplierName ? "listings" : tab;
        return <div key={`${type}-${item.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3">
          <div><p className="text-sm font-bold">{item.name || item.title}</p><p className="text-xs text-[#46636c]">{item.province || item.cityName || item.destination || item.destinationsCsv || item.supplierName}{item.category ? ` · ${item.category}` : ""}</p></div>
          <div className="flex items-center gap-2"><select aria-label={`Main domain for ${item.name || item.title}`} disabled={busy} value={item.domainKey ?? ""} onChange={(event) => void assignDomain(type, item, event.target.value)} className="rounded-xl border px-2 py-2 text-xs"><option value="" disabled>Auto domain</option>{catalog?.domains.map((domain) => <option key={domain.domainKey} value={domain.domainKey}>{domain.label}</option>)}</select>
          <button type="button" role="switch" aria-checked={item.isVisible} disabled={busy} onClick={() => void toggle(type, item)} className={`rounded-full px-4 py-2 text-xs font-bold disabled:opacity-50 ${item.isVisible ? "bg-[#b6fce1] text-[#0d2b2a]" : "bg-[#d8e3e2] text-[#46636c]"}`}>{item.isVisible ? "Visible" : "Hidden"}</button></div>
        </div>;
      })}</div>}
    </div>}
  </div>;
}
