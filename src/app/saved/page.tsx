"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { PlanCard } from "@/components/saved/PlanCard";
import { SavedPlaceCard } from "@/components/saved/SavedPlaceCard";
import { VisitPlanSheet } from "@/components/place/VisitPlanSheet";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { Place, VisitPlan } from "@/lib/types";
import { cn, toDateKey } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

type MainTab = "plans" | "favorites";
type PlanFilter = "upcoming" | "past" | "all";

export default function SavedPage() {
  const places = useAppStore((s) => s.places);
  const plans = useAppStore((s) => s.plans);
  const favorites = useAppStore((s) => s.favorites);
  const desktopEnabled = useAppStore((s) => (s.settings?.layoutMode ?? "auto") !== "mobile");
  const addPlan = useAppStore((s) => s.addPlan);
  const updatePlan = useAppStore((s) => s.updatePlan);
  const removePlan = useAppStore((s) => s.removePlan);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const visitReminders = useAppStore((s) => s.settings?.notifications?.visitReminders ?? true);
  const toast = useToast((s) => s.show);

  const [activeTab, setActiveTab] = useState<MainTab>("plans");
  const [planFilter, setPlanFilter] = useState<PlanFilter>("upcoming");

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetPlace, setSheetPlace] = useState<Place | null>(null);
  const [sheetPlan, setSheetPlan] = useState<VisitPlan | undefined>(undefined);
  const [sheetKey, setSheetKey] = useState(0);

  const [showQuickForm, setShowQuickForm] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(places[0]?.id || "");
  const [selectedDateOffset, setSelectedDateOffset] = useState<number>(1);
  const [selectedTime, setSelectedTime] = useState<string>("14:00");
  const [quickGuests, setQuickGuests] = useState<number>(2);
  const [quickNotes, setQuickNotes] = useState<string>("");

  const [todayKey] = useState(() => toDateKey(new Date()));
  const effectivePlaceId = selectedPlaceId || places[0]?.id || "";

  const placeMap = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  const upcomingPlans = useMemo(() => {
    return plans
      .filter((p) => p.date >= todayKey)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }, [plans, todayKey]);

  const pastPlans = useMemo(() => {
    return plans
      .filter((p) => p.date < todayKey)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  }, [plans, todayKey]);

  const displayedPlans = useMemo(() => {
    if (planFilter === "upcoming") return upcomingPlans;
    if (planFilter === "past") return pastPlans;
    return [...upcomingPlans, ...pastPlans];
  }, [planFilter, upcomingPlans, pastPlans]);

  const favoritePlaces = useMemo(() => {
    return favorites
      .map((id) => placeMap.get(id))
      .filter((p): p is Place => Boolean(p));
  }, [favorites, placeMap]);

  const handleEditPlan = (plan: VisitPlan, place: Place) => {
    setSheetPlace(place);
    setSheetPlan(plan);
    setSheetKey((k) => k + 1);
    setSheetOpen(true);
  };

  const handlePlanForPlace = (place: Place) => {
    setSheetPlace(place);
    setSheetPlan(undefined);
    setSheetKey((k) => k + 1);
    setSheetOpen(true);
  };

  const handleDeletePlan = (id: string) => {
    removePlan(id);
    toast("Rencana kunjungan dihapus", "default");
  };

  const handleToggleComplete = (plan: VisitPlan) => {
    const nextStatus = plan.status === "completed" ? "scheduled" : "completed";
    updatePlan(plan.id, { status: nextStatus });
    toast(nextStatus === "completed" ? "Kunjungan ditandai selesai" : "Kunjungan dijadwalkan kembali", "success");
  };

  const handleRemoveFavorite = (id: string) => {
    toggleFavorite(id);
    toast("Dihapus dari Favorit", "default");
  };

  const dateOptions = useMemo(() => {
    const list = [];
    const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
    const base = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      list.push({
        offset: i,
        dayName: dayNames[d.getDay()],
        dayNum: String(d.getDate()).padStart(2, "0"),
        monthName: monthNames[d.getMonth()],
        dateKey: toDateKey(d),
      });
    }
    return list;
  }, []);

  const todayPlans = useMemo(
    () => upcomingPlans.filter((p) => p.date === todayKey),
    [upcomingPlans, todayKey]
  );

  const handleSaveInlinePlan = () => {
    const chosenDate = dateOptions[selectedDateOffset]?.dateKey || todayKey;
    if (!effectivePlaceId) {
      toast("Pilih tempat terlebih dahulu", "error");
      return;
    }
    addPlan({
      placeId: effectivePlaceId,
      date: chosenDate,
      time: selectedTime,
      guests: quickGuests,
      status: "scheduled",
      notes: quickNotes.trim(),
    });
    setQuickNotes("");
    setShowQuickForm(false);
    toast(`Jadwal rencana disimpan (${quickGuests} Orang)`, "success");
    setActiveTab("plans");
    setPlanFilter("upcoming");
  };

  return (
    <div className="min-h-screen bg-[#f7f4ef] dark:bg-[#11100e] text-[#1c1917] dark:text-[#f5f1eb] pb-24 lg:pb-10 transition-colors duration-200">
      <header
        className={cn(
          "bg-[#f7f4ef]/95 dark:bg-[#11100e]/95 backdrop-blur-md px-4 pt-4 pb-3 border-b border-[#e4ded4] dark:border-[#2e2a24] sticky top-0 z-30",
          desktopEnabled && "lg:static lg:bg-transparent lg:backdrop-blur-none lg:border-b-0 lg:max-w-[1280px] lg:mx-auto lg:px-6 lg:pt-6 lg:pb-2"
        )}
      >
        <div className="flex items-center justify-between gap-2 mb-3 lg:mb-0">
          <div className="min-w-0">
            <h1 className={cn("text-lg font-extrabold text-[#1c1917] dark:text-[#f5f1eb] tracking-tight truncate", desktopEnabled && "lg:text-2xl")}>
              Rencana &amp; Favorit
            </h1>
            <p className="text-xs text-[#5c554d] dark:text-[#a89f94] mt-0.5">
              Jadwal kunjungan ({upcomingPlans.length} akan datang) dan {favoritePlaces.length} tempat tersimpan
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/reports"
              className="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-bold text-[#b84a32] dark:text-[#e06b51] inline-flex items-center gap-1.5 transition-colors"
              title="Cetak dan Ekspor Laporan Output"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">description</span>
              <span>Laporan</span>
            </Link>
            <div className={cn(desktopEnabled && "lg:hidden")}>
              <ThemeToggle variant="icon" />
            </div>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div
          role="tablist"
          aria-label="Kategori tersimpan"
          className={cn(
            "grid grid-cols-2 p-1 bg-[#efece6] dark:bg-[#24211d] rounded-xl gap-1 border border-[#e4ded4] dark:border-[#2e2a24]",
            desktopEnabled && "lg:hidden"
          )}
        >
          <button
            role="tab"
            aria-selected={activeTab === "plans"}
            onClick={() => setActiveTab("plans")}
            className={cn(
              "min-h-[44px] py-2 px-3 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5",
              activeTab === "plans"
                ? "bg-white dark:bg-[#1a1815] text-[#b84a32] dark:text-[#e06b51] shadow-2xs"
                : "text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
            )}
            type="button"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">calendar_today</span>
            <span>Rencana Kunjungan (<span className="tabular-nums">{upcomingPlans.length}</span>)</span>
          </button>

          <button
            role="tab"
            aria-selected={activeTab === "favorites"}
            onClick={() => setActiveTab("favorites")}
            className={cn(
              "min-h-[44px] py-2 px-3 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5",
              activeTab === "favorites"
                ? "bg-white dark:bg-[#1a1815] text-[#b84a32] dark:text-[#e06b51] shadow-2xs"
                : "text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
            )}
            type="button"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">favorite</span>
            <span>Tempat Favorit (<span className="tabular-nums">{favoritePlaces.length}</span>)</span>
          </button>
        </div>
      </header>

      <div
        className={cn(
          "px-4 mt-4 space-y-4",
          desktopEnabled && "lg:max-w-[1280px] lg:mx-auto lg:px-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start lg:space-y-0"
        )}
      >
        {/* Left Column on Desktop: Rencana Kunjungan */}
        <section
          aria-label="Jadwal Kunjungan"
          className={cn(
            "space-y-4",
            desktopEnabled && "lg:col-span-7",
            activeTab !== "plans" && (desktopEnabled ? "hidden lg:block" : "hidden")
          )}
        >
          {desktopEnabled && (
            <div className="hidden lg:flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                  calendar_today
                </span>
                Jadwal Rencana Kunjungan
              </h2>
              <button
                type="button"
                onClick={() => setShowQuickForm((v) => !v)}
                className="min-h-[40px] px-3 rounded-xl bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] text-xs font-bold inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
                <span>{showQuickForm ? "Tutup Form" : "Buat Jadwal"}</span>
              </button>
            </div>
          )}

          {visitReminders && todayPlans.length > 0 && (
            <div className="rounded-2xl border border-[#b84a32]/30 bg-[#fdf4f1] dark:bg-[#2b1a16] px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
              <span className="material-symbols-outlined text-[18px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                notifications_active
              </span>
              <p>
                Pengingat hari ini: ada <strong>{todayPlans.length}</strong> kunjungan terjadwal (pukul{" "}
                <span className="tabular-nums font-bold">{todayPlans[0].time}</span> WIB).
              </p>
            </div>
          )}

          {/* Sub-filter chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {[
              { id: "upcoming", label: "Akan Datang", count: upcomingPlans.length },
              { id: "past", label: "Riwayat", count: pastPlans.length },
              { id: "all", label: "Semua", count: plans.length },
            ].map((f) => {
              const active = planFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPlanFilter(f.id as PlanFilter)}
                  className={cn(
                    "min-h-[40px] px-3.5 rounded-xl text-xs font-bold shrink-0 transition-colors flex items-center gap-1",
                    active
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e]"
                      : "bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]"
                  )}
                >
                  <span>{f.label}</span>
                  <span className="tabular-nums">({f.count})</span>
                </button>
              );
            })}
          </div>

          {displayedPlans.length > 0 ? (
            <div className="space-y-3.5">
              <AnimatePresence mode="popLayout">
                {displayedPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    place={placeMap.get(plan.placeId)}
                    onEdit={handleEditPlan}
                    onDelete={handleDeletePlan}
                    onToggleComplete={handleToggleComplete}
                  />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] p-6 text-center">
              <span className="material-symbols-outlined text-4xl text-[#5c554d] dark:text-[#a89f94]" aria-hidden="true">
                event_busy
              </span>
              <p className="mt-2 text-xs font-bold">
                {planFilter === "upcoming"
                  ? "Belum ada rencana kunjungan yang akan datang"
                  : "Tidak ada jadwal riwayat"}
              </p>
              <p className="mt-1 text-[11px] text-[#5c554d] dark:text-[#a89f94]">
                Buat jadwal menggunakan tombol di bawah atau dari halaman detail tempat.
              </p>
            </div>
          )}

          {/* Quick Plan Toggle / Form */}
          {!showQuickForm ? (
            <button
              type="button"
              onClick={() => setShowQuickForm(true)}
              className="w-full min-h-[48px] py-3 px-4 rounded-2xl border border-dashed border-[#b84a32]/50 dark:border-[#e06b51]/50 bg-white dark:bg-[#1a1815] hover:bg-[#fdf4f1] dark:hover:bg-[#2b1a16] text-xs font-bold text-[#b84a32] dark:text-[#e06b51] flex items-center justify-center gap-2 transition-colors tactile-pop"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add_circle</span>
              <span>Jadwalkan Kunjungan Baru</span>
            </button>
          ) : (
            <section
              aria-label="Form Jadwal Cepat"
              className="bg-white dark:bg-[#1a1815] rounded-2xl border border-[#e4ded4] dark:border-[#2e2a24] p-4 space-y-3.5"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#efece6] dark:border-[#2e2a24]">
                <div>
                  <h3 className="text-sm font-bold">Jadwalkan Kunjungan Baru</h3>
                  <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">
                    Pilih tanggal, jam, jumlah orang, dan catatan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuickForm(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#5c554d] hover:text-[#1c1917] dark:hover:text-white rounded-xl"
                  title="Tutup Form"
                  aria-label="Tutup form jadwal cepat"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>

              <div>
                <label htmlFor="quick-place-select" className="block text-xs font-bold mb-1">
                  Pilih Tempat
                </label>
                <select
                  id="quick-place-select"
                  value={effectivePlaceId}
                  onChange={(e) => setSelectedPlaceId(e.target.value)}
                  className="w-full min-h-[44px] bg-[#f7f4ef] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] rounded-xl px-3 text-xs font-semibold text-[#1c1917] dark:text-[#f5f1eb] focus:outline-none focus:border-[#b84a32]"
                >
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.area})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold">Pilih Tanggal</span>
                  <span className="text-[11px] text-[#b84a32] dark:text-[#e06b51] font-semibold">Hari &amp; Tanggal</span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {dateOptions.map((opt) => {
                    const isSelected = selectedDateOffset === opt.offset;
                    return (
                      <button
                        key={opt.offset}
                        type="button"
                        onClick={() => setSelectedDateOffset(opt.offset)}
                        className={cn(
                          "flex flex-col items-center justify-center min-w-[54px] h-16 rounded-xl border transition-colors tactile-pop",
                          isSelected
                            ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border-transparent"
                            : "bg-[#f7f4ef] dark:bg-[#24211d] border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]"
                        )}
                      >
                        <span className="text-[10px] font-semibold">{opt.dayName}</span>
                        <span className="text-base font-extrabold tabular-nums my-0.5">{opt.dayNum}</span>
                        <span className="text-[9px] font-semibold uppercase">{opt.monthName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] p-3 flex items-center justify-between">
                <span className="text-xs font-bold">Jumlah Orang</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickGuests((g) => Math.max(1, g - 1))}
                    disabled={quickGuests <= 1}
                    aria-label="Kurangi jumlah orang"
                    className="h-10 w-10 rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] flex items-center justify-center disabled:opacity-40"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">remove</span>
                  </button>
                  <span className="min-w-[56px] text-center text-xs font-bold tabular-nums">{quickGuests} Orang</span>
                  <button
                    type="button"
                    onClick={() => setQuickGuests((g) => Math.min(20, g + 1))}
                    disabled={quickGuests >= 20}
                    aria-label="Tambah jumlah orang"
                    className="h-10 w-10 rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] flex items-center justify-center disabled:opacity-40"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">add</span>
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold mb-1.5">Jam Kedatangan</span>
                <div className="grid grid-cols-3 gap-2">
                  {["09:00", "10:00", "14:00", "16:00", "19:00", "21:00"].map((t) => {
                    const isSelected = selectedTime === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSelectedTime(t)}
                        className={cn(
                          "min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold tabular-nums text-center border transition-colors",
                          isSelected
                            ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border-transparent"
                            : "bg-[#f7f4ef] dark:bg-[#24211d] border-[#e4ded4] dark:border-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb]"
                        )}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="quick-notes" className="block text-xs font-bold mb-1">
                  Catatan Rencana
                </label>
                <textarea
                  id="quick-notes"
                  value={quickNotes}
                  onChange={(e) => setQuickNotes(e.target.value)}
                  placeholder="Contoh: Zona fokus AC lantai 2 dekat colokan"
                  rows={2}
                  className="w-full bg-[#f7f4ef] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] rounded-xl p-2.5 text-xs text-[#1c1917] dark:text-[#f5f1eb] placeholder:text-[#5c554d]/70 focus:outline-none focus:border-[#b84a32] resize-none"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveInlinePlan}
                className="w-full min-h-[48px] rounded-xl bg-[#b84a32] dark:bg-[#e06b51] hover:bg-[#9e3c27] text-white dark:text-[#11100e] text-xs font-bold flex items-center justify-center gap-2 transition-colors tactile-pop"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">bookmark_add</span>
                <span>Simpan Jadwal Rencana</span>
              </button>
            </section>
          )}
        </section>

        {/* Right Column on Desktop: Tempat Favorit */}
        <section
          aria-label="Tempat Favorit"
          className={cn(
            "space-y-4",
            desktopEnabled && "lg:col-span-5",
            activeTab !== "favorites" && (desktopEnabled ? "hidden lg:block" : "hidden")
          )}
        >
          {desktopEnabled && (
            <div className="hidden lg:flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                  favorite
                </span>
                Tempat Favorit ({favoritePlaces.length})
              </h2>
              <Link href="/" className="text-xs font-bold text-[#b84a32] dark:text-[#e06b51] hover:underline">
                Jelajah Lagi
              </Link>
            </div>
          )}

          {favoritePlaces.length > 0 ? (
            <div className="space-y-3">
              {favoritePlaces.map((place) => (
                <SavedPlaceCard
                  key={place.id}
                  place={place}
                  onPlan={handlePlanForPlace}
                  onRemove={handleRemoveFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#e4ded4] dark:border-[#2e2a24] bg-white dark:bg-[#1a1815] p-8 text-center">
              <span className="material-symbols-outlined text-4xl text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                heart_broken
              </span>
              <p className="mt-2 text-xs font-bold">Belum ada tempat favorit yang disimpan</p>
              <p className="mt-1 text-[11px] text-[#5c554d] dark:text-[#a89f94]">
                Ketuk ikon hati pada tempat yang kamu suka saat menjelajah.
              </p>
              <Link
                href="/"
                className="mt-4 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] text-xs font-bold"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">explore</span>
                Cari Tempat Sekarang
              </Link>
            </div>
          )}
        </section>
      </div>

      {sheetPlace && (
        <VisitPlanSheet
          key={sheetKey}
          place={sheetPlace}
          existingPlan={sheetPlan}
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  );
}
