"use client";

import { motion } from "framer-motion";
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
    if (!isDark) {
      toast("Mode Gelap OLED diaktifkan 🌙", "default");
    } else {
      toast("Mode Terang diaktifkan ☀️", "default");
    }
  };

  if (variant === "pill") {
    return (
      <div
        className={cn(
          "inline-flex items-center p-1 rounded-full bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/40 dark:border-slate-800 shadow-2xs transition-colors",
          className
        )}
      >
        <button
          type="button"
          onClick={() => {
            if (isDark) {
              toggleTheme();
              toast("Mode Terang diaktifkan ☀️", "default");
            }
          }}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all tactile-pop",
            !isDark
              ? "bg-white text-[#003ec5] shadow-xs"
              : "text-[#747687] hover:text-[#131b2e] dark:text-slate-400 dark:hover:text-white"
          )}
          aria-label="Mode Terang"
        >
          <span className="material-symbols-outlined text-[16px] text-amber-500">light_mode</span>
          <span>Terang</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (!isDark) {
              toggleTheme();
              toast("Mode Gelap OLED diaktifkan 🌙", "default");
            }
          }}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all tactile-pop",
            isDark
              ? "bg-[#1f202c] text-blue-400 shadow-xs"
              : "text-[#747687] hover:text-[#131b2e] dark:text-slate-400 dark:hover:text-white"
          )}
          aria-label="Mode Gelap"
        >
          <span className="material-symbols-outlined text-[16px] text-blue-400">dark_mode</span>
          <span>Gelap</span>
        </button>
      </div>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.88 }}
      onClick={handleToggle}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={isDark ? "Beralih ke Mode Terang (Light)" : "Beralih ke Mode Gelap (OLED Dark)"}
      className={cn(
        "relative w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs tactile-pop shrink-0",
        isDark
          ? "bg-[#121319] hover:bg-[#1a1b24] text-amber-400 border border-slate-850 ring-1 ring-white/10"
          : "bg-[#f2f3ff] hover:bg-[#eaedff] text-slate-700 border border-[#c3c5d8]/40",
        className
      )}
    >
      <motion.span
        key={isDark ? "dark" : "light"}
        initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="material-symbols-outlined text-[18px]"
      >
        {isDark ? "light_mode" : "dark_mode"}
      </motion.span>
    </motion.button>
  );
}
