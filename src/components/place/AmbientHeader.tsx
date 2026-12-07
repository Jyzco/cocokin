"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SmartImage } from "@/components/ui/SmartImage";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";

const SLIDE_MS = 4500;

/**
 * Stories-style vertical ambient preview.
 * Plays the place's short video if provided and playable; otherwise a Ken Burns photo slideshow
 * with explicit Play/Pause control and tap zones.
 */
export function AmbientHeader({
  place,
  topLeft,
  topRight,
  pausedOverride,
  onTogglePlay,
  children,
}: {
  place: Place;
  topLeft?: React.ReactNode;
  topRight?: React.ReactNode;
  pausedOverride?: boolean;
  onTogglePlay?: () => void;
  children?: React.ReactNode;
}) {
  const images = place.images.length ? place.images : [""];
  const [index, setIndex] = useState(0);
  const [internalPaused, setInternalPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);

  const paused = pausedOverride ?? internalPaused;
  const useVideo = Boolean(place.videoUrl) && !videoFailed;

  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + images.length) % images.length);
  const togglePause = () => {
    if (onTogglePlay) {
      onTogglePlay();
    } else {
      setInternalPaused((p) => !p);
    }
  };

  return (
    <div className="relative h-[48dvh] max-h-[460px] min-h-[340px] w-full overflow-hidden bg-[#1c1917]">
      {useVideo ? (
        <video
          src={place.videoUrl}
          poster={images[0]}
          autoPlay={!paused}
          loop
          muted={muted}
          playsInline
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <AnimatePresence initial={false}>
          <motion.div
            key={index}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            <SmartImage
              src={images[index]}
              alt={`${place.name} foto ${index + 1}`}
              category={place.category}
              fetchPriority="high"
              className="h-full w-full"
              imgClassName={cn("animate-kenburns", paused && "[animation-play-state:paused]")}
            />
          </motion.div>
        </AnimatePresence>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/65 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

      {!useVideo && images.length > 1 && (
        <div className="absolute inset-0 z-[1] flex">
          <button
            type="button"
            className="h-full w-1/3"
            aria-label="Foto sebelumnya"
            onClick={() => go(-1)}
          />
          <span className="h-full w-1/3" />
          <button
            type="button"
            className="h-full w-1/3"
            aria-label="Foto berikutnya"
            onClick={() => go(1)}
          />
        </div>
      )}

      {!useVideo && images.length > 1 && (
        <div className="absolute inset-x-4 top-3 z-[2] flex gap-1.5">
          {images.map((_, i) => (
            <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              {i < index && <span className="block h-full w-full bg-white" />}
              {i === index && (
                <span
                  key={index}
                  className="block h-full bg-white"
                  style={{
                    animation: `story-progress ${SLIDE_MS}ms linear forwards`,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                  onAnimationEnd={() => go(1)}
                />
              )}
            </span>
          ))}
        </div>
      )}

      <div className="absolute inset-x-4 top-6 z-[3] flex items-center justify-between gap-2">
        <div>{topLeft}</div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePause}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-black/50 text-white backdrop-blur-md border border-white/20 transition-colors hover:bg-black/70"
            aria-label={paused ? "Lanjutkan preview suasana" : "Jeda preview suasana"}
            title={paused ? "Putar" : "Jeda"}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {paused ? "play_arrow" : "pause"}
            </span>
          </button>

          {useVideo && (
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-black/50 text-white backdrop-blur-md border border-white/20 transition-colors hover:bg-black/70"
              aria-label={muted ? "Nyalakan suara" : "Matikan suara"}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {muted ? "volume_off" : "volume_up"}
              </span>
            </button>
          )}
          {topRight}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-10 z-[2] px-5 text-white">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-black/45 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            {useVideo ? "videocam" : "photo_library"}
          </span>
          {useVideo ? "Video Suasana" : "Preview Suasana"} · {place.area}
        </span>
        {children}
      </div>
    </div>
  );
}
