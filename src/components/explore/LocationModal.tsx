"use client";

import { BottomSheet } from "@/components/ui/BottomSheet";
import { LOCATION_PRESETS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface LocationModalProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
}

export function LocationModal({ open, onOpenChange, onClose }: LocationModalProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const toast = useToast((s) => s.show);

  const close = () => {
    onClose?.();
    onOpenChange?.(false);
  };

  const handleSelect = (preset: (typeof LOCATION_PRESETS)[number]) => {
    setUserLocation({
      lat: preset.lat,
      lng: preset.lng,
      label: preset.label,
    });
    toast(`Lokasi diubah: ${preset.label.split(",")[0]}`, "success");
    close();
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title="Pilih Titik Lokasimu"
      subtitle="Jarak dan rekomendasi akan disesuaikan secara real-time"
    >
      <div className="space-y-2 pt-2 pb-6 px-1">
        {LOCATION_PRESETS.map((preset) => {
          const isSelected =
            preset.lat === userLocation.lat && preset.lng === userLocation.lng;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleSelect(preset)}
              className={cn(
                "tactile-pop flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition",
                isSelected
                  ? "border-[#003ec5] dark:border-blue-500 bg-[#dce1ff]/50 dark:bg-blue-950/40 shadow-xs ring-1 ring-[#003ec5]/30 dark:ring-blue-500/40"
                  : "border-[#c3c5d8]/40 dark:border-slate-800 bg-white dark:bg-[#121319] hover:bg-[#f2f3ff] dark:hover:bg-[#1a1b24]"
              )}
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    isSelected
                      ? "bg-[#003ec5] dark:bg-blue-600 text-white"
                      : "bg-[#f2f3ff] dark:bg-[#1a1c29] text-[#003ec5] dark:text-blue-400"
                  )}
                >
                  <span className="material-symbols-outlined text-[19px]">near_me</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#131b2e] dark:text-white">{preset.label}</p>
                  <p className="text-[10px] text-[#747687] dark:text-slate-400">
                    Jakarta Selatan · {preset.lat.toFixed(4)}, {preset.lng.toFixed(4)}
                  </p>
                </div>
              </div>

              {isSelected && (
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#003ec5] dark:bg-blue-600 text-white">
                  <span className="material-symbols-outlined text-[14px]">check</span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
