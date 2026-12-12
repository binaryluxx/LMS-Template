"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { CaretLeft, CaretRight } from "@/components/icons";

interface MediaCarouselProps {
  images: string[];
  alt: string;
  aspectClassName?: string;
}

/**
 * Galeri gambar dengan swipe native (CSS scroll-snap) di dalam satu kartu.
 * Mendukung gesek jari di layar sentuh, tombol panah, titik indikator,
 * keyboard, dan counter. Tetap aman untuk prefers-reduced-motion karena
 * perpindahan hanya memakai scroll (bukan animasi CSS).
 */
export function MediaCarousel({
  images,
  alt,
  aspectClassName = "aspect-[16/9]",
}: MediaCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      const clamped = Math.max(0, Math.min(images.length - 1, index));
      track.scrollTo({
        left: clamped * track.clientWidth,
        behavior: reduced ? "auto" : "smooth",
      });
      setActive(clamped);
    },
    [images.length, reduced],
  );

  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    setActive(Math.max(0, Math.min(images.length - 1, index)));
  }, [images.length]);

  if (images.length <= 1) {
    return (
      <div className={`relative ${aspectClassName}`}>
        <Image
          src={images[0]}
          alt={alt}
          fill
          priority
          sizes="(max-width: 1280px) 100vw, 1240px"
          className="object-cover"
        />
      </div>
    );
  }

  const prev = () => goTo(active - 1);
  const next = () => goTo(active + 1);

  return (
    <div className="relative">
      <div
        ref={trackRef}
        onScroll={onScroll}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Galeri gambar"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            prev();
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            next();
          }
        }}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        {images.map((src, i) => (
          <div
            key={src + i}
            role="group"
            aria-roledescription="slide"
            aria-label={`Gambar ${i + 1} dari ${images.length}`}
            className={`relative w-full shrink-0 snap-center ${aspectClassName}`}
          >
            <Image
              src={src}
              alt={`${alt} - gambar ${i + 1}`}
              fill
              priority={i === 0}
              sizes="(max-width: 1280px) 100vw, 1240px"
              className="object-cover"
            />
          </div>
        ))}
      </div>

      <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-primary-900/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
        {active + 1} / {images.length}
      </span>

      <button
        type="button"
        onClick={prev}
        disabled={active === 0}
        aria-label="Gambar sebelumnya"
        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-primary-900/60 text-white shadow-lg backdrop-blur-sm transition-all duration-200 hover:bg-primary-900/90 active:scale-95 disabled:pointer-events-none disabled:opacity-0"
      >
        <CaretLeft size={18} weight="bold" />
      </button>
      <button
        type="button"
        onClick={next}
        disabled={active === images.length - 1}
        aria-label="Gambar berikutnya"
        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-primary-900/60 text-white shadow-lg backdrop-blur-sm transition-all duration-200 hover:bg-primary-900/90 active:scale-95 disabled:pointer-events-none disabled:opacity-0"
      >
        <CaretRight size={18} weight="bold" />
      </button>

      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
        {images.map((src, i) => (
          <button
            key={src + i}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Ke gambar ${i + 1}`}
            className={`h-2 rounded-full transition-all duration-200 ${
              i === active ? "w-6 bg-white" : "w-2 bg-white/60 hover:bg-white/90"
            }`}
          />
        ))}
      </div>
    </div>
  );
}