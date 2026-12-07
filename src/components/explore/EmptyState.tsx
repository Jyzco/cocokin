"use client";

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
    <div className="rounded-2xl bg-white dark:bg-[#1a1815] p-6 text-center border border-[#e4ded4] dark:border-[#2e2a24]">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fdf4f1] dark:bg-[#24211d]">
        <span className="material-symbols-outlined text-[32px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
          search_off
        </span>
      </div>
      <h3 className="text-lg font-bold text-[#1c1917] dark:text-[#f5f1eb] tracking-tight">
        Belum ada tempat yang cocok
      </h3>
      <p className="mx-auto mt-1 max-w-[290px] text-xs text-[#5c554d] dark:text-[#a89f94] leading-relaxed">
        Filter pencarian saat ini belum menemukan hasil yang pas. Longgarkan salah satu syarat atau pilih saran cepat di bawah.
      </p>

      {relaxations.length > 0 && (
        <div className="mt-5 space-y-2 text-left">
          <p className="text-xs font-bold text-[#5c554d] dark:text-[#a89f94]">Saran Penyesuaian Cepat</p>
          {relaxations.slice(0, 3).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onApply(r)}
              className="flex w-full min-h-[44px] items-center justify-between rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] bg-[#f7f4ef] dark:bg-[#24211d] px-4 py-2.5 text-xs font-semibold text-[#1c1917] dark:text-[#f5f1eb] transition hover:border-[#b84a32] dark:hover:border-[#e06b51] tactile-pop"
            >
              <span>{r.label}</span>
              <span className="rounded-lg bg-[#e6f4ec] dark:bg-[#143324] px-2.5 py-0.5 text-[11px] font-bold text-[#2a6f4e] dark:text-[#52b788]">
                +{r.gained} tempat
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={onReset}
          className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] py-2.5 text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] hover:bg-[#efece6] dark:hover:bg-[#24211d] transition-colors tactile-pop"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">restart_alt</span>
          <span>Reset</span>
        </button>
        <button
          type="button"
          onClick={onOpenFilter}
          className="flex flex-[2] min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#b84a32] hover:bg-[#9e3c27] dark:bg-[#e06b51] dark:text-[#11100e] py-2.5 text-xs font-bold text-white transition-colors tactile-pop"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">tune</span>
          <span>Ubah Filter</span>
        </button>
      </div>
    </div>
  );
}
