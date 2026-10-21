"use client";

import { motion } from "framer-motion";
import { SearchX, SlidersHorizontal, Wand2, RotateCcw } from "lucide-react";
import type { Relaxation } from "@/lib/matching";

interface EmptyStateProps {
  relaxations: Relaxation[];
  onApply: (r: Relaxation) => void;
  onOpenFilter: () => void;
  onReset: () => void;
}

/** "No suitable places found" fallback with one-tap preference relaxations. */
export function EmptyState({ relaxations, onApply, onOpenFilter, onReset }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl bg-white dark:bg-[#0c0d12] p-6 text-center border border-slate-200/80 dark:border-slate-800 shadow-sm"
    >
      <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/50">
        <SearchX className="h-9 w-9 text-[#003ec5] dark:text-blue-400" />
      </div>
      <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Belum ada tempat yang cocok</h3>
      <p className="mx-auto mt-1 max-w-[280px] text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Kriteria pencarian belum menemukan hasil yang pas. Coba longgarkan filter atau pilih rekomendasi di bawah ini:
      </p>

      {relaxations.length > 0 && (
        <div className="mt-5 space-y-2 text-left">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-400 uppercase">
            <Wand2 className="h-3.5 w-3.5 text-[#003ec5] dark:text-blue-400" /> Saran Cepat
          </p>
          {relaxations.slice(0, 3).map((r) => (
            <button
              key={r.id}
              onClick={() => onApply(r)}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#f2f3ff] dark:bg-[#121319] px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:border-[#003ec5] dark:hover:border-blue-500 hover:bg-[#eaedff] dark:hover:bg-[#191a24] tactile-pop"
            >
              <span>{r.label}</span>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                +{r.gained} tempat
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 flex gap-2">
        <button
          onClick={onReset}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 py-3 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors tactile-pop"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
        <button
          onClick={onOpenFilter}
          className="flex flex-[2] items-center justify-center gap-1.5 rounded-full bg-[#003ec5] dark:bg-blue-600 hover:bg-[#1d55f0] dark:hover:bg-blue-500 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition-all tactile-pop"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Ubah Filter
        </button>
      </div>
    </motion.div>
  );
}
