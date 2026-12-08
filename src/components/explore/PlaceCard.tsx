"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { SmartImage } from "@/components/ui/SmartImage";
import { labelOf } from "@/lib/constants";
import type { MatchResult } from "@/lib/types";
import { cn, describeBudgetFit, formatDistance, formatPriceRange, isOpenNow } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

export function PlaceCard({
  match,
  rank,
  maxBudget,
}: {
  match: MatchResult;
  rank: number;
  maxBudget: number;
}) {
  const { place, score, distanceKm, matchedAtmospheres } = match;
  const isFav = useAppStore((s) => s.favorites.includes(place.id));
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const toast = useToast((s) => s.show);
  const open = isOpenNow(place.openHours);

  const tags = matchedAtmospheres.length > 0
    ? matchedAtmospheres.slice(0, 2)
    : place.atmospheres.slice(0, 2);

  const onFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleFavorite(place.id);
    toast(added ? "Disimpan ke Favorit" : "Dihapus dari Favorit", added ? "success" : "default");
  };

  const crowdMeta = {
    low: { dot: "bg-[#2a6f4e] dark:bg-[#52b788]", label: "Lengang" },
    medium: { dot: "bg-[#c27d23] dark:bg-[#e9a84c]", label: "Kondusif" },
    high: { dot: "bg-[#b84a32] dark:bg-[#e06b51]", label: "Ramai" },
  }[place.crowdLevel];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.22, delay: Math.min(rank * 0.025, 0.16) }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] hover:border-[#b84a32]/50 dark:hover:border-[#e06b51]/50 transition-colors"
    >
      <Link href={`/place/${place.id}`} className="flex flex-1 flex-col">
        <div className="relative w-full aspect-[16/10] shrink-0 overflow-hidden bg-[#24211d]">
          <SmartImage
            src={place.images[0]}
            alt={place.name}
            category={place.category}
            fetchPriority={rank === 0 ? "high" : undefined}
            className="w-full h-full object-cover"
            imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/20" />

          {/* Top Left: Rank + Match % + Crowd State */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
            <span className="inline-flex items-center px-2 py-1 rounded-lg bg-[#1c1917]/85 text-white text-[11px] font-bold tabular-nums">
              #{rank + 1}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 dark:bg-[#1a1815]/95 border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">
              <span className="text-[#b84a32] dark:text-[#e06b51] font-extrabold tabular-nums">
                {score}% cocok
              </span>
              <span className="text-[#a89f94]">·</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5c554d] dark:text-[#a89f94]">
                <span className={cn("w-1.5 h-1.5 rounded-full", crowdMeta.dot)} />
                {crowdMeta.label}
              </span>
            </span>
          </div>

          {/* Bottom Left: Open / Closed status */}
          <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 text-[11px]">
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-lg font-bold",
                open
                  ? "bg-[#2a6f4e] text-white"
                  : "bg-[#1c1917]/80 text-[#d6d0c7]"
              )}
            >
              {open ? "Buka" : "Tutup"}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-black/55 text-white font-medium tabular-nums">
              {place.openHours.open} - {place.openHours.close}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="flex flex-1 flex-col p-3.5 gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold tracking-tight text-[#1c1917] dark:text-[#f5f1eb] truncate group-hover:text-[#b84a32] dark:group-hover:text-[#e06b51] transition-colors">
              {place.name}
            </h2>
            <div className="flex items-center gap-1 shrink-0 text-[#c27d23] dark:text-[#e9a84c]">
              <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                star
              </span>
              <span className="text-xs font-bold tabular-nums text-[#1c1917] dark:text-[#f5f1eb]">
                {place.rating.toFixed(1)}
              </span>
            </div>
          </div>

          <p className="text-xs text-[#5c554d] dark:text-[#a89f94] truncate">
            {labelOf.category(place.category)} · {place.area} ·{" "}
            <span className="tabular-nums font-semibold text-[#1c1917] dark:text-[#f5f1eb]">
              {formatDistance(distanceKm, distanceUnit)}
            </span>
          </p>

          <p className="text-[11px] font-medium text-[#2a6f4e] dark:text-[#52b788] truncate">
            {describeBudgetFit(place, maxBudget)}
          </p>

          <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-[#efece6] dark:border-[#2e2a24] text-xs">
            <span className="font-bold tabular-nums text-[#1c1917] dark:text-[#f5f1eb]">
              {formatPriceRange(place.priceMin, place.priceMax)}
            </span>

            <div className="flex items-center gap-1 overflow-hidden">
              {tags.map((a) => (
                <span
                  key={a}
                  className="px-2 py-0.5 rounded-lg bg-[#efece6] dark:bg-[#24211d] text-[10px] font-semibold text-[#5c554d] dark:text-[#a89f94] truncate"
                >
                  {labelOf.atmosphere(a)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Link>

      {/* 44x44px Favorite Button */}
      <button
        type="button"
        onClick={onFav}
        className="absolute top-2 right-2 z-20 flex h-11 w-11 items-center justify-center rounded-xl bg-black/45 hover:bg-black/65 text-white border border-white/15 transition-colors tactile-pop"
        aria-label={isFav ? `Hapus ${place.name} dari Favorit` : `Simpan ${place.name} ke Favorit`}
      >
        <span
          className={cn(
            "material-symbols-outlined text-[19px] transition-colors",
            isFav ? "text-[#e06b51]" : "text-white"
          )}
          style={isFav ? { fontVariationSettings: "'FILL' 1" } : undefined}
          aria-hidden="true"
        >
          favorite
        </span>
      </button>
    </motion.article>
  );
}
