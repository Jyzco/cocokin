"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { LOCATION_PRESETS } from "@/lib/constants";
import { cn, haversineKm } from "@/lib/utils";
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
  const [locating, setLocating] = useState(false);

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

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      toast("Browser tidak mendukung fitur GPS", "error");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        let nearest = LOCATION_PRESETS[0];
        let minDist = Infinity;
        for (const p of LOCATION_PRESETS) {
          const d = haversineKm(coords, p);
          if (d < minDist) {
            minDist = d;
            nearest = p;
          }
        }
        const label =
          minDist <= 25
            ? `GPS · Sekitar ${nearest.label.split(",")[0]}`
            : `GPS (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`;

        setUserLocation({ lat: coords.lat, lng: coords.lng, label });
        setLocating(false);
        toast("Lokasi GPS berhasil digunakan", "success");
        close();
      },
      (err) => {
        setLocating(false);
        const msg =
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan izin lokasi di browser."
            : "Gagal mengambil koordinat GPS. Pilih titik lokasi manual.";
        toast(msg, "error");
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    );
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title="Pilih Titik Lokasimu"
      subtitle="Jarak, cuaca, dan rekomendasi disesuaikan secara langsung"
    >
      <div className="space-y-2.5 pt-2 pb-6 px-1">
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="tactile-pop flex min-h-[56px] w-full items-center justify-between rounded-2xl border border-[#b84a32]/40 dark:border-[#e06b51]/40 bg-[#fdf4f1] dark:bg-[#2b1a16] p-3.5 text-left transition-colors hover:bg-[#fae6df] dark:hover:bg-[#38211b] disabled:opacity-60"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e]">
              <span className={cn("material-symbols-outlined text-[19px]", locating && "animate-spin")} aria-hidden="true">
                {locating ? "progress_activity" : "my_location"}
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-[#b84a32] dark:text-[#e06b51]">
                {locating ? "Mendeteksi koordinat GPS..." : "Gunakan Lokasi GPS Saya"}
              </p>
              <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">
                Deteksi otomatis koordinat dari perangkatmu
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-[18px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
            chevron_right
          </span>
        </button>

        {LOCATION_PRESETS.map((preset) => {
          const isSelected = preset.lat === userLocation.lat && preset.lng === userLocation.lng;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleSelect(preset)}
              className={cn(
                "tactile-pop flex min-h-[56px] w-full items-center justify-between rounded-2xl border p-3.5 text-left transition-colors",
                isSelected
                  ? "border-[#b84a32] dark:border-[#e06b51] bg-[#fdf4f1] dark:bg-[#2b1a16]"
                  : "border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] hover:bg-[#efece6] dark:hover:bg-[#24211d]"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    isSelected
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e]"
                      : "bg-[#efece6] dark:bg-[#24211d] text-[#b84a32] dark:text-[#e06b51]"
                  )}
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">near_me</span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] truncate">{preset.label}</p>
                  <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94] truncate">{preset.desc}</p>
                </div>
              </div>

              {isSelected && (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e]">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">check</span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
