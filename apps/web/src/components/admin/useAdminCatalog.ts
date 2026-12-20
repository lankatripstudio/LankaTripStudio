"use client";

import { deleteCatalogItem, fetchFullCatalog, setCatalogVisibility, setDestinationFeatured, type AdminFullCatalog, type CatalogKind } from "@/lib/adminCatalogApi";
import { useLoad } from "@/components/admin/useLoad";
import { useNotice } from "@/components/ui/Toast";

type Notice = { tone: "ok" | "bad"; text: string } | null;

/** The whole admin catalog, with quick switches that update the list straight away. */
export function useAdminCatalog() {
  const state = useLoad(fetchFullCatalog);
  const [notice, setNotice] = useNotice<NonNullable<Notice>>();

  const patch = (kind: CatalogKind, id: string, change: Record<string, unknown>) =>
    state.setData((current) => current && { ...current, [kind]: (current[kind] as { id: string }[]).map((item) => item.id === id ? { ...item, ...change } : item) } as AdminFullCatalog);

  const setVisible = async (kind: CatalogKind, id: string, isVisible: boolean) => {
    patch(kind, id, { isVisible });
    try { await setCatalogVisibility(kind, id, isVisible); setNotice({ tone: "ok", text: isVisible ? "Shown on the website." : "Hidden from the website." }); }
    catch (error) { patch(kind, id, { isVisible: !isVisible }); setNotice({ tone: "bad", text: (error as Error).message }); }
  };

  const setFeatured = async (id: string, isFeatured: boolean) => {
    patch("destinations", id, { isFeatured });
    try { await setDestinationFeatured(id, isFeatured); setNotice({ tone: "ok", text: isFeatured ? "Shown on the home page." : "Removed from the home page." }); }
    catch (error) { patch("destinations", id, { isFeatured: !isFeatured }); setNotice({ tone: "bad", text: (error as Error).message }); }
  };

  const remove = async (kind: CatalogKind, id: string, label: string) => {
    await deleteCatalogItem(kind, id);
    setNotice({ tone: "ok", text: `${label} deleted.` });
    await state.reload();
  };

  return { ...state, notice, setNotice, setVisible, setFeatured, remove };
}
