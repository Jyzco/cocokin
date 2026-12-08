"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { SmartImage } from "@/components/ui/SmartImage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { apiClient } from "@/lib/api-client";
import { LOCATION_PRESETS } from "@/lib/constants";
import type { AccountRole } from "@/lib/types";
import { cn, formatRupiahShort, haversineKm } from "@/lib/utils";
import { DEFAULT_AVATAR_URL, useAppStore, useToast } from "@/store/app-store";

const AVATAR_PRESETS = [
  {
    label: "Budi Santoso",
    url: DEFAULT_AVATAR_URL,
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
  const authUser = useAppStore((s) => s.authUser);
  const login = useAppStore((s) => s.login);
  const loginDemo = useAppStore((s) => s.loginDemo);
  const register = useAppStore((s) => s.register);
  const logout = useAppStore((s) => s.logout);
  const saveProfile = useAppStore((s) => s.saveProfile);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const toggleLayoutMode = useAppStore((s) => s.toggleLayoutMode);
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
  const [phone, setPhone] = useState(profile?.phone || "+62 812-9876-5432");
  const [bio, setBio] = useState(profile?.bio || "Penikmat kopi manual brew & tempat tenang untuk WFC di Jaksel.");
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  // Auth form state
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authRole, setAuthRole] = useState<"user" | "owner">("user");
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Live health status
  const [dbMode, setDbMode] = useState<"vercel-ephemeral" | "local-sqlite" | "offline">("local-sqlite");

  useEffect(() => {
    let active = true;
    apiClient
      .getHealth()
      .then((h) => {
        if (active) setDbMode(h.mode);
      })
      .catch(() => {
        if (active) setDbMode("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const isDarkMode = settings?.theme === "dark";
  const layoutMode = settings?.layoutMode ?? "auto";
  const desktopEnabled = layoutMode !== "mobile";

  const openEditForm = () => {
    setName(profile?.name || "");
    setPhone(profile?.phone || "");
    setBio(profile?.bio || "");
    setIsEditing(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await saveProfile({
      name: name.trim(),
      phone: phone.trim(),
      bio: bio.trim(),
    });
    if (ok) {
      setIsEditing(false);
      toast(authUser ? "Profil disimpan ke SQLite" : "Profil lokal diperbarui", "success");
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      if (authTab === "login") {
        const ok = await login(authEmail, authPassword);
        if (ok) {
          setAuthPassword("");
          toast("Berhasil masuk ke akun!", "success");
        }
      } else {
        const ok = await register({
          name: authName,
          email: authEmail,
          password: authPassword,
          role: authRole,
        });
        if (ok) {
          setAuthPassword("");
          toast("Akun berhasil dibuat & langsung masuk!", "success");
        }
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoRole: AccountRole, label: string) => {
    setAuthSubmitting(true);
    try {
      const ok = await loginDemo(demoRole);
      if (ok) toast(`Masuk sebagai ${label}`, "success");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleToggleAutoLocation = () => {
    const next = !settings.autoLocation;
    updateSettings({ autoLocation: next });
    if (next && typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          let nearest = LOCATION_PRESETS[0];
          let minDist = Infinity;
          for (const p of LOCATION_PRESETS) {
            const d = haversineKm(coords, p);
            if (d < minDist) {
              minDist = d;
              nearest = p;
            }
          }
          setUserLocation({
            lat: coords.lat,
            lng: coords.lng,
            label: minDist <= 25 ? `GPS · Sekitar ${nearest.label.split(",")[0]}` : "GPS Lokasi Saya",
          });
          toast("Lokasi GPS diperbarui", "success");
        },
        () => {
          toast("Deteksi GPS aktif (izin browser diperlukan saat digunakan)", "default");
        },
        { timeout: 6000 }
      );
    }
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
    <div className="min-h-screen bg-[#f7f4ef] dark:bg-[#11100e] text-[#1c1917] dark:text-[#f5f1eb] pb-24 lg:pb-12 transition-colors">
      <header
        className={cn(
          "sticky top-0 z-40 bg-[#f7f4ef]/95 dark:bg-[#11100e]/95 backdrop-blur-md px-4 pt-4 pb-3 border-b border-[#e4ded4] dark:border-[#2e2a24]",
          desktopEnabled && "lg:static lg:bg-transparent lg:backdrop-blur-none lg:border-b-0 lg:max-w-[1160px] lg:mx-auto lg:px-6 lg:pt-6 lg:pb-2"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className={cn("text-lg font-extrabold tracking-tight", desktopEnabled && "lg:text-2xl")}>Akun &amp; Pengaturan</h1>
            <p className="text-xs text-[#5c554d] dark:text-[#a89f94] mt-0.5">
              {authUser ? `Masuk sebagai ${authUser.role}` : "Kelola akun dan preferensi aplikasi"}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              href="/reports"
              className="min-h-[44px] px-3 rounded-xl bg-white hover:bg-[#efece6] dark:bg-[#1a1815] dark:hover:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] text-xs font-bold text-[#b84a32] dark:text-[#e06b51] inline-flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">description</span>
              <span>Laporan</span>
            </Link>
            <div className={cn(desktopEnabled && "lg:hidden")}>
              <ThemeToggle variant="icon" />
            </div>
          </div>
        </div>
      </header>

      <div
        className={cn(
          "px-4 mt-4 space-y-4",
          desktopEnabled && "lg:max-w-[1160px] lg:mx-auto lg:px-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start lg:space-y-0"
        )}
      >
        <div className={cn("space-y-4", desktopEnabled && "lg:col-span-5")}>
        {/* 1. User Profile Card */}
        <section className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-[#c3c5d8]/30 dark:border-slate-800 p-4 shadow-xs space-y-3.5 transition-colors">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#003ec5]/30 dark:border-blue-500/40 bg-slate-800 shadow-sm">
                  <SmartImage
                    src={profile?.avatarUrl || DEFAULT_AVATAR_URL}
                    alt={profile?.name || "Profil"}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={() => setAvatarModalOpen(true)}
                  className="tactile-pop absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#003ec5] text-white flex items-center justify-center shadow-md border-2 border-white dark:border-slate-900 cursor-pointer"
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
                  {authUser && (
                    <span
                      className="material-symbols-outlined text-[#003ec5] text-[16px] shrink-0"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#747687] dark:text-slate-400 truncate">
                  {profile?.email}
                </p>
                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#e6f4ec] dark:bg-[#143324] text-[#2a6f4e] dark:text-[#52b788] text-[10px] font-bold">
                    <span className="material-symbols-outlined text-[12px]" aria-hidden="true">verified</span>
                    <span>{profile?.badge || "CocokIn Pro Explorer"}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                    {authUser ? authUser.role : "Tamu"}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => (isEditing ? setIsEditing(false) : openEditForm())}
              className="tactile-pop px-3 py-1.5 rounded-full bg-[#f2f3ff] dark:bg-slate-800 hover:bg-[#eaedff] text-xs font-bold text-[#003ec5] dark:text-blue-400 border border-[#b7c4ff]/50 dark:border-slate-700 transition-colors shrink-0 cursor-pointer"
              type="button"
            >
              {isEditing ? "Batal" : "Edit"}
            </button>
          </div>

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
                className="tactile-pop w-full h-10 rounded-xl bg-[#003ec5] hover:bg-[#1d55f0] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm mt-1 cursor-pointer"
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

        {/* 1B. Autentikasi & Multi-Peran */}
        <section className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[#003ec5] text-[18px]">shield_person</span>
              Akun &amp; Sesi Login
            </h3>
            {authUser && (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  toast("Berhasil keluar dari akun", "default");
                }}
                className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
              >
                Keluar
              </button>
            )}
          </div>

          {/* 1-tap Demo Role Switcher */}
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
              Ganti cepat akun demo (sandi semua akun demo: <code className="font-bold">cocokin123</code>):
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { role: "user" as AccountRole, label: "Explorer" },
                { role: "owner" as AccountRole, label: "Pemilik" },
                { role: "admin" as AccountRole, label: "Admin" },
              ].map((item) => {
                const active = authUser?.role === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    disabled={authSubmitting}
                    onClick={() => handleDemoLogin(item.role, item.label)}
                    className={cn(
                      "py-2 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer",
                      active
                        ? "bg-[#003ec5] text-white border-[#003ec5] shadow-xs"
                        : "bg-[#f2f3ff] dark:bg-[#121319] border-[#c3c5d8]/40 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!authUser && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex gap-1 bg-slate-100 dark:bg-white/5 p-1 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setAuthTab("login")}
                  className={cn(
                    "flex-1 py-1.5 rounded-lg font-bold transition-colors cursor-pointer",
                    authTab === "login" ? "bg-white dark:bg-[#151722] text-[#003ec5] dark:text-blue-400 shadow-2xs" : "text-slate-500"
                  )}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab("register")}
                  className={cn(
                    "flex-1 py-1.5 rounded-lg font-bold transition-colors cursor-pointer",
                    authTab === "register" ? "bg-white dark:bg-[#151722] text-[#003ec5] dark:text-blue-400 shadow-2xs" : "text-slate-500"
                  )}
                >
                  Daftar Baru
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-2">
                {authTab === "register" && (
                  <>
                    <input
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Nama lengkap"
                      required
                      className="w-full bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/40 dark:border-slate-800 rounded-xl p-2 text-xs text-[#131b2e] dark:text-white focus:outline-none focus:border-[#003ec5]"
                    />
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setAuthRole("user")}
                        className={cn(
                          "py-1.5 rounded-xl border font-bold cursor-pointer",
                          authRole === "user"
                            ? "border-[#003ec5] bg-blue-50 dark:bg-blue-950/50 text-[#003ec5] dark:text-blue-300"
                            : "border-slate-200 dark:border-slate-800 text-slate-500"
                        )}
                      >
                        Pengunjung
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuthRole("owner")}
                        className={cn(
                          "py-1.5 rounded-xl border font-bold cursor-pointer",
                          authRole === "owner"
                            ? "border-[#003ec5] bg-blue-50 dark:bg-blue-950/50 text-[#003ec5] dark:text-blue-300"
                            : "border-slate-200 dark:border-slate-800 text-slate-500"
                        )}
                      >
                        Pemilik Tempat
                      </button>
                    </div>
                  </>
                )}
                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="Email (misal: budi@cocokin.id)"
                  required
                  className="w-full bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/40 dark:border-slate-800 rounded-xl p-2 text-xs text-[#131b2e] dark:text-white focus:outline-none focus:border-[#003ec5]"
                />
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Kata sandi (minimal 6 karakter)"
                  required
                  className="w-full bg-[#f2f3ff] dark:bg-[#121319] border border-[#c3c5d8]/40 dark:border-slate-800 rounded-xl p-2 text-xs text-[#131b2e] dark:text-white focus:outline-none focus:border-[#003ec5]"
                />
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full h-9 rounded-xl bg-[#003ec5] hover:bg-[#1d55f0] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {authSubmitting ? "Memproses..." : authTab === "login" ? "Masuk" : "Buat Akun"}
                </button>
              </form>
            </div>
          )}
        </section>

        {/* 2. Activity Metrics Bento */}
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
        </div>

        <div className={cn("space-y-4", desktopEnabled && "lg:col-span-7")}>
        {/* 3. Preferensi Default Pencarian (Interactive) */}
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
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="font-bold text-slate-900 dark:text-white tracking-tight">Maksimal Budget Default</p>
                <span className="font-extrabold tabular-nums text-[#003ec5] dark:text-blue-400">
                  {formatRupiahShort(preferences.maxBudget)}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[50_000, 100_000, 150_000, 300_000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setPreferences({ maxBudget: val });
                      toast(`Budget default diatur ke ${formatRupiahShort(val)}`, "success");
                    }}
                    className={cn(
                      "py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer tabular-nums",
                      preferences.maxBudget === val
                        ? "bg-[#003ec5] text-white border-[#003ec5]"
                        : "bg-[#f2f3ff] dark:bg-[#121319] border-[#c3c5d8]/40 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    )}
                  >
                    {formatRupiahShort(val)}
                  </button>
                ))}
              </div>
            </div>

            {/* Default Distance */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="font-bold text-slate-900 dark:text-white tracking-tight">Radius Jarak Default</p>
                <span className="font-extrabold tabular-nums text-[#003ec5] dark:text-blue-400">
                  {preferences.maxDistanceKm} km
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[5, 10, 15, 25].map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => {
                      setPreferences({ maxDistanceKm: km });
                      toast(`Radius default diatur ke ${km} km`, "success");
                    }}
                    className={cn(
                      "py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer tabular-nums",
                      preferences.maxDistanceKm === km
                        ? "bg-[#003ec5] text-white border-[#003ec5]"
                        : "bg-[#f2f3ff] dark:bg-[#121319] border-[#c3c5d8]/40 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    )}
                  >
                    {km} km
                  </button>
                ))}
              </div>
            </div>

            {/* Default Home Base Location */}
            <div>
              <p className="font-bold text-slate-900 dark:text-white mb-1.5 tracking-tight">Titik Lokasi Utama</p>
              <div className="grid grid-cols-3 gap-1.5">
                {LOCATION_PRESETS.slice(0, 6).map((loc) => {
                  const isSelected = loc.lat === userLocation.lat && loc.lng === userLocation.lng;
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

            {/* Layout Mode Switcher (Desktop Otomatis / Mode Mobile) */}
            <div className="pt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-[#b84a32] dark:text-[#e06b51] text-[20px]" aria-hidden="true">
                  {desktopEnabled ? "desktop_windows" : "smartphone"}
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-[#1c1917] dark:text-[#f5f1eb]">Mode Tata Letak Layar</p>
                  <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">
                    {desktopEnabled ? "Desktop Otomatis (multi-kolom di layar lebar)" : "Bingkai Mobile 430px"}
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center p-1 rounded-xl bg-[#efece6] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!desktopEnabled) {
                      toggleLayoutMode();
                      toast("Tampilan Desktop diaktifkan", "success");
                    }
                  }}
                  className={cn(
                    "min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors",
                    desktopEnabled
                      ? "bg-white dark:bg-[#1a1815] text-[#b84a32] dark:text-[#e06b51]"
                      : "text-[#5c554d] dark:text-[#a89f94]"
                  )}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (desktopEnabled) {
                      toggleLayoutMode();
                      toast("Mode Mobile 430px diaktifkan", "default");
                    }
                  }}
                  className={cn(
                    "min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors",
                    !desktopEnabled
                      ? "bg-white dark:bg-[#1a1815] text-[#b84a32] dark:text-[#e06b51]"
                      : "text-[#5c554d] dark:text-[#a89f94]"
                  )}
                >
                  Mobile
                </button>
              </div>
            </div>

            {/* Auto GPS Location Toggle */}
            <div className="pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#003ec5] text-[20px]">my_location</span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white tracking-tight">Deteksi Lokasi Otomatis</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Sesuaikan jarak dengan GPS perangkat
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleAutoLocation}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                  settings.autoLocation ? "bg-[#003ec5]" : "bg-slate-300 dark:bg-slate-700"
                )}
              >
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className={cn(
                    "inline-block h-4 w-4 rounded-full bg-white shadow-md",
                    settings.autoLocation ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Notification Reminders */}
            <div className="pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#003ec5] text-[20px]">notifications_active</span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white tracking-tight">Pengingat Jadwal Kunjungan</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Tampilkan pengingat jadwal hari ini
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

            {/* Crowd Alerts */}
            <div className="pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#003ec5] text-[20px]">sensors</span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white tracking-tight">Peringatan Keramaian Real-time</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Banner info saat tempat favorit sedang sepi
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
                <span className="material-symbols-outlined text-[#003ec5] text-[20px]">straighten</span>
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
                    "px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer",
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
                    "px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer",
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
            <span
              className={cn(
                "flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border",
                dbMode === "offline"
                  ? "text-rose-600 bg-rose-50 dark:bg-rose-950/60 border-rose-500/20"
                  : "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/20"
              )}
            >
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  dbMode === "offline" ? "bg-[#b84a32]" : "bg-[#2a6f4e] dark:bg-[#52b788]"
                )}
              />
              {dbMode === "vercel-ephemeral"
                ? "Vercel Ephemeral"
                : dbMode === "offline"
                ? "Offline"
                : "SQLite Online"}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <button
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="tactile-pop w-full h-10 rounded-xl bg-[#f2f3ff] dark:bg-[#121319] hover:bg-[#eaedff] dark:hover:bg-[#1a1b24] text-[#003ec5] dark:text-blue-400 font-bold flex items-center justify-center gap-1.5 border border-[#b7c4ff]/40 dark:border-slate-800 transition-all cursor-pointer"
              type="button"
            >
              <span className={cn("material-symbols-outlined text-[17px]", isSyncing && "animate-spin")}>
                sync
              </span>
              <span>{isSyncing ? "Menyinkronkan Data..." : "Sinkronkan dengan Database SQL"}</span>
            </button>

            <button
              onClick={handleExportData}
              className="tactile-pop w-full h-10 rounded-xl bg-white dark:bg-[#121319] hover:bg-[#f2f3ff] dark:hover:bg-[#1a1b24] text-[#131b2e] dark:text-white font-semibold flex items-center justify-center gap-1.5 border border-[#c3c5d8]/40 dark:border-slate-800 transition-all cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-[17px]">download</span>
              <span>Ekspor Data Cadangan (JSON)</span>
            </button>

            <button
              onClick={async () => {
                if (confirm("Reset seluruh data demo ke kondisi awal database? (Membutuhkan akun Admin)")) {
                  const ok = await resetDemo();
                  if (ok) toast("Data demo berhasil direset ke kondisi awal", "success");
                }
              }}
              className="tactile-pop w-full h-9 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              <span>Reset Seluruh Data Demo (Admin)</span>
            </button>
          </div>
        </section>

        {/* 6. Info Aplikasi */}
        <section className="bg-white dark:bg-[#0c0d12] rounded-2xl border border-[#c3c5d8]/30 dark:border-slate-800 p-4 shadow-xs space-y-2 text-xs transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#747687] dark:text-slate-400">Versi Aplikasi</span>
            <span className="font-bold text-[#131b2e] dark:text-white">CocokIn v1.1.0</span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
            <span className="font-semibold text-[#747687] dark:text-slate-400">Status Sistem</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-[#2a6f4e] dark:bg-[#52b788]" />
              <span>Online &amp; Aktif</span>
            </span>
          </div>
        </section>
        </div>
      </div>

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
                className="w-8 h-8 rounded-full bg-[#f2f3ff] dark:bg-[#121319] flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={async () => {
                    const ok = await saveProfile({ avatarUrl: preset.url });
                    setAvatarModalOpen(false);
                    if (ok) toast(`Avatar diubah: ${preset.label}`, "success");
                  }}
                  className="tactile-pop flex flex-col items-center gap-2 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#003ec5] dark:hover:border-blue-500 hover:bg-[#f2f3ff] dark:hover:bg-[#121319] transition-all text-center cursor-pointer"
                >
                  <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 shadow-sm">
                    <SmartImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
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
