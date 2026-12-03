"use client";

import type { RefObject } from "react";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Group } from "three";
import { useOrbStore } from "@/lib/useOrbStore";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type Rotation = { x: number; y: number; z: number };

type UseOrbTimelineOptions = {
  groupRef: RefObject<Group | null>;
  scrollRootSelector?: string;
  turns?: number;
  rotationStartSectionId?: string;
  enabled?: boolean;
};

const defaultRotation: Rotation = { x: 0, y: 0, z: 0 };
const DEFAULT_TURNS = 1;
const FALLBACK_START_RATIO = 0.8;

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function useOrbTimeline({
  groupRef,
  scrollRootSelector = "#orb-scroll",
  turns = DEFAULT_TURNS,
  rotationStartSectionId,
  enabled = true,
}: UseOrbTimelineOptions) {
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const hasInitialized = useRef(false);
  const prefersReducedMotion = usePrefersReducedMotion();
  const focusStrength = useOrbStore((state) => state.focusStrength);
  const isLocked = focusStrength > 0.05;

  useEffect(() => {
    const group = groupRef.current;
    if (!group || !enabled) {
      return;
    }

    scrollTriggerRef.current?.kill();
    scrollTriggerRef.current = null;

    gsap.registerPlugin(ScrollTrigger);

    if (prefersReducedMotion) {
      gsap.set(group.rotation, defaultRotation);
      return;
    }

    const triggerElement = scrollRootSelector
      ? document.querySelector(scrollRootSelector) ?? document.body
      : document.body;

    const getStartDistance = () => {
      if (rotationStartSectionId) {
        const startSection = document.querySelector(
          `[data-orb-section="${rotationStartSectionId}"]`
        );
        if (startSection instanceof HTMLElement) {
          return startSection.offsetTop;
        }
      }

      return Math.round(window.innerHeight * FALLBACK_START_RATIO);
    };

    const setRotationY = gsap.quickTo(group.rotation, "y", {
      duration: 0.35,
      ease: "power2.out",
    });
    let didSyncRotation = hasInitialized.current;
    hasInitialized.current = true;

    const syncRotation = (trigger: ScrollTrigger) => {
      const startScroll = trigger.start + getStartDistance();
      const distance = Math.max(1, trigger.end - startScroll);
      const progress = clamp01((trigger.scroll() - startScroll) / distance);
      // Follow increasing project longitudes in their display order.
      const targetRotation = -progress * turns * Math.PI * 2;

      if (!didSyncRotation) {
        didSyncRotation = true;
        group.rotation.y = targetRotation;
        return;
      }

      setRotationY(targetRotation);
    };

    const scrollTrigger = ScrollTrigger.create({
      trigger: triggerElement,
      start: "top top",
      end: "bottom bottom",
      onUpdate: syncRotation,
      onRefresh: syncRotation,
    });

    scrollTriggerRef.current = scrollTrigger;
    syncRotation(scrollTrigger);

    return () => {
      scrollTrigger.kill();
      setRotationY.tween.kill();
      scrollTriggerRef.current = null;
    };
  }, [
    enabled,
    groupRef,
    prefersReducedMotion,
    rotationStartSectionId,
    scrollRootSelector,
    turns,
  ]);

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
