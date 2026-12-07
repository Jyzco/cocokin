"use client";

import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FilterSheet } from "@/components/explore/FilterSheet";
import { PlaceCard } from "@/components/explore/PlaceCard";
import { EmptyState } from "@/components/explore/EmptyState";
import { LocationModal } from "@/components/explore/LocationModal";
import { SmartImage } from "@/components/ui/SmartImage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  DEFAULT_PREFERENCE,
  FILTER_PRESETS,
} from "@/lib/constants";
import { countActiveFilters, rankPlaces, suggestRelaxations } from "@/lib/matching";
import type { SortOption } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

const SORT_LABEL: Record<SortOption, string> = {
  match: "Paling cocok",
  distance: "Terdekat",
  price: "Termurah",
  rating: "Rating tertinggi",
};

export default function ExplorePage() {
  const places = useAppStore((s) => s.places);
  const prefs = useAppStore((s) => s.preferences);
  const query = useAppStore((s) => s.searchQuery);
  const sort = useAppStore((s) => s.sort);
  const userLocation = useAppStore((s) => s.userLocation);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const resetPreferences = useAppStore((s) => s.resetPreferences);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);
  const setSort = useAppStore((s) => s.setSort);
  const profile = useAppStore((s) => s.profile);
  const favorites = useAppStore((s) => s.favorites);
  const crowdAlerts = useAppStore((s) => s.settings?.notifications?.crowdAlerts ?? true);
  const toast = useToast((s) => s.show);

  const quietFavorite = useMemo(
    () =>
      crowdAlerts
        ? places.find((p) => favorites.includes(p.id) && p.crowdLevel === "low" && p.verification === "verified")
        : undefined,
    [crowdAlerts, places, favorites]
  );

  const [filterOpen, setFilterOpen] = useState(false);
  const [filterKey, setFilterKey] = useState(0);
  const [locationOpen, setLocationOpen] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);

  // Debounced query for high-performance ranking
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 150);
    return () => clearTimeout(handler);
  }, [query]);

  const openFilter = () => {
    setFilterKey((k) => k + 1);
    setFilterOpen(true);
  };

  const results = useMemo(
    () => rankPlaces(places, prefs, { query: debouncedQuery, sort, origin: userLocation }),
    [places, prefs, debouncedQuery, sort, userLocation]
  );

  const relaxations = useMemo(
    () => (results.length === 0 ? suggestRelaxations(places, prefs, debouncedQuery, userLocation) : []),
    [results.length, places, prefs, debouncedQuery, userLocation]
  );

  const activeCount = countActiveFilters(prefs, DEFAULT_PREFERENCE);

  const handleApplyPreset = (preset: (typeof FILTER_PRESETS)[number]) => {
    if (activePresetId === preset.id) {
      resetPreferences();
      setActivePresetId(null);
      toast("Filter preset dinonaktifkan");
    } else {
      setPreferences(preset.preference);
      setActivePresetId(preset.id);
      toast(`Preset aktif: ${preset.title} ${preset.emoji}`, "success");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#fafafa] dark:bg-[#07090e] text-slate-900 dark:text-white pb-24 transition-colors duration-200">
      {/* ------------------------------ Minimalist Sticky Header ------------------------------ */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#07090e]/95 backdrop-blur-md px-4 pt-3.5 pb-3 border-b border-slate-200/60 dark:border-white/5 shadow-2xs transition-colors duration-200">
        {/* Top Bar: Brand + Location + Actions */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl font-black text-slate-900 dark:text-white tracking-tight select-none">
              Cocok<span className="text-blue-600 dark:text-blue-500">In</span>
            </span>

            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setLocationOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/70 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-300 text-xs font-semibold tracking-tight transition-colors cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-[14px] text-blue-600 dark:text-blue-400">near_me</span>
              <span className="max-w-[110px] truncate">{userLocation.label.split(",")[0]}</span>
              <span className="material-symbols-outlined text-[13px] text-slate-400">expand_more</span>
            </motion.button>
          </div>

          <div className="flex items-center gap-1.5">
            <ThemeToggle variant="icon" />

            <Link
              href="/profile"
              title="Akun & Pengaturan"
              className="relative w-8 h-8 rounded-full overflow-hidden ring-1 ring-slate-200 dark:ring-white/15 hover:ring-blue-500 transition-all shadow-2xs shrink-0 active:scale-90"
            >
              <SmartImage
                src={profile.avatarUrl}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            </Link>
          </div>
        </div>

        {/* Sleek Search Bar & Filter Button */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 flex items-center bg-slate-100 dark:bg-white/10 rounded-2xl h-11 px-3.5 transition-all focus-within:ring-2 focus-within:ring-blue-600/30 focus-within:bg-white dark:focus-within:bg-[#13151f] border border-transparent focus-within:border-blue-500/40">
            <span className="material-symbols-outlined text-slate-400 text-[19px] mr-2">search</span>
            <input
              value={query}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kafe, suasana, atau coworking..."
              type="text"
              className="w-full bg-transparent border-none p-0 text-xs font-medium tracking-tight text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
            <AnimatePresence>
              {query && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  whileTap={{ scale: 0.85 }}
                  onClick={() => setSearchQuery("")}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={openFilter}
            className={cn(
              "relative w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all cursor-pointer",
              activeCount > 0
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/30"
                : "bg-slate-100 hover:bg-slate-200/70 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-300"
            )}
            type="button"
            aria-label="Filter"
          >
            <span className="material-symbols-outlined text-[19px]">tune</span>
            <AnimatePresence>
              {activeCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-900 dark:bg-white px-1 text-[10px] font-black tabular-nums text-white dark:text-slate-900 ring-2 ring-white dark:ring-black"
                >
                  {activeCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Clean Mood / Category Filter Strip with Spring Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5">
          <motion.button
            whileTap={{ scale: 0.93 }}
            whileHover={{ scale: 1.02 }}
            onClick={() => {
              resetPreferences();
              setActivePresetId(null);
              setSearchQuery("");
            }}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all cursor-pointer tracking-tight",
              !activePresetId && !query
                ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold shadow-2xs"
                : "bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            Semua
          </motion.button>

          {FILTER_PRESETS.map((p) => {
            const isActive = activePresetId === p.id;
            return (
              <motion.button
                key={p.id}
                whileTap={{ scale: 0.93 }}
                whileHover={{ scale: 1.02 }}
                onClick={() => handleApplyPreset(p)}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all flex items-center gap-1.5 cursor-pointer tracking-tight",
                  isActive
                    ? "bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/30"
                    : "bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <span>{p.emoji}</span>
                <span>{p.title}</span>
              </motion.button>
            );
          })}
        </div>
      </header>

      {/* ------------------------------ Feed Content ------------------------------ */}
      <main className="px-4 mt-4 space-y-3.5 flex-1">
        {quietFavorite && (
          <Link
            href={`/place/${quietFavorite.id}`}
            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200/70 dark:border-emerald-800/50 bg-emerald-50/80 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs transition-colors hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="text-emerald-900 dark:text-emerald-200 truncate">
                Favoritmu <strong>{quietFavorite.name}</strong> sedang sepi sekarang
              </span>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">Lihat →</span>
          </Link>
        )}

        {/* Results Count & Sort Dropdown */}
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-tight">
            <span className="tabular-nums font-bold text-slate-800 dark:text-slate-200">{results.length}</span> tempat di sekitarmu
          </p>

          <div className="relative">
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setSortDropdownOpen((v) => !v)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/70 dark:bg-white/10 dark:hover:bg-white/15 text-xs font-semibold tracking-tight text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              type="button"
            >
              <span>{SORT_LABEL[sort]}</span>
              <span className="material-symbols-outlined text-[14px]">expand_more</span>
            </motion.button>

            <AnimatePresence>
              {sortDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setSortDropdownOpen(false)}
                    aria-hidden="true"
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, y: -6 }}
                    transition={{ type: "spring", stiffness: 450, damping: 30 }}
                    className="absolute right-0 mt-1.5 w-44 rounded-2xl bg-white dark:bg-[#161722] p-1.5 shadow-xl border border-slate-200 dark:border-white/10 z-30 space-y-0.5"
                  >
                    {(Object.keys(SORT_LABEL) as SortOption[]).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => {
                          setSort(opt);
                          setSortDropdownOpen(false);
                        }}
                        className={cn(
                          "w-full text-left px-3 py-2 rounded-xl text-xs font-semibold tracking-tight flex items-center justify-between transition-colors cursor-pointer",
                          sort === opt
                            ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
                        )}
                      >
                        <span>{SORT_LABEL[opt]}</span>
                        {sort === opt && (
                          <span className="material-symbols-outlined text-sm text-blue-600 dark:text-blue-400">check</span>
                        )}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Places List */}
        <AnimatePresence mode="popLayout">
          {results.length > 0 ? (
            results.map((match, idx) => (
              <PlaceCard key={match.place.id} match={match} rank={idx} />
            ))
          ) : (
            <EmptyState
              relaxations={relaxations}
              onReset={() => {
                resetPreferences();
                setSearchQuery("");
                setActivePresetId(null);
              }}
              onOpenFilter={openFilter}
              onApply={(r) => setPreferences(r.patch)}
            />
          )}
        </AnimatePresence>
      </main>

      {/* ------------------------------ Modals ------------------------------ */}
      <FilterSheet key={filterKey} open={filterOpen} onOpenChange={setFilterOpen} />
      <LocationModal open={locationOpen} onOpenChange={setLocationOpen} />
    </div>
  );
}
