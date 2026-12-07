"use client";

import { useEffect, useState } from "react";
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
      toast("Ulasanmu berhasil diterbitkan", "success");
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
      className="bg-white dark:bg-[#1a1815] rounded-2xl p-4 border border-[#e4ded4] dark:border-[#2e2a24] space-y-4"
    >
      <div className="flex items-center justify-between border-b border-[#efece6] dark:border-[#2e2a24] pb-2.5">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#b84a32] dark:text-[#e06b51] text-[20px]" aria-hidden="true">
            reviews
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#1c1917] dark:text-[#f5f1eb]">Ulasan Pengunjung</h2>
            <p className="text-[11px] text-[#5c554d] dark:text-[#a89f94]">
              {place.reviewCount > 0
                ? `${place.rating.toFixed(1)} dari ${place.reviewCount.toLocaleString("id-ID")} ulasan`
                : "Jadilah yang pertama memberi ulasan"}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-bold text-[#b84a32] dark:text-[#e06b51] bg-[#efece6] dark:bg-[#24211d] px-2.5 py-1 rounded-lg tabular-nums">
          {reviews.length} Terbaru
        </span>
      </div>

      {/* Form Tambah Ulasan */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24] space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] truncate">
            Beri Rating ({authUser ? authUser.name : profileName})
          </span>
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center transition-transform active:scale-90"
                aria-label={`Beri ${star} bintang`}
              >
                <span
                  className={cn(
                    "material-symbols-outlined text-[20px]",
                    star <= rating ? "text-[#c27d23] dark:text-[#e9a84c]" : "text-[#c7bfb4] dark:text-[#443e36]"
                  )}
                  style={star <= rating ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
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
                "min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors",
                visitType === act.label
                  ? "bg-[#b84a32] dark:bg-[#e06b51] text-white dark:text-[#11100e]"
                  : "bg-white dark:bg-[#1a1815] text-[#5c554d] dark:text-[#a89f94] border border-[#e4ded4] dark:border-[#2e2a24]"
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
            aria-label="Tulis ulasan pengalamanmu"
            placeholder="Bagikan pengalaman soal suasana, colokan, atau menu..."
            className="flex-1 min-h-[44px] bg-white dark:bg-[#1a1815] border border-[#e4ded4] dark:border-[#2e2a24] rounded-xl px-3 py-2 text-xs text-[#1c1917] dark:text-[#f5f1eb] placeholder:text-[#5c554d]/70 dark:placeholder:text-[#a89f94]/70 focus:outline-none focus:border-[#b84a32]"
          />
          <button
            type="submit"
            disabled={submitting || comment.trim().length < 3}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#b84a32] dark:bg-[#e06b51] dark:text-[#11100e] hover:bg-[#9e3c27] text-white text-xs font-bold disabled:opacity-40 shrink-0 transition-colors"
          >
            {submitting ? "..." : "Kirim"}
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-center text-xs text-[#5c554d] dark:text-[#a89f94] py-2">Memuat ulasan...</p>
      ) : reviews.length === 0 ? (
        <p className="text-center text-xs text-[#5c554d] dark:text-[#a89f94] py-2">
          Belum ada ulasan tertulis untuk tempat ini.
        </p>
      ) : (
        <div className="space-y-2.5">
          {reviews.map((rev) => {
            const canDelete = authUser && (authUser.role === "admin" || authUser.id === rev.userId);
            return (
              <div
                key={rev.id}
                className="rounded-xl bg-[#f7f4ef] dark:bg-[#24211d] p-3 border border-[#e4ded4] dark:border-[#2e2a24] space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#e4ded4] dark:bg-[#2e2a24] shrink-0">
                      <SmartImage src={rev.userAvatar} alt={rev.userName} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1c1917] dark:text-[#f5f1eb] truncate">{rev.userName}</p>
                      <p className="text-[10px] text-[#5c554d] dark:text-[#a89f94]">
                        {rev.visitType ? `${rev.visitType} · ` : ""}
                        {timeAgo(rev.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#1c1917] dark:text-[#f5f1eb] bg-white dark:bg-[#1a1815] px-2 py-0.5 rounded-lg border border-[#e4ded4] dark:border-[#2e2a24] tabular-nums">
                      <span className="material-symbols-outlined text-[13px] text-[#c27d23] dark:text-[#e9a84c]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                        star
                      </span>
                      {rev.rating}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rev.id)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#5c554d] hover:text-[#b84a32] rounded-lg"
                        aria-label="Hapus ulasan"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[#1c1917] dark:text-[#f5f1eb] leading-relaxed">{rev.comment}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
