"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { MenuEditorSheet } from "@/components/manage/MenuEditorSheet";
import { NewPlaceSheet } from "@/components/manage/NewPlaceSheet";
import { SmartImage } from "@/components/ui/SmartImage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CROWD_META, labelOf } from "@/lib/constants";
import type { CrowdLevel, Place } from "@/lib/types";
import { cn, formatPriceRange, timeAgo } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

export default function ManagePage() {
  const places = useAppStore((s) => s.places);
  const role = useAppStore((s) => s.role);
  const setRole = useAppStore((s) => s.setRole);
  const ownerName = useAppStore((s) => s.ownerName);
  const setOwnerName = useAppStore((s) => s.setOwnerName);

  const verifyPlace = useAppStore((s) => s.verifyPlace);
  const rejectPlace = useAppStore((s) => s.rejectPlace);
  const updateCrowd = useAppStore((s) => s.updateCrowd);
  const deletePlace = useAppStore((s) => s.deletePlace);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const toast = useToast((s) => s.show);

  // Sheets
  const [newPlaceOpen, setNewPlaceOpen] = useState(false);
  const [menuEditorPlace, setMenuEditorPlace] = useState<Place | null>(null);

  // Owner view filter
  const [showAllPlacesInDemo, setShowAllPlacesInDemo] = useState(false);
  const [editingOwnerName, setEditingOwnerName] = useState(false);
  const [nameInput, setNameInput] = useState(ownerName);

  // Admin view rejection state
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const pendingPlaces = useMemo(() => {
    return places.filter((p) => p.verification === "pending");
  }, [places]);

  const verifiedPlaces = useMemo(() => {
    return places.filter((p) => p.verification === "verified");
  }, [places]);

  const myPlaces = useMemo(() => {
    if (showAllPlacesInDemo) return places;
    return places.filter(
      (p) =>
        p.ownerName === ownerName ||
        p.ownerName === "Budi Santoso" ||
        p.ownerName === "Rina Kartika" ||
        p.ownerName === "Dimas Prasetyo" ||
        p.verification === "pending"
    );
  }, [places, ownerName, showAllPlacesInDemo]);

  const handleSaveOwnerName = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim()) {
      setOwnerName(nameInput.trim());
      setEditingOwnerName(false);
      toast("Nama pemilik diperbarui", "success");
    }
  };

  const handleCrowdChange = (placeId: string, level: CrowdLevel) => {
    updateCrowd(placeId, level);
    const meta = CROWD_META[level];
    toast(`Status keramaian diperbarui: ${meta.label}`, "success");
  };

  const handleVerify = (id: string, name: string) => {
    verifyPlace(id);
    toast(`${name} telah disetujui & terbit!`, "success");
  };

  const handleReject = (id: string) => {
    if (!rejectReason.trim()) {
      toast("Harap masukkan alasan penolakan", "error");
      return;
    }
    rejectPlace(id, rejectReason);
    setRejectingId(null);
    setRejectReason("");
    toast("Tempat telah ditolak dengan catatan", "default");
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#07090e] text-slate-900 dark:text-white pb-28 transition-colors duration-200">
      {/* ----------------- Clean Top Header ----------------- */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 flex justify-between items-center px-4 h-14 bg-white/95 dark:bg-[#07090e]/95 backdrop-blur-md shadow-2xs border-b border-slate-200/60 dark:border-white/5 transition-colors duration-200">
        <div>
          <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Kelola Tempat</h1>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">Portal Pemilik &amp; Admin</p>
        </div>
        <div className="flex items-center gap-1.5">
          <ThemeToggle variant="icon" />
          <button
            onClick={() => {
              if (confirm("Reset seluruh data demo ke kondisi awal?")) {
                resetDemo();
                toast("Data demo berhasil direset", "success");
              }
            }}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200/70 dark:bg-white/10 dark:hover:bg-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="Reset Data Demo"
          >
            <span className="material-symbols-outlined text-[19px]">restart_alt</span>
          </button>
        </div>
      </header>

      {/* ----------------- Main Canvas ----------------- */}
      <main className="pt-16 px-4 space-y-4">
        {/* Role Switcher Segmented Bar with Sliding Spring Pill */}
        <section className="mt-2">
          <div className="relative bg-slate-100 dark:bg-white/10 rounded-full p-1 flex items-center justify-between border border-slate-200/50 dark:border-white/5">
            <button
              onClick={() => setRole("owner")}
              className={cn(
                "relative flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer z-10 tracking-tight",
                role === "owner"
                  ? "text-white"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
              type="button"
            >
              {role === "owner" && (
                <motion.div
                  layoutId="manageRolePill"
                  className="absolute inset-0 rounded-full bg-blue-600 shadow-xs"
                  transition={{ type: "spring", stiffness: 450, damping: 30 }}
                />
              )}
              <span className="relative z-10 material-symbols-outlined text-[18px]">storefront</span>
              <span className="relative z-10">Pemilik Tempat</span>
            </button>

            <button
              onClick={() => setRole("admin")}
              className={cn(
                "relative flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer z-10 tracking-tight",
                role === "admin"
                  ? "text-white"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
              type="button"
            >
              {role === "admin" && (
                <motion.div
                  layoutId="manageRolePill"
                  className="absolute inset-0 rounded-full bg-blue-600 shadow-xs"
                  transition={{ type: "spring", stiffness: 450, damping: 30 }}
                />
              )}
              <span className="relative z-10 material-symbols-outlined text-[18px]">verified_user</span>
              <span className="relative z-10">Admin Kurator</span>
              {pendingPlaces.length > 0 && (
                <span className="relative z-10 ml-1 bg-rose-500 text-white text-[10px] font-extrabold px-1.5 py-0.2 rounded-full tabular-nums">
                  {pendingPlaces.length}
                </span>
              )}
            </button>
          </div>
        </section>

        {/* ----------------- SECTION 1: OWNER VIEW ----------------- */}
        {role === "owner" && (
          <div className="space-y-4 animate-in fade-in duration-300">
            {/* Owner Profile Card */}
            <section className="flex items-center justify-between bg-white dark:bg-[#0c0d12] rounded-2xl p-3.5 border border-[#c3c5d8]/30 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="relative w-11 h-11 rounded-full overflow-hidden border border-[#c3c5d8]/30 dark:border-slate-800 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDMC8fvr3fNCybRYdiQ3XTIWE1OBE7x8Z_Tsbc_rWoBWKWfEwJWuHp-9EUEp21olN2yxIL4G2fdmpCVy2qzEfZB7sb1CSthRhlC-Qe7I3sMjbNTWmNdO_HmEUYgXYGbuAgo0OzTsNC1DV3EMiswc9n9yIbvdA6cnxalw5Q6O2xjhagtlCxFwwqj7cjSEzu8wgCgTl8Hqqx9dIbci2HCWqGNkOFkPJaQVE1zx3qefHSIbVSW4JClfnnT"
                    alt={ownerName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <h2 className="text-sm font-bold text-[#131b2e] dark:text-white">{ownerName}</h2>
                    <span
                      className="material-symbols-outlined text-[#003ec5] dark:text-blue-400 text-[15px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      verified
                    </span>
                  </div>
                  <p className="text-[11px] text-[#747687] dark:text-slate-400">
                    {myPlaces.length} Tempat Terdaftar
                  </p>
                </div>
              </div>

              <button
                onClick={() => setNewPlaceOpen(true)}
                className="tactile-pop flex items-center gap-1.5 bg-[#003ec5] hover:bg-[#1d55f0] text-white px-3.5 py-2 rounded-full text-xs font-bold shadow-sm transition-all"
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Tambah Tempat</span>
              </button>
            </section>

            {/* Quick Filter toggle in Owner View */}
            <div className="flex items-center justify-between px-1 text-xs">
              <span className="font-bold text-[#131b2e] dark:text-white">Daftar Tempat Usaha</span>
              <button
                onClick={() => setShowAllPlacesInDemo((v) => !v)}
                className="text-[11px] text-[#003ec5] dark:text-blue-400 font-semibold hover:underline"
              >
                {showAllPlacesInDemo ? "Tampilkan Milikku Saja" : "Tampilkan Semua Demo"}
              </button>
            </div>

            {/* Owner Places List */}
            <div className="space-y-3.5">
              {myPlaces.map((p) => {
                const isPending = p.verification === "pending";
                const isRejected = p.verification === "rejected";

                return (
                  <article
                    key={p.id}
                    className="bg-white dark:bg-[#0c0d12] rounded-2xl p-4 border border-[#c3c5d8]/30 dark:border-slate-800 shadow-xs space-y-3 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-[#c3c5d8]/20 dark:border-slate-800 bg-slate-900">
                          <SmartImage
                            src={p.images[0]}
                            alt={p.name}
                            category={p.category}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-bold text-[#131b2e] dark:text-white truncate">{p.name}</h3>
                            {isPending && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 text-[10px] font-bold shrink-0">
                                Menunggu
                              </span>
                            )}
                            {isRejected && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 text-[10px] font-bold shrink-0">
                                Ditolak
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#747687] dark:text-slate-400 flex items-center mt-0.5 truncate">
                            <span className="material-symbols-outlined text-xs mr-1 text-[#747687] dark:text-slate-500">
                              location_on
                            </span>
                            {p.area} • {labelOf.category(p.category)}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          if (confirm(`Hapus listing ${p.name}?`)) {
                            deletePlace(p.id);
                            toast(`Listing ${p.name} dihapus`, "default");
                          }
                        }}
                        className="text-[#747687] dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors p-1"
                        title="Hapus Tempat"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>

                    {/* Status Kepadatan Control Grid (Stitch Screen 5) */}
                    <div className="bg-[#f2f3ff] dark:bg-[#121319] rounded-xl p-3 border border-[#c3c5d8]/20 dark:border-slate-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-[#131b2e] dark:text-white flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px] text-[#003ec5] dark:text-blue-400">
                            sensors
                          </span>
                          Status Kepadatan Live
                        </span>
                        <span className="text-[10px] text-[#747687] dark:text-slate-400 font-semibold">
                          {timeAgo(p.crowdUpdatedAt)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {(["low", "medium", "high"] as CrowdLevel[]).map((lvl) => {
                          const active = p.crowdLevel === lvl;
                          const meta = CROWD_META[lvl];
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => handleCrowdChange(p.id, lvl)}
                              className={cn(
                                "tactile-pop flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-full text-xs font-bold transition-all duration-200 border",
                                active
                                  ? "bg-white dark:bg-[#0c0d12] border-[#003ec5] dark:border-blue-500 text-[#003ec5] dark:text-blue-400 shadow-xs"
                                  : "bg-white/60 dark:bg-[#191a24] border-[#c3c5d8]/30 dark:border-slate-800 text-[#434655] dark:text-slate-300 hover:bg-white dark:hover:bg-[#20222f]"
                              )}
                            >
                              <span className={cn("w-2 h-2 rounded-full", meta.dot)} />
                              <span>{meta.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Actions (Menu, Pratinjau, Statistik) */}
                    <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <button
                        onClick={() => setMenuEditorPlace(p)}
                        className="tactile-pop flex items-center justify-center py-2 px-1 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1b1c24] text-[#131b2e] dark:text-white font-semibold transition-all gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px] text-[#003ec5] dark:text-blue-400">
                          restaurant_menu
                        </span>
                        <span>Menu ({p.menu.length})</span>
                      </button>

                      <Link
                        href={`/place/${p.id}`}
                        className="tactile-pop flex items-center justify-center py-2 px-1 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1b1c24] text-[#131b2e] dark:text-white font-semibold transition-all gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px] text-[#003ec5] dark:text-blue-400">
                          visibility
                        </span>
                        <span>Pratinjau</span>
                      </Link>

                      <button
                        onClick={() => toast(`Statistik ${p.name}: 1,280 tayangan bulan ini`, "default")}
                        className="tactile-pop flex items-center justify-center py-2 px-1 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1b1c24] text-[#131b2e] dark:text-white font-semibold transition-all gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px] text-[#003ec5] dark:text-blue-400">
                          insights
                        </span>
                        <span>Statistik</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ----------------- SECTION 2: ADMIN CURATOR VIEW ----------------- */}
        {role === "admin" && (
          <div className="space-y-4 animate-in fade-in duration-300">
            {/* Header: Antrean Kurasi */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#003ec5] dark:text-blue-400 text-xl">approval</span>
                <h2 className="text-sm font-bold text-[#131b2e] dark:text-white">Antrean Kurasi Tempat</h2>
              </div>
              <span className="text-[10px] font-bold text-[#003ec5] dark:text-blue-300 bg-[#dce1ff] dark:bg-blue-950/80 px-2 py-0.5 rounded-full border border-[#003ec5]/10 dark:border-blue-800/40">
                {pendingPlaces.length} Menunggu Verifikasi
              </span>
            </div>

            {/* Pending List */}
            {pendingPlaces.length > 0 ? (
              <div className="space-y-3.5">
                {pendingPlaces.map((p) => (
                  <article
                    key={p.id}
                    className="bg-white dark:bg-[#0c0d12] rounded-2xl p-4 border border-[#c3c5d8]/30 dark:border-slate-800 shadow-xs space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-[#c3c5d8]/20 dark:border-slate-800 bg-slate-900">
                        <SmartImage
                          src={p.images[0]}
                          alt={p.name}
                          category={p.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-[#131b2e] dark:text-white truncate">{p.name}</h3>
                          <span className="text-[10px] text-[#747687] dark:text-slate-400">
                            {timeAgo(p.submittedAt || new Date().toISOString())}
                          </span>
                        </div>
                        <p className="text-xs text-[#434655] dark:text-slate-300 mt-0.5">
                          Diajukan oleh <strong className="text-[#131b2e] dark:text-white">{p.ownerName}</strong>
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-[#003ec5] dark:text-blue-300 bg-[#dce1ff] dark:bg-blue-950/80 px-1.5 py-0.5 rounded font-bold">
                            {labelOf.category(p.category)}
                          </span>
                          <span className="text-[10px] text-[#747687] dark:text-slate-400">{p.area}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-2 rounded-xl bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/20 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="material-symbols-outlined text-[#747687] dark:text-slate-400 text-sm shrink-0">
                          location_on
                        </span>
                        <span className="text-[#434655] dark:text-slate-300 text-[11px] truncate">{p.address}</span>
                      </div>
                      <Link
                        href={`/place/${p.id}`}
                        className="text-[#003ec5] dark:text-blue-400 font-bold text-[11px] shrink-0 hover:underline ml-2"
                      >
                        Pratinjau
                      </Link>
                    </div>

                    {/* Rejection input mode */}
                    {rejectingId === p.id ? (
                      <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Masukkan alasan penolakan (misal: Foto kurang jelas)..."
                          className="w-full bg-[#f2f3ff] dark:bg-[#121319] border border-rose-300 dark:border-rose-900 rounded-xl p-2 text-xs text-[#131b2e] dark:text-white focus:outline-none focus:border-rose-500"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason("");
                            }}
                            className="flex-1 h-8 rounded-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(p.id)}
                            className="flex-1 h-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                          >
                            Kirim Penolakan
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setRejectingId(p.id)}
                          className="tactile-pop h-9 rounded-full border border-rose-300 dark:border-rose-800/60 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold flex items-center justify-center gap-1 transition-all"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                          <span>Tolak</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleVerify(p.id, p.name)}
                          className="tactile-pop h-9 rounded-full bg-[#006c49] hover:bg-[#005236] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm transition-all"
                        >
                          <span className="material-symbols-outlined text-[16px]">check</span>
                          <span>Setujui</span>
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#c3c5d8] dark:border-slate-800 bg-white dark:bg-[#0c0d12] p-8 text-center">
                <span className="material-symbols-outlined text-4xl text-emerald-600 dark:text-emerald-400">
                  task_alt
                </span>
                <p className="mt-2 text-xs font-bold text-[#131b2e] dark:text-white">Semua pengajuan telah diproses!</p>
                <p className="mt-1 text-[11px] text-[#434655] dark:text-slate-400">
                  Saat ini tidak ada tempat baru dalam antrean verifikasi.
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Sheets */}
      <NewPlaceSheet open={newPlaceOpen} onClose={() => setNewPlaceOpen(false)} />
      {menuEditorPlace && (
        <MenuEditorSheet
          place={menuEditorPlace}
          open={!!menuEditorPlace}
          onClose={() => setMenuEditorPlace(null)}
        />
      )}
    </div>
  );
}
