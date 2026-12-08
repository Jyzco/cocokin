"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AmbientHeader } from "@/components/place/AmbientHeader";
import { ReviewsSection } from "@/components/place/ReviewsSection";
import { VisitPlanSheet } from "@/components/place/VisitPlanSheet";
import { SmartImage } from "@/components/ui/SmartImage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ATMOSPHERES, CROWD_META, FACILITIES, labelOf } from "@/lib/constants";
import { evaluatePlace } from "@/lib/matching";
import type { CrowdLevel } from "@/lib/types";
import { useWeather } from "@/lib/use-weather";
import {
  cn,
  estimateCrowdSlots,
  formatDistance,
  formatPriceRange,
  formatRupiah,
  googleMapsDirectionUrl,
  isOpenNow,
  openStreetMapEmbedUrl,
  relativeDayLabel,
  timeAgo,
  toDateKey,
} from "@/lib/utils";
import { useAppStore, usePlace, useToast } from "@/store/app-store";

type DetailTab = "plan" | "info" | "reviews";

export default function PlaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const place = usePlace(id);
  const prefs = useAppStore((s) => s.preferences);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const desktopEnabled = useAppStore((s) => (s.settings?.layoutMode ?? "auto") !== "mobile");
  const isFav = useAppStore((s) => s.favorites.includes(id));
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const updateCrowd = useAppStore((s) => s.updateCrowd);
  const addPlan = useAppStore((s) => s.addPlan);
  const allPlans = useAppStore((s) => s.plans);
  const toast = useToast((s) => s.show);

  const { weather } = useWeather(
    place?.coords.lat ?? userLocation.lat,
    place?.coords.lng ?? userLocation.lng
  );

  const [activeTab, setActiveTab] = useState<DetailTab>("plan");
  const [planOpen, setPlanOpen] = useState(false);
  const [planKey, setPlanKey] = useState(0);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [ambientPaused, setAmbientPaused] = useState(false);

  const days = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      return new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    });
  }, []);
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [selectedSlot, setSelectedSlot] = useState("14:00");
  const [guests, setGuests] = useState(2);
  const [quickNotes, setQuickNotes] = useState("");

  const evaluation = useMemo(
    () => (place ? evaluatePlace(place, prefs, userLocation) : null),
    [place, prefs, userLocation]
  );

  const crowdForecasts = useMemo(
    () => (place ? estimateCrowdSlots(place) : []),
    [place]
  );

  const nextPlan = useMemo(() => {
    const today = toDateKey(new Date());
    return allPlans
      .filter((p) => p.placeId === id && p.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  }, [allPlans, id]);

  const menuGroups = useMemo(() => {
    const groups = new Map<string, NonNullable<typeof place>["menu"]>();
    place?.menu.forEach((m) => {
      const g = m.group ?? "Menu";
      groups.set(g, [...(groups.get(g) ?? []), m]);
    });
    return [...groups.entries()];
  }, [place]);

  if (!place || !evaluation) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-8 text-center bg-[#f7f4ef] dark:bg-[#11100e] text-[#1c1917] dark:text-[#f5f1eb]">
        <span className="material-symbols-outlined text-5xl text-[#5c554d]" aria-hidden="true">search_off</span>
        <h1 className="text-lg font-bold">Tempat tidak ditemukan</h1>
        <p className="text-sm text-[#5c554d] dark:text-[#a89f94]">Mungkin sudah dihapus atau belum terdaftar.</p>
        <Link
          href="/"
          className="mt-2 min-h-[44px] inline-flex items-center rounded-xl bg-[#b84a32] hover:bg-[#9e3c27] px-5 py-2.5 text-xs font-bold text-white transition-colors"
        >
          Kembali ke Jelajah
        </Link>
      </div>
    );
  }

  const { result: match, excludedReason } = evaluation;
  const open = isOpenNow(place.openHours);
  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));

  const share = async () => {
    const data = { title: place.name, text: `${place.name}, cek di CocokIn`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        toast("Link tempat disalin", "success");
      }
    } catch {
      /* user cancelled */
    }
  };

  const onFav = () => {
    const added = toggleFavorite(place.id);
    toast(added ? "Disimpan ke Favorit" : "Dihapus dari Favorit", added ? "success" : "default");
  };

  const handleReportCrowd = (level: CrowdLevel) => {
    updateCrowd(place.id, level);
    const meta = CROWD_META[level];
    toast(`Status keramaian diperbarui: ${meta.label}`, "success");
  };

  const handleQuickSavePlan = () => {
    addPlan({
      placeId: place.id,
      date: selectedDate,
      time: selectedSlot,
      guests,
      status: "scheduled",
      notes: quickNotes.trim(),
    });
    setQuickNotes("");
    toast(`Rencana disimpan: ${relativeDayLabel(selectedDate)} ${selectedSlot} (${guests} Orang)`, "success");
  };

  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];

  const roundBtn =
    "tactile-pop flex h-11 w-11 items-center justify-center rounded-xl bg-black/50 text-white backdrop-blur-md border border-white/20 transition-colors hover:bg-black/70";

  const galleryPhotos = [
    place.images[0] || "",
    place.images[1] || place.images[0] || "",
    place.images[2] || place.images[0] || "",
  ];

  // Shared Plan Builder Card (used inside Mobile "Rencana" tab AND Desktop right sticky column)
  const planBuilderCard = (
    <section
      aria-label="Jadwalkan Kunjungan"
      className="rounded-2xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] p-4 space-y-4"
    >
      {nextPlan && (
        <Link
          href="/saved"
          className="flex min-h-[56px] items-center gap-3 rounded-xl bg-[#fdf4f1] dark:bg-[#2b1a16] p-3 border border-[#b84a32]/30 dark:border-[#e06b51]/30"
        >
          <div className="w-10 h-10 rounded-xl bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">calendar_today</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#b84a32] dark:text-[#e06b51]">
              Terjadwal {relativeDayLabel(nextPlan.date)}, <span className="tabular-nums">{nextPlan.time}</span> WIB ({nextPlan.guests ?? 2} Orang)
            </p>
            <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94] truncate">
              {nextPlan.notes || "Ketuk untuk kelola di halaman Rencana"}
            </p>
          </div>
          <span className="material-symbols-outlined text-[#b84a32] dark:text-[#e06b51] text-[18px]" aria-hidden="true">
            chevron_right
          </span>
        </Link>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Pilih Tanggal Kunjungan</h2>
          <button
            type="button"
            onClick={() => {
              setPlanKey((k) => k + 1);
              setPlanOpen(true);
            }}
            className="text-[11px] font-bold text-[#b84a32] dark:text-[#e06b51] hover:underline"
          >
            14 Hari Lengkap
          </button>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {days.map((d) => {
            const key = toDateKey(d);
            const active = key === selectedDate;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(key)}
                className={cn(
                  "flex flex-col items-center justify-center min-w-[54px] h-16 rounded-xl border transition-colors tactile-pop",
                  active
                    ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border-transparent"
                    : "bg-[#f7f4ef] dark:bg-[#24211d] border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]"
                )}
              >
                <span className="text-[10px] font-semibold">{dayNames[d.getDay()]}</span>
                <span className="text-base font-extrabold tabular-nums my-0.5">{String(d.getDate()).padStart(2, "0")}</span>
                <span className="text-[9px] font-semibold uppercase">{monthNames[d.getMonth()]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Pilih Jam Rencana Kunjungan</h2>
          <span className="text-[10px] font-medium text-[#5c554d] dark:text-[#a89f94]">
            Prakiraan keramaian (estimasi)
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {crowdForecasts.map((slot) => {
            const active = selectedSlot === slot.time;
            return (
              <button
                key={slot.time}
                type="button"
                onClick={() => setSelectedSlot(slot.time)}
                className={cn(
                  "min-h-[54px] rounded-xl p-2 border text-center transition-colors tactile-pop flex flex-col items-center justify-center",
                  active
                    ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border-transparent"
                    : "bg-[#f7f4ef] dark:bg-[#24211d] border-[#e4ded4] dark:border-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb]"
                )}
              >
                <span className="text-xs font-extrabold tabular-nums">{slot.time}</span>
                <span
                  className={cn(
                    "text-[10px] font-bold mt-0.5 uppercase",
                    active
                      ? "text-white/95 dark:text-[#11100e]"
                      : slot.level === "low"
                      ? "text-[#2a6f4e] dark:text-[#52b788]"
                      : slot.level === "medium"
                      ? "text-[#c27d23] dark:text-[#e9a84c]"
                      : "text-[#b84a32] dark:text-[#e06b51]"
                  )}
                >
                  {slot.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] p-3 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Jumlah Orang</span>
          <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Dicatat di agenda kunjungan</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGuests((g) => Math.max(1, g - 1))}
            disabled={guests <= 1}
            aria-label="Kurangi jumlah orang"
            className="h-11 w-11 rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] flex items-center justify-center disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">remove</span>
          </button>
          <span className="min-w-[56px] text-center text-xs font-bold tabular-nums">
            {guests} Orang
          </span>
          <button
            type="button"
            onClick={() => setGuests((g) => Math.min(20, g + 1))}
            disabled={guests >= 20}
            aria-label="Tambah jumlah orang"
            className="h-11 w-11 rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] flex items-center justify-center disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
          </button>
        </div>
      </div>

      <div>
        <label htmlFor="detail-quick-notes" className="block text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] mb-1.5">
          Catatan Kunjungan (Opsional)
        </label>
        <input
          id="detail-quick-notes"
          type="text"
          value={quickNotes}
          onChange={(e) => setQuickNotes(e.target.value)}
          placeholder="Contoh: Zona fokus AC lantai 2 dekat colokan"
          className="w-full min-h-[44px] rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] px-3 text-xs text-[#1c1917] dark:text-[#f5f1eb] placeholder:text-[#5c554d]/70 focus:outline-none focus:border-[#b84a32]"
        />
      </div>

      {desktopEnabled && (
        <div className="hidden lg:flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={handleQuickSavePlan}
            className="w-full min-h-[48px] rounded-xl bg-[#b84a32] dark:bg-[#e06b51] hover:bg-[#9e3c27] text-white dark:text-[#11100e] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors tactile-pop tabular-nums"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">bookmark_add</span>
            <span>Simpan Rencana ({selectedSlot})</span>
          </button>

          <a
            href={googleMapsDirectionUrl(place.coords, place.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] hover:border-[#b84a32] bg-[#f7f4ef] dark:bg-[#24211d] text-[#1c1917] dark:text-[#f5f1eb] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
              directions
            </span>
            <span>Buka Rute di Google Maps</span>
          </a>
        </div>
      )}
    </section>
  );

  // Shared Crowd Status Section
  const crowdStatusCard = (
    <section
      aria-label="Status Kepadatan"
      className="rounded-2xl border border-[#2a6f4e]/30 dark:border-[#52b788]/30 bg-[#e6f4ec] dark:bg-[#143324] p-3.5 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#2a6f4e] dark:bg-[#52b788]" />
          <span className="text-xs font-extrabold text-[#1c1917] dark:text-[#f5f1eb]">
            Kondisi Saat Ini: {place.crowdLevel === "low" ? "Lengang" : place.crowdLevel === "medium" ? "Kondusif" : "Ramai"}
          </span>
        </div>
        <span className="text-[10px] font-semibold text-[#2a6f4e] dark:text-[#52b788] bg-white/90 dark:bg-[#11100e]/60 px-2 py-0.5 rounded-lg tabular-nums">
          {timeAgo(place.crowdUpdatedAt)}
        </span>
      </div>

      <p className="text-xs text-[#1c1917]/85 dark:text-[#f5f1eb]/85 leading-relaxed">
        {place.crowdLevel === "low"
          ? "Suasana relatif tenang dan kondusif untuk fokus kerja atau belajar dengan banyak meja kosong."
          : place.crowdLevel === "medium"
          ? "Kepadatan sedang dengan beberapa area duduk terisi, cocok untuk diskusi atau nongkrong."
          : "Suasana sedang ramai. Disarankan datang lebih awal atau reservasi tempat."}
      </p>

      <div className="pt-2 border-t border-[#2a6f4e]/20 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-[#1c1917] dark:text-[#f5f1eb]">Bantu lapor kondisi:</span>
        <div className="flex items-center gap-1.5">
          {(["low", "medium", "high"] as CrowdLevel[]).map((lvl) => {
            const meta = CROWD_META[lvl];
            const active = place.crowdLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => handleReportCrowd(lvl)}
                className={cn(
                  "min-h-[38px] px-3 py-1 rounded-xl font-bold transition-colors tactile-pop",
                  active
                    ? "bg-[#2a6f4e] dark:bg-[#52b788] text-white dark:text-[#11100e]"
                    : "bg-white dark:bg-[#1a1815] text-[#1c1917] dark:text-[#f5f1eb] border border-[#2a6f4e]/25"
                )}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );

  // Shared Info, Map & Menu Sections
  const infoSections = (
    <div className="space-y-4">
      <section aria-label="Analisis Kecocokan" className="bg-white dark:bg-[#1a1815] rounded-2xl p-4 border border-[#e4ded4] dark:border-[#2e2a24] space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-[#efece6] dark:border-[#2e2a24]">
          <div>
            <span className="text-[11px] font-bold text-[#b84a32] dark:text-[#e06b51]">CocokIn Match</span>
            <h2 className="text-sm font-bold text-[#1c1917] dark:text-[#f5f1eb]">Kenapa Cocok untukmu?</h2>
          </div>
          <span className="bg-[#e6f4ec] dark:bg-[#143324] text-[#2a6f4e] dark:text-[#52b788] px-3 py-1 rounded-lg font-extrabold text-xs tabular-nums">
            {match.score}% Cocok
          </span>
        </div>

        <div className={cn("space-y-2.5", desktopEnabled && "lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0")}>
          {match.components.map((comp) => {
            const pct = Math.round(comp.value * 100);
            return (
              <div key={comp.key} className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-[#1c1917] dark:text-[#f5f1eb]">{comp.label}</span>
                  <span className="font-bold text-[#b84a32] dark:text-[#e06b51] tabular-nums">{pct}%</span>
                </div>
                <div className="w-full bg-[#efece6] dark:bg-[#24211d] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#b84a32] dark:bg-[#e06b51] h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Suasana dan Fasilitas" className="bg-white dark:bg-[#1a1815] rounded-2xl p-4 border border-[#e4ded4] dark:border-[#2e2a24] space-y-3.5">
        <div>
          <h2 className="text-xs font-bold mb-2">Suasana Tempat</h2>
          <div className="flex flex-wrap gap-1.5">
            {place.atmospheres.map((a) => {
              const meta = ATMOSPHERES.find((item) => item.value === a);
              const matched = match.matchedAtmospheres.includes(a);
              return (
                <span
                  key={a}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border",
                    matched
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border-transparent"
                      : "bg-[#f7f4ef] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] border-[#e4ded4] dark:border-[#2e2a24]"
                  )}
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    {meta?.icon ?? "auto_awesome"}
                  </span>
                  <span>{meta?.label ?? a}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#efece6] dark:border-[#2e2a24]">
          <h2 className="text-xs font-bold mb-2">Fasilitas Tersedia</h2>
          <div className="grid grid-cols-3 gap-1.5">
            {place.facilities.map((f) => {
              const meta = FACILITIES.find((item) => item.value === f);
              const Icon = meta?.icon;
              return (
                <div
                  key={f}
                  className="flex items-center gap-1.5 rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] px-2.5 py-2 border border-[#e4ded4] dark:border-[#2e2a24] text-[11px] font-semibold"
                >
                  {Icon && <Icon className="w-3.5 h-3.5 text-[#b84a32] dark:text-[#e06b51] shrink-0" aria-hidden="true" />}
                  <span className="truncate">{meta?.label ?? f}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-label="Menu Populer" className="bg-white dark:bg-[#1a1815] rounded-2xl p-4 border border-[#e4ded4] dark:border-[#2e2a24] space-y-3">
        <div className="flex items-center justify-between border-b border-[#efece6] dark:border-[#2e2a24] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#b84a32] dark:text-[#e06b51] text-[20px]" aria-hidden="true">
              restaurant_menu
            </span>
            <h2 className="text-sm font-bold">Menu &amp; Perkiraan Harga</h2>
          </div>
          <span className="text-[10px] font-semibold text-[#5c554d] dark:text-[#a89f94]">
            Update {timeAgo(place.menuUpdatedAt)}
          </span>
        </div>

        <div className={cn("space-y-3", desktopEnabled && "lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0")}>
          {menuGroups.map(([groupName, items]) => (
            <div key={groupName} className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#5c554d] dark:text-[#a89f94]">{groupName}</p>
              {items.map((item, idx) => (
                <div
                  key={`${groupName}-${idx}`}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-[#efece6] dark:border-[#2e2a24] last:border-none"
                >
                  <p className="font-semibold">{item.name}</p>
                  <span className="font-bold tabular-nums text-[#b84a32] dark:text-[#e06b51]">
                    {formatRupiah(item.price)}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Lokasi dan Peta" className="bg-white dark:bg-[#1a1815] rounded-2xl p-3.5 border border-[#e4ded4] dark:border-[#2e2a24] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#b84a32] dark:text-[#e06b51] text-[18px]" aria-hidden="true">
              location_on
            </span>
            Lokasi Tempat
          </h2>
          <span className="text-[11px] text-[#5c554d] dark:text-[#a89f94] font-medium">{place.area}</span>
        </div>

        <div className={cn("relative w-full h-44 rounded-xl overflow-hidden border border-[#e4ded4] dark:border-[#2e2a24] bg-[#efece6] dark:bg-[#24211d]", desktopEnabled && "lg:h-60")}>
          <iframe
            title={`Peta lokasi ${place.name}`}
            src={openStreetMapEmbedUrl(place.coords)}
            width="640"
            height="240"
            className="w-full h-full border-0"
            loading="lazy"
          />
          <div className="pointer-events-none absolute bottom-2 right-2 bg-white/95 dark:bg-[#1a1815]/95 px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#1c1917] dark:text-[#f5f1eb] border border-[#e4ded4] dark:border-[#2e2a24] tabular-nums">
            {formatDistance(match.distanceKm, distanceUnit)} dari kamu
          </div>
        </div>

        <p className="text-xs text-[#5c554d] dark:text-[#a89f94] leading-relaxed">{place.address}</p>

        {(place.phone ||
          (place.website && /^https?:\/\//i.test(place.website)) ||
          (place.googleMapsUrl && /^https:\/\//i.test(place.googleMapsUrl))) && (
          <div className="flex flex-wrap gap-2 pt-1">
            {place.phone && (
              <a
                href={`tel:${place.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#f7f4ef] hover:bg-[#efece6] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] border border-[#e4ded4] dark:border-[#2e2a24] px-3 py-1.5 text-[11px] font-semibold text-[#1c1917] dark:text-[#f5f1eb] transition-colors"
              >
                <span className="material-symbols-outlined text-[15px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                  call
                </span>
                <span>Telepon</span>
              </a>
            )}
            {place.website && /^https?:\/\//i.test(place.website) && (
              <a
                href={place.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#f7f4ef] hover:bg-[#efece6] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] border border-[#e4ded4] dark:border-[#2e2a24] px-3 py-1.5 text-[11px] font-semibold text-[#1c1917] dark:text-[#f5f1eb] transition-colors"
              >
                <span className="material-symbols-outlined text-[15px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                  language
                </span>
                <span>Website</span>
              </a>
            )}
            {place.googleMapsUrl && /^https:\/\//i.test(place.googleMapsUrl) && (
              <a
                href={place.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#f7f4ef] hover:bg-[#efece6] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] border border-[#e4ded4] dark:border-[#2e2a24] px-3 py-1.5 text-[11px] font-semibold text-[#1c1917] dark:text-[#f5f1eb] transition-colors"
              >
                <span className="material-symbols-outlined text-[15px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                  map
                </span>
                <span>Google Maps</span>
              </a>
            )}
          </div>
        )}
      </section>
    </div>
  );

  return (
    <div
      className={cn(
        "min-h-screen bg-[#f7f4ef] dark:bg-[#11100e] text-[#1c1917] dark:text-[#f5f1eb] pb-28 transition-colors duration-200",
        desktopEnabled && "lg:pb-14"
      )}
    >
      {/* Mobile Ambient Header (hidden on Desktop when desktopEnabled) */}
      <div className={cn(desktopEnabled && "lg:hidden")}>
        <AmbientHeader
          place={place}
          pausedOverride={ambientPaused}
          onTogglePlay={() => setAmbientPaused((p) => !p)}
          topLeft={
            <button type="button" onClick={goBack} className={roundBtn} aria-label="Kembali">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
            </button>
          }
          topRight={
            <div className="flex items-center gap-2">
              <ThemeToggle
                variant="icon"
                className="!w-11 !h-11 !bg-black/50 !text-white !backdrop-blur-md !border-white/20 hover:!bg-black/70"
              />
              <button type="button" onClick={share} className={roundBtn} aria-label="Bagikan tempat">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">ios_share</span>
              </button>
              <button
                type="button"
                onClick={onFav}
                className={roundBtn}
                aria-label={isFav ? "Hapus dari Favorit" : "Simpan ke Favorit"}
              >
                <span
                  className={cn("material-symbols-outlined text-[20px]", isFav ? "text-[#e06b51]" : "text-white")}
                  style={isFav ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  favorite
                </span>
              </button>
            </div>
          }
        />
      </div>

      {/* Unified Content Container */}
      <div
        className={cn(
          "relative -mt-6 z-30 rounded-t-[24px] bg-[#f7f4ef] dark:bg-[#11100e] border-t border-[#e4ded4] dark:border-[#2e2a24] px-4 pt-4 pb-6 space-y-4",
          desktopEnabled && "lg:mt-0 lg:rounded-none lg:border-t-0 lg:max-w-[1280px] lg:mx-auto lg:px-6 lg:pt-6 lg:space-y-6"
        )}
      >
        {/* Desktop Top Navigation + Place Identity Header */}
        {desktopEnabled && (
          <div className="hidden lg:flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={goBack}
              className="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
              <span>Kembali ke Jelajah</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={share}
                className="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">ios_share</span>
                <span>Bagikan</span>
              </button>
              <button
                type="button"
                onClick={onFav}
                className={cn(
                  "min-h-[44px] px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors",
                  isFav
                    ? "bg-[#fdf4f1] dark:bg-[#2b1a16] border-[#b84a32] text-[#b84a32] dark:text-[#e06b51]"
                    : "bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border-[#e4ded4] dark:border-[#2e2a24]"
                )}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  style={isFav ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  favorite
                </span>
                <span>{isFav ? "Tersimpan di Favorit" : "Simpan Favorit"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Single H1 + Freshness + Weather Row (Visible on ALL breakpoints) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] text-[11px] font-bold tabular-nums">
                  {match.score}% cocok
                </span>
                {place.verification === "verified" && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#e6f4ec] dark:bg-[#143324] text-[#2a6f4e] dark:text-[#52b788] text-[11px] font-bold">
                    <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                      verified
                    </span>
                    Terverifikasi
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-lg bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94] text-[11px] font-semibold">
                  {labelOf.category(place.category)}
                </span>
              </div>

              <h1 className={cn("text-xl font-extrabold tracking-tight text-[#1c1917] dark:text-[#f5f1eb]", desktopEnabled && "lg:text-3xl")}>
                {place.name}
              </h1>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5c554d] dark:text-[#a89f94] font-medium">
                <span className="inline-flex items-center gap-0.5 font-bold text-[#1c1917] dark:text-[#f5f1eb]">
                  <span className="material-symbols-outlined text-[15px] text-[#c27d23] dark:text-[#e9a84c]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                    star
                  </span>
                  {place.rating > 0 ? place.rating.toFixed(1) : "Baru"}
                </span>
                <span>·</span>
                <span>
                  {place.reviewCount > 0 ? `${place.reviewCount.toLocaleString("id-ID")} ulasan` : "Belum ada ulasan"}
                </span>
                <span>·</span>
                <span>{place.area}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] px-2.5 py-1.5 font-medium text-[#5c554d] dark:text-[#a89f94]">
                <span className="material-symbols-outlined text-[14px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                  update
                </span>
                Diperbarui {timeAgo(place.crowdUpdatedAt)}
              </span>

              {weather && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] px-2.5 py-1.5 font-semibold text-[#1c1917] dark:text-[#f5f1eb] tabular-nums">
                  <span className="material-symbols-outlined text-[14px] text-[#c27d23] dark:text-[#e9a84c]" aria-hidden="true">
                    {weather.icon}
                  </span>
                  <span>{weather.temperatureC}°C · {weather.label}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Bento Photo Gallery */}
        {desktopEnabled && (
          <div className="hidden lg:grid grid-cols-12 lg:grid-rows-[360px] gap-3 h-[360px] overflow-hidden">
            <button
              type="button"
              onClick={() => setSelectedImage(galleryPhotos[0])}
              className="col-span-7 relative h-[360px] min-h-0 rounded-2xl overflow-hidden border border-[#e4ded4] dark:border-[#2e2a24] group text-left"
              aria-label={`Perbesar foto utama ${place.name}`}
            >
              <SmartImage
                src={galleryPhotos[0]}
                alt={place.name}
                category={place.category}
                fetchPriority="high"
                className="w-full h-full object-cover"
                imgClassName="transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-xl bg-black/65 text-white px-3 py-1.5 text-xs font-bold backdrop-blur-sm">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">photo_library</span>
                Lihat Galeri ({place.images.length} foto)
              </span>
            </button>

            <div className="col-span-5 grid grid-rows-[174px_174px] gap-3 h-[360px] min-h-0">
              <button
                type="button"
                onClick={() => setSelectedImage(galleryPhotos[1])}
                className="relative h-[174px] min-h-0 rounded-2xl overflow-hidden border border-[#e4ded4] dark:border-[#2e2a24] group"
                aria-label={`Perbesar foto kedua ${place.name}`}
              >
                <SmartImage
                  src={galleryPhotos[1]}
                  alt={`${place.name} sudut ruangan`}
                  category={place.category}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                  imgClassName="transition-transform duration-500 group-hover:scale-105"
                />
              </button>
              <button
                type="button"
                onClick={() => setSelectedImage(galleryPhotos[2])}
                className="relative h-[174px] min-h-0 rounded-2xl overflow-hidden border border-[#e4ded4] dark:border-[#2e2a24] group"
                aria-label={`Perbesar foto ketiga ${place.name}`}
              >
                <SmartImage
                  src={galleryPhotos[2]}
                  alt={`${place.name} detail suasana`}
                  category={place.category}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                  imgClassName="transition-transform duration-500 group-hover:scale-105"
                />
              </button>
            </div>
          </div>
        )}

        {(place.verification !== "verified" || excludedReason) && (
          <div className="rounded-xl border border-[#c27d23]/40 bg-[#fdf6eb] dark:bg-[#2a2013] px-3.5 py-2.5 text-xs text-[#1c1917] dark:text-[#f5f1eb] flex items-center gap-2">
            <span className="material-symbols-outlined text-[17px] text-[#c27d23] dark:text-[#e9a84c]" aria-hidden="true">info</span>
            <span>
              {place.verification !== "verified"
                ? `Status tempat: ${place.verification === "pending" ? "Menunggu verifikasi admin" : `Ditolak (${place.rejectionReason || "perlu perbaikan"})`}`
                : `Catatan filter aktif: ${excludedReason}`}
            </span>
          </div>
        )}

        {/* Quick Facts 3-Column Row */}
        <section aria-label="Informasi Cepat" className="grid grid-cols-3 gap-2 sm:gap-2.5">
          <div className="bg-white dark:bg-[#1a1815] rounded-2xl p-2.5 sm:p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
            <span className="material-symbols-outlined text-[18px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
              near_me
            </span>
            <p className="text-[10px] text-[#5c554d] dark:text-[#a89f94] font-semibold mt-1">Jarak dari Lokasi</p>
            <p className="text-xs font-bold tabular-nums mt-0.5">{formatDistance(match.distanceKm, distanceUnit)}</p>
          </div>

          <div className="bg-white dark:bg-[#1a1815] rounded-2xl p-2.5 sm:p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
            <span className="material-symbols-outlined text-[18px] text-[#2a6f4e] dark:text-[#52b788]" aria-hidden="true">
              payments
            </span>
            <p className="text-[10px] text-[#5c554d] dark:text-[#a89f94] font-semibold mt-1">Harga / Orang</p>
            <p className="text-[11px] sm:text-xs font-bold tabular-nums leading-snug break-words mt-0.5">{formatPriceRange(place.priceMin, place.priceMax)}</p>
          </div>

          <div className="bg-white dark:bg-[#1a1815] rounded-2xl p-2.5 sm:p-3 border border-[#e4ded4] dark:border-[#2e2a24]">
            <span className="material-symbols-outlined text-[18px] text-[#c27d23] dark:text-[#e9a84c]" aria-hidden="true">
              schedule
            </span>
            <p className={cn("text-[10px] font-bold mt-1", open ? "text-[#2a6f4e] dark:text-[#52b788]" : "text-[#b84a32] dark:text-[#e06b51]")}>
              {open ? "Sedang Buka" : "Tutup"}
            </p>
            <p className="text-xs font-bold tabular-nums mt-0.5">
              {place.openHours.open} - {place.openHours.close}
            </p>
          </div>
        </section>

        {/* Desktop 12-Col Split OR Mobile Tabbed Content */}
        {desktopEnabled ? (
          <>
            {/* Desktop Split */}
            <div className="hidden lg:grid lg:grid-cols-12 lg:gap-7 lg:items-start">
              <div className="col-span-7 space-y-5">
                {place.description && (
                  <p className="text-sm text-[#5c554d] dark:text-[#a89f94] leading-relaxed bg-white dark:bg-[#1a1815] rounded-2xl p-4 border border-[#e4ded4] dark:border-[#2e2a24]">
                    {place.description}
                  </p>
                )}
                {crowdStatusCard}
                {infoSections}
                <ReviewsSection place={place} />
              </div>

              <div className="col-span-5 sticky top-24 space-y-4">
                {planBuilderCard}
              </div>
            </div>

            {/* Mobile Tabbed View */}
            <div className="lg:hidden space-y-4">
              <button
                type="button"
                onClick={() => setSelectedImage(place.images[0])}
                className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] px-4 py-2.5 flex items-center justify-between text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] hover:border-[#b84a32] transition-colors tactile-pop"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[19px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                    play_circle
                  </span>
                  <span>Lihat Galeri Suasana ({place.images.length} foto)</span>
                </span>
                <span className="text-[11px] font-semibold text-[#5c554d] dark:text-[#a89f94]">Perbesar</span>
              </button>

              <div role="tablist" aria-label="Detail Tempat" className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#efece6] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24]">
                {[
                  { id: "plan" as const, label: "Rencana" },
                  { id: "info" as const, label: "Info & Menu" },
                  { id: "reviews" as const, label: `Ulasan (${place.reviewCount})` },
                ].map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "min-h-[40px] rounded-lg px-2 py-2 text-xs font-bold transition-colors",
                        active
                          ? "bg-white dark:bg-[#1a1815] text-[#b84a32] dark:text-[#e06b51] shadow-2xs"
                          : "text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeTab === "plan" && (
                <div className="space-y-4">
                  {crowdStatusCard}
                  {planBuilderCard}
                </div>
              )}
              {activeTab === "info" && infoSections}
              {activeTab === "reviews" && <ReviewsSection place={place} />}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelectedImage(place.images[0])}
              className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] px-4 py-2.5 flex items-center justify-between text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] hover:border-[#b84a32] transition-colors tactile-pop"
            >
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[19px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                  play_circle
                </span>
                <span>Lihat Galeri Suasana ({place.images.length} foto)</span>
              </span>
              <span className="text-[11px] font-semibold text-[#5c554d] dark:text-[#a89f94]">Perbesar</span>
            </button>

            <div role="tablist" aria-label="Detail Tempat" className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#efece6] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24]">
              {[
                { id: "plan" as const, label: "Rencana" },
                { id: "info" as const, label: "Info & Menu" },
                { id: "reviews" as const, label: `Ulasan (${place.reviewCount})` },
              ].map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "min-h-[40px] rounded-lg px-2 py-2 text-xs font-bold transition-colors",
                      active
                        ? "bg-white dark:bg-[#1a1815] text-[#b84a32] dark:text-[#e06b51] shadow-2xs"
                        : "text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeTab === "plan" && (
              <div className="space-y-4">
                {crowdStatusCard}
                {planBuilderCard}
              </div>
            )}
            {activeTab === "info" && infoSections}
            {activeTab === "reviews" && <ReviewsSection place={place} />}
          </div>
        )}
      </div>

      {/* Mobile Sticky Bottom Dock */}
      <div
        className={cn(
          "fixed bottom-0 inset-x-0 mx-auto max-w-[430px] z-40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white/95 dark:bg-[#1a1815]/95 backdrop-blur-md border-t border-[#e4ded4] dark:border-[#2e2a24] flex items-center gap-2",
          desktopEnabled && "lg:hidden"
        )}
      >
        <a
          href={googleMapsDirectionUrl(place.coords, place.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[48px] px-4 rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] hover:border-[#b84a32] bg-[#f7f4ef] dark:bg-[#24211d] text-[#1c1917] dark:text-[#f5f1eb] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors tactile-pop"
        >
          <span className="material-symbols-outlined text-[18px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
            directions
          </span>
          <span>Navigasi</span>
        </a>

        <button
          type="button"
          onClick={handleQuickSavePlan}
          className="flex-1 min-h-[48px] rounded-xl bg-[#b84a32] dark:bg-[#e06b51] hover:bg-[#9e3c27] text-white dark:text-[#11100e] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors tactile-pop tabular-nums"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">bookmark_add</span>
          <span>Simpan Rencana ({selectedSlot})</span>
        </button>
      </div>

      {/* Gallery Lightbox */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4 gap-3"
        >
          <div className="relative max-w-2xl w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedImage}
              alt={`${place.name} galeri`}
              width={960}
              height={600}
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded-2xl max-h-[70vh] object-contain mx-auto"
            />
            {place.images.length > 1 && (
              <div className="flex justify-center gap-2 overflow-x-auto no-scrollbar">
                {place.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={cn(
                      "w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0",
                      selectedImage === img ? "border-[#e06b51]" : "border-white/30"
                    )}
                    aria-label={`Lihat foto ${idx + 1}`}
                  >
                    <SmartImage src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="w-full min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
            >
              Tutup Galeri
            </button>
          </div>
        </div>
      )}

      <VisitPlanSheet key={planKey} place={place} open={planOpen} onClose={() => setPlanOpen(false)} />
    </div>
  );
}
