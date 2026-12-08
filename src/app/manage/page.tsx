"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { MenuEditorSheet } from "@/components/manage/MenuEditorSheet";
import { NewPlaceSheet } from "@/components/manage/NewPlaceSheet";
import { PlaceStatsSheet } from "@/components/manage/PlaceStatsSheet";
import { SmartImage } from "@/components/ui/SmartImage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CROWD_META, labelOf } from "@/lib/constants";
import type { CrowdLevel, Place } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { DEFAULT_AVATAR_URL, useAppStore, useToast } from "@/store/app-store";

export default function ManagePage() {
  const places = useAppStore((s) => s.places);
  const role = useAppStore((s) => s.role);
  const setRole = useAppStore((s) => s.setRole);
  const ownerName = useAppStore((s) => s.ownerName);
  const authUser = useAppStore((s) => s.authUser);
  const profile = useAppStore((s) => s.profile);
  const desktopEnabled = useAppStore((s) => (s.settings?.layoutMode ?? "auto") !== "mobile");
  const loginDemo = useAppStore((s) => s.loginDemo);

  const verifyPlace = useAppStore((s) => s.verifyPlace);
  const rejectPlace = useAppStore((s) => s.rejectPlace);
  const updateCrowd = useAppStore((s) => s.updateCrowd);
  const deletePlace = useAppStore((s) => s.deletePlace);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const toast = useToast((s) => s.show);

  // Sheets
  const [newPlaceOpen, setNewPlaceOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);
  const [menuEditorPlace, setMenuEditorPlace] = useState<Place | null>(null);
  const [statsPlace, setStatsPlace] = useState<Place | null>(null);

  // Owner view filter
  const [showAllPlacesInDemo, setShowAllPlacesInDemo] = useState(false);

  // Admin view rejection state
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const canManagePlaces = Boolean(authUser && (authUser.role === "owner" || authUser.role === "admin"));
  const canModerate = Boolean(authUser && authUser.role === "admin");

  const pendingPlaces = useMemo(() => places.filter((p) => p.verification === "pending"), [places]);
  const verifiedPlaces = useMemo(() => places.filter((p) => p.verification === "verified"), [places]);
  const rejectedPlaces = useMemo(() => places.filter((p) => p.verification === "rejected"), [places]);

  const myPlaces = useMemo(() => {
    if (showAllPlacesInDemo) return places;
    const activeName = authUser?.name || ownerName;
    return places.filter(
      (p) =>
        p.ownerName === activeName ||
        p.ownerName === "Budi Santoso" ||
        p.ownerName === "Rina Kartika" ||
        p.ownerName === "Dimas Prasetyo" ||
        p.verification === "pending"
    );
  }, [places, ownerName, authUser?.name, showAllPlacesInDemo]);

  const handleCrowdChange = async (placeId: string, level: CrowdLevel) => {
    const ok = await updateCrowd(placeId, level);
    if (ok) {
      toast(`Status keramaian diperbarui: ${CROWD_META[level].label}`, "success");
    }
  };

  const handleVerify = async (id: string, name: string) => {
    const ok = await verifyPlace(id);
    if (ok) toast(`${name} telah disetujui & terbit!`, "success");
  };

  const handleReject = async (id: string) => {
    if (!rejectReason.trim()) {
      toast("Harap masukkan alasan penolakan", "error");
      return;
    }
    const ok = await rejectPlace(id, rejectReason.trim());
    if (ok) {
      setRejectingId(null);
      setRejectReason("");
      toast("Tempat telah ditolak dengan catatan", "default");
    }
  };

  const handleQuickDemoRole = async (demoRole: "owner" | "admin") => {
    const ok = await loginDemo(demoRole);
    if (ok) {
      setRole(demoRole);
      toast(`Masuk sebagai ${demoRole === "admin" ? "Admin Kurator" : "Pemilik Demo"}`, "success");
    }
  };

  const displayOwnerName = authUser?.name || ownerName;
  const avatarSrc = authUser?.avatarUrl || profile.avatarUrl || DEFAULT_AVATAR_URL;

  return (
    <div className="min-h-screen bg-[#f7f4ef] dark:bg-[#11100e] text-[#1c1917] dark:text-[#f5f1eb] pb-24 lg:pb-12 transition-colors duration-200">
      {/* Adaptive Header */}
      <header
        className={cn(
          "sticky top-0 z-40 flex justify-between items-center px-4 h-16 bg-[#f7f4ef]/95 dark:bg-[#11100e]/95 backdrop-blur-md border-b border-[#e4ded4] dark:border-[#2e2a24]",
          desktopEnabled && "lg:static lg:bg-transparent lg:backdrop-blur-none lg:border-b-0 lg:max-w-[1280px] lg:mx-auto lg:px-6 lg:pt-6 lg:h-auto"
        )}
      >
        <div className="min-w-0">
          <h1 className={cn("text-base font-extrabold tracking-tight truncate", desktopEnabled && "lg:text-2xl")}>Kelola Tempat</h1>
          <p className="text-[11px] lg:text-xs text-[#5c554d] dark:text-[#a89f94] truncate">
            {authUser ? `${authUser.name} (${authUser.role})` : "Portal Pemilik Tempat & Admin Kurator"}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href="/reports"
            className="min-h-[44px] px-3 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-bold text-[#b84a32] dark:text-[#e06b51] inline-flex items-center gap-1 transition-colors"
            title="Pusat Laporan"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">description</span>
            <span>Laporan</span>
          </Link>
          <div className={cn(desktopEnabled && "lg:hidden")}>
            <ThemeToggle variant="icon" />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!canModerate) {
                toast("Reset database membutuhkan sesi Admin Kurator", "error");
                return;
              }
              if (confirm("Reset seluruh data demo ke kondisi awal?")) {
                const ok = await resetDemo();
                if (ok) toast("Data demo berhasil direset", "success");
              }
            }}
            className="w-11 h-11 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] flex items-center justify-center text-[#5c554d] dark:text-[#a89f94] transition-colors"
            title="Reset Data Demo (Admin)"
            aria-label="Reset Data Demo"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">restart_alt</span>
          </button>
        </div>
      </header>

      <div className={cn("pt-4 px-4 space-y-4", desktopEnabled && "lg:max-w-[1280px] lg:mx-auto lg:px-6 lg:space-y-6")}>
        {/* Desktop KPI Overview */}
        {desktopEnabled && (
          <div className="hidden lg:grid lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white dark:bg-[#1a1815] p-3.5 border border-[#e4ded4] dark:border-[#2e2a24]">
              <p className="text-[11px] font-semibold text-[#5c554d] dark:text-[#a89f94]">Total Tempat</p>
              <p className="text-xl font-extrabold tabular-nums mt-0.5">{places.length}</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#1a1815] p-3.5 border border-[#e4ded4] dark:border-[#2e2a24]">
              <p className="text-[11px] font-semibold text-[#5c554d] dark:text-[#a89f94]">Terverifikasi</p>
              <p className="text-xl font-extrabold tabular-nums text-[#2a6f4e] dark:text-[#52b788] mt-0.5">{verifiedPlaces.length}</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#1a1815] p-3.5 border border-[#e4ded4] dark:border-[#2e2a24]">
              <p className="text-[11px] font-semibold text-[#5c554d] dark:text-[#a89f94]">Menunggu Verifikasi</p>
              <p className="text-xl font-extrabold tabular-nums text-[#c27d23] dark:text-[#e9a84c] mt-0.5">{pendingPlaces.length}</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#1a1815] p-3.5 border border-[#e4ded4] dark:border-[#2e2a24]">
              <p className="text-[11px] font-semibold text-[#5c554d] dark:text-[#a89f94]">Perlu Perbaikan</p>
              <p className="text-xl font-extrabold tabular-nums text-[#b84a32] dark:text-[#e06b51] mt-0.5">{rejectedPlaces.length}</p>
            </div>
          </div>
        )}
        {/* Auth Guard Banner when role doesn't have permission */}
        {((role === "owner" && !canManagePlaces) || (role === "admin" && !canModerate)) && (
          <section className="mt-2 rounded-2xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/90 dark:bg-amber-950/30 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[20px] shrink-0">
                lock
              </span>
              <div className="text-xs">
                <p className="font-bold text-amber-950 dark:text-amber-200">
                  {role === "admin" ? "Akses Khusus Admin Kurator" : "Masuk sebagai Pemilik atau Admin"}
                </p>
                <p className="text-[11px] text-amber-900/80 dark:text-amber-300/80 mt-0.5">
                  {authUser
                    ? `Kamu sedang masuk sebagai "${authUser.role}". Beralih cepat ke akun demo untuk mencoba aksi ini:`
                    : "API pengelolaan tempat dilindungi sesi. Gunakan login cepat demo di bawah atau masuk lewat menu Akun:"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {role === "owner" && (
                <button
                  type="button"
                  onClick={() => handleQuickDemoRole("owner")}
                  className="px-3 py-1.5 rounded-full bg-[#003ec5] text-white text-[11px] font-bold shadow-xs cursor-pointer"
                >
                  Masuk Pemilik Demo
                </button>
              )}
              <button
                type="button"
                onClick={() => handleQuickDemoRole("admin")}
                className="px-3 py-1.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-bold shadow-xs cursor-pointer"
              >
                Masuk Admin Kurator
              </button>
              <Link
                href="/profile"
                className="px-3 py-1.5 rounded-full border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[11px] font-semibold"
              >
                Buka Halaman Akun
              </Link>
            </div>
          </section>
        )}

        {/* Role Switcher Segmented Bar */}
        <section>
          <div className="relative bg-[#efece6] dark:bg-[#24211d] rounded-xl p-1 flex items-center justify-between border border-[#e4ded4] dark:border-[#2e2a24]">
            <button
              onClick={() => setRole("owner")}
              className={cn(
                "relative flex-1 min-h-[44px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors z-10",
                role === "owner"
                  ? "text-white dark:text-[#11100e]"
                  : "text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
              )}
              type="button"
            >
              {role === "owner" && (
                <motion.div
                  layoutId="manageRolePill"
                  className="absolute inset-0 rounded-lg bg-[#b84a32] dark:bg-[#e06b51]"
                  transition={{ type: "spring", stiffness: 450, damping: 30 }}
                />
              )}
              <span className="relative z-10 material-symbols-outlined text-[18px]" aria-hidden="true">storefront</span>
              <span className="relative z-10">Pemilik Tempat</span>
            </button>

            <button
              onClick={() => setRole("admin")}
              className={cn(
                "relative flex-1 min-h-[44px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors z-10",
                role === "admin"
                  ? "text-white dark:text-[#11100e]"
                  : "text-[#5c554d] dark:text-[#a89f94] hover:text-[#1c1917] dark:hover:text-[#f5f1eb]"
              )}
              type="button"
            >
              {role === "admin" && (
                <motion.div
                  layoutId="manageRolePill"
                  className="absolute inset-0 rounded-lg bg-[#b84a32] dark:bg-[#e06b51]"
                  transition={{ type: "spring", stiffness: 450, damping: 30 }}
                />
              )}
              <span className="relative z-10 material-symbols-outlined text-[18px]" aria-hidden="true">verified_user</span>
              <span className="relative z-10">Admin Kurator</span>
              {pendingPlaces.length > 0 && (
                <span className="relative z-10 ml-1 bg-[#1c1917] dark:bg-[#f5f1eb] text-white dark:text-[#11100e] text-[10px] font-extrabold px-1.5 py-0.5 rounded-md tabular-nums">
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
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-11 h-11 rounded-full overflow-hidden border border-[#c3c5d8]/30 dark:border-slate-800 shrink-0">
                  <SmartImage src={avatarSrc} alt={displayOwnerName} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h2 className="text-sm font-bold text-[#131b2e] dark:text-white truncate">{displayOwnerName}</h2>
                    <span
                      className="material-symbols-outlined text-[#003ec5] dark:text-blue-400 text-[15px] shrink-0"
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
                onClick={() => {
                  setEditingPlace(null);
                  setNewPlaceOpen(true);
                }}
                className="tactile-pop min-h-[44px] flex items-center gap-1.5 bg-[#b84a32] hover:bg-[#9e3c27] dark:bg-[#e06b51] dark:text-[#11100e] text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors shrink-0"
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
                <span>Tambah Tempat</span>
              </button>
            </section>

            {/* Quick Filter toggle in Owner View */}
            <div className="flex items-center justify-between px-1 text-xs">
              <span className="font-bold text-[#131b2e] dark:text-white">Daftar Tempat Usaha</span>
              <button
                onClick={() => setShowAllPlacesInDemo((v) => !v)}
                className="text-[11px] text-[#003ec5] dark:text-blue-400 font-semibold hover:underline cursor-pointer"
              >
                {showAllPlacesInDemo ? "Tampilkan Milikku Saja" : "Tampilkan Semua Demo"}
              </button>
            </div>

            {/* Owner Places List */}
            <div className={cn("grid grid-cols-1 gap-3.5", desktopEnabled && "lg:grid-cols-2 lg:gap-4")}>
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

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlace(p);
                            setNewPlaceOpen(true);
                          }}
                          className="text-[#747687] dark:text-slate-400 hover:text-[#003ec5] dark:hover:text-blue-400 transition-colors p-1 cursor-pointer"
                          title="Edit Informasi Tempat"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (confirm(`Hapus listing ${p.name}?`)) {
                              const ok = await deletePlace(p.id);
                              if (ok) toast(`Listing ${p.name} dihapus`, "default");
                            }
                          }}
                          className="text-[#747687] dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors p-1 cursor-pointer"
                          title="Hapus Tempat"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </div>

                    {isRejected && (
                      <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-bold text-rose-800 dark:text-rose-300">Catatan Kurator</p>
                          <p className="text-[11px] text-rose-700 dark:text-rose-200/90 truncate">
                            {p.rejectionReason || "Perlu pembaruan data."}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlace(p);
                            setNewPlaceOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                        >
                          Perbaiki
                        </button>
                      </div>
                    )}

                    {/* Status Kepadatan Control Grid */}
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
                                "tactile-pop flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-full text-xs font-bold transition-all duration-200 border cursor-pointer",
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

                    {/* Quick Actions */}
                    <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlace(p);
                          setNewPlaceOpen(true);
                        }}
                        className="tactile-pop flex items-center justify-center py-2 px-1 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1b1c24] text-[#131b2e] dark:text-white font-semibold transition-all gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px] text-[#003ec5] dark:text-blue-400">
                          edit_note
                        </span>
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMenuEditorPlace(p)}
                        className="tactile-pop flex items-center justify-center py-2 px-1 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1b1c24] text-[#131b2e] dark:text-white font-semibold transition-all gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px] text-[#003ec5] dark:text-blue-400">
                          restaurant_menu
                        </span>
                        <span>Menu ({p.menu.length})</span>
                      </button>

                      <Link
                        href={`/place/${p.id}`}
                        className="tactile-pop flex items-center justify-center py-2 px-1 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1b1c24] text-[#131b2e] dark:text-white font-semibold transition-all gap-1"
                      >
                        <span className="material-symbols-outlined text-[15px] text-[#003ec5] dark:text-blue-400">
                          visibility
                        </span>
                        <span>Lihat</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => setStatsPlace(p)}
                        className="tactile-pop flex items-center justify-center py-2 px-1 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1b1c24] text-[#131b2e] dark:text-white font-semibold transition-all gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px] text-[#003ec5] dark:text-blue-400">
                          insights
                        </span>
                        <span>Stat</span>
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
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white dark:bg-[#0c0d12] p-3 border border-[#c3c5d8]/30 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Antrean Verifikasi
                </p>
                <p className="text-xl font-black tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                  {pendingPlaces.length}
                </p>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#0c0d12] p-3 border border-[#c3c5d8]/30 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Terverifikasi Aktif
                </p>
                <p className="text-xl font-black tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {verifiedPlaces.length}
                </p>
              </div>
            </div>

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
              <div className={cn("grid grid-cols-1 gap-3.5", desktopEnabled && "lg:grid-cols-2 lg:gap-4")}>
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
                          Diajukan oleh <strong className="text-[#131b2e] dark:text-white">{p.ownerName || "Mitra"}</strong>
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
                            className="flex-1 h-8 rounded-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(p.id)}
                            className="flex-1 h-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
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
                          className="tactile-pop h-9 rounded-full border border-rose-300 dark:border-rose-800/60 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                          <span>Tolak</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleVerify(p.id, p.name)}
                          className="tactile-pop h-9 rounded-full bg-[#006c49] hover:bg-[#005236] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer"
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
      </div>

      {/* Sheets */}
      <NewPlaceSheet
        key={editingPlace?.id ?? "new"}
        open={newPlaceOpen}
        editingPlace={editingPlace}
        onClose={() => {
          setNewPlaceOpen(false);
          setEditingPlace(null);
        }}
      />
      {menuEditorPlace && (
        <MenuEditorSheet
          key={menuEditorPlace.id}
          place={menuEditorPlace}
          open={!!menuEditorPlace}
          onClose={() => setMenuEditorPlace(null)}
        />
      )}
      {statsPlace && (
        <PlaceStatsSheet
          key={statsPlace.id}
          place={statsPlace}
          open={!!statsPlace}
          onClose={() => setStatsPlace(null)}
        />
      )}
    </div>
  );
}
