"use client";

import { useAppStore, useToast } from "@/store/app-store";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  variant?: "icon" | "pill" | "minimal";
  className?: string;
}

export function ThemeToggle({ variant = "icon", className }: ThemeToggleProps) {
  const theme = useAppStore((s) => s.settings?.theme ?? "light");
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const toast = useToast((s) => s.show);

  const isDark = theme === "dark";

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleTheme();
    toast(!isDark ? "Mode gelap diaktifkan" : "Mode terang diaktifkan", "default");
  };

  if (variant === "pill") {
    return (
      <div
        className={cn(
          "inline-flex items-center p-1 rounded-xl bg-[#efece6] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] transition-colors",
          className
        )}
      >
        <button
          type="button"
          onClick={() => {
            if (isDark) {
              toggleTheme();
              toast("Mode terang diaktifkan", "default");
            }
          }}
          className={cn(
            "flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors tactile-pop",
            !isDark
              ? "bg-white text-[#b84a32] shadow-2xs"
              : "text-[#5c554d] hover:text-[#1c1917] dark:text-[#a89f94] dark:hover:text-[#f5f1eb]"
          )}
          aria-label="Mode Terang"
        >
          <span className="material-symbols-outlined text-[16px] text-[#c27d23]" aria-hidden="true">light_mode</span>
          <span>Terang</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (!isDark) {
              toggleTheme();
              toast("Mode gelap diaktifkan", "default");
            }
          }}
          className={cn(
            "flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors tactile-pop",
            isDark
              ? "bg-[#1a1815] text-[#e06b51] shadow-2xs"
              : "text-[#5c554d] hover:text-[#1c1917] dark:text-[#a89f94] dark:hover:text-[#f5f1eb]"
          )}
          aria-label="Mode Gelap"
        >
          <span className="material-symbols-outlined text-[16px] text-[#e06b51]" aria-hidden="true">dark_mode</span>
          <span>Gelap</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
      className={cn(
        "relative min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors tactile-pop shrink-0",
        isDark
          ? "bg-[#24211d] hover:bg-[#2e2a24] text-[#e9a84c] border border-[#2e2a24]"
          : "bg-[#efece6] hover:bg-[#e4ded4] text-[#5c554d] border border-[#e4ded4]",
        className
      )}
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {isDark ? "light_mode" : "dark_mode"}
      </span>
    </button>
  );
}
