"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ProjectDetail } from "@/data/projects";
import { getSoundHoverHandlers, OrbSoundContext } from "@/components/OrbAudio";
import { useContext } from "react";

export default function ProjectGallery({ gallery }: { gallery: ProjectDetail["gallery"] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const playCue = useContext(OrbSoundContext)?.playCue;
  const current = gallery[activeIndex];

  if (!current) return null;

  const changeSlide = (offset: number) => {
    setActiveIndex((index) => (index + offset + gallery.length) % gallery.length);
  };

  return (
    <figure
      className="min-w-0"
      role={gallery.length > 1 ? "group" : undefined}
      aria-roledescription={gallery.length > 1 ? "carousel" : undefined}
      aria-label={gallery.length > 1 ? "Project screenshots" : undefined}
      tabIndex={gallery.length > 1 ? 0 : undefined}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") changeSlide(-1);
        if (event.key === "ArrowRight") changeSlide(1);
      }}
    >
      <div
        className="relative overflow-hidden rounded-2xl border border-white/15 bg-black/30"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const touch = event.changedTouches[0];
          touchStart.current = null;
          if (!start || !touch || gallery.length < 2) return;
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
            changeSlide(dx < 0 ? 1 : -1);
          }
        }}
      >
        <Image
          src={current.src}
          alt={current.alt}
          width={current.width}
          height={current.height}
          priority
          className="h-auto max-h-[70svh] w-full object-contain"
          sizes="(max-width: 768px) 100vw, 60vw"
        />
        {gallery.length > 1 ? (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12">
            <button
              type="button"
              aria-label="Previous screenshot"
              {...getSoundHoverHandlers(playCue)}
              onClick={() => changeSlide(-1)}
              className="grid size-11 place-items-center rounded-full border border-white/30 bg-black/50 text-xl text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
            >
              <span aria-hidden="true">←</span>
            </button>
            <span aria-live="polite" className="rounded-full bg-black/60 px-3 py-2 text-xs text-white">
              {activeIndex + 1} of {gallery.length}
            </span>
            <button
              type="button"
              aria-label="Next screenshot"
              {...getSoundHoverHandlers(playCue)}
              onClick={() => changeSlide(1)}
              className="grid size-11 place-items-center rounded-full border border-white/30 bg-black/50 text-xl text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        ) : null}
      </div>
      {current.caption ? <figcaption className="mt-3 text-sm text-white/60">{current.caption}</figcaption> : null}
    </figure>
  );
}
