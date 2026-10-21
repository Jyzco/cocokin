"use client";

import * as RadixSlider from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  ariaLabel: string;
  className?: string;
}

export function Slider({ value, min, max, step, onChange, ariaLabel, className }: SliderProps) {
  return (
    <RadixSlider.Root
      className={cn("relative flex h-6 w-full touch-none items-center select-none", className)}
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={([v]) => onChange(v)}
      aria-label={ariaLabel}
    >
      <RadixSlider.Track className="relative h-2 grow overflow-hidden rounded-full bg-slate-200">
        <RadixSlider.Range className="absolute h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" />
      </RadixSlider.Track>
      <RadixSlider.Thumb
        data-slot="slider-thumb"
        className="block h-6 w-6 rounded-full border-[3px] border-brand-600 bg-white shadow-md transition-transform active:scale-110"
        aria-label={ariaLabel}
      />
    </RadixSlider.Root>
  );
}
