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

  const crowdColors = {
    low: { text: "text-emerald-800", dot: "bg-emerald-500", label: "Sepi" },
    medium: { text: "text-amber-800", dot: "bg-amber-500", label: "Sedang" },
    high: { text: "text-rose-800", dot: "bg-rose-500", label: "Ramai" },
  }[place.crowdLevel];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-slate-200/80 dark:border-white/8 overflow-hidden shadow-xs hover:shadow-md transition-all"
    >
      <div className="relative">
        <Link href={`/place/${place.id}`} className="block">
          <div className="relative w-full h-40 overflow-hidden bg-slate-900">
            <SmartImage
              src={place.images[0]}
              alt={place.name}
              category={place.category}
              className="w-full h-full object-cover"
              imgClassName="transition-transform duration-700 hover:scale-108"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />

            <div className="absolute top-3 left-3 flex items-center gap-1.5">
              <span className="rounded-full bg-[#003ec5] dark:bg-blue-600 px-2.5 py-1 text-xs font-bold text-white shadow-xs tracking-tight">
                {labelOf.category(place.category)}
              </span>
              {place.verification === "verified" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#6ffbbe] text-[#002113] px-2.5 py-1 text-[11px] font-extrabold shadow-xs tracking-tight">
                  <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    verified
                  </span>
                  Terverifikasi
                </span>
              )}
            </div>

            <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 text-xs">
              <span className="bg-white/95 dark:bg-black/80 backdrop-blur-md px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold text-[11px] shadow-xs border border-transparent dark:border-white/10 tracking-tight">
                <span className={cn("w-1.5 h-1.5 rounded-full animate-pulse", crowdColors.dot)} />
                <span className={cn(crowdColors.text, "dark:text-slate-200")}>{crowdColors.label}</span>
              </span>
              <span className={cn(
                "px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md tracking-tight",
                open ? "bg-emerald-600/85 text-white" : "bg-black/60 text-slate-300"
              )}>
                {open ? "Buka" : "Tutup"}
              </span>
            </div>
          </div>
        </Link>

        {/* Favorite removal button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.8 }}
          onClick={() => onRemove(place.id)}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 dark:bg-black/70 backdrop-blur-md flex items-center justify-center text-rose-500 shadow-sm border border-transparent dark:border-white/10 cursor-pointer transition-colors"
          title="Hapus dari Favorit"
        >
          <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            favorite
          </span>
        </motion.button>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/place/${place.id}`}>
              <h3 className="text-base font-bold text-[#131b2e] dark:text-white hover:text-[#003ec5] dark:hover:text-blue-400 truncate tracking-tight">
                {place.name}
              </h3>
            </Link>
            <p className="text-xs text-[#434655] dark:text-slate-400 mt-0.5 tracking-tight font-normal">
              {place.area} • <span className="font-bold tabular-nums text-[#003ec5] dark:text-blue-400">{formatDistance(distanceKm, distanceUnit)}</span>
            </p>
          </div>

          <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200/60 dark:border-amber-900/50 shrink-0">
            <span className="material-symbols-outlined text-amber-500 text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>
              star
            </span>
            <span className="text-xs font-bold tabular-nums text-amber-900 dark:text-amber-300">{place.rating.toFixed(1)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#434655] dark:text-slate-400 pt-1 tracking-tight">
          <span>Est. <strong className="font-bold tabular-nums text-[#131b2e] dark:text-white">{formatPriceRange(place.priceMin, place.priceMax)}</strong> / org</span>
        </div>

        {/* Action row */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => onPlan(place)}
            className="flex-1 h-9 rounded-xl bg-[#003ec5] dark:bg-blue-600 hover:bg-[#1d55f0] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors tracking-tight cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">calendar_add_on</span>
            <span>Buat Jadwal</span>
          </motion.button>

          <motion.a
            whileTap={{ scale: 0.95 }}
            href={googleMapsDirectionUrl(place.coords, place.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1a1b24] text-[#131b2e] dark:text-white text-xs font-semibold flex items-center justify-center gap-1 border border-slate-200/80 dark:border-slate-800 transition-colors tracking-tight"
            title="Buka Peta"
          >
            <span className="material-symbols-outlined text-[16px] text-[#003ec5] dark:text-blue-400">directions</span>
            <span>Rute</span>
          </motion.a>
        </div>
      </div>
    </motion.article>
  );
}
