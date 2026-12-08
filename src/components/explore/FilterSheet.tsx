"use client";

import { useMemo, useState } from "react";
import { FilterControls } from "@/components/explore/FilterControls";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { DEFAULT_PREFERENCE } from "@/lib/constants";
import { rankPlaces } from "@/lib/matching";
import type { UserPreference } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

interface FilterSheetProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
}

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
      <div className="pt-2 pb-6 px-1">
        <FilterControls value={draft} onChange={patch} />
      </div>
    </BottomSheet>
  );
}
