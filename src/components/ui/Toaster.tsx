"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { useToast } from "@/store/app-store";
import { cn } from "@/lib/utils";

export function Toaster() {
  const toasts = useToast((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed top-4 left-1/2 z-[80] flex w-full max-w-[420px] -translate-x-1/2 flex-col items-center gap-2 px-4"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => {
          const Icon = t.tone === "success" ? CheckCircle2 : t.tone === "error" ? AlertCircle : Info;
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 450, damping: 28 }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-black/90 dark:bg-[#161722]/95 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_12px_36px_rgba(0,0,0,0.35)] backdrop-blur-xl border border-white/20 dark:border-white/10 tracking-tight"
              role="status"
            >
              <div
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                  t.tone === "success"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : t.tone === "error"
                    ? "bg-rose-500/20 text-rose-400"
                    : "bg-blue-500/20 text-blue-400"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
              </div>
              <span className="leading-tight">{t.message}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
