"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SoundLink from "@/components/SoundLink";
import { useOrbStore } from "@/lib/useOrbStore";

type HeroOverlayProps = {
  projectCount: number;
  scrollRootSelector?: string;
  fadeEndSectionId?: string;
};

const FALLBACK_FADE_RATIO = 0.56;

export default function HeroOverlay({
  projectCount,
  scrollRootSelector = "#orb-scroll",
  fadeEndSectionId,
}: HeroOverlayProps) {
  const heroRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const { homeScrollY } = useOrbStore.getState();
    if (homeScrollY !== null) {
      window.scrollTo({ top: homeScrollY, behavior: "instant" });
    }
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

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

    const media = gsap.matchMedia(hero);
    media.add("(min-width: 64rem) and (max-width: 95.999rem) and (orientation: landscape) and (prefers-reduced-motion: no-preference)", () => {
      gsap.to(hero.querySelectorAll("[data-hero-copy]"), {
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: triggerElement ?? hero,
          start: "top top",
          end: () => `+=${getEndDistance()}`,
          scrub: true,
        },
      });
    });

    return () => { media.revert(); };
  }, [fadeEndSectionId, scrollRootSelector]);

  return (
    <div ref={heroRef} className="pointer-events-none relative z-20 lg:landscape:fixed lg:landscape:inset-0">
      <div className="mx-auto flex min-h-[72svh] w-full max-w-[100rem] flex-col px-6 pb-6 pt-[clamp(2.75rem,7svh,4rem)] lg:landscape:h-full lg:landscape:min-h-0 lg:landscape:px-[clamp(3rem,8vw,13rem)] lg:landscape:pb-16 lg:landscape:pt-[clamp(7rem,24svh,22rem)]">
        <div className="max-w-sm xl:max-w-xl 2xl:landscape:absolute 2xl:landscape:left-1/4 2xl:landscape:top-1/4 2xl:landscape:w-max 2xl:landscape:-translate-x-1/2 2xl:landscape:-translate-y-1/2 2xl:landscape:text-center">
          <div data-hero-copy>
            <h1 className="text-4xl font-semibold leading-tight sm:text-5xl 2xl:text-6xl">
              Ian Hudicourt
            </h1>
            <p className="mt-3 max-w-xs text-base leading-6 text-white/75 md:mt-4 md:leading-7 2xl:landscape:mx-auto 2xl:landscape:max-w-sm">
              I&apos;m a software engineer who builds full-stack web apps.
            </p>
          </div>
          <SoundLink
            href="/about"
            onNavigate={() => useOrbStore.getState().setHomeScrollY(window.scrollY)}
            className="pointer-events-auto mt-4 inline-flex min-h-11 items-center gap-3 rounded-full border border-cyan-100/40 bg-[#05080f]/80 px-4 text-sm font-medium text-cyan-100 transition-colors hover:border-cyan-100 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200 md:mt-5"
          >
            About me <span aria-hidden="true">→</span>
          </SoundLink>
        </div>

        <div data-hero-copy className="mt-auto flex w-full max-w-5xl items-center justify-center pt-8 text-xs uppercase tracking-[0.35em] text-white/50 lg:landscape:justify-between lg:landscape:pt-0">
          <span>Scroll to explore</span>
          <span className="hidden lg:landscape:inline">{projectCount} projects</span>
        </div>
      </div>
    </div>
  );
}
