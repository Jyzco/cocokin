"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX, AudioLines } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";

const SLIDE_MS = 4500;

/**
 * TikTok/Stories-style vertical ambient preview.
 * Plays the place's short video if available; otherwise a Ken Burns slideshow of its photos
 * with story progress bars. Tap left/right to navigate, press & hold to pause.
 */
export function AmbientHeader({
  place,
  topLeft,
  topRight,
  children,
}: {
  place: Place;
  topLeft?: React.ReactNode;
  topRight?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const images = place.images.length ? place.images : [""];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const useVideo = !!place.videoUrl && !videoFailed;

  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + images.length) % images.length);

  return (
    <div className="relative h-[62dvh] max-h-[600px] min-h-[420px] w-full overflow-hidden bg-slate-900">
      {useVideo ? (
        <video
          src={place.videoUrl}
          poster={images[0]}
          autoPlay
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
            transition={{ duration: 0.8 }}
          >
            <SmartImage
              src={images[index]}
              alt={`${place.name} — foto ${index + 1}`}
              category={place.category}
              className="h-full w-full"
              imgClassName={cn("animate-kenburns", paused && "[animation-play-state:paused]")}
            />
          </motion.div>
        </AnimatePresence>
      )}

      {/* gradients */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

      {/* tap zones */}
      {!useVideo && images.length > 1 && (
        <div
          className="absolute inset-0 z-[1] flex"
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        >
          <button className="h-full w-1/3" aria-label="Foto sebelumnya" onClick={() => go(-1)} />
          <span className="h-full w-1/3" />
          <button className="h-full w-1/3" aria-label="Foto berikutnya" onClick={() => go(1)} />
        </div>
      )}

      {/* story progress — the active bar's animation end drives auto-advance */}
      {!useVideo && images.length > 1 && (
        <div className="absolute inset-x-4 top-3 z-[2] flex gap-1.5">
          {images.map((_, i) => (
            <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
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

      {/* top controls */}
      <div className="absolute inset-x-4 top-7 z-[3] flex items-center justify-between">
        <div>{topLeft}</div>
        <div className="flex items-center gap-2">
          {useVideo && (
            <button
              onClick={() => setMuted((m) => !m)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur"
              aria-label={muted ? "Nyalakan suara" : "Matikan suara"}
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
          )}
          {topRight}
        </div>
      </div>

      {/* bottom content */}
      <div className="pointer-events-none absolute inset-x-0 bottom-10 z-[2] px-5 text-white">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">
          <AudioLines className="h-3.5 w-3.5" />
          {useVideo ? "Video suasana" : "Ambient preview"} · {place.area}
        </span>
        {children}
      </div>
    </div>
  );
}
