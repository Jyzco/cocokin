"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

/** Responsive Drawer on mobile / centered Modal dialog on desktop. */
export function BottomSheet({ open, onClose, title, subtitle, children, footer, className }: BottomSheetProps) {
  const desktopEnabled = useAppStore((s) => (s.settings?.layoutMode ?? "auto") !== "mobile");
  const isDesktopViewport =
    desktopEnabled &&
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 1024px)").matches;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={cn(
            "fixed inset-0 z-[60] flex items-end justify-center",
            desktopEnabled && "lg:items-center lg:p-6"
          )}
        >
          <motion.div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={cn(
              "relative flex max-h-[92dvh] w-full max-w-[430px] flex-col rounded-t-[24px] bg-white dark:bg-[#1a1815] border-t border-[#e4ded4] dark:border-[#2e2a24] shadow-2xl overflow-hidden",
              desktopEnabled && "lg:max-w-[560px] lg:max-h-[86dvh] lg:rounded-2xl lg:border",
              className
            )}
            initial={isDesktopViewport ? { opacity: 0, scale: 0.97 } : { y: "100%" }}
            animate={isDesktopViewport ? { opacity: 1, scale: 1 } : { y: 0 }}
            exit={isDesktopViewport ? { opacity: 0, scale: 0.97 } : { y: "100%" }}
            transition={
              isDesktopViewport
                ? { duration: 0.14, ease: "easeOut" }
                : { type: "spring", stiffness: 380, damping: 38 }
            }
            drag={isDesktopViewport ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (!isDesktopViewport && (info.offset.y > 120 || info.velocity.y > 600)) onClose();
            }}
          >
            <div className={cn("flex justify-center pt-3 pb-1", desktopEnabled && "lg:hidden")}>
              <span className="h-1.5 w-11 rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>
            {(title || subtitle) && (
              <div className="flex items-start justify-between gap-3 px-5 pt-4 lg:pt-4 pb-3 border-b border-[#efece6] dark:border-[#2e2a24]">
                <div>
                  {title && <h2 className="text-lg font-bold text-[#1c1917] dark:text-[#f5f1eb]">{title}</h2>}
                  {subtitle && <p className="mt-0.5 text-xs text-[#5c554d] dark:text-[#a89f94]">{subtitle}</p>}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] transition hover:bg-[#e4ded4] dark:hover:bg-[#2e2a24]"
                  aria-label="Tutup"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div
              className="no-scrollbar flex-1 overflow-y-auto px-5 pb-4"
              onPointerDown={(e) => e.stopPropagation()}
            >
              {children}
            </div>
            {footer && (
              <div className="pb-safe border-t border-[#e4ded4] dark:border-[#2e2a24] px-5 pt-3 pb-4 bg-white dark:bg-[#1a1815]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
