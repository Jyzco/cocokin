"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChipProps {
  selected?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
  size?: "sm" | "md";
  className?: string;
  showCheck?: boolean;
}

export function Chip({ selected, onClick, children, icon, size = "md", className, showCheck }: ChipProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition-colors",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-3.5 py-2 text-sm",
        selected
          ? "border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-600/25"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300",
        className
      )}
    >
      {showCheck && selected ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : icon}
      {children}
    </motion.button>
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600",
        className
      )}
    >
      {children}
    </span>
  );
}
