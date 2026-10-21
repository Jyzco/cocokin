"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

/** Mobile bottom sheet (shadcn "Drawer"-like) built on Framer Motion. */
export function BottomSheet({ open, onClose, title, subtitle, children, footer, className }: BottomSheetProps) {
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
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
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
              "relative flex max-h-[92dvh] w-full max-w-[440px] flex-col rounded-t-[28px] bg-white dark:bg-[#0c0d12] border-t border-transparent dark:border-white/10 shadow-2xl",
              className
            )}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
          >
            <div className="flex justify-center pt-3 pb-1">
              <span className="h-1.5 w-11 rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>
            {(title || subtitle) && (
              <div className="flex items-start justify-between gap-3 px-5 pt-1 pb-3">
                <div>
                  {title && <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>}
                  {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
                </div>
                <button
                  onClick={onClose}
                  className="rounded-full bg-slate-100 dark:bg-[#191a23] p-2 text-slate-500 dark:text-slate-400 transition hover:bg-slate-200 dark:hover:bg-[#252632]"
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
            {footer && <div className="pb-safe border-t border-slate-100 dark:border-slate-800/80 px-5 pt-3 pb-4 bg-white dark:bg-[#0c0d12]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
