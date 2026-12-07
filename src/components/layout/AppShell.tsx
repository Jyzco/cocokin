"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAppStore } from "@/store/app-store";
import { BottomNav } from "./BottomNav";
import { Toaster } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils";

/**
 * Mobile-first editorial app frame (430px centered column on warm stone backdrop; full width on reports print view).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const theme = useAppStore((s) => s.settings?.theme);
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
    <div className="relative flex min-h-dvh justify-center bg-[#eae4da] dark:bg-[#0a0908] text-[#1c1917] dark:text-[#f5f1eb] antialiased selection:bg-[#b84a32] selection:text-white overflow-x-hidden transition-colors duration-200">
      <div
        className={cn(
          "print-full relative flex min-h-dvh w-full flex-col bg-[#f7f4ef] dark:bg-[#11100e] border-x border-[#e4ded4] dark:border-[#2e2a24] shadow-sm overflow-x-hidden transition-colors duration-200",
          isReportPage ? "max-w-[920px]" : "max-w-[430px]"
        )}
      >
        <main className={cn("flex-1", !hideNav && "pb-24")}>
          {hasHydrated ? children : <Splash />}
        </main>
        {!hideNav && <BottomNav />}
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
