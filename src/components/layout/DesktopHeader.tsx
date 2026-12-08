"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LocationModal } from "@/components/explore/LocationModal";
import { SmartImage } from "@/components/ui/SmartImage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useWeather } from "@/lib/use-weather";
import { cn, toDateKey } from "@/lib/utils";
import { DEFAULT_AVATAR_URL, useAppStore, useToast } from "@/store/app-store";

const NAV_ITEMS = [
  { href: "/", label: "Jelajah", icon: "explore" },
  { href: "/saved", label: "Rencana", icon: "calendar_today" },
  { href: "/manage", label: "Kelola", icon: "storefront" },
  { href: "/reports", label: "Laporan", icon: "description" },
  { href: "/profile", label: "Akun", icon: "person" },
] as const;

export function DesktopHeader() {
  const pathname = usePathname();
  const userLocation = useAppStore((s) => s.userLocation);
  const profile = useAppStore((s) => s.profile);
  const toggleLayoutMode = useAppStore((s) => s.toggleLayoutMode);
  const upcoming = useAppStore((s) => {
    const today = toDateKey(new Date());
    return s.plans.filter((p) => p.date >= today).length;
  });
  const pending = useAppStore((s) => s.places.filter((p) => p.verification === "pending").length);
  const toast = useToast((s) => s.show);

  const { weather } = useWeather(userLocation.lat, userLocation.lng);
  const [locationOpen, setLocationOpen] = useState(false);

  const handleSwitchMobile = () => {
    toggleLayoutMode();
    toast("Beralih ke Tampilan Mobile", "default");
  };

  return (
    <>
      <header className="no-print hidden lg:block sticky top-0 z-40 bg-[#f7f4ef]/95 dark:bg-[#11100e]/95 backdrop-blur-md border-b border-[#e4ded4] dark:border-[#2e2a24] transition-colors">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Location + Live Weather */}
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-extrabold text-base tracking-tight">
                C
              </span>
              <span className="text-xl font-extrabold text-[#1c1917] dark:text-[#f5f1eb] tracking-tight">
                Cocok<span className="text-[#b84a32] dark:text-[#e06b51]">In</span>
              </span>
            </Link>

            <span className="h-5 w-px bg-[#e4ded4] dark:bg-[#2e2a24] shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setLocationOpen(true)}
              className="flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl bg-[#efece6] hover:bg-[#e4ded4] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb] text-xs font-semibold transition-colors min-w-0 max-w-[220px]"
              aria-label="Ubah lokasi pencarian"
            >
              <span className="material-symbols-outlined text-[16px] text-[#b84a32] dark:text-[#e06b51] shrink-0" aria-hidden="true">
                near_me
              </span>
              <span className="truncate">{userLocation.label.split(",")[0]}</span>
              <span className="material-symbols-outlined text-[15px] text-[#5c554d] dark:text-[#a89f94] shrink-0" aria-hidden="true">
                expand_more
              </span>
            </button>

            {weather && (
              <span
                title={`Cuaca sekitar ${userLocation.label.split(",")[0]}: ${weather.temperatureC} C ${weather.label}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] px-3 py-2 text-xs font-semibold text-[#5c554d] dark:text-[#a89f94] tabular-nums shrink-0"
              >
                <span className="material-symbols-outlined text-[15px] text-[#c27d23] dark:text-[#e9a84c]" aria-hidden="true">
                  {weather.icon}
                </span>
                <span>
                  {weather.temperatureC}°C · {weather.label}
                </span>
              </span>
            )}
          </div>

          {/* Center: Desktop Nav Links */}
          <nav aria-label="Navigasi Desktop" className="flex items-center gap-1">
            {NAV_ITEMS.map(({ href, label, icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              const badge = href === "/saved" ? upcoming : href === "/manage" ? pending : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors",
                    active
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e]"
                      : "text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb] hover:bg-[#efece6] dark:hover:bg-[#24211d]"
                  )}
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    {icon}
                  </span>
                  <span>{label}</span>
                  {badge > 0 && (
                    <span
                      className={cn(
                        "ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-md px-1 text-[10px] font-extrabold tabular-nums",
                        active
                          ? "bg-white/25 text-white dark:bg-[#11100e]/25 dark:text-[#11100e]"
                          : "bg-[#b84a32] text-white dark:bg-[#e06b51] dark:text-[#11100e]"
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Mode Mobile Switch + Theme Toggle + Avatar */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSwitchMobile}
              className="min-h-[44px] px-3 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] inline-flex items-center gap-1.5 transition-colors"
              title="Pratinjau dalam bingkai Mobile 430px"
            >
              <span className="material-symbols-outlined text-[17px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                smartphone
              </span>
              <span>Mode Mobile</span>
            </button>

            <ThemeToggle variant="icon" />

            <Link
              href="/profile"
              title="Akun & Pengaturan"
              aria-label="Buka Profil dan Pengaturan"
              className="w-11 h-11 rounded-xl overflow-hidden border border-[#e4ded4] dark:border-[#2e2a24] hover:border-[#b84a32] transition-colors shrink-0"
            >
              <SmartImage
                src={profile?.avatarUrl || DEFAULT_AVATAR_URL}
                alt={profile?.name || "Profil"}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </Link>
          </div>
        </div>
      </header>

      <LocationModal open={locationOpen} onOpenChange={setLocationOpen} />
    </>
  );
}
