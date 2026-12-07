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
  onToggleComplete?: (plan: VisitPlan) => void;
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
    `${plan.notes ? `Catatan: ${plan.notes}\n` : ""}Jumlah: ${plan.guests ?? 2} Orang\nKategori: ${labelOf.category(
      place.category
    )}\nAlamat: ${place.address}\n\nDibuat via aplikasi CocokIn`
  );
  const location = encodeURIComponent(`${place.name}, ${place.address}`);
  const dates = `${formatUtc(start)}/${formatUtc(end)}`;

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
}

export function PlanCard({ plan, place, onEdit, onDelete, onToggleComplete }: PlanCardProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const todayKey = toDateKey(new Date());
  const isPast = plan.date < todayKey;
  const isCompleted = plan.status === "completed";

  if (!place) {
    return (
      <div className="flex items-center justify-between rounded-2xl bg-white dark:bg-[#1a1815] p-4 border border-[#e4ded4] dark:border-[#2e2a24]">
        <div>
          <p className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Tempat tidak ditemukan</p>
          <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">
            {plan.date} · {plan.time} · {plan.guests ?? 2} Orang
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDelete(plan.id)}
          className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#5c554d] hover:text-[#b84a32]"
          aria-label="Hapus rencana"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
        </button>
      </div>
    );
  }

  const distanceKm = haversineKm(userLocation, place.coords);
  const relLabel = isCompleted ? "Selesai" : relativeDayLabel(plan.date);
  const calendarUrl = buildGoogleCalendarUrl(plan, place);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "bg-white dark:bg-[#1a1815] rounded-2xl border border-[#e4ded4] dark:border-[#2e2a24] p-4 space-y-3 transition-colors",
        (isPast || isCompleted) && "opacity-85"
      )}
    >
      {/* Header Date + Status Badge */}
      <div className="flex items-center justify-between gap-2 text-xs pb-2.5 border-b border-[#efece6] dark:border-[#2e2a24]">
        <div className="flex items-center gap-1.5 text-[#1c1917] dark:text-[#f5f1eb] font-bold min-w-0">
          <span className="material-symbols-outlined text-[17px] text-[#b84a32] dark:text-[#e06b51] shrink-0" aria-hidden="true">
            schedule
          </span>
          <span className="truncate">
            {formatDateLong(plan.date)} · <span className="tabular-nums">{plan.time}</span> WIB
          </span>
        </div>
        <span
          className={cn(
            "px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-tight shrink-0",
            isCompleted
              ? "bg-[#e6f4ec] dark:bg-[#143324] text-[#2a6f4e] dark:text-[#52b788]"
              : plan.date === todayKey
              ? "bg-[#fdf4f1] dark:bg-[#2b1a16] text-[#b84a32] dark:text-[#e06b51]"
              : isPast
              ? "bg-[#efece6] dark:bg-[#24211d] text-[#5c554d] dark:text-[#a89f94]"
              : "bg-[#e6f4ec] dark:bg-[#143324] text-[#2a6f4e] dark:text-[#52b788]"
          )}
        >
          {relLabel}
        </span>
      </div>

      {/* Place Info + Guest Count (PDF Screen 4) */}
      <div className="flex gap-3 items-start">
        <Link
          href={`/place/${place.id}`}
          className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[#e4ded4] dark:border-[#2e2a24] group"
        >
          <SmartImage
            src={place.images[0]}
            alt={place.name}
            category={place.category}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <Link
              href={`/place/${place.id}`}
              className="text-sm font-bold text-[#1c1917] dark:text-[#f5f1eb] hover:text-[#b84a32] dark:hover:text-[#e06b51] truncate"
            >
              {place.name}
            </Link>
            <span className="text-[11px] text-[#5c554d] dark:text-[#a89f94] font-semibold tabular-nums shrink-0">
              {formatDistance(distanceKm, distanceUnit)}
            </span>
          </div>

          <p className="text-xs text-[#5c554d] dark:text-[#a89f94] truncate mt-0.5">{place.address}</p>

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-[#1c1917] dark:text-[#f5f1eb] bg-[#efece6] dark:bg-[#24211d] px-2 py-0.5 rounded-lg tabular-nums">
              <span className="material-symbols-outlined text-[14px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">
                group
              </span>
              {plan.guests ?? 2} Orang
            </span>
            <span className="text-[#5c554d] dark:text-[#a89f94] font-medium">
              Kondisi: {place.crowdLevel === "low" ? "Lengang" : place.crowdLevel === "medium" ? "Kondusif" : "Ramai"}
            </span>
          </div>
        </div>
      </div>

      {plan.notes && (
        <div className="bg-[#f7f4ef] dark:bg-[#24211d] rounded-xl px-3 py-2 flex items-start gap-2 text-xs border border-[#e4ded4] dark:border-[#2e2a24]">
          <span className="material-symbols-outlined text-[16px] text-[#b84a32] dark:text-[#e06b51] shrink-0 mt-0.5" aria-hidden="true">
            edit_note
          </span>
          <p className="text-xs text-[#1c1917] dark:text-[#f5f1eb] leading-snug">{plan.notes}</p>
        </div>
      )}

      {/* Actions (44px min height) */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-1.5">
        <a
          href={googleMapsDirectionUrl(place.coords, place.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 min-w-[116px] min-h-[44px] rounded-xl bg-[#b84a32] dark:bg-[#e06b51] hover:bg-[#9e3c27] text-white dark:text-[#11100e] text-xs font-bold flex items-center justify-center gap-1.5 px-3 transition-colors tactile-pop"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">directions</span>
          <span>Rute Cepat</span>
        </a>

        <a
          href={calendarUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#efece6] hover:bg-[#e4ded4] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb] flex items-center justify-center border border-[#e4ded4] dark:border-[#2e2a24] transition-colors"
          title="Ekspor ke Google Calendar"
          aria-label="Ekspor ke Google Calendar"
        >
          <span className="material-symbols-outlined text-[18px] text-[#b84a32] dark:text-[#e06b51]" aria-hidden="true">event</span>
        </a>

        {onToggleComplete && (
          <button
            type="button"
            onClick={() => onToggleComplete(plan)}
            className={cn(
              "min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center border transition-colors",
              isCompleted
                ? "bg-[#e6f4ec] dark:bg-[#143324] border-[#2a6f4e]/40 text-[#2a6f4e] dark:text-[#52b788]"
                : "bg-[#efece6] dark:bg-[#24211d] border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]"
            )}
            title={isCompleted ? "Tandai Terjadwal" : "Tandai Selesai"}
            aria-label={isCompleted ? "Kembalikan ke terjadwal" : "Tandai kunjungan selesai"}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check_circle</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onEdit(plan, place)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#efece6] hover:bg-[#e4ded4] dark:bg-[#24211d] dark:hover:bg-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb] flex items-center justify-center border border-[#e4ded4] dark:border-[#2e2a24] transition-colors"
          title="Edit Jadwal"
          aria-label="Edit Jadwal"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
        </button>

        <button
          type="button"
          onClick={() => onDelete(plan.id)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#efece6] hover:bg-[#fdf4f1] dark:bg-[#24211d] dark:hover:bg-[#2b1a16] text-[#5c554d] hover:text-[#b84a32] dark:text-[#a89f94] dark:hover:text-[#e06b51] flex items-center justify-center border border-[#e4ded4] dark:border-[#2e2a24] transition-colors"
          title="Hapus Rencana"
          aria-label="Hapus Rencana"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
        </button>
      </div>
    </motion.article>
  );
}
