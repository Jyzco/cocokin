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
              className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-[#1c1917] dark:bg-[#24211d] px-4 py-2.5 text-xs font-semibold text-[#f5f1eb] shadow-lg border border-white/15 tracking-tight"
              role="status"
            >
              <div
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-lg",
                  t.tone === "success"
                    ? "bg-[#2a6f4e]/30 text-[#52b788]"
                    : t.tone === "error"
                    ? "bg-[#b84a32]/30 text-[#e06b51]"
                    : "bg-white/15 text-[#f5f1eb]"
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
