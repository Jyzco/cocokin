"use client";

import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { apiClient } from "@/lib/api-client";
import type { Place, PlaceStats } from "@/lib/types";
import { CROWD_META } from "@/lib/constants";
import { timeAgo } from "@/lib/utils";

interface PlaceStatsSheetProps {
  open: boolean;
  onClose: () => void;
  place: Place;
}

export function PlaceStatsSheet({ open, onClose, place }: PlaceStatsSheetProps) {
  const [stats, setStats] = useState<PlaceStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;
    let active = true;
    apiClient
      .getPlaceWithStats(place.id)
      .then((res) => {
        if (active) {
          setStats(res.stats);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, place.id]);

  const crowd = CROWD_META[place.crowdLevel];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Statistik Real-Time"
      subtitle={place.name}
    >
      <div className="space-y-4 pt-2 pb-6">
        {loading ? (
          <p className="text-center text-xs text-slate-400 py-8">Mengambil data dari SQLite…</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-[#f2f3ff] dark:bg-[#121319] p-3.5 border border-[#c3c5d8]/30 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Disimpan Favorit
                </p>
                <p className="text-2xl font-black tabular-nums text-[#003ec5] dark:text-blue-400 mt-1">
                  {stats?.favoritesCount ?? 0}
                </p>
              </div>

              <div className="rounded-2xl bg-[#f2f3ff] dark:bg-[#121319] p-3.5 border border-[#c3c5d8]/30 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Rencana Kunjungan
                </p>
                <p className="text-2xl font-black tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                  {stats?.plansCount ?? 0}
                </p>
              </div>

              <div className="rounded-2xl bg-[#f2f3ff] dark:bg-[#121319] p-3.5 border border-[#c3c5d8]/30 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Rating Rata-rata
                </p>
                <p className="text-2xl font-black tabular-nums text-amber-500 mt-1">
                  {stats && stats.averageRating > 0 ? `${stats.averageRating.toFixed(1)} ★` : "Baru"}
                </p>
              </div>

              <div className="rounded-2xl bg-[#f2f3ff] dark:bg-[#121319] p-3.5 border border-[#c3c5d8]/30 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Total Ulasan
                </p>
                <p className="text-2xl font-black tabular-nums text-slate-900 dark:text-white mt-1">
                  {stats?.reviewsCount ?? place.reviewCount}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0c0d12] p-3.5 border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Status Verifikasi</span>
                <span className="font-bold text-slate-900 dark:text-white capitalize">{place.verification}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Kepadatan Terkini</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {crowd.label} ({timeAgo(place.crowdUpdatedAt)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Item Menu Aktif</span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {stats?.menuCount ?? place.menu.length} item
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
