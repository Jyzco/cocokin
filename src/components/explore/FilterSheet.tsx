"use client";

import { useMemo, useState } from "react";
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
      title="Filter Preferensi & Rekomendasi"
      subtitle="Sesuaikan budget, jarak, suasana, dan fasilitas tempat"
      footer={
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setDraft(DEFAULT_PREFERENCE)}
            className="tactile-pop flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#24211d] px-4 py-2.5 text-xs font-bold text-[#5c554d] dark:text-[#f5f1eb] hover:bg-[#efece6] dark:hover:bg-[#2e2a24] transition-colors"
            type="button"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">restart_alt</span>
            <span>Reset</span>
          </button>
          <button
            onClick={() => {
              setPreferences(draft);
              close();
            }}
            className={cn(
              "tactile-pop flex-1 min-h-[44px] rounded-xl py-2.5 px-4 text-xs font-bold text-white transition-colors flex items-center justify-center gap-1.5",
              liveCount > 0
                ? "bg-[#b84a32] hover:bg-[#9e3c27] dark:bg-[#e06b51] dark:text-[#11100e]"
                : "bg-[#5c554d] dark:bg-[#2e2a24]"
            )}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check</span>
            <span>
              {liveCount > 0 ? `Terapkan (${liveCount} Tempat Cocok)` : "Terapkan (0 Tempat)"}
            </span>
          </button>
        </div>
      }
    >
      <div className="space-y-6 pt-2 pb-6 px-1">
        {/* 1. Kategori Tempat */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1c1917] dark:text-[#f5f1eb]">Kategori Tempat</h3>
            {draft.category && (
              <button
                type="button"
                onClick={() => patch({ category: null })}
                className="min-h-[36px] px-2 text-xs text-[#b84a32] dark:text-[#e06b51] font-semibold hover:underline"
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
                <button
                  key={value}
                  type="button"
                  onClick={() => patch({ category: active ? null : value })}
                  className={cn(
                    "flex min-h-[64px] flex-col items-center justify-center p-2 rounded-xl transition-colors tactile-pop",
                    active
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border border-transparent"
                      : "bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:bg-[#e4ded4] dark:hover:bg-[#2e2a24] border border-[#e4ded4] dark:border-[#2e2a24]"
                  )}
                >
                  <span className="material-symbols-outlined text-[19px] mb-1" aria-hidden="true">{icon}</span>
                  <span className="text-[11px] font-bold truncate max-w-full tracking-tight">{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Jenis Aktivitas */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1c1917] dark:text-[#f5f1eb]">Jenis Aktivitas</h3>
            <span className="text-[11px] text-[#5c554d] dark:text-[#a89f94] font-medium">Pilih fokus utama</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ACTIVITIES.map(({ value, label }) => {
              const active = draft.activity === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => patch({ activity: active ? null : value })}
                  className={cn(
                    "min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors tactile-pop",
                    active
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                      : "bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:bg-[#e4ded4] dark:hover:bg-[#2e2a24] border border-[#e4ded4] dark:border-[#2e2a24]"
                  )}
                >
                  <span>{label}</span>
                  {active && <span className="material-symbols-outlined text-[15px]" aria-hidden="true">check</span>}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Budget Maksimal per Orang */}
        <section className="p-3.5 rounded-2xl bg-[#efece6] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Budget Maksimal / Orang</span>
            <span className="text-xs font-extrabold tabular-nums text-[#b84a32] dark:text-[#e06b51]">
              {formatRupiahShort(draft.maxBudget)}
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

          <div className="flex justify-between text-[10px] text-[#5c554d] dark:text-[#a89f94] font-semibold tabular-nums">
            <span>{formatRupiahShort(BUDGET_RANGE.min)}</span>
            <span>{formatRupiahShort(Math.round((BUDGET_RANGE.min + BUDGET_RANGE.max) / 2))}</span>
            <span>{formatRupiahShort(BUDGET_RANGE.max)}+</span>
          </div>

          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
            {[25000, 50000, 80000, 150000, 250000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => patch({ maxBudget: preset })}
                className={cn(
                  "min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors tabular-nums",
                  draft.maxBudget === preset
                    ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                    : "bg-white dark:bg-[#1a1815] text-[#5c554d] dark:text-[#a89f94] border border-[#e4ded4] dark:border-[#2e2a24]"
                )}
              >
                {formatRupiahShort(preset)}
              </button>
            ))}
          </div>
        </section>

        {/* 4. Jarak Maksimum dari Lokasi */}
        <section className="p-3.5 rounded-2xl bg-[#efece6] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Jarak Maksimum dari Lokasi</span>
            <span className="text-xs font-extrabold tabular-nums text-[#b84a32] dark:text-[#e06b51]">
              {draft.maxDistanceKm} km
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

          <div className="flex justify-between text-[10px] text-[#5c554d] dark:text-[#a89f94] font-semibold tabular-nums">
            <span>{DISTANCE_RANGE.min} km</span>
            <span>{Math.round((DISTANCE_RANGE.min + DISTANCE_RANGE.max) / 2)} km</span>
            <span>{DISTANCE_RANGE.max} km</span>
          </div>

          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
            {[1, 3, 5, 10, 15].map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => patch({ maxDistanceKm: km })}
                className={cn(
                  "min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors tabular-nums",
                  draft.maxDistanceKm === km
                    ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                    : "bg-white dark:bg-[#1a1815] text-[#5c554d] dark:text-[#a89f94] border border-[#e4ded4] dark:border-[#2e2a24]"
                )}
              >
                {km} km
              </button>
            ))}
          </div>
        </section>

        {/* 5. Suasana / Atmosphere */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1c1917] dark:text-[#f5f1eb]">Suasana Tempat</h3>
            <span className="text-[11px] text-[#5c554d] dark:text-[#a89f94] font-medium">Pilih lebih dari 1</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ATMOSPHERES.map(({ value, label, icon }) => {
              const active = draft.atmospheres.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => patch({ atmospheres: toggleIn(draft.atmospheres, value) })}
                  className={cn(
                    "min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors tactile-pop",
                    active
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                      : "bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:bg-[#e4ded4] dark:hover:bg-[#2e2a24] border border-[#e4ded4] dark:border-[#2e2a24]"
                  )}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{icon}</span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 6. Fasilitas Wajib */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1c1917] dark:text-[#f5f1eb]">Fasilitas Wajib</h3>
            <span className="text-[11px] text-[#5c554d] dark:text-[#a89f94] font-medium">Kriteria wajib</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {FACILITIES.map(({ value, label }) => {
              const checked = draft.facilities.includes(value);
              const icon = FACILITY_ICONS[value] || "check_box";
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => patch({ facilities: toggleIn(draft.facilities, value) })}
                  className={cn(
                    "flex min-h-[44px] items-center justify-between p-2.5 rounded-xl border text-left transition-colors tactile-pop",
                    checked
                      ? "bg-[#fdf4f1] dark:bg-[#2b1a16] border-[#b84a32] dark:border-[#e06b51] text-[#b84a32] dark:text-[#e06b51] font-bold"
                      : "bg-white dark:bg-[#1a1815] border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94] hover:bg-[#efece6] dark:hover:bg-[#24211d]"
                  )}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{icon}</span>
                    <span className="text-xs truncate">{label}</span>
                  </div>
                  <div
                    className={cn(
                      "w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0",
                      checked
                        ? "bg-[#b84a32] dark:bg-[#e06b51] border-[#b84a32] dark:border-[#e06b51] text-white dark:text-[#11100e]"
                        : "border-[#c7bfb4] dark:border-[#443e36]"
                    )}
                  >
                    {checked && <span className="material-symbols-outlined text-[13px]" aria-hidden="true">check</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </BottomSheet>
  );
}
