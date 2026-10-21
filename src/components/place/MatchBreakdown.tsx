"use client";

import { motion } from "framer-motion";
import { Sparkles, Info } from "lucide-react";
import { ScoreRing, scoreTone } from "@/components/ui/Badges";
import type { MatchResult } from "@/lib/types";
import { cn } from "@/lib/utils";

/** "Kenapa cocok?" — per-criterion explanation of the Suitability Score. */
export function MatchBreakdown({ match, excludedReason }: { match: MatchResult; excludedReason: string | null }) {
  const tone = scoreTone(match.score);
  return (
    <section className="rounded-3xl bg-gradient-to-br from-brand-50 to-white p-4 ring-1 ring-brand-100">
      <div className="flex items-center gap-4">
        <ScoreRing score={match.score} />
        <div className="flex-1">
          <p className="flex items-center gap-1 text-xs font-bold tracking-wide text-brand-600 uppercase">
            <Sparkles className="h-3.5 w-3.5" /> Kenapa cocok?
          </p>
          <p className={cn("text-base font-extrabold", tone.text)}>{tone.label} dengan preferensimu</p>
          {excludedReason && (
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-amber-700">
              <Info className="h-3.5 w-3.5" /> Di luar filter: {excludedReason}
            </p>
          )}
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {match.components.map((c, i) => (
          <li key={c.key}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">
                {c.label} <span className="font-medium text-slate-400">· bobot {c.weight}</span>
              </span>
              <span className="font-bold text-slate-900">{Math.round(c.value * 100)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <motion.div
                className={cn(
                  "h-full rounded-full",
                  c.value >= 0.85 ? "bg-emerald-500" : c.value >= 0.6 ? "bg-brand-500" : "bg-amber-500"
                )}
                initial={{ width: 0 }}
                animate={{ width: `${Math.round(c.value * 100)}%` }}
                transition={{ duration: 0.6, delay: 0.05 * i }}
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">{c.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
