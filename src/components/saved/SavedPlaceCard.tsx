"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { SmartImage } from "@/components/ui/SmartImage";
import { labelOf } from "@/lib/constants";
import type { Place } from "@/lib/types";
import {
  cn,
  formatDistance,
  formatPriceRange,
  googleMapsDirectionUrl,
  haversineKm,
  isOpenNow,
} from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

interface SavedPlaceCardProps {
  place: Place;
  onPlan: (place: Place) => void;
  onRemove: (id: string) => void;
}

export function SavedPlaceCard({ place, onPlan, onRemove }: SavedPlaceCardProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const distanceKm = haversineKm(userLocation, place.coords);
  const open = isOpenNow(place.openHours);

  const crowdMeta = {
    low: { dot: "bg-[#2a6f4e] dark:bg-[#52b788]", label: "Lengang" },
    medium: { dot: "bg-[#c27d23] dark:bg-[#e9a84c]", label: "Kondusif" },
    high: { dot: "bg-[#b84a32] dark:bg-[#e06b51]", label: "Ramai" },
  }[place.crowdLevel];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="bg-white dark:bg-[#1a1815] rounded-2xl border border-[#e4ded4] dark:border-[#2e2a24] overflow-hidden"
    >
      <div className="relative">
        <Link href={`/place/${place.id}`} className="block">
          <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#24211d]">
            <SmartImage
              src={place.images[0]}
              alt={place.name}
              category={place.category}
              className="w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />

            <div className="absolute top-3 left-3 flex items-center gap-1.5">
              <span className="rounded-lg bg-[#b84a32] px-2.5 py-1 text-[11px] font-bold text-white">
                {labelOf.category(place.category)}
              </span>
              {place.verification === "verified" && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#2a6f4e] text-white px-2 py-1 text-[11px] font-bold">
                  <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                    verified
                  </span>
                  Terverifikasi
                </span>
              )}
            </div>

            <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 text-xs">
              <span className="bg-white/95 dark:bg-[#1a1815]/95 px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 font-semibold text-[11px] text-[#1c1917] dark:text-[#f5f1eb]">
                <span className={cn("w-1.5 h-1.5 rounded-full", crowdMeta.dot)} />
                <span>{crowdMeta.label}</span>
              </span>
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-lg text-[11px] font-bold",
                  open ? "bg-[#2a6f4e] text-white" : "bg-black/70 text-[#d6d0c7]"
                )}
              >
                {open ? "Buka" : "Tutup"}
              </span>
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => onRemove(place.id)}
          className="absolute top-2 right-2 w-11 h-11 rounded-xl bg-black/50 hover:bg-black/70 flex items-center justify-center text-[#e06b51] border border-white/15 transition-colors"
          title="Hapus dari Favorit"
          aria-label={`Hapus ${place.name} dari Favorit`}
        >
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
            favorite
          </span>
        </button>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/place/${place.id}`}>
              <h2 className="text-base font-bold text-[#1c1917] dark:text-[#f5f1eb] hover:text-[#b84a32] dark:hover:text-[#e06b51] truncate">
                {place.name}
              </h2>
            </Link>
            <p className="text-xs text-[#5c554d] dark:text-[#a89f94] mt-0.5">
              {place.area} ·{" "}
              <span className="font-bold tabular-nums text-[#b84a32] dark:text-[#e06b51]">
                {formatDistance(distanceKm, distanceUnit)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[#fdf6eb] dark:bg-[#2a2013] px-2 py-1 rounded-lg border border-[#c27d23]/30 shrink-0">
            <span className="material-symbols-outlined text-[#c27d23] dark:text-[#e9a84c] text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
              star
            </span>
            <span className="text-xs font-bold tabular-nums text-[#1c1917] dark:text-[#f5f1eb]">
              {place.rating.toFixed(1)}
            </span>
          </div>
        </div>

        <p className="text-xs font-semibold tabular-nums text-[#5c554d] dark:text-[#a89f94]">
          Kisaran: <span className="text-[#1c1917] dark:text-[#f5f1eb] font-bold">{formatPriceRange(place.priceMin, place.priceMax)}</span> / orang
        </p>

        <div className="flex items-center gap-2 pt-1">
          <a
            href={googleMapsDirectionUrl(place.coords, place.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[44px] rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] bg-[#efece6] dark:bg-[#24211d] hover:bg-[#e4ded4] text-[#1c1917] dark:text-[#f5f1eb] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
              directions
            </span>
            <span>Rute</span>
          </a>
          <button
            type="button"
            onClick={() => onPlan(place)}
            className="flex-[1.4] min-h-[44px] rounded-xl bg-[#b84a32] dark:bg-[#e06b51] hover:bg-[#9e3c27] text-white dark:text-[#11100e] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors tactile-pop"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">calendar_add_on</span>
            <span>Buat Rencana</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
