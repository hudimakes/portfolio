"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SoundLink from "@/components/SoundLink";
import { useOrbStore } from "@/lib/useOrbStore";

type HeroOverlayProps = {
  scrollRootSelector?: string;
  fadeEndSectionId?: string;
};

const FALLBACK_FADE_RATIO = 0.56;
const EARLY_PROMPT_FADE_DISTANCE = 80;

export default function HeroOverlay({
  scrollRootSelector = "#orb-scroll",
  fadeEndSectionId,
}: HeroOverlayProps) {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const promptRef = useRef<HTMLDivElement | null>(null);
  const aboutSlotRef = useRef<HTMLDivElement | null>(null);
  const aboutPositionRef = useRef<HTMLDivElement | null>(null);
  const stickyTopRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const { homeScrollY } = useOrbStore.getState();
    if (homeScrollY !== null) {
      window.scrollTo({ top: homeScrollY, behavior: "instant" });
    }
  }, []);

  useLayoutEffect(() => {
    const hero = heroRef.current;
    const copy = copyRef.current;
    const prompt = promptRef.current;
    const aboutSlot = aboutSlotRef.current;
    const aboutPosition = aboutPositionRef.current;
    const stickyTop = stickyTopRef.current;
    if (!hero || !copy || !prompt || !aboutSlot || !aboutPosition || !stickyTop) return;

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

    const scrollRoot = scrollRootSelector
      ? document.querySelector(scrollRootSelector)
      : null;

    const media = gsap.matchMedia(hero);
    media.add({
      all: "all",
      fixedHero: "(min-width: 64rem) and (orientation: landscape)",
      motion: "(prefers-reduced-motion: no-preference)",
    }, ({ conditions }) => {
      const { fixedHero, motion } = conditions ?? {};
      let fadeDistance = EARLY_PROMPT_FADE_DISTANCE;
      let slotTop = 0;
      let slotLeft = 0;
      let pinnedTop = 0;

      const update = (trigger: ScrollTrigger) => {
        const scroll = trigger.scroll();
        const fadeProgress = Math.min(1, Math.max(0, scroll / fadeDistance));
        if (motion && fixedHero) copy.style.opacity = String(1 - fadeProgress);

        const promptOpacity = motion ? 1 - fadeProgress : Number(fadeProgress === 0);
        prompt.style.opacity = String(promptOpacity);
        prompt.style.visibility = promptOpacity === 0 ? "hidden" : "";

        if (fixedHero) {
          const travel = Math.max(0, slotTop - pinnedTop);
          const travelStart = motion ? fadeDistance * 0.5 : fadeDistance;
          const distancePastStart = Math.max(0, scroll - travelStart);
          const offset = motion ? Math.min(travel, distancePastStart / 2) : (distancePastStart > 0 ? travel : 0);
          aboutPosition.style.translate = `0 ${-offset}px`;
          return;
        }

        const pinned = scroll >= slotTop - pinnedTop;
        aboutPosition.style.position = pinned ? "fixed" : "";
        aboutPosition.style.top = pinned ? `${pinnedTop}px` : "";
        aboutPosition.style.left = pinned ? `${slotLeft}px` : "";
      };

      const measure = (trigger: ScrollTrigger) => {
        fadeDistance = fixedHero ? Math.max(1, getEndDistance()) : EARLY_PROMPT_FADE_DISTANCE;
        const slot = aboutSlot.getBoundingClientRect();
        slotTop = slot.top + (fixedHero ? 0 : trigger.scroll());
        slotLeft = slot.left;
        pinnedTop = stickyTop.getBoundingClientRect().top;
        update(trigger);
      };

      const trigger = ScrollTrigger.create({
        trigger: scrollRoot ?? document.body,
        start: "top top",
        end: "bottom bottom",
        onRefresh: measure,
        onUpdate: update,
      });
      measure(trigger);

      return () => {
        trigger.kill();
        copy.style.removeProperty("opacity");
        prompt.style.removeProperty("opacity");
        prompt.style.removeProperty("visibility");
        aboutPosition.style.removeProperty("translate");
        aboutPosition.style.removeProperty("position");
        aboutPosition.style.removeProperty("top");
        aboutPosition.style.removeProperty("left");
      };
    });

    return () => { media.revert(); };
  }, [fadeEndSectionId, scrollRootSelector]);

  return (
    <div ref={heroRef} className="pointer-events-none relative z-[35] lg:landscape:fixed lg:landscape:inset-0">
      <span ref={stickyTopRef} aria-hidden="true" className="fixed top-[max(1rem,env(safe-area-inset-top))]" />
      <div className="mx-auto flex min-h-[72svh] w-full max-w-[100rem] flex-col px-6 pb-6 pt-[clamp(2.75rem,7svh,4rem)] lg:landscape:h-full lg:landscape:min-h-0 lg:landscape:px-[clamp(3rem,8vw,13rem)] lg:landscape:pb-16 lg:landscape:pt-[clamp(7rem,24svh,22rem)]">
        <div className="max-w-sm xl:max-w-xl 2xl:landscape:absolute 2xl:landscape:left-1/4 2xl:landscape:top-1/4 2xl:landscape:w-max 2xl:landscape:-translate-x-1/2 2xl:landscape:-translate-y-1/2 2xl:landscape:text-center">
          <div ref={copyRef}>
            <h1 className="text-4xl font-semibold leading-tight sm:text-5xl 2xl:text-6xl">
              Ian Hudicourt
            </h1>
            <p className="mt-3 max-w-xs text-base leading-6 text-white/75 md:mt-4 md:leading-7 2xl:landscape:mx-auto 2xl:landscape:max-w-sm">
              I&apos;m a software engineer who builds full-stack web apps.
            </p>
          </div>
          <div ref={aboutSlotRef} className="mt-4 h-11 md:mt-5">
            <div ref={aboutPositionRef} data-about-link className="inline-flex">
              <SoundLink
                href="/about"
                onNavigate={() => useOrbStore.getState().setHomeScrollY(window.scrollY)}
                className="pointer-events-auto inline-flex min-h-11 items-center gap-3 rounded-full border border-cyan-100/40 bg-[#05080f]/80 px-4 text-sm font-medium text-cyan-100 transition-colors hover:border-cyan-100 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
              >
                About me <span aria-hidden="true">→</span>
              </SoundLink>
            </div>
          </div>
        </div>

      </div>
      <div
        ref={promptRef}
        className="fixed inset-x-0 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+3.75rem)] flex min-h-11 items-center justify-center text-xs uppercase tracking-[0.35em] text-white/50 lg:landscape:bottom-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <span>Scroll to explore</span>
      </div>
    </div>
  );
}
