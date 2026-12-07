"use client";

import { useState } from "react";
import { Coffee, MessagesSquare, Soup, Mountain, FerrisWheel, ImageOff } from "lucide-react";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const FALLBACK: Record<Category, { icon: typeof Coffee; gradient: string }> = {
  cafe: { icon: Coffee, gradient: "from-[#f4cabd] via-[#fae6df] to-[#efece6]" },
  nongkrong: { icon: MessagesSquare, gradient: "from-[#e6d5c3] via-[#efece6] to-[#f4cabd]" },
  makan: { icon: Soup, gradient: "from-[#f3d4a0] via-[#fae6df] to-[#efece6]" },
  wisata: { icon: Mountain, gradient: "from-[#b7dfc8] via-[#e6f4ec] to-[#efece6]" },
  rekreasi: { icon: FerrisWheel, gradient: "from-[#d4e2d4] via-[#efece6] to-[#fae6df]" },
};

interface SmartImageProps {
  src?: string;
  alt: string;
  category?: Category;
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
  imgClassName?: string;
}

/** <img> with graceful fallback and hero priority support. */
export function SmartImage({
  src,
  alt,
  category,
  fetchPriority,
  className,
  imgClassName,
}: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const failed = !src || failedSrc === src;
  const fb = category ? FALLBACK[category] : null;
  const Icon = fb?.icon ?? ImageOff;
  const isHero = fetchPriority === "high";

  return (
    <div className={cn("relative overflow-hidden bg-[#efece6] dark:bg-[#24211d]", className)}>
      {!loaded && !failed && (
        <div className="absolute inset-0 z-0 bg-[#efece6] dark:bg-[#24211d]" />
      )}

      {failed ? (
        <div
          className={cn(
            "flex h-full w-full items-center justify-center bg-gradient-to-br",
            fb?.gradient ?? "from-[#efece6] to-[#e4ded4] dark:from-[#24211d] dark:to-[#1a1815]"
          )}
        >
          <Icon className="h-1/4 max-h-14 w-1/4 max-w-14 text-[#5c554d] dark:text-[#a89f94]" strokeWidth={1.6} aria-hidden="true" />
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          width={640}
          height={400}
          loading={isHero ? "eager" : "lazy"}
          fetchPriority={fetchPriority}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailedSrc(src)}
          className={cn(
            "h-full w-full object-cover transition-opacity duration-200",
            loaded ? "opacity-100" : "opacity-0",
            imgClassName
          )}
        />
      )}
    </div>
  );
}
