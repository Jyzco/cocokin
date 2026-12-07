"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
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
  const addPlan = useAppStore((s) => s.addPlan);
  const removePlan = useAppStore((s) => s.removePlan);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const visitReminders = useAppStore((s) => s.settings?.notifications?.visitReminders ?? true);
  const toast = useToast((s) => s.show);

  const [activeTab, setActiveTab] = useState<MainTab>("plans");
  const [planFilter, setPlanFilter] = useState<PlanFilter>("upcoming");

  // State for VisitPlanSheet modal
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetPlace, setSheetPlace] = useState<Place | null>(null);
  const [sheetPlan, setSheetPlan] = useState<VisitPlan | undefined>(undefined);
  const [sheetKey, setSheetKey] = useState(0);

  // State for inline quick plan scheduler
  const [showQuickForm, setShowQuickForm] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(places[0]?.id || "");
  const [selectedDateOffset, setSelectedDateOffset] = useState<number>(1); // Tomorrow
  const [selectedTime, setSelectedTime] = useState<string>("14:00");
  const [quickNotes, setQuickNotes] = useState<string>("");

  const [todayKey] = useState(() => toDateKey(new Date()));
  const effectivePlaceId = selectedPlaceId || places[0]?.id || "";

  const placeMap = useMemo(() => {
    return new Map(places.map((p) => [p.id, p]));
  }, [places]);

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

  const handleRemoveFavorite = (id: string) => {
    toggleFavorite(id);
    toast("Dihapus dari Favorit", "default");
  };

  // Generate 6 upcoming days for date picker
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
      notes: quickNotes.trim(),
    });
    setQuickNotes("");
    setShowQuickForm(false);
    toast("Jadwal rencana berhasil disimpan!", "success");
    setActiveTab("plans");
    setPlanFilter("upcoming");
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#07090e] text-slate-900 dark:text-white pb-28 transition-colors duration-200">
      {/* ----------------- Clean Top Header ----------------- */}
      <header className="bg-white/95 dark:bg-[#07090e]/95 backdrop-blur-md px-4 pt-4 pb-3 border-b border-slate-200/60 dark:border-white/5 sticky top-0 z-30 shadow-2xs transition-colors duration-200">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Rencana &amp; Favorit
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Jadwal kunjungan dan tempat tersimpan
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <ThemeToggle variant="icon" />
            <Link
              href="/"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200/70 dark:bg-white/10 dark:hover:bg-white/15 flex items-center justify-center text-blue-600 dark:text-blue-400 transition-colors"
              title="Eksplor tempat baru"
            >
              <span className="material-symbols-outlined text-[19px]">explore</span>
            </Link>
          </div>
        </div>

        {/* Segmented Tab Switcher with Spring Sliding Pill */}
        <div className="relative p-1 bg-slate-100 dark:bg-white/10 rounded-2xl flex gap-1 border border-slate-200/50 dark:border-white/5">
          <button
            onClick={() => setActiveTab("plans")}
            className={cn(
              "relative flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer z-10 tracking-tight",
              activeTab === "plans"
                ? "text-blue-600 dark:text-blue-400"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
            type="button"
          >
            {activeTab === "plans" && (
              <motion.div
                layoutId="savedMainTabPill"
                className="absolute inset-0 rounded-xl bg-white dark:bg-[#151722] shadow-xs"
                transition={{ type: "spring", stiffness: 450, damping: 30 }}
              />
            )}
            <span
              className="relative z-10 material-symbols-outlined text-[17px] text-blue-600 dark:text-blue-400"
              style={activeTab === "plans" ? { fontVariationSettings: "'FILL' 1" } : undefined}
            >
              calendar_today
            </span>
            <span className="relative z-10">Jadwal (<span className="tabular-nums">{upcomingPlans.length}</span>)</span>
          </button>

          <button
            onClick={() => setActiveTab("favorites")}
            className={cn(
              "relative flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer z-10 tracking-tight",
              activeTab === "favorites"
                ? "text-rose-600 dark:text-rose-400"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
            type="button"
          >
            {activeTab === "favorites" && (
              <motion.div
                layoutId="savedMainTabPill"
                className="absolute inset-0 rounded-xl bg-white dark:bg-[#151722] shadow-xs"
                transition={{ type: "spring", stiffness: 450, damping: 30 }}
              />
            )}
            <span
              className="relative z-10 material-symbols-outlined text-[17px] text-rose-500"
              style={activeTab === "favorites" ? { fontVariationSettings: "'FILL' 1" } : undefined}
            >
              favorite
            </span>
            <span className="relative z-10">Favorit (<span className="tabular-nums">{favoritePlaces.length}</span>)</span>
          </button>
        </div>
      </header>

      {/* ----------------- Content Canvas ----------------- */}
      <main className="px-4 mt-4 space-y-4">
        {activeTab === "plans" ? (
          <>
            {visitReminders && todayPlans.length > 0 && (
              <div className="rounded-2xl border border-blue-200/80 dark:border-blue-800/50 bg-blue-50/80 dark:bg-blue-950/30 px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
                <span className="material-symbols-outlined text-[18px] text-[#003ec5] dark:text-blue-400">
                  notifications_active
                </span>
                <p className="text-[#131b2e] dark:text-blue-100">
                  Pengingat hari ini: ada <strong>{todayPlans.length}</strong> kunjungan terjadwal (pukul{" "}
                  <span className="tabular-nums font-bold">{todayPlans[0].time}</span> WIB).
                </p>
              </div>
            )}

            {/* Sub-filter chips for Plans */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {[
                { id: "upcoming", label: "Akan Datang", count: upcomingPlans.length },
                { id: "past", label: "Riwayat", count: pastPlans.length },
                { id: "all", label: "Semua", count: plans.length },
              ].map((f) => {
                const active = planFilter === f.id;
                return (
                  <motion.button
                    key={f.id}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setPlanFilter(f.id as PlanFilter)}
                    className={cn(
                      "h-8 px-3.5 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer tracking-tight flex items-center gap-1",
                      active
                        ? "bg-[#003ec5] dark:bg-blue-600 text-white shadow-xs"
                        : "bg-white dark:bg-[#121319] border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
                    )}
                  >
                    <span>{f.label}</span>
                    <span className="tabular-nums">({f.count})</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Plans List */}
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
                    />
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#0c0d12] p-6 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-400 dark:text-slate-500">
                  event_busy
                </span>
                <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white tracking-tight">
                  {planFilter === "upcoming"
                    ? "Belum ada rencana kunjungan yang akan datang"
                    : "Tidak ada jadwal riwayat"}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Buat jadwal menggunakan formulir di bawah atau klik &ldquo;Buat Rencana&rdquo; pada tempat favorit.
                </p>
              </div>
            )}

            {/* Quick Action to Add Plan or Inline Form */}
            <AnimatePresence mode="wait">
              {!showQuickForm ? (
                <motion.button
                  key="openBtn"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setShowQuickForm(true)}
                  className="w-full py-3.5 px-4 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#0e1017] hover:border-blue-500 text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs tracking-tight"
                >
                  <span className="material-symbols-outlined text-[18px]">add_circle</span>
                  <span>Jadwalkan Kunjungan Baru</span>
                </motion.button>
              ) : (
                <motion.section
                  key="quickForm"
                  initial={{ opacity: 0, scale: 0.98, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: 8 }}
                  transition={{ type: "spring", stiffness: 400, damping: 28 }}
                  className="bg-white dark:bg-[#0e1017] rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 shadow-sm space-y-3.5 mt-2"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Jadwalkan Kunjungan Baru</h2>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Pilih waktu terbaik untuk menghindari keramaian
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQuickForm(false)}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
                      title="Tutup Form"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>

                  {/* Tempat Selection */}
                  <div>
                    <label className="block text-xs font-bold text-slate-900 dark:text-white mb-1 tracking-tight">
                      Pilih Tempat
                    </label>
                    <select
                      value={effectivePlaceId}
                      onChange={(e) => setSelectedPlaceId(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    >
                      {places.map((p) => (
                        <option key={p.id} value={p.id} className="bg-white dark:bg-[#121319] text-slate-900 dark:text-white">
                          {p.name} ({p.area})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Horizontal Date Picker */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">Pilih Tanggal</span>
                      <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold tracking-tight">Hari &amp; Tanggal</span>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                      {dateOptions.map((opt) => {
                        const isSelected = selectedDateOffset === opt.offset;
                        return (
                          <motion.button
                            key={opt.offset}
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => setSelectedDateOffset(opt.offset)}
                            className={cn(
                              "flex flex-col items-center justify-center min-w-[50px] h-16 rounded-xl border transition-all cursor-pointer",
                              isSelected
                                ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                                : "bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-blue-500"
                            )}
                          >
                            <span className="text-[10px] font-semibold">{opt.dayName}</span>
                            <span className="text-base font-extrabold tabular-nums my-0.5">{opt.dayNum}</span>
                            <span className="text-[9px] font-semibold uppercase">{opt.monthName}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Jam Kedatangan Selection */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">Jam Kedatangan</span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 tracking-tight">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Prediksi Lengang
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {["09:00", "10:00", "14:00", "16:00", "19:00", "21:00"].map((t) => {
                        const isSelected = selectedTime === t;
                        return (
                          <motion.button
                            key={t}
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => setSelectedTime(t)}
                            className={cn(
                              "py-2 px-3 rounded-xl text-xs font-bold tabular-nums text-center border transition-all cursor-pointer",
                              isSelected
                                ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                                : "bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
                            )}
                          >
                            {t}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notes Input */}
                  <div>
                    <label className="block text-xs font-bold text-slate-900 dark:text-white mb-1 tracking-tight">
                      Catatan Rencana
                    </label>
                    <textarea
                      value={quickNotes}
                      onChange={(e) => setQuickNotes(e.target.value)}
                      placeholder="Contoh: Nugas skripsi bareng Rendy, bawa charger..."
                      rows={2}
                      className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-2.5 text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={handleSaveInlinePlan}
                    className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer tracking-tight"
                  >
                    <span className="material-symbols-outlined text-[18px]">bookmark_add</span>
                    <span>Simpan Jadwal Rencana</span>
                  </motion.button>
                </motion.section>
              )}
            </AnimatePresence>
          </>
        ) : (
          /* Favorit Tab */
          <div>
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
              <div className="rounded-2xl border border-dashed border-[#c3c5d8] dark:border-slate-800 bg-white dark:bg-[#0c0d12] p-8 text-center">
                <span className="material-symbols-outlined text-4xl text-rose-400">
                  heart_broken
                </span>
                <p className="mt-2 text-xs font-bold text-[#131b2e] dark:text-white">
                  Belum ada tempat favorit yang disimpan
                </p>
                <p className="mt-1 text-[11px] text-[#434655] dark:text-slate-400">
                  Ketuk ikon hati pada tempat yang kamu suka saat menjelajah.
                </p>
                <Link
                  href="/"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#003ec5] dark:bg-blue-600 text-white text-xs font-bold shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px]">explore</span>
                  Cari Tempat Sekarang
                </Link>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal for editing existing plans or place-based planning */}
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
