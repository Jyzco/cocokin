"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/app-store";
import { cn, toDateKey } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Jelajah", icon: "explore" },
  { href: "/saved", label: "Rencana", icon: "calendar_today" },
  { href: "/manage", label: "Kelola", icon: "storefront" },
  { href: "/profile", label: "Akun", icon: "person" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const upcoming = useAppStore((s) => {
    const today = toDateKey(new Date());
    return s.plans.filter((p) => p.date >= today).length;
  });
  const pending = useAppStore((s) => s.places.filter((p) => p.verification === "pending").length);

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-3 left-1/2 z-50 flex h-16 w-[calc(100%-1.2rem)] max-w-[420px] -translate-x-1/2 items-center justify-around rounded-full border border-slate-200/80 bg-white/92 px-2 pb-safe shadow-[0_10px_35px_-8px_rgba(0,62,197,0.18)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0c0d12]/92 dark:shadow-[0_10px_35px_-8px_rgba(0,0,0,0.8)]"
    >
      {TABS.map(({ href, label, icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        const badge = href === "/saved" ? upcoming : href === "/manage" ? pending : 0;

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "relative flex items-center justify-center py-2 px-3 rounded-full transition-colors active:scale-95",
              active ? "text-white font-bold" : "text-slate-500 hover:text-[#003ec5] dark:text-slate-400 dark:hover:text-white"
            )}
            aria-current={active ? "page" : undefined}
          >
            {active && (
              <motion.div
                layoutId="activeTabPill"
                className="absolute inset-0 rounded-full bg-[#1d55f0] dark:bg-blue-600 shadow-md shadow-blue-600/35"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
              />
            )}

            <motion.span
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              className="relative z-10 flex items-center gap-1.5"
            >
              <span
                className={cn(
                  "material-symbols-outlined text-[19px] transition-transform",
                  active && "scale-105"
                )}
                style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                aria-hidden="true"
              >
                {icon}
              </span>
              <span className="text-[11px] font-semibold tracking-tight">{label}</span>
            </motion.span>

            {badge > 0 && !active && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 25 }}
                className="absolute -top-1 right-1 z-20 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold tabular-nums text-white ring-2 ring-white dark:ring-[#0c0d12] shadow-xs"
              >
                {badge}
              </motion.span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
