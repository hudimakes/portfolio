"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useOrbStore } from "@/lib/useOrbStore";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type UseOrbRevealOptions = {
  scrollRootSelector?: string;
  revealEndSectionId?: string;
};

const FALLBACK_REVEAL_RATIO = 0.8;

export function useOrbReveal({
  scrollRootSelector = "#orb-scroll",
  revealEndSectionId,
}: UseOrbRevealOptions) {
  const setRevealProgress = useOrbStore((state) => state.setRevealProgress);
  const focusStrength = useOrbStore((state) => state.focusStrength);
  const prefersReducedMotion = usePrefersReducedMotion();
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const isLocked = focusStrength > 0.05;

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const triggerElement = scrollRootSelector
      ? document.querySelector(scrollRootSelector) ?? document.body
      : document.body;

    const getEndDistance = () => {
      if (revealEndSectionId) {
        const endSection = document.querySelector(
          `[data-orb-section="${revealEndSectionId}"]`
        );
        if (endSection instanceof HTMLElement) {
          return endSection.offsetTop;
        }
      }

      return Math.round(window.innerHeight * FALLBACK_REVEAL_RATIO);
    };

    scrollTriggerRef.current?.kill();
    scrollTriggerRef.current = null;

    if (prefersReducedMotion) {
      setRevealProgress(1);
      return;
    }

    const scrollTrigger = ScrollTrigger.create({
      trigger: triggerElement,
      start: "top top",
      end: () => `+=${Math.max(1, getEndDistance())}`,
      scrub: true,
      onUpdate: (self) => {
        setRevealProgress(self.progress);
      },
    });

    scrollTriggerRef.current = scrollTrigger;
    setRevealProgress(scrollTrigger.progress);

    return () => {
      scrollTrigger.kill();
      scrollTriggerRef.current = null;
    };
  }, [prefersReducedMotion, revealEndSectionId, scrollRootSelector, setRevealProgress]);

  useEffect(() => {
    const scrollTrigger = scrollTriggerRef.current;
    if (!scrollTrigger) {
      return;
    }

    if (isLocked) {
      scrollTrigger.disable(false);
      return;
    }

    scrollTrigger.enable(false);
    scrollTrigger.refresh();
  }, [isLocked]);
}

