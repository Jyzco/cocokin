"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAppStore, useToast } from "@/store/app-store";
import { BottomNav } from "./BottomNav";
import { DesktopHeader } from "./DesktopHeader";
import { Toaster } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils";

/**
 * Adaptive AppShell:
 * - "auto" (default): mobile-first 430px/768px below `lg`, expanding into full-width editorial desktop layout at `lg:`.
 * - "mobile": locked 430px phone preview centered on desktop with a quick button to restore Desktop View.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const theme = useAppStore((s) => s.settings?.theme);
  const layoutMode = useAppStore((s) => s.settings?.layoutMode ?? "auto");
  const toggleLayoutMode = useAppStore((s) => s.toggleLayoutMode);
  const toast = useToast((s) => s.show);

  const desktopEnabled = layoutMode !== "mobile";
  const isReportPage = pathname.startsWith("/reports");
  const hideNav = pathname.startsWith("/place/") || isReportPage;

  useEffect(() => {
    void useAppStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  return (
    <div
      className={cn(
        "relative flex min-h-dvh justify-center bg-[#eae4da] dark:bg-[#0a0908] text-[#1c1917] dark:text-[#f5f1eb] antialiased selection:bg-[#b84a32] selection:text-white overflow-x-hidden transition-colors duration-200",
        desktopEnabled && "lg:bg-[#f7f4ef] dark:lg:bg-[#11100e]"
      )}
    >
      {!desktopEnabled && (
        <button
          type="button"
          onClick={() => {
            toggleLayoutMode();
            toast("Tampilan Desktop diaktifkan", "success");
          }}
          className="no-print hidden lg:inline-flex fixed top-4 right-4 z-50 min-h-[44px] items-center gap-2 rounded-xl bg-[#b84a32] dark:bg-[#e06b51] hover:bg-[#9e3c27] text-white dark:text-[#11100e] px-4 py-2 text-xs font-bold shadow-md transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">desktop_windows</span>
          <span>Tampilan Desktop</span>
        </button>
      )}

      <div
        className={cn(
          "print-full relative flex min-h-dvh w-full flex-col bg-[#f7f4ef] dark:bg-[#11100e] border-x border-[#e4ded4] dark:border-[#2e2a24] shadow-sm overflow-x-hidden transition-colors duration-200",
          desktopEnabled
            ? isReportPage
              ? "max-w-[920px] lg:max-w-none lg:border-x-0 lg:shadow-none lg:overflow-x-visible"
              : "max-w-[430px] md:max-w-[768px] lg:max-w-none lg:border-x-0 lg:shadow-none lg:overflow-x-visible"
            : isReportPage
            ? "max-w-[920px]"
            : "max-w-[430px]"
        )}
      >
        {desktopEnabled && <DesktopHeader />}
        <main className={cn("flex-1", !hideNav && (desktopEnabled ? "pb-24 lg:pb-12" : "pb-24"))}>
          {hasHydrated ? children : <Splash />}
        </main>
        {!hideNav && <BottomNav hideOnDesktop={desktopEnabled} />}
        <Toaster />
      </div>
    </div>
  );
}

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#f7f4ef] dark:bg-[#11100e]">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#b84a32] text-white font-extrabold text-xl tracking-tight">
        C
      </div>
      <div className="text-center">
        <p className="text-base font-extrabold text-[#1c1917] dark:text-[#f5f1eb] tracking-tight">
          Cocok<span className="text-[#b84a32] dark:text-[#e06b51]">In</span>
        </p>
        <p className="text-xs font-medium text-[#5c554d] dark:text-[#a89f94] mt-0.5">
          Memuat preferensi dan daftar tempat...
        </p>
      </div>
    </div>
  );
}
