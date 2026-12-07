"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { AmbientHeader } from "@/components/place/AmbientHeader";
import { ReviewsSection } from "@/components/place/ReviewsSection";
import { VisitPlanSheet } from "@/components/place/VisitPlanSheet";
import { SmartImage } from "@/components/ui/SmartImage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ATMOSPHERES, CROWD_META, FACILITIES, labelOf } from "@/lib/constants";
import { evaluatePlace } from "@/lib/matching";
import type { CrowdLevel } from "@/lib/types";
import {
  cn,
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

export default function PlaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const place = usePlace(id);
  const prefs = useAppStore((s) => s.preferences);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const isFav = useAppStore((s) => s.favorites.includes(id));
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const updateCrowd = useAppStore((s) => s.updateCrowd);
  const allPlans = useAppStore((s) => s.plans);
  const toast = useToast((s) => s.show);

  const [planOpen, setPlanOpen] = useState(false);
  const [planKey, setPlanKey] = useState(0);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const evaluation = useMemo(
    () => (place ? evaluatePlace(place, prefs, userLocation) : null),
    [place, prefs, userLocation]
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
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-8 text-center bg-[#faf8ff] dark:bg-black text-[#131b2e] dark:text-white">
        <span className="material-symbols-outlined text-5xl text-slate-300 dark:text-slate-600">search_off</span>
        <h1 className="text-lg font-bold text-[#131b2e] dark:text-white">Tempat tidak ditemukan</h1>
        <p className="text-sm text-[#434655] dark:text-slate-400">Mungkin sudah dihapus atau tidak terdaftar.</p>
        <Link href="/" className="mt-2 rounded-full bg-[#003ec5] dark:bg-blue-600 hover:bg-[#1d55f0] px-5 py-3 text-xs font-bold text-white shadow-md transition-colors">
          Kembali ke Jelajah
        </Link>
      </div>
    );
  }

  const { result: match, excludedReason } = evaluation;
  const open = isOpenNow(place.openHours);
  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));

  const share = async () => {
    const data = { title: place.name, text: `${place.name} — cek di CocokIn`, url: window.location.href };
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
    toast(`Terima kasih! Status diupdate: ${meta.label} live`, "success");
  };

  const roundBtn =
    "tactile-pop flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md border border-white/20 transition hover:bg-black/60 active:scale-95 shadow-md";

  return (
    <div className="min-h-screen bg-[#faf8ff] dark:bg-black text-[#131b2e] dark:text-white pb-32 transition-colors duration-200">
      {/* ----------------- Top Media Header (Stitch 52vh Ambient Header) ----------------- */}
      <AmbientHeader
        place={place}
        topLeft={
          <button onClick={goBack} className={roundBtn} aria-label="Kembali">
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
        }
        topRight={
          <div className="flex items-center gap-2">
            <ThemeToggle
              variant="icon"
              className="!w-10 !h-10 !bg-black/40 !text-white !backdrop-blur-md !border-white/20 hover:!bg-black/60 shadow-md"
            />
            <button onClick={share} className={roundBtn} aria-label="Bagikan">
              <span className="material-symbols-outlined text-[20px]">ios_share</span>
            </button>
            <motion.button whileTap={{ scale: 0.8 }} onClick={onFav} className={roundBtn} aria-label="Favorit">
              <span
                className={cn(
                  "material-symbols-outlined text-[20px] transition-colors",
                  isFav ? "text-rose-500" : "text-white"
                )}
                style={isFav ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                favorite
              </span>
            </motion.button>
          </div>
        }
      >
        <div className="flex items-center gap-2">
          {place.verification === "verified" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6ffbbe] text-[#002113] text-[11px] font-extrabold shadow-sm">
              <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                verified
              </span>
              Terverifikasi
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-full bg-black/40 text-white/90 backdrop-blur-md text-[11px] font-semibold">
            {labelOf.category(place.category)}
          </span>
        </div>

        <h1 className="mt-1.5 text-2xl font-extrabold text-white tracking-tight drop-shadow-md">
          {place.name}
        </h1>

        <div className="mt-1 flex items-center gap-2 text-white/90 text-xs font-medium">
          <div className="flex items-center text-amber-300 gap-0.5 font-bold">
            <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              star
            </span>
            <span>{place.rating > 0 ? place.rating.toFixed(1) : "Baru"}</span>
          </div>
          <span className="text-white/60">•</span>
          <span>
            {place.reviewCount > 0 ? `(${place.reviewCount.toLocaleString("id-ID")} ulasan)` : "(Belum ada ulasan)"}
          </span>
          <span className="text-white/60">•</span>
          <span>{place.area}</span>
        </div>
      </AmbientHeader>

      {/* ----------------- Content Sheet with Stitch Layering (-mt-7 rounded-t-[28px]) ----------------- */}
      <div className="relative -mt-7 z-30 rounded-t-[28px] bg-white dark:bg-black border-t border-[#c3c5d8]/30 dark:border-slate-800 px-4 pt-4 pb-6 space-y-5 shadow-[0_-12px_40px_-12px_rgba(15,23,42,0.12)]">
        {/* Drag Handle Notch */}
        <div className="w-9 h-1 bg-[#c3c5d8]/60 dark:bg-slate-700 rounded-full mx-auto mb-2" />

        {(place.verification !== "verified" || excludedReason) && (
          <div className="rounded-2xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <span className="material-symbols-outlined text-[17px] text-amber-600 dark:text-amber-400">info</span>
            <span>
              {place.verification !== "verified"
                ? `Status tempat: ${place.verification === "pending" ? "Menunggu verifikasi kurator" : `Ditolak (${place.rejectionReason || "perlu perbaikan"})`}`
                : `Catatan filter aktif: ${excludedReason}`}
            </span>
          </div>
        )}

        {/* 1. Quick Fact Cards (3-column grid) */}
        <section aria-label="Informasi Cepat" className="grid grid-cols-3 gap-2.5">
          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="bg-[#f2f3ff] dark:bg-[#0c0d12] rounded-2xl p-3 flex flex-col justify-between border border-[#c3c5d8]/20 dark:border-slate-800/80 shadow-xs"
          >
            <div className="w-7 h-7 rounded-full bg-[#003ec5]/10 dark:bg-blue-950 text-[#003ec5] dark:text-blue-400 flex items-center justify-center mb-1">
              <span className="material-symbols-outlined text-[17px]">near_me</span>
            </div>
            <div>
              <p className="text-[10px] text-[#747687] dark:text-slate-400 font-bold uppercase tracking-wider">Jarak</p>
              <p className="text-xs font-bold tabular-nums text-[#131b2e] dark:text-white mt-0.5">{formatDistance(match.distanceKm, distanceUnit)}</p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="bg-[#f2f3ff] dark:bg-[#0c0d12] rounded-2xl p-3 flex flex-col justify-between border border-[#c3c5d8]/20 dark:border-slate-800/80 shadow-xs"
          >
            <div className="w-7 h-7 rounded-full bg-[#006c49]/10 dark:bg-emerald-950 text-[#006c49] dark:text-emerald-400 flex items-center justify-center mb-1">
              <span className="material-symbols-outlined text-[17px]">payments</span>
            </div>
            <div>
              <p className="text-[10px] text-[#747687] dark:text-slate-400 font-bold uppercase tracking-wider">Per Orang</p>
              <p className="text-xs font-bold tabular-nums text-[#131b2e] dark:text-white mt-0.5 truncate">
                {formatPriceRange(place.priceMin, place.priceMax)}
              </p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="bg-[#f2f3ff] dark:bg-[#0c0d12] rounded-2xl p-3 flex flex-col justify-between border border-[#c3c5d8]/20 dark:border-slate-800/80 shadow-xs"
          >
            <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-1">
              <span className="material-symbols-outlined text-[17px]">schedule</span>
            </div>
            <div>
              <p className={cn("text-[10px] font-bold uppercase tracking-wider", open ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400")}>
                {open ? "Buka" : "Tutup"}
              </p>
              <p className="text-xs font-bold tabular-nums text-[#131b2e] dark:text-white mt-0.5">
                {place.openHours.open}–{place.openHours.close}
              </p>
            </div>
          </motion.div>
        </section>

        {/* 2. Live Crowd Status Banner & User Reporting */}
        <section aria-label="Status Kepadatan Live" className="rounded-2xl border border-emerald-200/60 dark:border-emerald-800/50 bg-gradient-to-r from-emerald-50 via-teal-50/50 to-emerald-50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-emerald-950/40 p-3.5 space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
              </span>
              <span className="text-xs font-extrabold text-emerald-950 dark:text-emerald-200 tracking-tight">
                Kondisi: {place.crowdLevel === "low" ? "Sedang Sepi" : place.crowdLevel === "medium" ? "Kepadatan Sedang" : "Cukup Ramai"}
              </span>
            </div>
            <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 bg-white/90 dark:bg-black/60 px-2 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-700/50 tracking-tight tabular-nums">
              Update {timeAgo(place.crowdUpdatedAt)}
            </span>
          </div>

          <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed font-normal">
            {place.crowdLevel === "low"
              ? "Suasana tenang dan kondusif untuk WFC atau belajar santai dengan banyak meja kosong."
              : place.crowdLevel === "medium"
              ? "Suasana cukup hidup dengan beberapa meja terisi, ideal untuk ngobrol atau meeting santai."
              : "Suasana sangat ramai dan meriah. Disarankan pesan tempat atau datang lebih awal."}
          </p>

          <div className="pt-1 border-t border-emerald-200/50 dark:border-emerald-800/50 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-emerald-900 dark:text-emerald-300">Kamu di sini? Laporkan:</span>
            <div className="flex items-center gap-1.5">
              {(["low", "medium", "high"] as CrowdLevel[]).map((lvl) => {
                const meta = CROWD_META[lvl];
                const active = place.crowdLevel === lvl;
                return (
                  <motion.button
                    key={lvl}
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handleReportCrowd(lvl)}
                    className={cn(
                      "px-2.5 py-1 rounded-full font-bold transition-all cursor-pointer tracking-tight",
                      active
                        ? "bg-emerald-700 dark:bg-emerald-600 text-white shadow-xs"
                        : "bg-white/80 dark:bg-[#121319] text-emerald-900 dark:text-emerald-300 hover:bg-white dark:hover:bg-[#1a1b24] border border-emerald-200/60 dark:border-emerald-800/60"
                    )}
                  >
                    {meta.label}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Existing Visit Plan Alert if any */}
        {nextPlan && (
          <Link
            href="/saved"
            className="flex items-center gap-3 rounded-2xl bg-[#eff4ff] dark:bg-blue-950/30 p-3 border border-[#b7c4ff] dark:border-blue-900/50 shadow-xs"
          >
            <div className="w-10 h-10 rounded-xl bg-[#003ec5] dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">calendar_today</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#003ec5] dark:text-blue-300 tracking-tight">
                Rencana Kunjungan {relativeDayLabel(nextPlan.date)}, <span className="tabular-nums">{nextPlan.time}</span> WIB
              </p>
              <p className="text-[11px] text-[#434655] dark:text-slate-400 truncate">
                {nextPlan.notes || "Ketuk untuk melihat detail dan rute di menu Rencana"}
              </p>
            </div>
            <span className="material-symbols-outlined text-[#003ec5] dark:text-blue-400 text-[18px]">chevron_right</span>
          </Link>
        )}

        {/* 3. "Kenapa Cocok?" (CocokIn Match Breakdown Bento Card with Animated Spring Bars) */}
        <section aria-label="Analisis Kecocokan" className="bg-[#f2f3ff] dark:bg-[#0c0d12] rounded-2xl p-4 border border-[#c3c5d8]/30 dark:border-slate-800 flex flex-col gap-3.5 shadow-xs">
          <div className="flex items-center justify-between pb-1 border-b border-[#c3c5d8]/20 dark:border-slate-800">
            <div className="flex flex-col">
              <span className="text-[10px] font-extrabold text-[#003ec5] dark:text-blue-400 tracking-wider uppercase">
                CocokIn Match
              </span>
              <h2 className="text-sm font-bold text-[#131b2e] dark:text-white tracking-tight">Kenapa Cocok?</h2>
            </div>
            <div className="flex items-center gap-1 bg-[#6ffbbe] text-[#002113] px-3 py-1 rounded-full font-extrabold text-xs shadow-xs tracking-tight">
              <span>✨</span>
              <span className="tabular-nums">{match.score}% Cocok</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {match.components.map((comp, idx) => {
              const pct = Math.round(comp.value * 100);
              const icon =
                comp.key === "atmosphere"
                  ? "mood"
                  : comp.key === "budget"
                  ? "payments"
                  : comp.key === "facilities"
                  ? "wifi"
                  : comp.key === "distance"
                  ? "near_me"
                  : comp.key === "activity"
                  ? "local_activity"
                  : "storefront";

              return (
                <div key={comp.key} className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#131b2e] dark:text-white font-semibold flex items-center gap-1.5 tracking-tight">
                      <span className="material-symbols-outlined text-[16px] text-[#003ec5] dark:text-blue-400">
                        {icon}
                      </span>
                      {comp.label}
                    </span>
                    <span className="text-[#003ec5] dark:text-blue-400 font-extrabold tabular-nums">{pct}%</span>
                  </div>
                  <div className="w-full bg-[#c3c5d8]/30 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: idx * 0.08 }}
                      className="bg-[#003ec5] dark:bg-blue-500 h-full rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Interactive Map Card (OpenStreetMap) */}
        <section aria-label="Lokasi dan Peta" className="bg-[#f2f3ff] dark:bg-[#0c0d12] rounded-2xl p-3.5 border border-[#c3c5d8]/30 dark:border-slate-800 flex flex-col gap-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#131b2e] dark:text-white flex items-center gap-1.5 tracking-tight">
              <span className="material-symbols-outlined text-[#003ec5] dark:text-blue-400 text-[18px]">location_on</span>
              Lokasi Tempat
            </h2>
            <span className="text-[11px] text-[#747687] dark:text-slate-400 font-medium">{place.area}</span>
          </div>

          <div className="relative w-full h-44 rounded-xl overflow-hidden border border-[#c3c5d8]/40 dark:border-slate-800 bg-slate-200 dark:bg-slate-900">
            <iframe
              title={`Peta lokasi ${place.name}`}
              src={openStreetMapEmbedUrl(place.coords)}
              className="w-full h-full border-0"
              loading="lazy"
            />
            <div className="pointer-events-none absolute bottom-2 right-2 bg-white/95 dark:bg-black/85 backdrop-blur-md px-2 py-1 rounded-md text-[10px] font-bold text-[#434655] dark:text-slate-300 flex items-center gap-1 border border-[#c3c5d8]/30 dark:border-white/10 tracking-tight shadow-xs">
              <span className="material-symbols-outlined text-[13px] text-[#003ec5] dark:text-blue-400">explore</span>
              <span className="tabular-nums">{formatDistance(match.distanceKm, distanceUnit)}</span> dari kamu
            </div>
          </div>

          <p className="text-xs text-[#434655] dark:text-slate-300 leading-relaxed font-normal">{place.address}</p>

          <motion.a
            whileTap={{ scale: 0.96 }}
            href={googleMapsDirectionUrl(place.coords, place.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-10 rounded-full bg-white dark:bg-[#121319] border border-[#c3c5d8]/60 dark:border-slate-800 hover:bg-[#f2f3ff] dark:hover:bg-[#1a1b24] text-[#003ec5] dark:text-blue-400 text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs tracking-tight"
          >
            <span className="material-symbols-outlined text-[17px]">directions</span>
            Buka di Google Maps
          </motion.a>
        </section>

        {/* Suasana & Fasilitas */}
        <section aria-label="Suasana dan Fasilitas" className="bg-[#f2f3ff] dark:bg-[#0c0d12] rounded-2xl p-4 border border-[#c3c5d8]/30 dark:border-slate-800 space-y-3.5 shadow-xs">
          <div>
            <h2 className="text-xs font-bold text-[#131b2e] dark:text-white tracking-tight mb-2">Suasana Tempat</h2>
            <div className="flex flex-wrap gap-1.5">
              {place.atmospheres.map((a) => {
                const meta = ATMOSPHERES.find((item) => item.value === a);
                const matched = match.matchedAtmospheres.includes(a);
                return (
                  <span
                    key={a}
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border",
                      matched
                        ? "bg-[#003ec5] dark:bg-blue-600 text-white border-transparent"
                        : "bg-white dark:bg-[#121319] text-[#434655] dark:text-slate-300 border-[#c3c5d8]/40 dark:border-slate-800"
                    )}
                  >
                    <span>{meta?.emoji ?? "✨"}</span>
                    <span>{meta?.label ?? a}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#c3c5d8]/25 dark:border-slate-800">
            <h2 className="text-xs font-bold text-[#131b2e] dark:text-white tracking-tight mb-2">Fasilitas Tersedia</h2>
            <div className="grid grid-cols-3 gap-1.5">
              {place.facilities.map((f) => {
                const meta = FACILITIES.find((item) => item.value === f);
                const Icon = meta?.icon;
                return (
                  <div
                    key={f}
                    className="flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#121319] px-2.5 py-2 border border-[#c3c5d8]/30 dark:border-slate-800 text-[11px] font-semibold text-[#131b2e] dark:text-slate-200"
                  >
                    {Icon && <Icon className="w-3.5 h-3.5 text-[#003ec5] dark:text-blue-400 shrink-0" />}
                    <span className="truncate">{meta?.label ?? f}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Galeri Suasana (3-column photo grid) */}
        <section aria-label="Galeri Foto" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#131b2e] dark:text-white tracking-tight">Galeri Suasana</h2>
            <span className="text-xs text-[#747687] dark:text-slate-400 tabular-nums">{place.images.length} foto tersedia</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {place.images.map((img, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setSelectedImage(img)}
                className="aspect-square rounded-xl overflow-hidden relative cursor-pointer border border-[#c3c5d8]/30 dark:border-slate-800 group shadow-xs"
              >
                <SmartImage
                  src={img}
                  alt={`${place.name} foto ${i + 1}`}
                  category={place.category}
                  className="w-full h-full object-cover transition-transform duration-300"
                />
                <div className="absolute bottom-1.5 left-1.5 bg-black/60 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded tracking-tight">
                  {i === 0 ? "Indoor" : i === 1 ? "Kopi" : "Outdoor"}
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 6. Daftar Menu Populer (Receipt Style) */}
        <section aria-label="Menu Favorit" className="bg-[#f2f3ff] dark:bg-[#0c0d12] rounded-2xl p-4 border border-[#c3c5d8]/30 dark:border-slate-800 flex flex-col gap-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#c3c5d8]/30 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#003ec5] dark:text-blue-400 text-[20px]">restaurant_menu</span>
              <h2 className="text-sm font-bold text-[#131b2e] dark:text-white tracking-tight">Menu Populer</h2>
            </div>
            <span className="text-[10px] font-extrabold text-[#006c49] bg-[#6ffbbe]/50 px-2 py-0.5 rounded-full tracking-tight">
              Paling Laris
            </span>
          </div>

          <div className="flex flex-col gap-3 pt-1">
            {menuGroups.map(([groupName, items]) => (
              <div key={groupName} className="space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#747687] dark:text-slate-400">
                  {groupName}
                </p>
                {items.map((item, idx) => (
                  <div key={`${groupName}-${idx}`} className="flex items-center justify-between text-xs py-1 border-b border-slate-200/50 dark:border-slate-800/80 last:border-none">
                    <p className="font-bold text-[#131b2e] dark:text-white tracking-tight">{item.name}</p>
                    <span className="font-extrabold tabular-nums text-[#003ec5] dark:text-blue-400 tracking-tight">{formatRupiah(item.price)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* 7. Ulasan Pengunjung */}
        <ReviewsSection place={place} />
      </div>

      {/* ----------------- Sticky Bottom Action Dock (Stitch Sub-page Dock) ----------------- */}
      <div className="fixed bottom-0 inset-x-0 mx-auto max-w-[430px] z-50 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white/95 dark:bg-black/90 backdrop-blur-md border-t border-[#c3c5d8]/30 dark:border-slate-800 flex items-center gap-2 shadow-[0_-8px_30px_-5px_rgba(15,23,42,0.12)]">
        <motion.a
          whileTap={{ scale: 0.96 }}
          href={googleMapsDirectionUrl(place.coords, place.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 h-12 rounded-full border border-[#c3c5d8] dark:border-slate-800 hover:border-[#003ec5] dark:hover:border-blue-500 bg-white dark:bg-[#121319] text-[#131b2e] dark:text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all tracking-tight"
        >
          <span className="material-symbols-outlined text-[18px] text-[#003ec5] dark:text-blue-400">directions</span>
          <span>Petunjuk Arah</span>
        </motion.a>

        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            setPlanKey((k) => k + 1);
            setPlanOpen(true);
          }}
          className="flex-1 h-12 rounded-full bg-[#1d55f0] dark:bg-blue-600 hover:bg-[#003ec5] dark:hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/30 transition-all cursor-pointer tracking-tight"
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">calendar_add_on</span>
          <span>Buat Rencana</span>
        </motion.button>
      </div>

      {/* Lightbox Modal with Spring Scale Animation */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.88, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="relative max-w-lg w-full max-h-[80vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selectedImage} alt="" className="w-full h-auto rounded-2xl max-h-[80vh] object-contain shadow-2xl" />
              <button
                onClick={() => setSelectedImage(null)}
                className="absolute top-2 right-2 p-2 bg-black/60 rounded-full text-white cursor-pointer hover:bg-black/80 transition-colors"
                aria-label="Tutup foto"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Visit Plan Modal Sheet */}
      <VisitPlanSheet key={planKey} place={place} open={planOpen} onClose={() => setPlanOpen(false)} />
    </div>
  );
}
