"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAppStore } from "@/store/app-store";
import { BottomNav } from "./BottomNav";
import { Toaster } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils";

/**
 * Mobile-first app frame with Stitch UI specs (412-430px canvas, smooth backdrop).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const theme = useAppStore((s) => s.settings?.theme);
  const hideNav = pathname.startsWith("/place/");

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
    <div className="relative flex min-h-dvh justify-center bg-[#f4f5f8] dark:bg-[#050608] text-slate-900 dark:text-white antialiased selection:bg-blue-600 selection:text-white overflow-x-hidden transition-colors duration-300">
      {/* Ambient background glow for desktop showcase viewports */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden md:block overflow-hidden"
      >
        <div className="absolute top-1/4 left-1/2 -translate-x-[420px] w-96 h-96 rounded-full bg-blue-500/10 dark:bg-blue-600/10 blur-3xl animate-pulse" />
        <div className="absolute bottom-1/3 left-1/2 translate-x-[120px] w-96 h-96 rounded-full bg-indigo-500/10 dark:bg-indigo-600/10 blur-3xl animate-pulse" />
      </div>

      <div className="relative flex min-h-dvh w-full max-w-[430px] flex-col bg-[#fafafa] dark:bg-[#07090e] shadow-[0_12px_45px_-10px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_50px_-10px_rgba(0,0,0,0.8)] border-x border-slate-200/60 dark:border-white/5 overflow-x-hidden transition-colors duration-200">
        <main className={cn(!hideNav && "pb-24")}>{hasHydrated ? children : <Splash />}</main>
        {!hideNav && <BottomNav />}
        <Toaster />
      </div>
    </div>
  );
}

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#fafafa] dark:bg-[#07090e]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" className="h-16 w-16 animate-pulse rounded-2xl shadow-lg shadow-blue-600/20" />
      <div className="text-center">
        <h2 className="text-base font-extrabold text-blue-600 dark:text-blue-400 tracking-tight">CocokIn</h2>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Mencari tempat paling cocok…</p>
      </div>
    </div>
  );
}
