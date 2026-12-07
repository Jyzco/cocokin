"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { SmartImage } from "@/components/ui/SmartImage";
import { apiClient } from "@/lib/api-client";
import { ACTIVITIES } from "@/lib/constants";
import type { Place, Review } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface ReviewsSectionProps {
  place: Place;
}

export function ReviewsSection({ place }: ReviewsSectionProps) {
  const authUser = useAppStore((s) => s.authUser);
  const profileName = useAppStore((s) => s.profile.name);
  const applyUpdatedPlace = useAppStore((s) => s.applyUpdatedPlace);
  const toast = useToast((s) => s.show);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [visitType, setVisitType] = useState("Kerja / WFC");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .getReviews(place.id)
      .then((list) => {
        if (active) {
          setReviews(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [place.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) {
      toast("Tulis ulasan minimal 3 karakter", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.createReview(place.id, {
        rating,
        comment: comment.trim(),
        visitType,
        userName: authUser?.name || profileName || "Pengunjung CocokIn",
      });
      setReviews((prev) => [res.review, ...prev]);
      applyUpdatedPlace(res.place);
      setComment("");
      setRating(5);
      toast("Ulasanmu berhasil diterbitkan!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal mengirim ulasan", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      const res = await apiClient.deleteReview(place.id, reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (res.place) applyUpdatedPlace(res.place);
      toast("Ulasan dihapus", "default");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menghapus ulasan", "error");
    }
  };

  return (
    <section
      aria-label="Ulasan Pengunjung"
      className="bg-[#f2f3ff] dark:bg-[#0c0d12] rounded-2xl p-4 border border-[#c3c5d8]/30 dark:border-slate-800 space-y-4 shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-[#c3c5d8]/30 dark:border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#003ec5] dark:text-blue-400 text-[20px]">reviews</span>
          <div>
            <h2 className="text-sm font-bold text-[#131b2e] dark:text-white tracking-tight">Ulasan Pengunjung</h2>
            <p className="text-[10px] text-[#747687] dark:text-slate-400">
              {place.reviewCount > 0
                ? `${place.rating.toFixed(1)} ★ dari ${place.reviewCount.toLocaleString("id-ID")} ulasan`
                : "Jadilah yang pertama memberi ulasan"}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-bold text-[#003ec5] dark:text-blue-300 bg-white dark:bg-[#121319] px-2.5 py-0.5 rounded-full border border-[#c3c5d8]/40 dark:border-slate-800 tabular-nums">
          {reviews.length} Terbaru
        </span>
      </div>

      {/* Add review form */}
      <form onSubmit={handleSubmit} className="rounded-xl bg-white dark:bg-[#121319] p-3 border border-[#c3c5d8]/30 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#131b2e] dark:text-white">
            Beri Rating ({authUser ? authUser.name : profileName})
          </span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-0.5 cursor-pointer transition-transform active:scale-90"
                aria-label={`Beri ${star} bintang`}
              >
                <span
                  className={cn(
                    "material-symbols-outlined text-[20px]",
                    star <= rating ? "text-amber-400" : "text-slate-300 dark:text-slate-700"
                  )}
                  style={star <= rating ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  star
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {ACTIVITIES.slice(0, 6).map((act) => (
            <button
              key={act.value}
              type="button"
              onClick={() => setVisitType(act.label)}
              className={cn(
                "px-2.5 py-1 rounded-full text-[10px] font-semibold shrink-0 transition-colors cursor-pointer",
                visitType === act.label
                  ? "bg-[#003ec5] dark:bg-blue-600 text-white"
                  : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300"
              )}
            >
              {act.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Bagikan pengalamanmu soal WiFi, suasana, atau menu..."
            className="flex-1 bg-[#f2f3ff] dark:bg-[#0c0d12] border border-[#c3c5d8]/40 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-[#131b2e] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#003ec5]"
          />
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="submit"
            disabled={submitting || comment.trim().length < 3}
            className="px-3.5 py-2 rounded-xl bg-[#003ec5] dark:bg-blue-600 hover:bg-[#1d55f0] text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0"
          >
            {submitting ? "..." : "Kirim"}
          </motion.button>
        </div>
      </form>

      {/* Review list */}
      {loading ? (
        <p className="text-center text-xs text-slate-400 py-2">Memuat ulasan…</p>
      ) : reviews.length === 0 ? (
        <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-2">
          Belum ada ulasan tertulis untuk tempat ini.
        </p>
      ) : (
        <div className="space-y-2.5">
          {reviews.map((rev) => {
            const canDelete = authUser && (authUser.role === "admin" || authUser.id === rev.userId);
            return (
              <div
                key={rev.id}
                className="rounded-xl bg-white dark:bg-[#121319] p-3 border border-[#c3c5d8]/25 dark:border-slate-800 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                      <SmartImage src={rev.userAvatar} alt={rev.userName} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#131b2e] dark:text-white truncate">{rev.userName}</p>
                      <p className="text-[10px] text-[#747687] dark:text-slate-400">
                        {rev.visitType ? `${rev.visitType} · ` : ""}
                        {timeAgo(rev.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                      ★ {rev.rating}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rev.id)}
                        className="text-slate-400 hover:text-rose-500 p-0.5 cursor-pointer"
                        title="Hapus ulasan"
                      >
                        <span className="material-symbols-outlined text-[15px]">delete</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[#434655] dark:text-slate-300 leading-relaxed">{rev.comment}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
