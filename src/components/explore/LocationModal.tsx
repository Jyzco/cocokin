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
        // Find nearest preset to provide a friendly neighborhood label if within 25 km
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
      subtitle="Jarak dan rekomendasi akan disesuaikan secara real-time"
    >
      <div className="space-y-2.5 pt-2 pb-6 px-1">
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="tactile-pop flex w-full items-center justify-between rounded-2xl border border-blue-500/40 bg-blue-50/80 dark:bg-blue-950/40 p-3.5 text-left transition hover:bg-blue-100/70 dark:hover:bg-blue-950/60 disabled:opacity-60 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#003ec5] dark:bg-blue-600 text-white shadow-xs">
              <span className={cn("material-symbols-outlined text-[19px]", locating && "animate-spin")}>
                {locating ? "progress_activity" : "my_location"}
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-[#003ec5] dark:text-blue-300">
                {locating ? "Mendeteksi koordinat GPS..." : "Gunakan Lokasi GPS Saya"}
              </p>
              <p className="text-[10px] text-[#434655] dark:text-slate-400">
                Akurat langsung dari sensor lokasi perangkatmu
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-[18px] text-[#003ec5] dark:text-blue-400">
            chevron_right
          </span>
        </button>

        {LOCATION_PRESETS.map((preset) => {
          const isSelected =
            preset.lat === userLocation.lat && preset.lng === userLocation.lng;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleSelect(preset)}
              className={cn(
                "tactile-pop flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition cursor-pointer",
                isSelected
                  ? "border-[#003ec5] dark:border-blue-500 bg-[#dce1ff]/50 dark:bg-blue-950/40 shadow-xs ring-1 ring-[#003ec5]/30 dark:ring-blue-500/40"
                  : "border-[#c3c5d8]/40 dark:border-slate-800 bg-white dark:bg-[#121319] hover:bg-[#f2f3ff] dark:hover:bg-[#1a1b24]"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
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
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#131b2e] dark:text-white truncate">{preset.label}</p>
                  <p className="text-[10px] text-[#747687] dark:text-slate-400 truncate">
                    {preset.desc} · {preset.lat.toFixed(4)}, {preset.lng.toFixed(4)}
                  </p>
                </div>
              </div>

              {isSelected && (
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#003ec5] dark:bg-blue-600 text-white">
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
