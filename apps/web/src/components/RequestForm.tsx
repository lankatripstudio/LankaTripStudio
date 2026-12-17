"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useLocalToday } from "@/lib/useLocalToday";
import { useSearchParams } from "next/navigation";

export function RequestForm({
  kind,
  related = "",
}: {
  kind: "help" | "contact" | "package";
  related?: string;
}) {
  const todayLocal = useLocalToday();
  const params = useSearchParams();
  const formRef = useRef<HTMLFormElement>(null);
  const [stage, setStage] = useState<"edit" | "review" | "preview">("edit");
  const [values, setValues] = useState<Record<string, string>>({});
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = Object.fromEntries(
      new FormData(event.currentTarget).entries(),
    );
    if (data.website) return;
    const ages = String(data.childAges || "")
      .split(",")
      .map((age) => age.trim())
      .filter(Boolean);
    if (
      kind !== "contact" &&
      (ages.length !== Number(data.children) ||
        ages.some((age) => !/^\d+$/.test(age) || Number(age) > 17))
    ) {
      setError(
        "Enter one age from 0 to 17 for each child, separated by commas.",
      );
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    if (
      kind !== "contact" &&
      data.preferredContact !== "Email" &&
      String(data.phone || "").trim().length < 5
    ) {
      setError(
        "Enter a phone or WhatsApp number for your preferred contact method.",
      );
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    setValues(
      Object.fromEntries(
        Object.entries(data).map(([key, value]) => [key, String(value)]),
      ),
    );
    setStage("review");
  }
  function preview() {
    setReference(
      `LTS-${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
    );
    setStage("preview");
  }
  return (
    <div className="mt-7 rounded-3xl border border-[#123a4a]/20 bg-white p-5 sm:p-8">
      <p className="mb-6 rounded-xl border border-amber-700/30 bg-amber-50 p-4 text-sm text-amber-950">
        Preview only: this form has no configured delivery service. Your details
        will not be sent. Use the email link on the Contact page to contact us.
      </p>
      <form
        ref={formRef}
        onSubmit={review}
        hidden={stage !== "edit"}
        className="grid gap-5 sm:grid-cols-2"
      >
        {error && (
          <p
            role="alert"
            ref={errorRef}
            tabIndex={-1}
            className="rounded-xl border border-red-700 p-4 text-red-800 sm:col-span-2"
          >
            {error}
          </p>
        )}
        <label className="hidden" aria-hidden="true">
          Leave empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        {kind !== "contact" && (
          <>
            <label>
              Topic
              <select
                name="topic"
                className="lts-input"
                defaultValue={params.get("topic") || "Planning"}
              >
                {[
                  "Planning",
                  "Activity",
                  "Package",
                  "Flights",
                  "Visa",
                  "Transport",
                  "Other",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Related activity or package
              <input
                name="related"
                className="lts-input"
                defaultValue={
                  related ||
                  params.get("activity") ||
                  params.get("package") ||
                  ""
                }
              />
            </label>
            <label>
              Travel date
              <input
                name="travelDate"
                type="date"
                className="lts-input"
                required={kind === "package"}
                min={todayLocal}
              />
            </label>
            <label className="flex items-center gap-3">
              <input name="flexibleDates" type="checkbox" />
              My dates are flexible
            </label>
            <label>
              Adults
              <input
                name="adults"
                type="number"
                min={1}
                max={99}
                defaultValue={1}
                required
                className="lts-input"
              />
            </label>
            <label>
              Children
              <input
                name="children"
                type="number"
                min={0}
                max={30}
                defaultValue={0}
                className="lts-input"
              />
            </label>
            <label>
              Children’s ages (if travelling)
              <input
                name="childAges"
                className="lts-input"
                placeholder="For example: 4, 9"
              />
            </label>
          </>
        )}
        {kind === "package" && (
          <>
            <label>
              Room preference
              <select name="roomType" className="lts-input">
                <option>Discuss options</option>
                <option>Single</option>
                <option>Double</option>
                <option>Twin</option>
                <option>Family</option>
              </select>
            </label>
            <label>
              Pickup point
              <input name="pickup" required className="lts-input" />
            </label>
            <label>
              Country
              <input
                name="country"
                required
                className="lts-input"
                autoComplete="country-name"
              />
            </label>
          </>
        )}
        <label>
          Name
          <input
            name="name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            className="lts-input"
          />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="lts-input"
          />
        </label>
        <label>
          Phone / WhatsApp {kind === "contact" ? "(optional)" : ""}
          <input
            name="phone"
            type="tel"
            required={kind === "package"}
            autoComplete="tel"
            className="lts-input"
          />
        </label>
        {kind === "contact" ? (
          <label>
            Subject
            <input
              name="subject"
              required
              maxLength={200}
              className="lts-input"
            />
          </label>
        ) : (
          <label>
            Preferred contact
            <select name="preferredContact" className="lts-input">
              <option>Email</option>
              <option>WhatsApp</option>
              <option>Phone</option>
            </select>
          </label>
        )}
        <label className="sm:col-span-2">
          Message
          <textarea
            name="message"
            required
            rows={5}
            maxLength={4000}
            className="lts-input"
            aria-describedby="request-data-note"
          />
        </label>
        <p id="request-data-note" className="text-sm sm:col-span-2">
          Do not include passport numbers, card details or sensitive medical
          information.
        </p>
        <label className="flex items-start gap-3 text-sm sm:col-span-2">
          <input name="consent" type="checkbox" required className="mt-1" />
          <span>
            I have read the{" "}
            <Link className="underline" href="/privacy-policy">
              Privacy Policy
            </Link>{" "}
            and agree to use of my details to respond to this request. I am
            authorised to provide the traveller details included here.
          </span>
        </label>
        <button className="lts-button w-fit" type="submit">
          Review {kind === "package" ? "booking request" : "request"}
        </button>
      </form>
      {stage === "review" && (
        <section tabIndex={-1} aria-label="Review request">
          <h2 className="font-editorial text-2xl">Review your request</h2>
          <dl className="my-6 grid gap-4">
            {Object.entries(values)
              .filter(([key]) => key !== "website")
              .map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs font-bold uppercase">
                    {key.replace(/([A-Z])/g, " $1")}
                  </dt>
                  <dd className="whitespace-pre-wrap break-words">
                    {value || "Not provided"}
                  </dd>
                </div>
              ))}
          </dl>
          <div className="flex flex-wrap gap-4">
            <button className="lts-button" onClick={() => setStage("edit")}>
              Edit details
            </button>
            <button className="lts-button" onClick={preview}>
              Finish preview
            </button>
          </div>
        </section>
      )}
      {stage === "preview" && (
        <section role="status">
          <h2 className="font-editorial text-2xl">
            Preview only: your details were not sent.
          </h2>
          <p className="my-4">
            No request or booking was created. Preview reference: {reference}.
            Please contact us by email from the Contact page.
          </p>
          <div className="flex flex-wrap gap-4">
            <button className="lts-button" onClick={() => setStage("edit")}>
              Back to details
            </button>
            <Link className="underline" href="/contact">
              Contact options
            </Link>
            <Link className="underline" href="/travel-guide">
              Read travel guides
            </Link>
            <Link className="underline" href="/">
              Home
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
