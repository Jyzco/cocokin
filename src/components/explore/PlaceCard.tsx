"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { SmartImage } from "@/components/ui/SmartImage";
import { labelOf } from "@/lib/constants";
import type { MatchResult } from "@/lib/types";
import { cn, formatDistance, formatPriceRange, isOpenNow } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

export function PlaceCard({ match, rank }: { match: MatchResult; rank: number }) {
  const { place, score, distanceKm, matchedAtmospheres } = match;
  const isFav = useAppStore((s) => s.favorites.includes(place.id));
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const toast = useToast((s) => s.show);
  const open = isOpenNow(place.openHours);

  // Top 2 atmosphere highlights
  const tags = matchedAtmospheres.length > 0
    ? matchedAtmospheres.slice(0, 2)
    : place.atmospheres.slice(0, 2);

  const onFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleFavorite(place.id);
    toast(added ? "Disimpan ke Favorit" : "Dihapus dari Favorit", added ? "success" : "default");
  };

  const crowdColors = {
    low: { bg: "bg-emerald-500", label: "Sepi" },
    medium: { bg: "bg-amber-500", label: "Sedang" },
    high: { bg: "bg-rose-500", label: "Ramai" },
  }[place.crowdLevel];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -3 }}
      transition={{
        type: "spring",
        stiffness: 380,
        damping: 28,
        delay: Math.min(rank * 0.04, 0.25),
      }}
      className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#0c0d12] border border-slate-200/80 dark:border-white/8 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_12px_28px_-6px_rgba(0,62,197,0.12)] dark:hover:shadow-[0_12px_32px_-6px_rgba(0,0,0,0.7)] hover:border-blue-500/30 dark:hover:border-blue-500/30 transition-all duration-300"
    >
      <Link href={`/place/${place.id}`} className="block">
        {/* Clean Image Area with Ken Burns touch on hover */}
        <div className="relative w-full h-44 overflow-hidden bg-slate-900">
          <SmartImage
            src={place.images[0]}
            alt={place.name}
            category={place.category}
            className="w-full h-full object-cover"
            imgClassName="transition-transform duration-700 ease-out group-hover:scale-108"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

          {/* Unified Match & Crowd Capsule */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 dark:bg-black/85 backdrop-blur-md shadow-xs border border-white/20 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-white">
              <span className="text-blue-600 dark:text-blue-400 font-extrabold tabular-nums tracking-tight">
                {score}% Cocok
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tracking-tight">
                <span className={cn("w-1.5 h-1.5 rounded-full animate-pulse", crowdColors.bg)} />
                {crowdColors.label}
              </span>
            </span>
          </div>

          {/* Subtle Bottom Indicators on Image */}
          <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 text-[10px]">
            <span
              className={cn(
                "px-2 py-0.5 rounded-full backdrop-blur-md font-bold tracking-tight text-white shadow-xs",
                open ? "bg-emerald-600/85" : "bg-black/60 text-slate-300"
              )}
            >
              {open ? "Buka" : "Tutup"}
            </span>
            {rank === 0 && (
              <span className="bg-amber-400 text-slate-950 font-extrabold px-2 py-0.5 rounded-full shadow-xs tracking-tight">
                ★ Top Pick
              </span>
            )}
          </div>
        </div>

        {/* Minimalist Card Body with Apple Typographic Hierarchy */}
        <div className="p-3.5 space-y-1.5">
          {/* Row 1: Name & Rating */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
              {place.name}
            </h3>
            <div className="flex items-center gap-1 text-amber-500 shrink-0">
              <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                star
              </span>
              <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                {place.rating.toFixed(1)}
              </span>
            </div>
          </div>

          {/* Row 2: Subtitle (Category • Area • Distance) */}
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate tracking-tight font-normal">
            {labelOf.category(place.category)} • {place.area} • <span className="tabular-nums font-medium text-slate-600 dark:text-slate-300">{formatDistance(distanceKm, distanceUnit)}</span>
          </p>

          {/* Row 3: Price & Top Atmosphere Highlights */}
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="font-bold tabular-nums text-slate-800 dark:text-slate-200 tracking-tight">
              {formatPriceRange(place.priceMin, place.priceMax)}
            </span>

            <div className="flex items-center gap-1">
              {tags.map((a) => (
                <span
                  key={a}
                  className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 tracking-tight"
                >
                  {labelOf.atmosphere(a)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Link>

      {/* Floating Favorite Button Top Right */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.75 }}
        onClick={onFav}
        className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-sm transition-colors cursor-pointer"
        aria-label={isFav ? "Hapus dari Favorit" : "Simpan ke Favorit"}
      >
        <motion.span
          animate={{ scale: isFav ? [1, 1.35, 1] : 1 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className={cn(
            "material-symbols-outlined text-[17px] transition-colors",
            isFav ? "text-rose-400" : "text-white"
          )}
          style={isFav ? { fontVariationSettings: "'FILL' 1" } : undefined}
          aria-hidden="true"
        >
          favorite
        </motion.span>
      </motion.button>
    </motion.article>
  );
}
