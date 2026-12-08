"use client";

import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { FilterControls } from "@/components/explore/FilterControls";
import { FilterSheet } from "@/components/explore/FilterSheet";
import { PlaceCard } from "@/components/explore/PlaceCard";
import { EmptyState } from "@/components/explore/EmptyState";
import { LocationModal } from "@/components/explore/LocationModal";
import { SmartImage } from "@/components/ui/SmartImage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  DEFAULT_PREFERENCE,
  FILTER_PRESETS,
  labelOf,
} from "@/lib/constants";
import { countActiveFilters, rankPlaces, suggestRelaxations } from "@/lib/matching";
import type { SortOption } from "@/lib/types";
import { useWeather } from "@/lib/use-weather";
import { cn, formatRupiahShort } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

const PAGE_SIZE = 24;

const SORT_LABEL: Record<SortOption, string> = {
  match: "Kecocokan tertinggi",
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
  const desktopEnabled = useAppStore((s) => (s.settings?.layoutMode ?? "auto") !== "mobile");
  const toast = useToast((s) => s.show);

  const { weather } = useWeather(userLocation.lat, userLocation.lng);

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
  const [pageState, setPageState] = useState<{ key: string; count: number }>({
    key: "",
    count: PAGE_SIZE,
  });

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

  const paginationKey = useMemo(
    () => JSON.stringify([prefs, debouncedQuery, sort, userLocation.lat, userLocation.lng]),
    [prefs, debouncedQuery, sort, userLocation.lat, userLocation.lng]
  );
  const visibleCount = pageState.key === paginationKey ? pageState.count : PAGE_SIZE;
  const visibleResults = useMemo(() => results.slice(0, visibleCount), [results, visibleCount]);
  const remainingCount = Math.max(0, results.length - visibleResults.length);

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
      toast(`Preset aktif: ${preset.title}`, "success");
    }
  };

  const prefSummaryParts = [
    `Maks ${formatRupiahShort(prefs.maxBudget)}`,
    `Radius ${prefs.maxDistanceKm} km`,
    prefs.activity ? labelOf.activity(prefs.activity) : null,
    prefs.atmospheres[0] ? labelOf.atmosphere(prefs.atmospheres[0]) : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col min-h-screen bg-[#f7f4ef] dark:bg-[#11100e] text-[#1c1917] dark:text-[#f5f1eb] transition-colors duration-200">
      {/* ------------------------------ Mobile / Tablet Sticky Header ------------------------------ */}
      <header
        className={cn(
          "sticky top-0 z-40 bg-[#f7f4ef]/95 dark:bg-[#11100e]/95 backdrop-blur-md px-4 pt-3 pb-3 border-b border-[#e4ded4] dark:border-[#2e2a24]",
          desktopEnabled && "lg:hidden"
        )}
      >
        <div className="flex items-center justify-between gap-1.5 mb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-lg font-extrabold text-[#1c1917] dark:text-[#f5f1eb] tracking-tight select-none shrink-0">
              Cocok<span className="text-[#b84a32] dark:text-[#e06b51]">In</span>
            </span>

            <button
              onClick={() => setLocationOpen(true)}
              className="flex items-center gap-1 min-h-[44px] px-2.5 py-1.5 rounded-xl bg-[#efece6] hover:bg-[#e4ded4] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb] text-xs font-semibold transition-colors min-w-0"
              type="button"
              aria-label="Ubah lokasi pencarian"
            >
              <span className="material-symbols-outlined text-[14px] text-[#b84a32] dark:text-[#e06b51] shrink-0" aria-hidden="true">
                near_me
              </span>
              <span className="truncate">{userLocation.label.split(",")[0]}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {weather && (
              <span
                title={`Cuaca sekitar ${userLocation.label.split(",")[0]}: ${weather.temperatureC} C ${weather.label}`}
                className="inline-flex items-center gap-1 rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] px-2 py-1.5 text-[11px] font-semibold text-[#5c554d] dark:text-[#a89f94] tabular-nums shrink-0"
              >
                <span className="material-symbols-outlined text-[14px] text-[#c27d23] dark:text-[#e9a84c]" aria-hidden="true">
                  {weather.icon}
                </span>
                <span>{weather.temperatureC}°C</span>
              </span>
            )}

            <ThemeToggle variant="icon" />

            <Link
              href="/profile"
              title="Akun & Pengaturan"
              aria-label="Buka Profil dan Pengaturan"
              className="relative w-11 h-11 rounded-xl overflow-hidden border border-[#e4ded4] dark:border-[#2e2a24] hover:border-[#b84a32] transition-colors shrink-0"
            >
              <SmartImage
                src={profile.avatarUrl}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            </Link>
          </div>
        </div>

        {/* Mobile Search + Filter */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 flex items-center bg-white dark:bg-[#1a1815] rounded-xl min-h-[44px] px-3.5 border border-[#e4ded4] dark:border-[#2e2a24] focus-within:border-[#b84a32] dark:focus-within:border-[#e06b51]">
            <span className="material-symbols-outlined text-[#5c554d] dark:text-[#a89f94] text-[19px] mr-2" aria-hidden="true">
              search
            </span>
            <input
              value={query}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tempat, suasana, area kampus..."
              aria-label="Cari tempat, suasana, atau area"
              type="text"
              className="w-full bg-transparent border-none p-0 text-xs font-medium text-[#1c1917] dark:text-[#f5f1eb] placeholder:text-[#5c554d]/70 dark:placeholder:text-[#a89f94]/70 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#5c554d] hover:text-[#1c1917] dark:text-[#a89f94] dark:hover:text-white"
                aria-label="Hapus kata kunci pencarian"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
              </button>
            )}
          </div>

          <button
            onClick={openFilter}
            className={cn(
              "relative min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors tactile-pop",
              activeCount > 0
                ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e]"
                : "bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] text-[#1c1917] dark:text-[#f5f1eb] border border-[#e4ded4] dark:border-[#2e2a24]"
            )}
            type="button"
            aria-label="Buka Filter Preferensi"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">tune</span>
            {activeCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1c1917] dark:bg-[#f5f1eb] px-1 text-[10px] font-bold tabular-nums text-white dark:text-[#11100e]">
                {activeCount}
              </span>
            )}
          </button>
        </div>

        {/* Mobile Preset Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5">
          <button
            type="button"
            onClick={() => {
              resetPreferences();
              setActivePresetId(null);
              setSearchQuery("");
            }}
            className={cn(
              "min-h-[38px] px-3.5 rounded-xl text-xs font-semibold shrink-0 transition-colors tactile-pop",
              !activePresetId && !query
                ? "bg-[#1c1917] dark:bg-[#f5f1eb] text-white dark:text-[#11100e] font-bold"
                : "bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
            )}
          >
            Semua
          </button>

          {FILTER_PRESETS.map((p) => {
            const isActive = activePresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleApplyPreset(p)}
                className={cn(
                  "min-h-[38px] px-3 rounded-xl text-xs font-semibold shrink-0 transition-colors flex items-center gap-1.5 tactile-pop",
                  isActive
                    ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                    : "bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
                )}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{p.icon}</span>
                <span>{p.title}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* ------------------------------ Main Responsive Workspace ------------------------------ */}
      <div
        className={cn(
          "px-4 mt-3.5 flex-1",
          desktopEnabled && "lg:w-full lg:max-w-[1360px] lg:mx-auto lg:px-6 lg:mt-6"
        )}
      >
        <div
          className={cn(
            "space-y-3.5",
            desktopEnabled && "lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6 lg:items-start lg:space-y-0"
          )}
        >
          {/* Left Sticky Filter Sidebar on Desktop */}
          {desktopEnabled && (
            <aside
              aria-label="Filter Preferensi Desktop"
              className="hidden lg:block sticky top-20 rounded-2xl border border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] p-4 max-h-[calc(100dvh-6.25rem)] overflow-y-auto no-scrollbar space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#efece6] dark:border-[#2e2a24]">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1c1917] dark:text-[#f5f1eb]">Filter &amp; Preferensi</h2>
                  <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94] mt-0.5">
                    {activeCount > 0 ? `${activeCount} filter aktif diterapkan` : "Menampilkan setelan standar"}
                  </p>
                </div>
                {activeCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      resetPreferences();
                      setActivePresetId(null);
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg bg-[#efece6] hover:bg-[#e4ded4] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] text-[11px] font-bold text-[#b84a32] dark:text-[#e06b51]"
                  >
                    Reset
                  </button>
                )}
              </div>

              <FilterControls
                compact
                value={prefs}
                onChange={(patch) => {
                  setActivePresetId(null);
                  setPreferences(patch);
                }}
              />
            </aside>
          )}

          {/* Right Discovery Column */}
          <div className="space-y-4 min-w-0">
            {/* Desktop Heading + Search + Quick Presets */}
            <div className="space-y-3">
              <div className={cn("flex items-end justify-between gap-4", !desktopEnabled && "pt-0.5")}>
                <div>
                  <h1 className={cn("text-sm font-extrabold text-[#1c1917] dark:text-[#f5f1eb]", desktopEnabled && "lg:text-2xl")}>
                    Rekomendasi Tempat Cocok
                  </h1>
                  {desktopEnabled && (
                    <p className="hidden lg:block text-xs text-[#5c554d] dark:text-[#a89f94] mt-1">
                      Skor kecocokan dihitung langsung dari budget, jarak ({userLocation.label.split(",")[0]}), suasana, dan fasilitas pilihanmu.
                    </p>
                  )}
                </div>

                {desktopEnabled && (
                  <Link
                    href="/reports"
                    className="hidden lg:inline-flex min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-bold text-[#b84a32] dark:text-[#e06b51] items-center gap-1.5 shrink-0"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">description</span>
                    <span>Cetak Laporan Rekomendasi</span>
                  </Link>
                )}
              </div>

              {desktopEnabled && (
                <div className="hidden lg:flex flex-col gap-3 rounded-2xl border border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] p-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="relative flex-1 flex items-center bg-[#f7f4ef] dark:bg-[#24211d] rounded-xl min-h-[44px] px-3.5 border border-[#e4ded4] dark:border-[#2e2a24] focus-within:border-[#b84a32] dark:focus-within:border-[#e06b51]">
                      <span className="material-symbols-outlined text-[#5c554d] dark:text-[#a89f94] text-[19px] mr-2" aria-hidden="true">
                        search
                      </span>
                      <input
                        value={query}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari kafe, working space, area, suasana, atau menu..."
                        aria-label="Cari tempat di desktop"
                        type="text"
                        className="w-full bg-transparent border-none p-0 text-xs font-medium text-[#1c1917] dark:text-[#f5f1eb] placeholder:text-[#5c554d]/70 dark:placeholder:text-[#a89f94]/70 focus:outline-none"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#5c554d] hover:text-[#1c1917] dark:text-[#a89f94] dark:hover:text-white"
                          aria-label="Hapus pencarian desktop"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setLocationOpen(true)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[#efece6] hover:bg-[#e4ded4] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] inline-flex items-center gap-1.5 shrink-0"
                    >
                      <span className="material-symbols-outlined text-[16px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                        my_location
                      </span>
                      <span>{userLocation.label.split(",")[0]}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        resetPreferences();
                        setActivePresetId(null);
                        setSearchQuery("");
                      }}
                      className={cn(
                        "min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors tactile-pop",
                        !activePresetId && !query
                          ? "bg-[#1c1917] dark:bg-[#f5f1eb] text-white dark:text-[#11100e] font-bold"
                          : "bg-[#f7f4ef] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
                      )}
                    >
                      Semua
                    </button>

                    {FILTER_PRESETS.map((p) => {
                      const isActive = activePresetId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleApplyPreset(p)}
                          className={cn(
                            "min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 tactile-pop",
                            isActive
                              ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] font-bold"
                              : "bg-[#f7f4ef] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
                          )}
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{p.icon}</span>
                          <span>{p.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile/Tablet Active Preference Summary Card (hidden on lg: since sidebar is open) */}
            <section
              aria-label="Ringkasan Preferensi Pencarian"
              className={cn(
                "rounded-2xl border border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] p-3.5 flex items-center justify-between gap-3",
                desktopEnabled && "lg:hidden"
              )}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">
                    Preferensi Pencarianmu
                  </span>
                  <span className="rounded-md bg-[#fdf4f1] dark:bg-[#2b1a16] px-2 py-0.5 text-[10px] font-bold text-[#b84a32] dark:text-[#e06b51]">
                    {activeCount > 0 ? `${activeCount} Filter Aktif` : "Standar"}
                  </span>
                </div>
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94] mt-0.5 truncate tabular-nums">
                  {prefSummaryParts.join(" · ")}
                </p>
              </div>

              <button
                type="button"
                onClick={openFilter}
                className="min-h-[40px] shrink-0 rounded-xl bg-[#efece6] hover:bg-[#e4ded4] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] px-3 text-xs font-bold text-[#b84a32] dark:text-[#e06b51] inline-flex items-center gap-1 transition-colors"
              >
                <span>Sesuaikan</span>
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">chevron_right</span>
              </button>
            </section>

            {quietFavorite && (
              <Link
                href={`/place/${quietFavorite.id}`}
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-2xl border border-[#2a6f4e]/30 dark:border-[#52b788]/30 bg-[#e6f4ec] dark:bg-[#143324] px-3.5 py-2.5 text-xs transition-colors hover:opacity-95"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#2a6f4e] dark:bg-[#52b788] shrink-0" />
                  <span className="text-[#1c1917] dark:text-[#f5f1eb] truncate">
                    Favoritmu <strong>{quietFavorite.name}</strong> sedang lengang sekarang
                  </span>
                </div>
                <span className="text-[11px] font-bold text-[#2a6f4e] dark:text-[#52b788] shrink-0">Buka</span>
              </Link>
            )}

            {/* Results Count & Sort Dropdown */}
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#5c554d] dark:text-[#a89f94]">
                Menampilkan <span className="tabular-nums font-bold text-[#1c1917] dark:text-[#f5f1eb]">{results.length}</span> tempat cocok
              </p>

              <div className="relative">
                <button
                  onClick={() => setSortDropdownOpen((v) => !v)}
                  className="flex min-h-[40px] items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-semibold text-[#1c1917] dark:text-[#f5f1eb] transition-colors"
                  type="button"
                  aria-expanded={sortDropdownOpen}
                >
                  <span>{SORT_LABEL[sort]}</span>
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">expand_more</span>
                </button>

                {sortDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setSortDropdownOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-1.5 w-48 rounded-2xl bg-white dark:bg-[#1a1815] p-1.5 shadow-lg border border-[#e4ded4] dark:border-[#2e2a24] z-30 space-y-0.5">
                      {(Object.keys(SORT_LABEL) as SortOption[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSort(opt);
                            setSortDropdownOpen(false);
                          }}
                          className={cn(
                            "w-full min-h-[40px] text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors",
                            sort === opt
                              ? "bg-[#fdf4f1] dark:bg-[#2b1a16] text-[#b84a32] dark:text-[#e06b51] font-bold"
                              : "text-[#5c554d] dark:text-[#a89f94] hover:bg-[#efece6] dark:hover:bg-[#24211d]"
                          )}
                        >
                          <span>{SORT_LABEL[opt]}</span>
                          {sort === opt && (
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Responsive Cards Grid */}
            {visibleResults.length > 0 ? (
              <>
                <div
                  className={cn(
                    "grid grid-cols-1 gap-3.5",
                    desktopEnabled && "md:grid-cols-2 xl:grid-cols-3 lg:gap-4"
                  )}
                >
                  <AnimatePresence mode="popLayout">
                    {visibleResults.map((match, idx) => (
                      <PlaceCard
                        key={match.place.id}
                        match={match}
                        rank={idx}
                        maxBudget={prefs.maxBudget}
                      />
                    ))}
                  </AnimatePresence>
                </div>

                {remainingCount > 0 && (
                  <div className="pt-2 pb-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPageState((prev) => ({
                          key: paginationKey,
                          count: (prev.key === paginationKey ? prev.count : PAGE_SIZE) + PAGE_SIZE,
                        }))
                      }
                      className="w-full min-h-[44px] rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] px-4 py-2.5 text-xs font-bold text-[#b84a32] dark:text-[#e06b51] transition-colors tactile-pop tabular-nums"
                    >
                      Tampilkan lebih banyak (sisa {remainingCount} tempat)
                    </button>
                  </div>
                )}
              </>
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
          </div>
        </div>
      </div>

      {/* Modals */}
      <FilterSheet key={filterKey} open={filterOpen} onOpenChange={setFilterOpen} />
      <LocationModal open={locationOpen} onOpenChange={setLocationOpen} />
    </div>
  );
}
