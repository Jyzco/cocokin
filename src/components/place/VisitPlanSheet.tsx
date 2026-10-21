"use client";

import { useMemo, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import type { Place, VisitPlan } from "@/lib/types";
import { cn, formatDateLong, toDateKey } from "@/lib/utils";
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
  for (let m = start; m <= end; m += 30) slots.push(toHHMM(m));
  return slots.length > 0 ? slots : ["09:00", "11:00", "14:00", "16:00", "19:00"];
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
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      return d;
    });
  }, []);
  const slots = useMemo(() => buildSlots(place), [place]);

  const [date, setDate] = useState(activePlan?.date ?? toDateKey(days[0]));
  const [time, setTime] = useState<string | null>(activePlan?.time ?? (slots[0] || "14:00"));
  const [notes, setNotes] = useState(activePlan?.notes ?? "");

  const now = new Date();
  const isToday = date === toDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isPast = (slot: string) => isToday && toMin(slot) <= nowMin;
  const validTime = time && !isPast(time) ? time : slots.find((s) => !isPast(s)) || slots[0];

  const submit = () => {
    if (!validTime) return;
    if (activePlan) {
      updatePlan(activePlan.id, { date, time: validTime, notes: notes.trim() });
      toast("Rencana kunjungan diperbarui", "success");
    } else {
      addPlan({ placeId: place.id, date, time: validTime, notes: notes.trim() });
      toast("Rencana kunjungan berhasil dibuat! 🎉", "success");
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
          disabled={!validTime}
          onClick={submit}
          className="tactile-pop flex w-full items-center justify-center gap-2 rounded-full bg-[#003ec5] hover:bg-[#1d55f0] py-3.5 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition enabled:active:scale-95 disabled:bg-slate-300 disabled:shadow-none"
        >
          <span className="material-symbols-outlined text-[18px]">bookmark_add</span>
          <span>
            {validTime ? `Simpan Jadwal · ${formatDateLong(date).split(",")[0]}, ${validTime}` : "Pilih jam kedatangan"}
          </span>
        </button>
      }
    >
      <div className="space-y-5 pt-2 pb-6 px-1">
        {/* Tanggal Selection */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-[#131b2e]">Pilih Tanggal</h3>
            <span className="text-[10px] text-[#003ec5] font-bold">14 Hari ke Depan</span>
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
                    "flex flex-col items-center justify-center min-w-[50px] h-16 rounded-xl border transition-all tactile-pop",
                    active
                      ? "bg-[#003ec5] text-white border-[#003ec5] shadow-xs"
                      : "bg-[#f2f3ff] border-[#c3c5d8]/30 text-[#434655] hover:border-[#003ec5]"
                  )}
                >
                  <span className="text-[10px] font-semibold">{dayNames[d.getDay()]}</span>
                  <span className="text-base font-extrabold my-0.5">{String(d.getDate()).padStart(2, "0")}</span>
                  <span className="text-[9px] font-semibold uppercase">{monthNames[d.getMonth()]}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Jam Kedatangan Selection */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-[#131b2e]">Jam Kedatangan</h3>
            <span className="text-[10px] text-[#006c49] font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#006c49]" /> Prediksi Lengang
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {slots.map((s) => {
              const active = validTime === s;
              const past = isPast(s);
              return (
                <button
                  key={s}
                  type="button"
                  disabled={past}
                  onClick={() => setTime(s)}
                  className={cn(
                    "py-2 px-2 rounded-xl text-xs font-bold text-center border transition-all tactile-pop",
                    active
                      ? "bg-[#003ec5] text-white border-[#003ec5] shadow-xs"
                      : past
                      ? "bg-slate-100 text-slate-400 border-transparent cursor-not-allowed"
                      : "bg-[#f2f3ff] border-[#c3c5d8]/40 text-[#131b2e] hover:bg-[#eaedff]"
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </section>

        {/* Catatan */}
        <section>
          <label className="block text-xs font-bold text-[#131b2e] mb-1.5">
            Catatan Tambahan
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Nugas skripsi bareng Rendy, butuh colokan dekat jendela..."
            rows={2}
            className="w-full bg-[#f2f3ff] border border-[#c3c5d8]/40 rounded-xl p-2.5 text-xs text-[#131b2e] placeholder:text-[#747687] focus:outline-none focus:border-[#003ec5] resize-none"
          />
        </section>
      </div>
    </BottomSheet>
  );
}
