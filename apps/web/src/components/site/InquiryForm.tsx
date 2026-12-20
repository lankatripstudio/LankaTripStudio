"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { submitInquiry, type InquiryInput } from "@/lib/publicApi";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";
import { TIERS } from "@/lib/site";
import { todayLocalYYYYMMDD } from "@/lib/tripDates";
import { useT } from "@/lib/i18n";

type Extra = Pick<InquiryInput, "agencyId" | "planDetails" | "arrivalDayPreference" | "arrivalColomboActivities"
  | "departureDayPreference" | "departureTime" | "departureActivities" | "finalCity">;

/** Sends a trip enquiry to the Lanka Trip Studio desk, or to one agency when agencyId is given. */
export function InquiryForm({ extra, defaults, lockDates = false, submitLabel }: {
  extra?: Extra;
  defaults?: Partial<{ arrivalDate: string; departureDate: string; tier: InquiryInput["travelExperience"]; notes: string }>;
  lockDates?: boolean;
  submitLabel?: string;
}) {
  const { t } = useT();
  const { user } = useAuth();
  const today = todayLocalYYYYMMDD();
  const [form, setForm] = useState({
    fullName: user?.fullName ?? "", email: user?.email ?? "", phone: "",
    channel: "email" as "email" | "whatsapp",
    arrivalDate: defaults?.arrivalDate ?? "", departureDate: defaults?.departureDate ?? "",
    tier: defaults?.tier ?? ("Medium" as InquiryInput["travelExperience"]), notes: defaults?.notes ?? "",
  });
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((value) => ({ ...value, [key]: event.target.value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.fullName.trim().length < 2) return setError(t("iq.err.name"));
    if (form.channel === "email" && !/^\S+@\S+\.\S+$/.test(form.email)) return setError(t("iq.err.email"));
    if (form.channel === "whatsapp" && form.phone.trim().length < 5) return setError(t("iq.err.phone"));
    if (!form.arrivalDate || !form.departureDate) return setError(t("iq.err.dates"));
    if (form.departureDate < form.arrivalDate) return setError(t("iq.err.order"));
    setStatus("sending");
    try {
      await submitInquiry({
        ...extra, fullName: form.fullName.trim(), email: form.email.trim() || null, phone: form.phone.trim() || null,
        preferredContactChannel: form.channel, arrivalDate: form.arrivalDate, departureDate: form.departureDate,
        travelExperience: form.tier, notes: form.notes.trim() || undefined,
      });
      setStatus("sent");
    } catch (caught) {
      setError((caught as Error).message);
      setStatus("idle");
    }
  };

  if (status === "sent") {
    return (
      <div className="flex flex-col items-center rounded-2xl bg-ok-soft px-6 py-10 text-center">
        <CheckCircle2 size={36} className="text-ok" />
        <h3 className="mt-3 text-2xl">{t("iq.sent")}</h3>
        <p className="mt-2 max-w-md text-ink-soft">
          {form.channel === "email" ? t("iq.replyEmail") : t("iq.replyWa")}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("iq.name")} htmlFor="iq-name"><Input id="iq-name" value={form.fullName} onChange={set("fullName")} autoComplete="name" /></Field>
        <Field label={t("iq.replyBy")} htmlFor="iq-channel">
          <Select id="iq-channel" value={form.channel} onChange={set("channel")}>
            <option value="email">{t("iq.email")}</option><option value="whatsapp">WhatsApp</option>
          </Select>
        </Field>
        {form.channel === "email" ? (
          <Field label={t("iq.email")} htmlFor="iq-email"><Input id="iq-email" type="email" value={form.email} onChange={set("email")} autoComplete="email" /></Field>
        ) : (
          <Field label={t("iq.whatsapp")} htmlFor="iq-phone"><Input id="iq-phone" type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="+44 7700 900123" /></Field>
        )}
        <Field label={t("iq.style")} htmlFor="iq-tier">
          <Select id="iq-tier" value={form.tier} onChange={set("tier")}>
            {TIERS.map((tier) => <option key={tier.id} value={tier.id}>{t(`tier.${tier.id}`)} — {t(`tier.${tier.id}.line`)}</option>)}
          </Select>
        </Field>
        <Field label={t("iq.arrival")} htmlFor="iq-arrival"><Input id="iq-arrival" type="date" min={today} value={form.arrivalDate} onChange={set("arrivalDate")} disabled={lockDates} /></Field>
        <Field label={t("iq.departure")} htmlFor="iq-departure"><Input id="iq-departure" type="date" min={form.arrivalDate || today} value={form.departureDate} onChange={set("departureDate")} disabled={lockDates} /></Field>
      </div>
      <Field label={t("iq.notes")} htmlFor="iq-notes" hint={t("iq.optional")}>
        <Textarea id="iq-notes" value={form.notes} onChange={set("notes")} placeholder={t("iq.notesPh")} />
      </Field>
      {error && <Alert>{error}</Alert>}
      <Button type="submit" size="lg" disabled={status === "sending"} className="sm:w-fit">
        {status === "sending" ? <Spinner /> : <Send size={17} />} {submitLabel ?? t("iq.send")}
      </Button>
    </form>
  );
}
