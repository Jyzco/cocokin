"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Sparkles } from "lucide-react";
import { CROWD_META } from "@/lib/constants";
import type { CrowdLevel } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

/* ----------------------------- Score badge -------------------------------- */

export function scoreTone(score: number) {
  if (score >= 85) return { bg: "bg-emerald-500", text: "text-emerald-600", ring: "ring-emerald-500/30", label: "Sangat cocok" };
  if (score >= 70) return { bg: "bg-brand-600", text: "text-brand-600", ring: "ring-brand-600/30", label: "Cocok" };
  return { bg: "bg-amber-500", text: "text-amber-600", ring: "ring-amber-500/30", label: "Lumayan cocok" };
}

export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  const tone = scoreTone(score);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-white shadow-lg",
        tone.bg,
        className
      )}
    >
      <Sparkles className="h-3.5 w-3.5" />
      {score}% cocok
    </span>
  );
}

/** Circular progress ring for the detail page. */
export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const tone = scoreTone(score);
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="fill-none stroke-slate-100" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className={cn("fill-none transition-all duration-700", tone.text)}
          stroke="currentColor"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className={cn("text-lg font-extrabold", tone.text)}>{score}%</span>
      </div>
    </div>
  );
}

/* ---------------------------- Verified badge ------------------------------ */

export function VerifiedBadge({ compact }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 text-brand-600" title="Terverifikasi CocokIn">
      <BadgeCheck className="h-4 w-4 fill-brand-600 text-white" />
      {!compact && <span className="text-xs font-semibold">Terverifikasi</span>}
    </span>
  );
}

/* ---------------------------- Crowd indicator ----------------------------- */

/** Re-renders periodically so "x menit lalu" stays fresh. */
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function CrowdPill({ level, className }: { level: CrowdLevel; className?: string }) {
  const meta = CROWD_META[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
        meta.bg,
        meta.text,
        className
      )}
    >
      <span className="relative flex h-2 w-2">
        <span className={cn("absolute inline-flex h-full w-full animate-pulse-ring rounded-full", meta.dot)} />
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", meta.dot)} />
      </span>
      {meta.short}
    </span>
  );
}

export function CrowdIndicator({ level, updatedAt }: { level: CrowdLevel; updatedAt: string }) {
  const now = useNow();
  const meta = CROWD_META[level];
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl p-3", meta.bg)}>
      <div className="flex h-8 items-end gap-1">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("w-2 rounded-full transition-all", i <= meta.bars ? meta.dot : "bg-slate-300/60")}
            style={{ height: `${10 + i * 7}px` }}
          />
        ))}
      </div>
      <div className="flex-1">
        <p className={cn("flex items-center gap-1.5 text-sm font-bold", meta.text)}>
          <span className="relative flex h-2 w-2">
            <span className={cn("absolute inline-flex h-full w-full animate-pulse-ring rounded-full", meta.dot)} />
            <span className={cn("relative inline-flex h-2 w-2 rounded-full", meta.dot)} />
          </span>
          LIVE · {meta.label}
        </p>
        <p className="text-xs text-slate-500">Diperbarui {timeAgo(updatedAt, now)}</p>
      </div>
    </div>
  );
}
