"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { handleImageError } from "@/lib/imageFallback";

export interface SidebarNavItem {
  id: string;
  label: string;
  badge?: string | number;
}

interface WorkspaceSidebarProps {
  workspaceLabel: string;
  items: SidebarNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function WorkspaceSidebar({
  workspaceLabel,
  items,
  activeId,
  onSelect,
}: WorkspaceSidebarProps) {
  const { user, logout } = useAuth();

  return (
    <aside className="flex w-full flex-col justify-between bg-[#0c0f12] text-[#d8e3e2] lg:min-h-screen lg:w-64 lg:shrink-0">
      <div>
        {/* Brand Header */}
        <div className="border-b border-white/10 px-6 py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/images/logo.jpeg" alt="Lanka Trip Studio" onError={handleImageError} className="h-8 w-8 rounded-lg object-contain" />
            <div className="leading-none">
              <span className="block text-xs font-extrabold tracking-widest text-white uppercase">
                Lanka Trip
              </span>
              <span className="block text-[10px] font-semibold tracking-widest text-[#b6fce1] uppercase">
                Studio
              </span>
            </div>
          </Link>
          <p className="mt-4 text-[10px] font-bold tracking-widest text-[#d8e3e2]/55 uppercase">
            {workspaceLabel}
          </p>
        </div>

        {/* Section Tabs */}
        <nav className="flex gap-1.5 overflow-x-auto px-3 py-4 lg:flex-col lg:gap-1">
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`flex items-center justify-between whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? "bg-[#1c242b] text-[#f6ff52]"
                    : "text-[#d8e3e2]/75 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      active
                        ? "bg-[#f6ff52] text-[#0c0f12]"
                        : "bg-white/10 text-[#b6fce1]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Switcher & Sign Out */}
      <div className="border-t border-white/10 p-4 text-xs">
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Link
            href="/"
            className="rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#d8e3e2]/80 hover:text-white"
          >
            ← Traveler Site
          </Link>
          {user?.roles.includes("Admin") && (
            <Link
              href="/admin"
              className="rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#b6fce1]"
            >
              Admin
            </Link>
          )}
          {user?.roles.some((r) => r === "Finance" || r === "Admin") && (
            <Link
              href="/finance"
              className="rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#b6fce1]"
            >
              Finance
            </Link>
          )}
        </div>

        {user && (
          <div className="flex items-center justify-between rounded-xl bg-[#1c242b] px-3 py-2.5">
            <div className="truncate pr-2">
              <p className="truncate text-[11px] font-bold text-white">
                {user.email}
              </p>
              <p className="text-[10px] text-[#b6fce1]">
                {user.roles.join(", ")}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-[#f6ff52]"
            >
              Exit
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
