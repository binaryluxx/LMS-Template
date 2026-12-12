"use client";

import { useRef } from "react";
import { CaretLeft, CaretRight } from "@/components/icons";
import type { Achievement } from "@/lib/types";
import { AchievementCarouselCard } from "@/components/AchievementCarouselCard";

const CARD_GAP = 320;

export function AchievementCarousel({ achievements }: { achievements: Achievement[] }) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByCards = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * CARD_GAP, behavior: "smooth" });
  };

  return (
    <div>
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {achievements.map((achievement) => (
          <AchievementCarouselCard key={achievement.id} achievement={achievement} />
        ))}
      </div>
      <div className="mt-7 flex items-center justify-center gap-3">
        <button
          type="button"
          aria-label="Geser ke kiri"
          onClick={() => scrollByCards(-1)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-all duration-200 hover:scale-105 hover:bg-white/20 active:scale-95"
        >
          <CaretLeft size={18} weight="bold" />
        </button>
        <button
          type="button"
          aria-label="Geser ke kanan"
          onClick={() => scrollByCards(1)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-all duration-200 hover:scale-105 hover:bg-white/20 active:scale-95"
        >
          <CaretRight size={18} weight="bold" />
        </button>
      </div>
    </div>
  );
}