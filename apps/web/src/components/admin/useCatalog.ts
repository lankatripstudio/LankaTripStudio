"use client";

import { fetchAdminCatalog, updateAdminVisibility, assignAdminCatalogDomain, type AdminCatalog } from "@/lib/adminFinanceApi";
import { useLoad } from "@/components/admin/useLoad";
import { useNotice } from "@/components/ui/Toast";

export type CatalogType = "destinations" | "activities" | "packages" | "listings";

/** Admin catalog with optimistic show/hide and category changes. */
export function useCatalog() {
  const state = useLoad(fetchAdminCatalog);
  const [notice, setNotice] = useNotice<{ tone: "ok" | "bad"; text: string }>();

  const patch = (type: CatalogType, id: string, change: Partial<AdminCatalog["destinations"][number]>) =>
    state.setData((current) => current && { ...current, [type]: current[type].map((item) => item.id === id ? { ...item, ...change } : item) });

  const setVisible = async (type: CatalogType, id: string, isVisible: boolean) => {
    patch(type, id, { isVisible });
    try { await updateAdminVisibility(type, id, isVisible); setNotice({ tone: "ok", text: isVisible ? "Shown on the website." : "Hidden from the website." }); }
    catch (error) { patch(type, id, { isVisible: !isVisible }); setNotice({ tone: "bad", text: (error as Error).message }); }
  };

  const setDomain = async (type: CatalogType, id: string, domainKey: string, previous?: string | null) => {
    patch(type, id, { domainKey });
    try { await assignAdminCatalogDomain(type, id, domainKey); setNotice({ tone: "ok", text: "Category updated." }); }
    catch (error) { patch(type, id, { domainKey: previous ?? null }); setNotice({ tone: "bad", text: (error as Error).message }); }
  };

  return { ...state, notice, setNotice, setVisible, setDomain };
}
