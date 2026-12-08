"use client";

import { Slider } from "@/components/ui/Slider";
import {
  ACTIVITIES,
  ATMOSPHERES,
  BUDGET_RANGE,
  CATEGORIES,
  DISTANCE_RANGE,
  FACILITIES,
} from "@/lib/constants";
import type { Category, Facility, UserPreference } from "@/lib/types";
import { cn, formatRupiahShort } from "@/lib/utils";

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

interface FilterControlsProps {
  value: UserPreference;
  onChange: (patch: Partial<UserPreference>) => void;
  compact?: boolean;
}

export function FilterControls({ value, onChange, compact = false }: FilterControlsProps) {
  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <div className={cn(compact ? "space-y-4" : "space-y-6")}>
      {/* 1. Kategori Tempat */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Kategori Tempat</h3>
          {value.category && (
            <button
              type="button"
              onClick={() => onChange({ category: null })}
              className="min-h-[32px] px-1.5 text-[11px] text-[#b84a32] dark:text-[#e06b51] font-semibold hover:underline"
            >
              Pilih Semua
            </button>
          )}
        </div>
        <div className={cn("grid gap-1.5", compact ? "grid-cols-3" : "grid-cols-5")}>
          {CATEGORIES.map(({ value: cat, label }) => {
            const active = value.category === cat;
            const icon = CATEGORY_ICONS[cat] || "storefront";
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onChange({ category: active ? null : cat })}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl transition-colors tactile-pop",
                  compact ? "min-h-[54px] p-1.5" : "min-h-[64px] p-2",
                  active
                    ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border border-transparent"
                    : "bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:bg-[#e4ded4] dark:hover:bg-[#2e2a24] border border-[#e4ded4] dark:border-[#2e2a24]"
                )}
              >
                <span className="material-symbols-outlined text-[18px] mb-0.5" aria-hidden="true">
                  {icon}
                </span>
                <span className="text-[11px] font-bold truncate max-w-full tracking-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Jenis Aktivitas */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Jenis Aktivitas</h3>
          <span className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Fokus utama</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ACTIVITIES.map(({ value: act, label }) => {
            const active = value.activity === act;
            return (
              <button
                key={act}
                type="button"
                onClick={() => onChange({ activity: active ? null : act })}
                className={cn(
                  "min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors tactile-pop",
                  active
                    ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                    : "bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:bg-[#e4ded4] dark:hover:bg-[#2e2a24] border border-[#e4ded4] dark:border-[#2e2a24]"
                )}
              >
                <span>{label}</span>
                {active && <span className="material-symbols-outlined text-[14px]" aria-hidden="true">check</span>}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Budget Maksimal per Orang */}
      <section className="p-3 rounded-2xl bg-[#f7f4ef] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Budget Maksimal / Orang</span>
          <span className="text-xs font-extrabold tabular-nums text-[#b84a32] dark:text-[#e06b51]">
            {formatRupiahShort(value.maxBudget)}
          </span>
        </div>

        <Slider
          min={BUDGET_RANGE.min}
          max={BUDGET_RANGE.max}
          step={BUDGET_RANGE.step}
          value={value.maxBudget}
          onChange={(v) => onChange({ maxBudget: v })}
          ariaLabel="Maksimal budget per orang"
        />

        <div className="flex justify-between text-[10px] text-[#5c554d] dark:text-[#a89f94] font-semibold tabular-nums">
          <span>{formatRupiahShort(BUDGET_RANGE.min)}</span>
          <span>{formatRupiahShort(Math.round((BUDGET_RANGE.min + BUDGET_RANGE.max) / 2))}</span>
          <span>{formatRupiahShort(BUDGET_RANGE.max)}+</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {[25000, 50000, 80000, 150000, 250000].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChange({ maxBudget: preset })}
              className={cn(
                "min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors tabular-nums",
                value.maxBudget === preset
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
      <section className="p-3 rounded-2xl bg-[#f7f4ef] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Jarak Maksimum</span>
          <span className="text-xs font-extrabold tabular-nums text-[#b84a32] dark:text-[#e06b51]">
            {value.maxDistanceKm} km
          </span>
        </div>

        <Slider
          min={DISTANCE_RANGE.min}
          max={DISTANCE_RANGE.max}
          step={DISTANCE_RANGE.step}
          value={value.maxDistanceKm}
          onChange={(v) => onChange({ maxDistanceKm: v })}
          ariaLabel="Maksimal jarak dalam kilometer"
        />

        <div className="flex justify-between text-[10px] text-[#5c554d] dark:text-[#a89f94] font-semibold tabular-nums">
          <span>{DISTANCE_RANGE.min} km</span>
          <span>{Math.round((DISTANCE_RANGE.min + DISTANCE_RANGE.max) / 2)} km</span>
          <span>{DISTANCE_RANGE.max} km</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {[1, 3, 5, 10, 15].map((km) => (
            <button
              key={km}
              type="button"
              onClick={() => onChange({ maxDistanceKm: km })}
              className={cn(
                "min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors tabular-nums",
                value.maxDistanceKm === km
                  ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                  : "bg-white dark:bg-[#1a1815] text-[#5c554d] dark:text-[#a89f94] border border-[#e4ded4] dark:border-[#2e2a24]"
              )}
            >
              {km} km
            </button>
          ))}
        </div>
      </section>

      {/* 5. Suasana Tempat */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Suasana Tempat</h3>
          <span className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Bisa pilih &gt; 1</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ATMOSPHERES.map(({ value: atmo, label, icon }) => {
            const active = value.atmospheres.includes(atmo);
            return (
              <button
                key={atmo}
                type="button"
                onClick={() => onChange({ atmospheres: toggleIn(value.atmospheres, atmo) })}
                className={cn(
                  "min-h-[38px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors tactile-pop",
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
          <h3 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Fasilitas Wajib</h3>
          <span className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Kriteria wajib</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {FACILITIES.map(({ value: fac, label }) => {
            const checked = value.facilities.includes(fac);
            const icon = FACILITY_ICONS[fac] || "check_box";
            return (
              <button
                key={fac}
                type="button"
                onClick={() => onChange({ facilities: toggleIn(value.facilities, fac) })}
                className={cn(
                  "flex min-h-[42px] items-center justify-between p-2 rounded-xl border text-left transition-colors tactile-pop",
                  checked
                    ? "bg-[#fdf4f1] dark:bg-[#2b1a16] border-[#b84a32] dark:border-[#e06b51] text-[#b84a32] dark:text-[#e06b51] font-bold"
                    : "bg-white dark:bg-[#1a1815] border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94] hover:bg-[#efece6] dark:hover:bg-[#24211d]"
                )}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{icon}</span>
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
  );
}
