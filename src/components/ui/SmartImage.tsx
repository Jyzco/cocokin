"use client";

import { useState } from "react";
import { Coffee, MessagesSquare, Soup, Mountain, FerrisWheel, ImageOff } from "lucide-react";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const FALLBACK: Record<Category, { icon: typeof Coffee; gradient: string }> = {
  cafe: { icon: Coffee, gradient: "from-amber-200 via-orange-200 to-rose-200" },
  nongkrong: { icon: MessagesSquare, gradient: "from-violet-300 via-fuchsia-200 to-pink-200" },
  makan: { icon: Soup, gradient: "from-orange-300 via-amber-200 to-yellow-100" },
  wisata: { icon: Mountain, gradient: "from-emerald-300 via-teal-200 to-sky-200" },
  rekreasi: { icon: FerrisWheel, gradient: "from-sky-300 via-brand-200 to-indigo-200" },
};

interface SmartImageProps {
  src?: string;
  alt: string;
  category?: Category;
  className?: string;
  imgClassName?: string;
}

/** <img> with graceful gradient fallback (remote mock images may fail offline). */
export function SmartImage({ src, alt, category, className, imgClassName }: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const failed = !src || failedSrc === src;
  const fb = category ? FALLBACK[category] : null;
  const Icon = fb?.icon ?? ImageOff;

  return (
    <div className={cn("relative overflow-hidden bg-slate-200 dark:bg-slate-850", className)}>
      {/* Loading Skeleton Shimmer */}
      {!loaded && !failed && (
        <div className="absolute inset-0 z-0 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-850 dark:via-slate-800 dark:to-slate-850 animate-pulse" />
      )}

      {failed ? (
        <div
          className={cn(
            "flex h-full w-full items-center justify-center bg-gradient-to-br",
            fb?.gradient ?? "from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-900"
          )}
        >
          <Icon className="h-1/4 max-h-14 w-1/4 max-w-14 text-white/90 drop-shadow" strokeWidth={1.6} />
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailedSrc(src)}
          className={cn(
            "h-full w-full object-cover transition-opacity duration-300",
            loaded ? "opacity-100" : "opacity-0",
            imgClassName
          )}
        />
      )}
    </div>
  );
}
