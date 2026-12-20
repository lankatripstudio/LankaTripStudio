"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, Lock, MousePointerClick } from "lucide-react";
import { fetchAffiliate, fetchClicks, saveAffiliate, type AffiliateSettings, type ClickReport } from "@/lib/adminTravelApi";
import { AdminHeader, StatCard, Switch, Tabs } from "@/components/admin/AdminUI";
import { FormSection } from "@/components/admin/CatalogKit";
import { PartnerLinkField } from "@/components/admin/TravelKit";
import { GooglePhotosSettings } from "@/components/admin/GooglePhotos";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Alert, Skeleton, Spinner } from "@/components/ui/Feedback";
import { useNotice } from "@/components/ui/Toast";

const PARTNER_NAME: Record<string, string> = { booking: "Booking.com", agoda: "Agoda", getyourguide: "GetYourGuide", mytrip: "Mytrip", website: "Official websites", "booking-flights": "Booking.com flights", "booking-cars": "Booking.com car rental" };

export default function AffiliatePage() {
  const [settings, setSettings] = useState<AffiliateSettings | null>(null);
  const [report, setReport] = useState<ClickReport | null>(null);
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useNotice<string>();
  const [saving, setSaving] = useState(false);
  const [test, setTest] = useState("");

  useEffect(() => { fetchAffiliate().then(setSettings).catch((e: Error) => setError(e.message)); }, []);
  useEffect(() => { fetchClicks(Number(days)).then(setReport).catch((e: Error) => setError(e.message)); }, [days]);

  const update = (key: string, patch: Partial<AffiliateSettings["programs"][number]>) =>
    setSettings((s) => s && { ...s, programs: s.programs.map((p) => p.partnerKey === key ? { ...p, ...patch } : p) });

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!settings) return;
    setSaving(true); setError(null); setNotice(null);
    try {
      await saveAffiliate({ pid: settings.pid.trim(), impressions: settings.impressions, programs: settings.programs.map((p) => ({ partnerKey: p.partnerKey, aid: p.aid.trim(), advertiserId: p.advertiserId, enabled: p.enabled })) });
      setSettings(await fetchAffiliate());
      setNotice("Saved. New clicks use these values straight away.");
    } catch (caught) { setError((caught as Error).message); } finally { setSaving(false); }
  };

  const tracked = report?.byPartner.filter((r) => r.tracked).reduce((n, r) => n + r.clicks, 0) ?? 0;
  const byPartner = Object.entries((report?.byPartner ?? []).reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.partnerKey]: (acc[r.partnerKey] ?? 0) + r.clicks }), {}));

  return (
    <>
      <AdminHeader title="Affiliate links" description="Our CJ tracking values and booking-button clicks. Partner links you paste on hotels and activities become commission links automatically." />
      {error && <Alert className="mb-4">{error}</Alert>}
      {notice && <Alert tone="ok" className="mb-4">{notice}</Alert>}

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label={`Clicks · last ${days} days`} value={report ? report.total : "…"} />
        <StatCard label="With our commission link" value={report ? tracked : "…"} tone="palm" note={report && report.total ? `${Math.round((tracked / report.total) * 100)}% of clicks` : undefined} />
        <StatCard label="Without (setup missing)" value={report ? report.total - tracked : "…"} tone={report && report.total - tracked > 0 ? "warn" : "lagoon"} />
      </div>

      <div className="grid gap-8 2xl:grid-cols-[1.1fr_1fr]">
        <form onSubmit={save} className="card grid gap-6 p-6">
          <div className="flex gap-3 rounded-xl bg-lagoon-soft p-4 text-sm text-lagoon-deep">
            <Lock size={18} className="mt-0.5 shrink-0" />
            <p>Kept on the server and visible only to admins. Website pages never show the AID: it is added only at the moment a visitor clicks a booking button.</p>
          </div>
          {!settings ? <Skeleton className="h-64" /> : <>
            <FormSection title="CJ account">
              <Field label="PID (website ID)" hint="Your CJ publisher website ID — a number">
                <Input value={settings.pid} onChange={(e) => setSettings({ ...settings, pid: e.target.value })} inputMode="numeric" autoComplete="off" />
              </Field>
              <label className="flex items-start gap-3 rounded-xl border border-line bg-white p-4 text-sm">
                <Switch checked={settings.impressions} label="CJ page-impression tag" onChange={(impressions) => setSettings({ ...settings, impressions })} />
                <span><b className="font-semibold">CJ page-impression tag</b><br />
                  <span className="text-ink-faint">Adds CJ’s am.js to the public pages so CJ can count page views. Its address shows the PID (CJ designs it that way); AIDs stay hidden.</span></span>
              </label>
            </FormSection>
            <FormSection title="Partners (AID per advertiser)">
              <p className="-mt-2 text-xs text-ink-faint">The AID is the number after the PID in a link made with CJ’s link generator: click-<b>PID</b>-<b>AID</b>.</p>
              {settings.programs.map((p) => (
                <div key={p.partnerKey} className="rounded-xl border border-line bg-white p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="font-semibold">{p.name} <span className="text-xs font-normal text-ink-faint">· advertiser {p.advertiserId}</span></p>
                    {p.ready ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-ok"><CheckCircle2 size={14} /> Earning</span>
                      : <span className="inline-flex items-center gap-1 text-xs font-semibold text-warn"><CircleAlert size={14} /> Not earning yet</span>}
                  </div>
                  <div className="flex items-end gap-3">
                    <div className="flex-1"><Field label="AID"><Input value={p.aid} onChange={(e) => update(p.partnerKey, { aid: e.target.value })} inputMode="numeric" autoComplete="off" placeholder="e.g. 15734567" /></Field></div>
                    <label className="mb-2.5 flex items-center gap-2 text-sm font-semibold"><Switch checked={p.enabled} label={`Use tracking for ${p.name}`} onChange={(enabled) => update(p.partnerKey, { enabled })} /> On</label>
                  </div>
                </div>
              ))}
            </FormSection>
            <Button type="submit" size="lg" disabled={saving}>{saving && <Spinner />} Save tracking values</Button>
          </>}
        </form>

        <div className="grid content-start gap-8">
          <GooglePhotosSettings />
          <section className="card p-6">
            <h2 className="text-lg font-semibold">Try a link</h2>
            <p className="mt-1 text-sm text-ink-soft">Paste any Booking.com, Agoda or GetYourGuide page to see the commission link we would use.</p>
            <div className="mt-4"><PartnerLinkField label="Partner page" kind="any" value={test} onChange={setTest} /></div>
          </section>

          <section className="card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><MousePointerClick size={18} className="text-lagoon" /> Booking clicks</h2>
              <Tabs value={days} onChange={setDays} items={[{ id: "7", label: "7 days" }, { id: "30", label: "30 days" }, { id: "90", label: "90 days" }]} />
            </div>
            {!report ? <Skeleton className="h-40" /> : report.total === 0 ? <p className="text-sm text-ink-faint">No clicks yet in this period.</p> : <>
              <ul className="space-y-2">
                {byPartner.sort((a, b) => b[1] - a[1]).map(([key, clicks]) => (
                  <li key={key} className="flex items-center gap-3 text-sm">
                    <span className="w-32 shrink-0 font-medium">{PARTNER_NAME[key] ?? key}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-mist"><span className="block h-full rounded-full bg-lagoon" style={{ width: `${(clicks / report.total) * 100}%` }} /></span>
                    <span className="w-10 text-right tabular-nums">{clicks}</span>
                  </li>
                ))}
              </ul>
              <h3 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">Most clicked</h3>
              <ol className="divide-y divide-line text-sm">
                {report.topItems.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 py-2"><span className="truncate">{item.name} <span className="text-xs text-ink-faint">· {item.type}</span></span><span className="tabular-nums font-semibold">{item.clicks}</span></li>
                ))}
              </ol>
              <p className="mt-4 text-xs text-ink-faint">Clicks are counted here; bookings and commission are reported in your CJ account.</p>
            </>}
          </section>
        </div>
      </div>
    </>
  );
}
