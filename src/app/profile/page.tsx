"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAppStore, useToast } from "@/store/app-store";
import { cn, formatRupiahShort } from "@/lib/utils";
import { LOCATION_PRESETS } from "@/lib/constants";

const AVATAR_PRESETS = [
  {
    label: "Budi Santoso",
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuDMC8fvr3fNCybRYdiQ3XTIWE1OBE7x8Z_Tsbc_rWoBWKWfEwJWuHp-9EUEp21olN2yxIL4G2fdmpCVy2qzEfZB7sb1CSthRhlC-Qe7I3sMjbNTWmNdO_HmEUYgXYGbuAgo0OzTsNC1DV3EMiswc9n9yIbvdA6cnxalw5Q6O2xjhagtlCxFwwqj7cjSEzu8wgCgTl8Hqqx9dIbci2HCWqGNkOFkPJaQVE1zx3qefHSIbVSW4JClfnnT",
  },
  {
    label: "Rina Kartika",
    url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  },
  {
    label: "Dimas Prasetyo",
    url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
  },
  {
    label: "Sarah Amalia",
    url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
  },
];

export default function ProfilePage() {
  const profile = useAppStore((s) => s.profile);
  const settings = useAppStore((s) => s.settings);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const preferences = useAppStore((s) => s.preferences);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const userLocation = useAppStore((s) => s.userLocation);
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const favorites = useAppStore((s) => s.favorites);
  const plans = useAppStore((s) => s.plans);
  const places = useAppStore((s) => s.places);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const syncFromBackend = useAppStore((s) => s.syncFromBackend);
  const isSyncing = useAppStore((s) => s.isSyncing);
  const toast = useToast((s) => s.show);

  // Profile Edit Mode
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(profile?.name || "Budi Santoso");
  const [email, setEmail] = useState(profile?.email || "budi.santoso@cocokin.id");
  const [phone, setPhone] = useState(profile?.phone || "+62 812-9876-5432");
  const [bio, setBio] = useState(profile?.bio || "Penikmat kopi manual brew & tempat tenang untuk WFC di Jaksel.");
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  const isDarkMode = settings?.theme === "dark";

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      bio: bio.trim(),
    });
    setIsEditing(false);
    toast("Profil berhasil diperbarui", "success");
  };

  const handleExportData = () => {
    const exportPayload = {
      profile,
      settings,
      preferences,
      userLocation,
      favorites,
      plans,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cocokin_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Data cadangan berhasil diunduh (JSON)", "success");
  };

  const handleSyncNow = async () => {
    try {
      await syncFromBackend();
      toast("Data berhasil disinkronkan dengan database SQLite", "success");
    } catch {
      toast("Gagal sinkronisasi data", "error");
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#07090e] text-slate-900 dark:text-white pb-28 transition-colors">
      {/* ----------------- Clean Header Section ----------------- */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#07090e]/95 backdrop-blur-md px-4 pt-4 pb-3 border-b border-slate-200/60 dark:border-white/5 shadow-2xs transition-colors">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Akun &amp; Pengaturan
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Kelola profil dan preferensi aplikasi
            </p>
          </div>

          {/* Quick Theme Toggle Button */}
          <ThemeToggle variant="icon" />
        </div>
      </header>

      {/* ----------------- Main Profile Canvas ----------------- */}
      <main className="px-4 mt-4 space-y-4">
        {/* 1. User Profile Card */}
        <section className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-[#c3c5d8]/30 dark:border-slate-800 p-4 shadow-xs space-y-3.5 transition-colors">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {/* Avatar with Change Button */}
              <div className="relative shrink-0">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#003ec5]/30 dark:border-blue-500/40 bg-slate-800 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={profile?.avatarUrl}
                    alt={profile?.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={() => setAvatarModalOpen(true)}
                  className="tactile-pop absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#003ec5] text-white flex items-center justify-center shadow-md border-2 border-white dark:border-slate-900"
                  title="Ganti Foto Profil"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[13px]">photo_camera</span>
                </button>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base font-bold text-[#131b2e] dark:text-white truncate">
                    {profile?.name}
                  </h2>
                  <span
                    className="material-symbols-outlined text-[#003ec5] text-[16px] shrink-0"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    verified
                  </span>
                </div>
                <p className="text-xs text-[#747687] dark:text-slate-400 truncate">
                  {profile?.email}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#6ffbbe] dark:bg-emerald-950 text-[#002113] dark:text-emerald-300 text-[10px] font-extrabold">
                    <span>✨</span>
                    <span>{profile?.badge || "CocokIn Pro Explorer"}</span>
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsEditing((v) => !v)}
              className="tactile-pop px-3 py-1.5 rounded-full bg-[#f2f3ff] dark:bg-slate-800 hover:bg-[#eaedff] text-xs font-bold text-[#003ec5] dark:text-blue-400 border border-[#b7c4ff]/50 dark:border-slate-700 transition-colors shrink-0"
              type="button"
            >
              {isEditing ? "Batal" : "Edit"}
            </button>
          </div>

          {/* Inline Edit Form */}
          {isEditing ? (
            <form onSubmit={handleSaveProfile} className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#747687] dark:text-slate-400 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/40 dark:border-slate-800 rounded-xl p-2 text-xs font-semibold text-[#131b2e] dark:text-white focus:outline-none focus:border-[#003ec5]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#747687] dark:text-slate-400 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/40 dark:border-slate-800 rounded-xl p-2 text-xs font-semibold text-[#131b2e] dark:text-white focus:outline-none focus:border-[#003ec5]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#747687] dark:text-slate-400 mb-1">
                  Nomor Telepon
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/40 dark:border-slate-800 rounded-xl p-2 text-xs font-semibold text-[#131b2e] dark:text-white focus:outline-none focus:border-[#003ec5]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#747687] dark:text-slate-400 mb-1">
                  Bio Singkat
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={2}
                  className="w-full bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/40 dark:border-slate-800 rounded-xl p-2 text-xs font-medium text-[#131b2e] dark:text-white focus:outline-none focus:border-[#003ec5] resize-none"
                />
              </div>

              <button
                type="submit"
                className="tactile-pop w-full h-10 rounded-xl bg-[#003ec5] hover:bg-[#1d55f0] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm mt-1"
              >
                <span className="material-symbols-outlined text-[16px]">save</span>
                <span>Simpan Perubahan</span>
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#434655] dark:text-slate-300 leading-relaxed italic bg-[#f2f3ff] dark:bg-[#121319] p-2.5 rounded-xl border border-[#c3c5d8]/20 dark:border-slate-800">
              &ldquo;{profile?.bio}&rdquo;
            </p>
          )}
        </section>

        {/* 2. Activity Metrics Bento with Spring Hover/Tap */}
        <section className="grid grid-cols-3 gap-2.5">
          <Link href="/saved" className="block">
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className="bg-white dark:bg-[#0c0d12] rounded-2xl p-3 border border-slate-200/80 dark:border-white/8 flex flex-col items-center text-center shadow-xs hover:border-[#003ec5] transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mb-1">
                <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  favorite
                </span>
              </div>
              <span className="text-lg font-black tabular-nums text-slate-900 dark:text-white tracking-tight">
                {favorites.length}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-tight">
                Favorit
              </span>
            </motion.div>
          </Link>

          <Link href="/saved" className="block">
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className="bg-white dark:bg-[#0c0d12] rounded-2xl p-3 border border-slate-200/80 dark:border-white/8 flex flex-col items-center text-center shadow-xs hover:border-[#003ec5] transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[#003ec5] dark:text-blue-400 flex items-center justify-center mb-1">
                <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              </div>
              <span className="text-lg font-black tabular-nums text-slate-900 dark:text-white tracking-tight">
                {plans.length}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-tight">
                Rencana
              </span>
            </motion.div>
          </Link>

          <Link href="/manage" className="block">
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className="bg-white dark:bg-[#0c0d12] rounded-2xl p-3 border border-slate-200/80 dark:border-slate-800 flex flex-col items-center text-center shadow-xs hover:border-[#003ec5] transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center mb-1">
                <span className="material-symbols-outlined text-[18px]">storefront</span>
              </div>
              <span className="text-lg font-black tabular-nums text-slate-900 dark:text-white tracking-tight">
                {places.length}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-tight">
                Database
              </span>
            </motion.div>
          </Link>
        </section>

        {/* 3. Preferensi Default Pencarian */}
        <section className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3 transition-colors">
          <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[#003ec5] text-[18px]">tune</span>
              Preferensi Default Saya
            </h3>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">Tersimpan otomatis</span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Default Budget */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 dark:text-white tracking-tight">Maksimal Budget per Kunjungan</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Acuan filter rekomendasi</p>
              </div>
              <span className="font-extrabold tabular-nums text-[#003ec5] dark:text-blue-400 bg-[#f2f3ff] dark:bg-[#121319] px-2.5 py-1 rounded-full border border-[#b7c4ff]/40 dark:border-slate-800 tracking-tight">
                {formatRupiahShort(preferences.maxBudget)}
              </span>
            </div>

            {/* Default Distance */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 dark:text-white tracking-tight">Maksimal Radius Jarak</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Jarak tempuh optimal</p>
              </div>
              <span className="font-extrabold tabular-nums text-[#003ec5] dark:text-blue-400 bg-[#f2f3ff] dark:bg-[#121319] px-2.5 py-1 rounded-full border border-[#b7c4ff]/40 dark:border-slate-800 tracking-tight">
                {preferences.maxDistanceKm} km
              </span>
            </div>

            {/* Default Home Base Location */}
            <div>
              <p className="font-bold text-slate-900 dark:text-white mb-1.5 tracking-tight">Titik Lokasi Utama</p>
              <div className="grid grid-cols-3 gap-1.5">
                {LOCATION_PRESETS.slice(0, 6).map((loc) => {
                  const isSelected =
                    loc.lat === userLocation.lat && loc.lng === userLocation.lng;
                  return (
                    <motion.button
                      key={loc.label}
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      onClick={() => {
                        setUserLocation({ lat: loc.lat, lng: loc.lng, label: loc.label });
                        toast(`Lokasi default: ${loc.label.split(",")[0]}`, "success");
                      }}
                      className={cn(
                        "py-1.5 px-2 rounded-xl text-[11px] font-bold text-center border transition-all truncate tracking-tight cursor-pointer",
                        isSelected
                          ? "bg-[#003ec5] text-white border-[#003ec5] shadow-xs"
                          : "bg-[#f2f3ff] dark:bg-[#121319] border-[#c3c5d8]/40 dark:border-slate-800 text-[#434655] dark:text-slate-300 hover:border-blue-400"
                      )}
                    >
                      {loc.label.split(",")[0]}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Pengaturan Aplikasi (Settings Toggles) */}
        <section className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3.5 transition-colors">
          <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[#003ec5] text-[18px]">settings</span>
              Pengaturan Sistem &amp; Tampilan
            </h3>
          </div>

          <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
            {/* Dark Mode Switcher */}
            <div className="pt-2 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#003ec5] text-[20px]">
                  {isDarkMode ? "dark_mode" : "light_mode"}
                </span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white tracking-tight">Mode Tampilan Layar</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isDarkMode ? "OLED Dark Mode aktif" : "Light Vibrant Mode aktif"}
                  </p>
                </div>
              </div>

              <ThemeToggle variant="pill" />
            </div>

            {/* Notification Reminders with Spring Toggle */}
            <div className="pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#003ec5] text-[20px]">
                  notifications_active
                </span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white tracking-tight">Pengingat Jadwal Kunjungan</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Notifikasi sebelum waktu kedatangan
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    notifications: {
                      ...settings.notifications,
                      visitReminders: !settings.notifications?.visitReminders,
                    },
                  })
                }
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                  settings.notifications?.visitReminders ? "bg-[#003ec5]" : "bg-slate-300 dark:bg-slate-700"
                )}
              >
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className={cn(
                    "inline-block h-4 w-4 rounded-full bg-white shadow-md",
                    settings.notifications?.visitReminders ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Crowd Alerts with Spring Toggle */}
            <div className="pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#003ec5] text-[20px]">
                  sensors
                </span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white tracking-tight">Peringatan Keramaian Real-time</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Pemberitahuan saat cafe favorit sedang sepi
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    notifications: {
                      ...settings.notifications,
                      crowdAlerts: !settings.notifications?.crowdAlerts,
                    },
                  })
                }
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                  settings.notifications?.crowdAlerts ? "bg-[#003ec5]" : "bg-slate-300 dark:bg-slate-700"
                )}
              >
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className={cn(
                    "inline-block h-4 w-4 rounded-full bg-white shadow-md",
                    settings.notifications?.crowdAlerts ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Distance Units */}
            <div className="pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#003ec5] text-[20px]">
                  straighten
                </span>
                <div>
                  <p className="font-bold text-[#131b2e] dark:text-white">Satuan Jarak</p>
                  <p className="text-[10px] text-[#747687] dark:text-slate-400">Format display pada kartu</p>
                </div>
              </div>

              <div className="flex items-center gap-1 bg-[#f2f3ff] dark:bg-[#121319] p-0.5 rounded-lg border border-[#c3c5d8]/40 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => updateSettings({ distanceUnit: "km" })}
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[10px] font-bold transition-all",
                    settings.distanceUnit === "km"
                      ? "bg-[#003ec5] dark:bg-blue-600 text-white shadow-2xs"
                      : "text-[#747687] dark:text-slate-400"
                  )}
                >
                  km
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ distanceUnit: "m" })}
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[10px] font-bold transition-all",
                    settings.distanceUnit === "m"
                      ? "bg-[#003ec5] dark:bg-blue-600 text-white shadow-2xs"
                      : "text-[#747687] dark:text-slate-400"
                  )}
                >
                  meter
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Database & Sinkronisasi */}
        <section className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-[#c3c5d8]/30 dark:border-slate-800 p-4 shadow-xs space-y-3 transition-colors">
          <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-[#131b2e] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[#003ec5] dark:text-blue-400 text-[18px]">database</span>
              Penyimpanan &amp; Sinkronisasi Data
            </h3>
            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              SQLite Online
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <button
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="tactile-pop w-full h-10 rounded-xl bg-[#f2f3ff] dark:bg-[#121319] hover:bg-[#eaedff] dark:hover:bg-[#1a1b24] text-[#003ec5] dark:text-blue-400 font-bold flex items-center justify-center gap-1.5 border border-[#b7c4ff]/40 dark:border-slate-800 transition-all"
              type="button"
            >
              <span className={cn("material-symbols-outlined text-[17px]", isSyncing && "animate-spin")}>
                sync
              </span>
              <span>{isSyncing ? "Menyinkronkan Data..." : "Sinkronkan dengan Database SQL"}</span>
            </button>

            <button
              onClick={handleExportData}
              className="tactile-pop w-full h-10 rounded-xl bg-white dark:bg-[#121319] hover:bg-[#f2f3ff] dark:hover:bg-[#1a1b24] text-[#131b2e] dark:text-white font-semibold flex items-center justify-center gap-1.5 border border-[#c3c5d8]/40 dark:border-slate-800 transition-all"
              type="button"
            >
              <span className="material-symbols-outlined text-[17px]">download</span>
              <span>Ekspor Data Cadangan (JSON)</span>
            </button>

            <button
              onClick={() => {
                if (confirm("Reset seluruh data demo ke kondisi awal database?")) {
                  resetDemo();
                  toast("Data demo berhasil direset ke kondisi awal", "success");
                }
              }}
              className="tactile-pop w-full h-9 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-bold flex items-center justify-center gap-1 transition-all"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              <span>Reset Seluruh Data Demo</span>
            </button>
          </div>
        </section>

        {/* 6. Info Aplikasi */}
        <section className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-[#c3c5d8]/30 dark:border-slate-800 p-4 shadow-xs space-y-2 text-xs transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#747687] dark:text-slate-400">Versi Aplikasi</span>
            <span className="font-bold text-[#131b2e] dark:text-white">CocokIn v1.0.0</span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
            <span className="font-semibold text-[#747687] dark:text-slate-400">Status Sistem</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Online &amp; Aktif</span>
            </span>
          </div>
        </section>
      </main>

      {/* Avatar Switcher Modal */}
      {avatarModalOpen && (
        <div
          onClick={() => setAvatarModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0c0d12] border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#131b2e] dark:text-white">Pilih Avatar Profil</h3>
              <button
                onClick={() => setAvatarModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f2f3ff] dark:bg-[#121319] flex items-center justify-center text-slate-500 dark:text-slate-400"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    updateProfile({ avatarUrl: preset.url });
                    setAvatarModalOpen(false);
                    toast(`Avatar diubah: ${preset.label}`, "success");
                  }}
                  className="tactile-pop flex flex-col items-center gap-2 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#003ec5] dark:hover:border-blue-500 hover:bg-[#f2f3ff] dark:hover:bg-[#121319] transition-all text-center"
                >
                  <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                  </div>
                  <span className="text-[11px] font-bold text-[#131b2e] dark:text-white truncate max-w-full">
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
