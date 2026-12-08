"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CATEGORIES, labelOf } from "@/lib/constants";
import { rankPlaces } from "@/lib/matching";
import { useWeather } from "@/lib/use-weather";
import {
  cn,
  estimateCrowdSlots,
  formatDateLong,
  formatDistance,
  formatPriceRange,
  formatRupiahShort,
  haversineKm,
  toDateKey,
} from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

type ReportType = "visit-plan" | "recommendations" | "favorites" | "preferences";

const REPORT_TABS: { id: ReportType; title: string; docCode: string }[] = [
  { id: "visit-plan", title: "Laporan Rencana Kunjungan", docCode: "CCK/RPT/VP-01" },
  { id: "recommendations", title: "Laporan Rekomendasi Tempat", docCode: "CCK/RPT/RC-02" },
  { id: "favorites", title: "Laporan Tempat Favorit", docCode: "CCK/RPT/FV-03" },
  { id: "preferences", title: "Laporan Preferensi & Filter", docCode: "CCK/RPT/PF-04" },
];

function csvEscape(v: string | number): string {
  const s = String(v).replace(/"/g, '""');
  return `"${s}"`;
}

export default function ReportsPage() {
  const places = useAppStore((s) => s.places);
  const plans = useAppStore((s) => s.plans);
  const favorites = useAppStore((s) => s.favorites);
  const prefs = useAppStore((s) => s.preferences);
  const query = useAppStore((s) => s.searchQuery);
  const sort = useAppStore((s) => s.sort);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const profile = useAppStore((s) => s.profile);
  const desktopEnabled = useAppStore((s) => (s.settings?.layoutMode ?? "auto") !== "mobile");
  const toast = useToast((s) => s.show);

  const { weather } = useWeather(userLocation.lat, userLocation.lng);
  const [activeReport, setActiveReport] = useState<ReportType>("visit-plan");
  const [todayKey] = useState(() => toDateKey(new Date()));

  const placeMap = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  const ranked = useMemo(
    () => rankPlaces(places, prefs, { query, sort, origin: userLocation }),
    [places, prefs, query, sort, userLocation]
  );

  const rankedByPlaceId = useMemo(
    () => new Map(ranked.map((r) => [r.place.id, r])),
    [ranked]
  );

  const favoritePlaces = useMemo(
    () => favorites.map((id) => placeMap.get(id)).filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [favorites, placeMap]
  );

  const sortedPlans = useMemo(
    () => [...plans].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [plans]
  );

  const nextPlan = useMemo(
    () => sortedPlans.find((p) => p.date >= todayKey) ?? sortedPlans[0],
    [sortedPlans, todayKey]
  );
  const nextPlanPlace = nextPlan ? placeMap.get(nextPlan.placeId) : ranked[0]?.place;
  const hourlyForecast = useMemo(
    () => (nextPlanPlace ? estimateCrowdSlots(nextPlanPlace) : []),
    [nextPlanPlace]
  );

  const categoryDistribution = useMemo(() => {
    return CATEGORIES.map((c) => ({
      category: c.label,
      count: ranked.filter((r) => r.place.category === c.value).length,
    }));
  }, [ranked]);

  const scoreSpread = useMemo(() => {
    const high = ranked.filter((r) => r.score >= 90).length;
    const mid = ranked.filter((r) => r.score >= 70 && r.score < 90).length;
    const low = ranked.filter((r) => r.score < 70).length;
    return [
      { label: "Sangat cocok (90-100%)", count: high },
      { label: "Cocok (70-89%)", count: mid },
      { label: "Cukup (<70%)", count: low },
    ];
  }, [ranked]);

  const activeMeta = REPORT_TABS.find((t) => t.id === activeReport)!;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCsv = () => {
    const rows: string[][] = [];
    let filename = "cocokin-report.csv";

    if (activeReport === "visit-plan") {
      filename = "laporan-rencana-kunjungan.csv";
      rows.push(["No", "Nama Tempat", "Area", "Jarak", "Tanggal", "Jam", "Jumlah Orang", "Status", "Catatan"]);
      sortedPlans.forEach((plan, idx) => {
        const p = placeMap.get(plan.placeId);
        const dist = p ? formatDistance(haversineKm(userLocation, p.coords), distanceUnit) : "-";
        rows.push([
          String(idx + 1),
          p?.name ?? plan.placeId,
          p?.area ?? "-",
          dist,
          plan.date,
          plan.time,
          `${plan.guests ?? 2} Orang`,
          plan.status ?? "scheduled",
          plan.notes || "-",
        ]);
      });
    } else if (activeReport === "recommendations") {
      filename = "laporan-rekomendasi-tempat.csv";
      rows.push(["Peringkat", "Nama Tempat", "Kategori", "Area", "Jarak", "Kisaran Harga", "Rating", "Kecocokan"]);
      ranked.forEach((r, idx) => {
        rows.push([
          `#${idx + 1}`,
          r.place.name,
          labelOf.category(r.place.category),
          r.place.area,
          formatDistance(r.distanceKm, distanceUnit),
          formatPriceRange(r.place.priceMin, r.place.priceMax),
          r.place.rating.toFixed(1),
          `${r.score}%`,
        ]);
      });
    } else if (activeReport === "favorites") {
      filename = "laporan-tempat-favorit.csv";
      rows.push(["No", "Nama Tempat", "Kategori", "Area", "Jarak", "Kisaran Harga", "Rating", "Jadwal Terdekat"]);
      favoritePlaces.forEach((p, idx) => {
        const dist = formatDistance(haversineKm(userLocation, p.coords), distanceUnit);
        const pPlan = sortedPlans.find((pl) => pl.placeId === p.id && pl.date >= todayKey);
        rows.push([
          String(idx + 1),
          p.name,
          labelOf.category(p.category),
          p.area,
          dist,
          formatPriceRange(p.priceMin, p.priceMax),
          p.rating.toFixed(1),
          pPlan ? `${pPlan.date} ${pPlan.time}` : "Belum dijadwalkan",
        ]);
      });
    } else {
      filename = "laporan-preferensi-pengguna.csv";
      rows.push(["Kriteria", "Nilai Aktif"]);
      rows.push(["Pengguna", profile.name]);
      rows.push(["Lokasi Pencarian", userLocation.label]);
      rows.push(["Budget Maksimal / Orang", formatRupiahShort(prefs.maxBudget)]);
      rows.push(["Jarak Maksimum", `${prefs.maxDistanceKm} km`]);
      rows.push(["Aktivitas", prefs.activity ? labelOf.activity(prefs.activity) : "Semua"]);
      rows.push(["Kategori", prefs.category ? labelOf.category(prefs.category) : "Semua"]);
      rows.push(["Suasana", prefs.atmospheres.length ? prefs.atmospheres.map(labelOf.atmosphere).join(", ") : "Bebas"]);
      rows.push(["Fasilitas Wajib", prefs.facilities.length ? prefs.facilities.map(labelOf.facility).join(", ") : "Tidak dibatasi"]);
    }

    const csvContent = "\uFEFF" + rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast(`File ${filename} diunduh`, "success");
  };

  return (
    <div
      className={cn(
        "min-h-screen bg-[#f7f4ef] dark:bg-[#11100e] text-[#1c1917] dark:text-[#f5f1eb] pb-12 px-4 pt-4 space-y-4",
        desktopEnabled && "lg:max-w-[1160px] lg:mx-auto lg:px-6 lg:pt-6"
      )}
    >
      {/* Top Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e4ded4] dark:border-[#2e2a24]">
        <div className="flex items-center gap-2">
          <Link
            href="/saved"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] flex items-center justify-center text-[#1c1917] dark:text-[#f5f1eb] hover:bg-[#efece6]"
            aria-label="Kembali ke Rencana"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
          </Link>
          <div>
            <h1 className="text-base font-extrabold tracking-tight">Pusat Laporan Output</h1>
            <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">
              Siap cetak atau ekspor CSV dari data CocokIn aktif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle variant="icon" />
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] hover:bg-[#efece6] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[17px] text-[#2a6f4e] dark:text-[#52b788]" aria-hidden="true">
              download
            </span>
            <span>Unduh CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[44px] px-4 rounded-xl bg-[#b84a32] dark:bg-[#e06b51] hover:bg-[#9e3c27] text-white dark:text-[#11100e] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">print</span>
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Report Selector Tabs (PDF Page 21) */}
      <div role="tablist" aria-label="Jenis Laporan" className="no-print grid grid-cols-2 sm:grid-cols-4 gap-2">
        {REPORT_TABS.map((tab) => {
          const active = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setActiveReport(tab.id)}
              className={cn(
                "min-h-[48px] rounded-xl border p-2.5 text-left transition-colors",
                active
                  ? "bg-[#b84a32] dark:bg-[#e06b51] border-transparent text-white dark:text-[#11100e]"
                  : "bg-white dark:bg-[#1a1815] border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94] hover:border-[#b84a32]/40"
              )}
            >
              <span className="block text-[10px] font-bold opacity-80">{tab.docCode}</span>
              <span className="block text-xs font-bold mt-0.5 leading-snug">{tab.title}</span>
            </button>
          );
        })}
      </div>

      {/* Printable Document Sheet */}
      <article className="rounded-2xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] p-5 space-y-5">
        {/* Document Header */}
        <header className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#e4ded4] dark:border-[#2e2a24]">
          <div>
            <p className="text-xs font-extrabold text-[#b84a32] dark:text-[#e06b51]">
              CocokIn · Aplikasi Pencarian Tempat
            </p>
            <h2 className="text-lg font-extrabold mt-0.5">{activeMeta.title}</h2>
            <p className="text-xs text-[#5c554d] dark:text-[#a89f94] mt-0.5">
              Pengguna: {profile.name} · Lokasi: {userLocation.label}
              {weather ? ` · Cuaca: ${weather.temperatureC}°C ${weather.label}` : ""}
            </p>
          </div>
          <div className="text-left sm:text-right text-[11px] text-[#5c554d] dark:text-[#a89f94] tabular-nums">
            <p className="font-bold text-[#1c1917] dark:text-[#f5f1eb]">Dok: {activeMeta.docCode}</p>
            <p>Tanggal cetak: {formatDateLong(todayKey)}</p>
          </div>
        </header>

        {/* Report 1: Visit Plan */}
        {activeReport === "visit-plan" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Total Agenda</p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">{sortedPlans.length} Tempat</p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Status Terdekat</p>
                <p className="text-base font-extrabold mt-0.5">
                  {nextPlan ? (nextPlan.status === "completed" ? "Selesai" : "Terjadwal") : "Kosong"}
                </p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Lokasi Tujuan</p>
                <p className="text-sm font-extrabold mt-0.5 truncate">{nextPlanPlace?.area ?? "-"}</p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Kondisi Saat Ini</p>
                <p className="text-base font-extrabold text-[#2a6f4e] dark:text-[#52b788] mt-0.5">
                  {nextPlanPlace
                    ? nextPlanPlace.crowdLevel === "low"
                      ? "Lengang"
                      : nextPlanPlace.crowdLevel === "medium"
                      ? "Kondusif"
                      : "Ramai"
                    : "-"}
                </p>
              </div>
            </div>

            {nextPlanPlace && (
              <div className="rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold">
                    Prakiraan Keramaian: {nextPlanPlace.name}
                  </h3>
                  <span className="text-[10px] text-[#5c554d] dark:text-[#a89f94]">
                    Estimasi pola kunjungan per jam
                  </span>
                </div>
                <div className="space-y-2">
                  {hourlyForecast.map((slot) => (
                    <div key={slot.time} className="flex items-center gap-3 text-xs">
                      <span className="w-12 font-bold tabular-nums">{slot.time}</span>
                      <span className="w-16 font-semibold text-[#5c554d] dark:text-[#a89f94]">{slot.label}</span>
                      <div className="flex-1 h-2 rounded-full bg-[#efece6] dark:bg-[#24211d] overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full",
                            slot.level === "low"
                              ? "bg-[#2a6f4e] dark:bg-[#52b788]"
                              : slot.level === "medium"
                              ? "bg-[#c27d23] dark:bg-[#e9a84c]"
                              : "bg-[#b84a32] dark:bg-[#e06b51]"
                          )}
                          style={{ width: `${slot.occupancyPct}%` }}
                        />
                      </div>
                      <span className="w-10 text-right tabular-nums font-bold">{slot.occupancyPct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]">
                    <th className="py-2 pr-3 font-bold">No</th>
                    <th className="py-2 pr-3 font-bold">Nama Tempat</th>
                    <th className="py-2 pr-3 font-bold">Lokasi &amp; Jarak</th>
                    <th className="py-2 pr-3 font-bold">Tanggal &amp; Jam</th>
                    <th className="py-2 pr-3 font-bold">Jumlah Orang</th>
                    <th className="py-2 font-bold">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPlans.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[#5c554d] dark:text-[#a89f94]">
                        Belum ada rencana kunjungan tersimpan.
                      </td>
                    </tr>
                  ) : (
                    sortedPlans.map((plan, idx) => {
                      const p = placeMap.get(plan.placeId);
                      const dist = p ? formatDistance(haversineKm(userLocation, p.coords), distanceUnit) : "-";
                      return (
                        <tr key={plan.id} className="border-b border-[#efece6] dark:border-[#2e2a24]">
                          <td className="py-2.5 pr-3 tabular-nums font-bold">{idx + 1}</td>
                          <td className="py-2.5 pr-3 font-bold">{p?.name ?? plan.placeId}</td>
                          <td className="py-2.5 pr-3 text-[#5c554d] dark:text-[#a89f94]">
                            {p?.area ?? "-"} ({dist})
                          </td>
                          <td className="py-2.5 pr-3 tabular-nums">
                            {plan.date} · {plan.time} WIB
                          </td>
                          <td className="py-2.5 pr-3 tabular-nums font-semibold">{plan.guests ?? 2} Orang</td>
                          <td className="py-2.5 text-[#5c554d] dark:text-[#a89f94]">{plan.notes || "-"}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Report 2: Rekomendasi Tempat */}
        {activeReport === "recommendations" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Total Rekomendasi</p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">{ranked.length} Tempat</p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Kecocokan Tertinggi</p>
                <p className="text-base font-extrabold tabular-nums text-[#b84a32] dark:text-[#e06b51] mt-0.5">
                  {ranked[0] ? `${ranked[0].score}%` : "-"}
                </p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Jarak Terdekat</p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">
                  {ranked.length > 0
                    ? formatDistance(Math.min(...ranked.map((r) => r.distanceKm)), distanceUnit)
                    : "-"}
                </p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Rating Tertinggi</p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">
                  {ranked.length > 0 ? Math.max(...ranked.map((r) => r.place.rating)).toFixed(1) : "-"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] p-3.5 space-y-2">
                <h3 className="text-xs font-bold">Skor Kecocokan Top 5</h3>
                {ranked.slice(0, 5).map((r) => (
                  <div key={r.place.id} className="flex items-center gap-2 text-xs">
                    <span className="w-32 truncate font-medium">{r.place.name}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#efece6] dark:bg-[#24211d] overflow-hidden">
                      <div className="h-full bg-[#b84a32] dark:bg-[#e06b51] rounded-full" style={{ width: `${r.score}%` }} />
                    </div>
                    <span className="w-10 text-right font-bold tabular-nums">{r.score}%</span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] p-3.5 space-y-2">
                <h3 className="text-xs font-bold">Distribusi Kategori</h3>
                {categoryDistribution.map((c) => (
                  <div key={c.category} className="flex items-center justify-between text-xs py-0.5">
                    <span className="text-[#5c554d] dark:text-[#a89f94]">{c.category}</span>
                    <span className="font-bold tabular-nums">{c.count} tempat</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]">
                    <th className="py-2 pr-3 font-bold">No</th>
                    <th className="py-2 pr-3 font-bold">Nama Tempat</th>
                    <th className="py-2 pr-3 font-bold">Kategori &amp; Area</th>
                    <th className="py-2 pr-3 font-bold">Jarak</th>
                    <th className="py-2 pr-3 font-bold">Harga</th>
                    <th className="py-2 pr-3 font-bold">Rating</th>
                    <th className="py-2 font-bold">Cocok</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.slice(0, 15).map((r, idx) => (
                    <tr key={r.place.id} className="border-b border-[#efece6] dark:border-[#2e2a24]">
                      <td className="py-2.5 pr-3 tabular-nums font-bold">{idx + 1}</td>
                      <td className="py-2.5 pr-3 font-bold">{r.place.name}</td>
                      <td className="py-2.5 pr-3 text-[#5c554d] dark:text-[#a89f94]">
                        {labelOf.category(r.place.category)} · {r.place.area}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{formatDistance(r.distanceKm, distanceUnit)}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{formatPriceRange(r.place.priceMin, r.place.priceMax)}</td>
                      <td className="py-2.5 pr-3 tabular-nums font-semibold">{r.place.rating.toFixed(1)}</td>
                      <td className="py-2.5 tabular-nums font-extrabold text-[#b84a32] dark:text-[#e06b51]">
                        {r.score}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Report 3: Tempat Favorit */}
        {activeReport === "favorites" && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Total Favorit</p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">{favoritePlaces.length} Tempat</p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Agenda Aktif</p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">
                  {sortedPlans.filter((p) => p.date >= todayKey).length} Jadwal
                </p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Agenda Terdekat</p>
                <p className="text-sm font-extrabold tabular-nums mt-0.5">{nextPlan ? nextPlan.date : "-"}</p>
              </div>
            </div>

            {favoritePlaces.length >= 2 && (
              <div className="overflow-x-auto rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] p-3">
                <h3 className="text-xs font-bold mb-2">Perbandingan 2 Tempat Favorit Utama</h3>
                <table className="w-full text-left text-xs border-collapse min-w-[420px]">
                  <thead>
                    <tr className="border-b border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]">
                      <th className="py-2 pr-3 font-bold">Kriteria</th>
                      <th className="py-2 pr-3 font-bold">{favoritePlaces[0].name}</th>
                      <th className="py-2 font-bold">{favoritePlaces[1].name}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[#efece6] dark:border-[#2e2a24]">
                      <td className="py-2 pr-3 text-[#5c554d] dark:text-[#a89f94]">Jarak dari lokasi</td>
                      <td className="py-2 pr-3 tabular-nums font-semibold">
                        {formatDistance(haversineKm(userLocation, favoritePlaces[0].coords), distanceUnit)}
                      </td>
                      <td className="py-2 tabular-nums font-semibold">
                        {formatDistance(haversineKm(userLocation, favoritePlaces[1].coords), distanceUnit)}
                      </td>
                    </tr>
                    <tr className="border-b border-[#efece6] dark:border-[#2e2a24]">
                      <td className="py-2 pr-3 text-[#5c554d] dark:text-[#a89f94]">Kisaran harga</td>
                      <td className="py-2 pr-3 tabular-nums">
                        {formatPriceRange(favoritePlaces[0].priceMin, favoritePlaces[0].priceMax)}
                      </td>
                      <td className="py-2 tabular-nums">
                        {formatPriceRange(favoritePlaces[1].priceMin, favoritePlaces[1].priceMax)}
                      </td>
                    </tr>
                    <tr className="border-b border-[#efece6] dark:border-[#2e2a24]">
                      <td className="py-2 pr-3 text-[#5c554d] dark:text-[#a89f94]">Rating</td>
                      <td className="py-2 pr-3 tabular-nums font-bold">{favoritePlaces[0].rating.toFixed(1)}</td>
                      <td className="py-2 tabular-nums font-bold">{favoritePlaces[1].rating.toFixed(1)}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-[#5c554d] dark:text-[#a89f94]">Kecocokan filter aktif</td>
                      <td className="py-2 pr-3 tabular-nums font-bold text-[#b84a32] dark:text-[#e06b51]">
                        {rankedByPlaceId.get(favoritePlaces[0].id)?.score ?? "-"}%
                      </td>
                      <td className="py-2 tabular-nums font-bold text-[#b84a32] dark:text-[#e06b51]">
                        {rankedByPlaceId.get(favoritePlaces[1].id)?.score ?? "-"}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[500px]">
                <thead>
                  <tr className="border-b border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]">
                    <th className="py-2 pr-3 font-bold">No</th>
                    <th className="py-2 pr-3 font-bold">Nama Tempat</th>
                    <th className="py-2 pr-3 font-bold">Kategori &amp; Area</th>
                    <th className="py-2 pr-3 font-bold">Harga</th>
                    <th className="py-2 font-bold">Jadwal</th>
                  </tr>
                </thead>
                <tbody>
                  {favoritePlaces.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[#5c554d] dark:text-[#a89f94]">
                        Belum ada tempat favorit yang disimpan.
                      </td>
                    </tr>
                  ) : (
                    favoritePlaces.map((p, idx) => {
                      const pPlan = sortedPlans.find((pl) => pl.placeId === p.id && pl.date >= todayKey);
                      return (
                        <tr key={p.id} className="border-b border-[#efece6] dark:border-[#2e2a24]">
                          <td className="py-2.5 pr-3 tabular-nums font-bold">{idx + 1}</td>
                          <td className="py-2.5 pr-3 font-bold">{p.name}</td>
                          <td className="py-2.5 pr-3 text-[#5c554d] dark:text-[#a89f94]">
                            {labelOf.category(p.category)} · {p.area}
                          </td>
                          <td className="py-2.5 pr-3 tabular-nums">{formatPriceRange(p.priceMin, p.priceMax)}</td>
                          <td className="py-2.5 tabular-nums">
                            {pPlan ? `${pPlan.date} · ${pPlan.time} WIB` : "Belum dijadwalkan"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Report 4: Preferensi & Filter */}
        {activeReport === "preferences" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Budget Maks / Orang</p>
                <p className="text-base font-extrabold tabular-nums text-[#b84a32] dark:text-[#e06b51] mt-0.5">
                  {formatRupiahShort(prefs.maxBudget)}
                </p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Jarak Maksimum</p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">{prefs.maxDistanceKm} km</p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Jenis Aktivitas</p>
                <p className="text-sm font-extrabold mt-0.5 truncate">
                  {prefs.activity ? labelOf.activity(prefs.activity) : "Semua"}
                </p>
              </div>
              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
                <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Kategori Tempat</p>
                <p className="text-sm font-extrabold mt-0.5 truncate">
                  {prefs.category ? labelOf.category(prefs.category) : "Semua"}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] p-3.5 space-y-2.5">
              <h3 className="text-xs font-bold">Sebaran Skor Kecocokan ({ranked.length} Tempat)</h3>
              {scoreSpread.map((bucket) => {
                const pct = ranked.length > 0 ? Math.round((bucket.count / ranked.length) * 100) : 0;
                return (
                  <div key={bucket.label} className="flex items-center gap-3 text-xs">
                    <span className="w-40 text-[#5c554d] dark:text-[#a89f94]">{bucket.label}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#efece6] dark:bg-[#24211d] overflow-hidden">
                      <div className="h-full bg-[#b84a32] dark:bg-[#e06b51] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-16 text-right font-bold tabular-nums">{bucket.count} tempat</span>
                  </div>
                );
              })}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]">
                    <th className="py-2 pr-3 font-bold">Kriteria Filter</th>
                    <th className="py-2 pr-3 font-bold">Nilai Aktif</th>
                    <th className="py-2 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { k: "Budget maksimal / orang", v: formatRupiahShort(prefs.maxBudget), s: "Aktif" },
                    { k: "Jarak maksimum dari lokasi", v: `${prefs.maxDistanceKm} km`, s: "Aktif" },
                    { k: "Suasana yang dicari", v: prefs.atmospheres.length ? prefs.atmospheres.map(labelOf.atmosphere).join(", ") : "Semua suasana", s: prefs.atmospheres.length ? "Aktif" : "Standar" },
                    { k: "Fasilitas wajib", v: prefs.facilities.length ? prefs.facilities.map(labelOf.facility).join(", ") : "Tidak dibatasi", s: prefs.facilities.length ? "Aktif" : "Standar" },
                    { k: "Lokasi acuan", v: userLocation.label, s: "Aktif" },
                  ].map((row) => (
                    <tr key={row.k} className="border-b border-[#efece6] dark:border-[#2e2a24]">
                      <td className="py-2.5 pr-3 font-semibold">{row.k}</td>
                      <td className="py-2.5 pr-3 text-[#5c554d] dark:text-[#a89f94]">{row.v}</td>
                      <td className="py-2.5 font-bold text-[#2a6f4e] dark:text-[#52b788]">{row.s}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <footer className="pt-4 border-t border-[#e4ded4] dark:border-[#2e2a24] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5c554d] dark:text-[#a89f94]">
          <span>Laporan dibuat otomatis dari data aktif CocokIn. Status keramaian per jam bersifat prakiraan.</span>
          <span>CocokIn Kelompok 7</span>
        </footer>
      </article>
    </div>
  );
}
