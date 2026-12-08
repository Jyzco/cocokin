"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppStore } from "@/store/app-store";
import { cn, toDateKey } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Jelajah", icon: "explore" },
  { href: "/saved", label: "Rencana", icon: "calendar_today" },
  { href: "/manage", label: "Kelola", icon: "storefront" },
  { href: "/profile", label: "Akun", icon: "person" },
] as const;

export function BottomNav({ hideOnDesktop = false }: { hideOnDesktop?: boolean }) {
  const pathname = usePathname();
  const upcoming = useAppStore((s) => {
    const today = toDateKey(new Date());
    return s.plans.filter((p) => p.date >= today).length;
  });
  const pending = useAppStore((s) => s.places.filter((p) => p.verification === "pending").length);

  return (
    <nav
      aria-label="Navigasi Utama"
      className={cn(
        "no-print fixed bottom-3 left-1/2 z-50 flex min-h-[60px] w-[calc(100%-1.5rem)] max-w-[406px] -translate-x-1/2 items-center justify-between gap-1 rounded-2xl border border-[#e4ded4] bg-[#ffffff]/95 px-2 py-1.5 pb-safe shadow-md backdrop-blur-md dark:border-[#2e2a24] dark:bg-[#1a1815]/95",
        hideOnDesktop && "lg:hidden"
      )}
    >
      {TABS.map(({ href, label, icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        const badge = href === "/saved" ? upcoming : href === "/manage" ? pending : 0;

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "relative flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 transition-colors tactile-pop",
              active
                ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                : "text-[#5c554d] hover:text-[#1c1917] hover:bg-[#efece6] dark:text-[#a89f94] dark:hover:text-[#f5f1eb] dark:hover:bg-[#24211d]"
            )}
            aria-current={active ? "page" : undefined}
          >
            <span
              className="material-symbols-outlined text-[19px]"
              style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
              aria-hidden="true"
            >
              {icon}
            </span>
            <span className="text-[11px] font-semibold tracking-tight">{label}</span>

            {badge > 0 && !active && (
              <span className="absolute -top-1 right-1 z-10 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#b84a32] px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-white dark:ring-[#1a1815]">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
