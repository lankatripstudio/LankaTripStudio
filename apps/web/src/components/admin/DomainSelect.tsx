"use client";

export function DomainSelect({ value, domains, onChange, id }: { value?: string | null; domains: { domainKey: string; label: string }[]; onChange: (value: string) => void; id?: string }) {
  return (
    <select id={id} value={value ?? ""} onChange={(event) => onChange(event.target.value)}
      className="rounded-lg border border-line bg-white/80 px-2.5 py-1.5 text-sm focus:border-lagoon focus:outline-none">
      <option value="" disabled>Choose…</option>
      {domains.map((domain) => <option key={domain.domainKey} value={domain.domainKey}>{domain.label}</option>)}
    </select>
  );
}
