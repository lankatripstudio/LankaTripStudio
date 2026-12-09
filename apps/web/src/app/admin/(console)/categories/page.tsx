"use client";

import { updateDomainVisibility } from "@/lib/adminFinanceApi";
import { useCatalog } from "@/components/admin/useCatalog";
import { AdminHeader, Switch } from "@/components/admin/AdminUI";
import { Alert, Skeleton } from "@/components/ui/Feedback";

export default function AdminCategories() {
  const catalog = useCatalog();
  const data = catalog.data;
  const count = (key: string) => data ? [...data.destinations, ...data.activities, ...data.listings, ...data.packages].filter((item) => item.domainKey === key).length : 0;

  const toggle = async (domainKey: string, isVisible: boolean) => {
    catalog.setData((current) => current && { ...current, domains: current.domains.map((d) => d.domainKey === domainKey ? { ...d, isVisible } : d) });
    try { await updateDomainVisibility(domainKey, isVisible); catalog.setNotice({ tone: "ok", text: isVisible ? "Category is live." : "Category hidden. Everything in it is hidden from the website." }); }
    catch (error) {
      catalog.setData((current) => current && { ...current, domains: current.domains.map((d) => d.domainKey === domainKey ? { ...d, isVisible: !isVisible } : d) });
      catalog.setNotice({ tone: "bad", text: (error as Error).message });
    }
  };

  return (
    <>
      <AdminHeader title="Categories" description="Turn a whole category off to hide every destination, activity, listing and package in it." />
      {catalog.error && <Alert className="mb-4">{catalog.error}</Alert>}
      {catalog.notice && <Alert tone={catalog.notice.tone} className="mb-4">{catalog.notice.text}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {catalog.loading && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
        {data?.domains.map((domain) => (
          <div key={domain.domainKey} className="card flex items-start justify-between gap-4 p-5">
            <div><p className="font-semibold">{domain.label}</p><p className="mt-1 text-sm text-ink-faint">{count(domain.domainKey)} items</p></div>
            <Switch checked={domain.isVisible} label={`Show ${domain.label}`} onChange={(value) => toggle(domain.domainKey, value)} />
          </div>
        ))}
      </div>
    </>
  );
}
