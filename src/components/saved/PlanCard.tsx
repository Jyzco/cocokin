"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { SmartImage } from "@/components/ui/SmartImage";
import { labelOf } from "@/lib/constants";
import type { Place, VisitPlan } from "@/lib/types";
import {
  cn,
  formatDateLong,
  formatDistance,
  googleMapsDirectionUrl,
  haversineKm,
  relativeDayLabel,
  toDateKey,
} from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

interface PlanCardProps {
  plan: VisitPlan;
  place?: Place;
  onEdit: (plan: VisitPlan, place: Place) => void;
  onDelete: (id: string) => void;
}

function buildGoogleCalendarUrl(plan: VisitPlan, place: Place): string {
  const [year, month, day] = plan.date.split("-").map(Number);
  const [hour, min] = plan.time.split(":").map(Number);
  const start = new Date(year, month - 1, day, hour, min);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

  const formatUtc = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  const title = encodeURIComponent(`CocokIn: Kunjungan ke ${place.name}`);
  const details = encodeURIComponent(
    `${plan.notes ? `Catatan: ${plan.notes}\n\n` : ""}Kategori: ${labelOf.category(
      place.category
    )}\nAlamat: ${place.address}\n\nDibuat via aplikasi CocokIn`
  );
  const location = encodeURIComponent(`${place.name}, ${place.address}`);
  const dates = `${formatUtc(start)}/${formatUtc(end)}`;

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
}

export function PlanCard({ plan, place, onEdit, onDelete }: PlanCardProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const todayKey = toDateKey(new Date());
  const isPast = plan.date < todayKey;
  const isToday = plan.date === todayKey;

  if (!place) {
    return (
      <div className="flex items-center justify-between rounded-2xl bg-white dark:bg-[#0c0d12] p-4 border border-[#c3c5d8]/30 dark:border-slate-800">
        <div>
          <p className="text-xs font-bold text-[#131b2e] dark:text-white">Tempat tidak ditemukan</p>
          <p className="text-[10px] text-[#747687] dark:text-slate-400">
            {plan.date} · {plan.time}
          </p>
        </div>
        <button
          onClick={() => onDelete(plan.id)}
          className="rounded-xl p-2 text-slate-400 hover:text-rose-600"
          aria-label="Hapus rencana"
        >
          <span className="material-symbols-outlined text-sm">delete</span>
        </button>
      </div>
    );
  }

  const distanceKm = haversineKm(userLocation, place.coords);
  const relLabel = relativeDayLabel(plan.date);
  const calendarUrl = buildGoogleCalendarUrl(plan, place);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className={cn(
        "bg-white dark:bg-[#0c0d12] rounded-2xl border border-slate-200/80 dark:border-white/8 p-4 shadow-xs hover:shadow-md transition-all space-y-3",
        isPast && "opacity-80 bg-slate-50/70 dark:bg-slate-900/40"
      )}
    >
      {/* Date Header Row */}
      <div className="flex items-center justify-between text-xs pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-1.5 text-[#131b2e] dark:text-white font-bold tracking-tight">
          <span className="material-symbols-outlined text-[17px] text-[#003ec5] dark:text-blue-400">schedule</span>
          <span>
            {formatDateLong(plan.date)} • <span className="tabular-nums">{plan.time}</span> WIB
          </span>
        </div>
        <span
          className={cn(
            "px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-tight",
            isToday
              ? "bg-[#003ec5]/10 dark:bg-blue-950/60 text-[#003ec5] dark:text-blue-300 ring-1 ring-[#003ec5]/20"
              : isPast
              ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              : "bg-[#6ffbbe]/50 text-[#002113] dark:text-emerald-300"
          )}
        >
          {relLabel}
        </span>
      </div>

      {/* Place details row */}
      <div className="flex gap-3.5 items-start">
        <Link href={`/place/${place.id}`} className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200/80 dark:border-slate-800 group">
          <SmartImage
            src={place.images[0]}
            alt={place.name}
            category={place.category}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <Link href={`/place/${place.id}`} className="text-sm font-bold text-[#131b2e] dark:text-white hover:text-[#003ec5] dark:hover:text-blue-400 truncate tracking-tight">
              {place.name}
            </Link>
            <span className="text-[11px] text-[#747687] dark:text-slate-400 font-semibold tabular-nums shrink-0">
              {formatDistance(distanceKm, distanceUnit)}
            </span>
          </div>

          <p className="text-xs text-[#434655] dark:text-slate-400 truncate mt-0.5 tracking-tight font-normal">{place.address}</p>

          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tracking-tight">
              Prediksi Lengang (Kapasitas ~35%)
            </span>
          </div>
        </div>
      </div>

      {/* User notes quote box if any */}
      {plan.notes && (
        <div className="bg-[#f2f3ff] dark:bg-[#121319] rounded-xl px-3 py-2 flex items-start gap-2 text-[#434655] dark:text-slate-300 text-xs border border-blue-100/50 dark:border-blue-900/30">
          <span className="material-symbols-outlined text-[16px] text-[#003ec5] dark:text-blue-400 shrink-0 mt-0.5">
            edit_note
          </span>
          <p className="italic text-xs text-[#131b2e] dark:text-white leading-snug">&ldquo;{plan.notes}&rdquo;</p>
        </div>
      )}

      {/* Bottom action buttons */}
      <div className="pt-1 flex items-center justify-between gap-2">
        <motion.a
          whileTap={{ scale: 0.95 }}
          href={googleMapsDirectionUrl(place.coords, place.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 h-9 rounded-xl bg-[#003ec5] dark:bg-blue-600 hover:bg-[#1d55f0] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors tracking-tight"
        >
          <span className="material-symbols-outlined text-[16px]">explore</span>
          <span>Rute Cepat</span>
        </motion.a>

        <motion.a
          whileTap={{ scale: 0.95 }}
          href={calendarUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 px-3 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1a1b24] text-[#131b2e] dark:text-white text-xs font-semibold flex items-center justify-center gap-1 border border-slate-200/80 dark:border-slate-800 transition-colors tracking-tight"
          title="Ekspor ke Google Calendar"
        >
          <span className="material-symbols-outlined text-[16px] text-[#003ec5] dark:text-blue-400">event</span>
          <span>Kalender</span>
        </motion.a>

        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => onEdit(plan, place)}
          className="w-9 h-9 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] dark:bg-[#121319] dark:hover:bg-[#1a1b24] text-slate-700 dark:text-slate-300 flex items-center justify-center border border-slate-200/80 dark:border-slate-800 transition-colors cursor-pointer"
          title="Edit Jadwal"
        >
          <span className="material-symbols-outlined text-[16px]">edit</span>
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => onDelete(plan.id)}
          className="w-9 h-9 rounded-xl bg-[#f2f3ff] hover:bg-rose-50 dark:bg-[#121319] dark:hover:bg-rose-950/40 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center border border-slate-200/80 dark:border-slate-800 transition-colors cursor-pointer"
          title="Hapus Rencana"
        >
          <span className="material-symbols-outlined text-[16px]">delete</span>
        </motion.button>
      </div>
    </motion.article>
  );
}
