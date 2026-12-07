"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Slider } from "@/components/ui/Slider";
import {
  ACTIVITIES,
  ATMOSPHERES,
  BUDGET_RANGE,
  CATEGORIES,
  DEFAULT_PREFERENCE,
  DISTANCE_RANGE,
  FACILITIES,
} from "@/lib/constants";
import { rankPlaces } from "@/lib/matching";
import type { Category, Facility, UserPreference } from "@/lib/types";
import { cn, formatRupiahShort } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

interface FilterSheetProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
}

const CATEGORY_ICONS: Record<Category, string> = {
  cafe: "local_cafe",
  nongkrong: "groups",
  makan: "restaurant",
  wisata: "attractions",
  rekreasi: "park",
};

const FACILITY_ICONS: Record<Facility, string> = {
  ac: "ac_unit",
  wifi: "wifi",
  colokan: "power",
  outdoor: "deck",
  musholla: "mosque",
  parkir: "local_parking",
};

export function FilterSheet({ open, onOpenChange, onClose }: FilterSheetProps) {
  const prefs = useAppStore((s) => s.preferences);
  const places = useAppStore((s) => s.places);
  const query = useAppStore((s) => s.searchQuery);
  const userLocation = useAppStore((s) => s.userLocation);
  const setPreferences = useAppStore((s) => s.setPreferences);

  const [draft, setDraft] = useState<UserPreference>(prefs);

  const close = () => {
    onClose?.();
    onOpenChange?.(false);
  };

  const liveCount = useMemo(
    () => rankPlaces(places, draft, { query, origin: userLocation }).length,
    [places, draft, query, userLocation]
  );

  const patch = (p: Partial<UserPreference>) => setDraft((d) => ({ ...d, ...p }));
  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title="Filter & Preferensi"
      subtitle="Atur kriteria tempat sesuai kenyamananmu"
      footer={
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setDraft(DEFAULT_PREFERENCE)}
            className="tactile-pop flex items-center justify-center gap-1.5 rounded-full border border-[#c3c5d8]/60 dark:border-slate-800 bg-white dark:bg-[#121319] px-5 py-3 text-xs font-bold text-[#434655] dark:text-slate-300 hover:bg-[#f2f3ff] dark:hover:bg-[#191a24] transition-all"
            type="button"
          >
            <span className="material-symbols-outlined text-[17px]">restart_alt</span>
            <span>Reset</span>
          </button>
          <button
            onClick={() => {
              setPreferences(draft);
              close();
            }}
            className={cn(
              "tactile-pop flex-1 rounded-full py-3.5 px-4 text-xs font-extrabold text-white shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-1.5",
              liveCount > 0 ? "bg-[#003ec5] dark:bg-blue-600 hover:bg-[#1d55f0] dark:hover:bg-blue-500 shadow-blue-600/30" : "bg-slate-800 dark:bg-slate-850"
            )}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">check</span>
            <span>
              {liveCount > 0 ? `Terapkan (${liveCount} Tempat Cocok)` : "Terapkan (0 Tempat)"}
            </span>
          </button>
        </div>
      }
    >
      <div className="space-y-6 pt-2 pb-6 px-1">
        {/* 1. Kategori Tempat (Stitch 5-column grid) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#131b2e] dark:text-white">Kategori Tempat</h3>
            {draft.category && (
              <button
                onClick={() => patch({ category: null })}
                className="text-xs text-[#003ec5] dark:text-blue-400 font-semibold hover:underline"
              >
                Pilih Semua
              </button>
            )}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {CATEGORIES.map(({ value, label }) => {
              const active = draft.category === value;
              const icon = CATEGORY_ICONS[value] || "storefront";
              return (
                <motion.button
                  key={value}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => patch({ category: active ? null : value })}
                  className={cn(
                    "flex flex-col items-center justify-center p-2 rounded-2xl transition-all cursor-pointer",
                    active
                      ? "bg-[#003ec5] dark:bg-blue-600 text-white shadow-xs border border-[#003ec5] dark:border-blue-500"
                      : "bg-[#f2f3ff] dark:bg-[#121319] text-[#434655] dark:text-slate-300 hover:bg-[#eaedff] dark:hover:bg-[#191a24] border border-[#c3c5d8]/30 dark:border-slate-800"
                  )}
                >
                  <div
                    className={cn(
                      "w-9 h-9 rounded-full flex items-center justify-center mb-1 text-[18px]",
                      active ? "bg-white/20 text-white" : "bg-[#e2e7ff] dark:bg-[#1a1c29] text-[#003ec5] dark:text-blue-400"
                    )}
                  >
                    <span className="material-symbols-outlined text-[19px]">{icon}</span>
                  </div>
                  <span className="text-[11px] font-bold truncate max-w-full tracking-tight">{label}</span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* 2. Tujuan / Aktivitas (Stitch Pill Chips with Checkmark) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Tujuan / Aktivitas</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Pilih fokus utama</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ACTIVITIES.map(({ value, label }) => {
              const active = draft.activity === value;
              return (
                <motion.button
                  key={value}
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  onClick={() => patch({ activity: active ? null : value })}
                  className={cn(
                    "h-9 px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer tracking-tight",
                    active
                      ? "bg-[#003ec5] dark:bg-blue-600 text-white shadow-xs border border-[#003ec5] dark:border-blue-500 font-bold"
                      : "bg-[#f2f3ff] dark:bg-[#121319] text-[#434655] dark:text-slate-300 hover:bg-[#eaedff] dark:hover:bg-[#191a24] border border-[#c3c5d8]/40 dark:border-slate-800"
                  )}
                >
                  <span>{label}</span>
                  {active && (
                    <span className="material-symbols-outlined text-[15px]">check</span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* 3. Budget per Orang (Stitch Container Card) */}
        <section className="p-3.5 rounded-2xl bg-[#f2f3ff] dark:bg-[#0c0d12] border border-[#c3c5d8]/40 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">Budget per orang</span>
            <span className="text-xs font-extrabold tabular-nums text-[#003ec5] dark:text-blue-400 tracking-tight">
              Maks {formatRupiahShort(draft.maxBudget)}
            </span>
          </div>

          <Slider
            min={BUDGET_RANGE.min}
            max={BUDGET_RANGE.max}
            step={BUDGET_RANGE.step}
            value={draft.maxBudget}
            onChange={(v) => patch({ maxBudget: v })}
            ariaLabel="Maksimal budget per orang"
          />

          <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
            <span>{formatRupiahShort(BUDGET_RANGE.min)}</span>
            <span>{formatRupiahShort(Math.round((BUDGET_RANGE.min + BUDGET_RANGE.max) / 2))}</span>
            <span>{formatRupiahShort(BUDGET_RANGE.max)}+</span>
          </div>

          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
            {[25000, 50000, 80000, 150000, 250000].map((preset) => (
              <motion.button
                key={preset}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => patch({ maxBudget: preset })}
                className={cn(
                  "h-7 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer tracking-tight tabular-nums",
                  draft.maxBudget === preset
                    ? "bg-[#003ec5] dark:bg-blue-600 text-white shadow-2xs font-bold"
                    : "bg-white dark:bg-[#121319] text-[#434655] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1a1b24] border border-[#c3c5d8]/40 dark:border-slate-800"
                )}
              >
                {formatRupiahShort(preset)}
              </motion.button>
            ))}
          </div>
        </section>

        {/* 4. Radius Jarak (Stitch Container Card) */}
        <section className="p-3.5 rounded-2xl bg-[#f2f3ff] dark:bg-[#0c0d12] border border-[#c3c5d8]/40 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">Radius Jarak</span>
            <span className="text-xs font-extrabold tabular-nums text-[#003ec5] dark:text-blue-400 tracking-tight">
              Maks {draft.maxDistanceKm} km
            </span>
          </div>

          <Slider
            min={DISTANCE_RANGE.min}
            max={DISTANCE_RANGE.max}
            step={DISTANCE_RANGE.step}
            value={draft.maxDistanceKm}
            onChange={(v) => patch({ maxDistanceKm: v })}
            ariaLabel="Maksimal jarak dalam kilometer"
          />

          <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
            <span>{DISTANCE_RANGE.min} km</span>
            <span>{Math.round((DISTANCE_RANGE.min + DISTANCE_RANGE.max) / 2)} km</span>
            <span>{DISTANCE_RANGE.max} km</span>
          </div>

          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
            {[1, 3, 5, 10, 15].map((km) => (
              <motion.button
                key={km}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => patch({ maxDistanceKm: km })}
                className={cn(
                  "h-7 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer tracking-tight tabular-nums",
                  draft.maxDistanceKm === km
                    ? "bg-[#003ec5] dark:bg-blue-600 text-white shadow-2xs font-bold"
                    : "bg-white dark:bg-[#121319] text-[#434655] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1a1b24] border border-[#c3c5d8]/40 dark:border-slate-800"
                )}
              >
                {km} km
              </motion.button>
            ))}
          </div>
        </section>

        {/* 5. Suasana / Atmosphere */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Suasana yang Dicari</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Bisa pilih lebih dari 1</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ATMOSPHERES.map(({ value, label, emoji }) => {
              const active = draft.atmospheres.includes(value);
              return (
                <motion.button
                  key={value}
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  onClick={() => patch({ atmospheres: toggleIn(draft.atmospheres, value) })}
                  className={cn(
                    "h-8 px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer tracking-tight",
                    active
                      ? "bg-[#003ec5] dark:bg-blue-600 text-white shadow-xs border border-[#003ec5] dark:border-blue-500 font-bold"
                      : "bg-[#f2f3ff] dark:bg-[#121319] text-[#434655] dark:text-slate-300 hover:bg-[#eaedff] dark:hover:bg-[#191a24] border border-[#c3c5d8]/40 dark:border-slate-800"
                  )}
                >
                  <span>{emoji}</span>
                  <span>{label}</span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* 6. Fasilitas Wajib (Checklist Cards) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Fasilitas Wajib</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Kriteria wajib</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {FACILITIES.map(({ value, label }) => {
              const checked = draft.facilities.includes(value);
              const icon = FACILITY_ICONS[value] || "check_box";
              return (
                <motion.button
                  key={value}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => patch({ facilities: toggleIn(draft.facilities, value) })}
                  className={cn(
                    "flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer",
                    checked
                      ? "bg-[#dce1ff] dark:bg-blue-950/60 border-[#003ec5] dark:border-blue-700 text-[#003ec5] dark:text-blue-300 font-bold"
                      : "bg-white dark:bg-[#121319] border-[#c3c5d8]/40 dark:border-slate-800 text-[#434655] dark:text-slate-300 hover:bg-[#f2f3ff] dark:hover:bg-[#191a24]"
                  )}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="material-symbols-outlined text-[18px]">{icon}</span>
                    <span className="text-xs truncate tracking-tight">{label}</span>
                  </div>
                  <div
                    className={cn(
                      "w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0",
                      checked ? "bg-[#003ec5] dark:bg-blue-600 border-[#003ec5] dark:border-blue-500 text-white" : "border-[#c3c5d8] dark:border-slate-700"
                    )}
                  >
                    {checked && <span className="material-symbols-outlined text-[13px]">check</span>}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>
      </div>
    </BottomSheet>
  );
}
