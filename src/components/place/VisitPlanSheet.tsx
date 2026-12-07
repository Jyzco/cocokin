"use client";

import { useMemo, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import type { Place, VisitPlan } from "@/lib/types";
import { cn, estimateCrowdSlots, formatDateLong, toDateKey } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

function buildSlots(place: Place): string[] {
  const open = toMin(place.openHours.open);
  let close = toMin(place.openHours.close);
  const is24h = open === 0 && close >= 24 * 60;
  if (close <= open) close = 24 * 60;
  const start = is24h ? 8 * 60 : Math.ceil(open / 30) * 30;
  const end = Math.min(close - 60, 23 * 60);
  const slots: string[] = [];
  for (let m = start; m <= end; m += 60) slots.push(toHHMM(m));
  return slots.length > 0 ? slots : ["10:00", "14:00", "17:00", "20:00"];
}

interface VisitPlanSheetProps {
  open: boolean;
  onClose: () => void;
  place: Place;
  plan?: VisitPlan;
  existingPlan?: VisitPlan;
}

export function VisitPlanSheet({ open, onClose, place, plan, existingPlan }: VisitPlanSheetProps) {
  const activePlan = plan || existingPlan;
  const addPlan = useAppStore((s) => s.addPlan);
  const updatePlan = useAppStore((s) => s.updatePlan);
  const toast = useToast((s) => s.show);

  const days = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 14 }, (_, i) => {
      return new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    });
  }, []);

  const slots = useMemo(() => buildSlots(place), [place]);
  const forecastMap = useMemo(() => {
    const map = new Map<string, string>();
    estimateCrowdSlots(place).forEach((s) => map.set(s.time, s.label));
    return map;
  }, [place]);

  const [date, setDate] = useState(activePlan?.date ?? toDateKey(days[0]));
  const [time, setTime] = useState<string | null>(activePlan?.time ?? (slots[0] || "14:00"));
  const [guests, setGuests] = useState<number>(activePlan?.guests ?? 2);
  const [notes, setNotes] = useState(activePlan?.notes ?? "");

  const now = new Date();
  const isToday = date === toDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isPast = (slot: string) => isToday && toMin(slot) <= nowMin;
  const validTime = time && !isPast(time) ? time : slots.find((s) => !isPast(s)) || slots[0];

  const submit = () => {
    if (!validTime) return;
    if (activePlan) {
      updatePlan(activePlan.id, { date, time: validTime, guests, notes: notes.trim() });
      toast("Rencana kunjungan diperbarui", "success");
    } else {
      addPlan({ placeId: place.id, date, time: validTime, guests, notes: notes.trim(), status: "scheduled" });
      toast("Rencana kunjungan berhasil disimpan", "success");
    }
    onClose();
  };

  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={activePlan ? "Ubah Rencana Kunjungan" : "Jadwalkan Kunjungan Baru"}
      subtitle={place.name}
      footer={
        <button
          type="button"
          disabled={!validTime}
          onClick={submit}
          className="tactile-pop flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#b84a32] hover:bg-[#9e3c27] dark:bg-[#e06b51] dark:text-[#11100e] py-3 text-xs font-bold text-white transition-colors disabled:bg-[#c7bfb4] disabled:text-white"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">bookmark_add</span>
          <span>
            {validTime
              ? `Simpan Rencana (${formatDateLong(date).split(",")[0]}, ${validTime} · ${guests} Orang)`
              : "Pilih jam kedatangan"}
          </span>
        </button>
      }
    >
      <div className="space-y-5 pt-2 pb-6 px-1">
        {/* Tanggal Selection */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Pilih Tanggal</h3>
            <span className="text-[11px] text-[#b84a32] dark:text-[#e06b51] font-semibold">14 Hari ke Depan</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {days.map((d) => {
              const key = toDateKey(d);
              const active = key === date;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDate(key)}
                  className={cn(
                    "flex flex-col items-center justify-center min-w-[54px] h-16 rounded-xl border transition-colors tactile-pop",
                    active
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border-transparent"
                      : "bg-[#efece6] dark:bg-[#24211d] border-[#e4ded4] dark:border-[#2e2a24] text-[#5c554d] dark:text-[#a89f94]"
                  )}
                >
                  <span className="text-[10px] font-semibold">{dayNames[d.getDay()]}</span>
                  <span className="text-base font-extrabold tabular-nums my-0.5">{String(d.getDate()).padStart(2, "0")}</span>
                  <span className="text-[9px] font-semibold uppercase">{monthNames[d.getMonth()]}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Jumlah Orang Stepper */}
        <section className="rounded-xl border border-[#e4ded4] dark:border-[#2e2a24] bg-[#efece6] dark:bg-[#24211d] p-3 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Jumlah Orang</h3>
            <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">Perkiraan meja atau rombongan</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              disabled={guests <= 1}
              aria-label="Kurangi jumlah orang"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb] disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">remove</span>
            </button>
            <span className="min-w-[56px] text-center text-xs font-bold tabular-nums text-[#1c1917] dark:text-[#f5f1eb]">
              {guests} Orang
            </span>
            <button
              type="button"
              onClick={() => setGuests((g) => Math.min(20, g + 1))}
              disabled={guests >= 20}
              aria-label="Tambah jumlah orang"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb] disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            </button>
          </div>
        </section>

        {/* Jam Kedatangan Selection */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb]">Jam Kedatangan</h3>
            <span className="text-[11px] text-[#2a6f4e] dark:text-[#52b788] font-semibold">Prakiraan pola kunjungan</span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {slots.map((s) => {
              const active = validTime === s;
              const past = isPast(s);
              const forecast = forecastMap.get(s);
              return (
                <button
                  key={s}
                  type="button"
                  disabled={past}
                  onClick={() => setTime(s)}
                  className={cn(
                    "min-h-[44px] py-2 px-2 rounded-xl text-xs font-bold text-center border transition-colors tactile-pop flex flex-col items-center justify-center",
                    active
                      ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e] border-transparent"
                      : past
                      ? "bg-[#efece6]/50 dark:bg-[#24211d]/40 text-[#a89f94] border-transparent"
                      : "bg-[#efece6] dark:bg-[#24211d] border-[#e4ded4] dark:border-[#2e2a24] text-[#1c1917] dark:text-[#f5f1eb]"
                  )}
                >
                  <span className="tabular-nums">{s}</span>
                  {forecast && (
                    <span className={cn("text-[9px] font-semibold", active ? "opacity-90" : "text-[#5c554d] dark:text-[#a89f94]")}>
                      {forecast}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Catatan */}
        <section>
          <label htmlFor="visit-notes" className="block text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] mb-1.5">
            Catatan Tambahan
          </label>
          <textarea
            id="visit-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Zona fokus AC lantai 2 dekat colokan"
            rows={2}
            className="w-full bg-[#efece6] dark:bg-[#24211d] border border-[#e4ded4] dark:border-[#2e2a24] rounded-xl p-2.5 text-xs text-[#1c1917] dark:text-[#f5f1eb] placeholder:text-[#5c554d]/70 dark:placeholder:text-[#a89f94]/70 focus:outline-none focus:border-[#b84a32] resize-none"
          />
        </section>
      </div>
    </BottomSheet>
  );
}
