"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsMobile } from "@/lib/useIsMobile";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type HeroOverlayProps = {
  projectCount: number;
  scrollRootSelector?: string;
  fadeEndSectionId?: string;
};

const FADE_BREAKPOINT = 1536;
const FALLBACK_FADE_RATIO = 0.8;

export default function HeroOverlay({
  projectCount,
  scrollRootSelector = "#orb-scroll",
  fadeEndSectionId,
}: HeroOverlayProps) {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const shouldFade = useIsMobile(FADE_BREAKPOINT);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    hero.style.opacity = "1";
    hero.style.willChange = "opacity";

    if (!shouldFade || prefersReducedMotion) {
      return;
    }

    const getEndDistance = () => {
      if (fadeEndSectionId) {
        const endSection = document.querySelector(
          `[data-orb-section="${fadeEndSectionId}"]`
        );
        if (endSection instanceof HTMLElement) {
          return endSection.offsetTop;
        }
      }

      return Math.round(window.innerHeight * FALLBACK_FADE_RATIO);
    };

    const triggerElement = scrollRootSelector
      ? document.querySelector(scrollRootSelector)
      : null;

    const ctx = gsap.context(() => {
      gsap.to(hero, {
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: triggerElement ?? hero,
          start: "top top",
          end: () => `+=${getEndDistance()}`,
          scrub: true,
        },
      });
    }, hero);

    return () => {
      ctx.revert();
    };
  }, [
    fadeEndSectionId,
    prefersReducedMotion,
    scrollRootSelector,
    shouldFade,
  ]);

  return (
    <div ref={heroRef} className="pointer-events-none fixed inset-0 z-20">
      <div className="mr-auto flex h-full w-full max-w-6xl flex-col px-6 pb-16 pt-10 md:pl-12 md:pt-14">
        <header className="flex items-center justify-between text-xs uppercase tracking-[0.4em] text-white/50">
          <span>Hudimakes</span>
          <span>Orb Portfolio</span>
        </header>

        <div className="mt-10 grid items-start gap-10 md:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.35em] text-white/60">
              Selected Work
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl">
              Navigate projects across a living sphere.
            </h1>
            <p className="mt-5 text-base leading-7 text-white/70">
              Scroll to rotate the orb, drag to spin it, and click a tag to open
              its dossier. Each marker represents a handcrafted digital
              experience.
            </p>
            <div className="mt-8 flex flex-wrap gap-4 text-xs uppercase tracking-[0.35em] text-white/50">
              <span>Scroll</span>
              <span>Drag</span>
              <span>Tags</span>
            </div>
          </div>

          <div className="hidden h-[320px] md:block" />
        </div>

        <div className="mt-auto flex items-center justify-between text-xs uppercase tracking-[0.35em] text-white/50">
          <span>Scroll to explore</span>
          <span>{projectCount} projects</span>
        </div>
      </div>
    </div>
  );
}
