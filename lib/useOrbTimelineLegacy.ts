"use client";

import type { RefObject } from "react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Camera, Group } from "three";
import type { Project } from "@/data/projects";
import { useOrbStore } from "@/lib/useOrbStore";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type Rotation = { x: number; y: number; z: number };

type LabelProgress = {
  id: string;
  progress: number;
};

type UseOrbTimelineLegacyOptions = {
  groupRef: RefObject<Group | null>;
  camera: Camera;
  isMobile: boolean;
  projects: Project[];
  scrollRootSelector?: string;
};

const DEG_TO_RAD = Math.PI / 180;

const defaultRotation: Rotation = { x: 0, y: 0, z: 0 };

const zoomSettings = {
  desktop: { baseZ: 7.6, focusZ: 5.8 },
  mobile: { baseZ: 11.2, focusZ: 8.5 },
};

const timelineDurations = {
  zoomOut: 0.75,
  rotate: 1.0,
  zoomIn: 0.85,
};

const focusThresholds = {
  show: 0.2,
  focused: 0.65,
};

const scrollSettle = {
  velocity: 1400,
  suppressFocusVelocity: 900,
  delay: 0.28,
  cooldown: 0.95,
  minDistance: 0.03,
  jumpThreshold: 2200,
  maxSkip: 2,
};

function getProjectRotation(project: Project): Rotation {
  return {
    x: project.lat * DEG_TO_RAD,
    y: -project.lon * DEG_TO_RAD,
    z: 0,
  };
}

function getLabelProgresses(timeline: gsap.core.Timeline): LabelProgress[] {
  const duration = timeline.duration() || 1;

  return Object.entries(timeline.labels).map(([id, time]) => ({
    id,
    progress: time / duration,
  }));
}

function getFocusRange(labelProgresses: LabelProgress[]) {
  if (labelProgresses.length < 2) {
    return 0.2;
  }

  const sorted = [...labelProgresses]
    .map((entry) => entry.progress)
    .sort((a, b) => a - b);
  let minDistance = 1;

  for (let index = 1; index < sorted.length; index += 1) {
    minDistance = Math.min(minDistance, sorted[index] - sorted[index - 1]);
  }

  return Math.max(0.05, minDistance * 0.35);
}

function findNearestLabel(labelProgresses: LabelProgress[], progress: number) {
  let nearest: { id: string; distance: number } | null = null;

  for (const entry of labelProgresses) {
    const distance = Math.abs(entry.progress - progress);

    if (!nearest || distance < nearest.distance) {
      nearest = { id: entry.id, distance };
    }
  }

  return nearest;
}

function getOrderedIds(labelProgresses: LabelProgress[]) {
  return [...labelProgresses]
    .sort((a, b) => a.progress - b.progress)
    .map((entry) => entry.id);
}

function findIndex(ids: string[], id: string | null) {
  if (!id) return -1;
  return ids.indexOf(id);
}

function clampIndex(index: number, length: number) {
  return Math.max(0, Math.min(length - 1, index));
}

export function useOrbTimelineLegacy({
  groupRef,
  camera,
  isMobile,
  projects,
  scrollRootSelector = "#orb-scroll",
}: UseOrbTimelineLegacyOptions) {
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const labelProgressRef = useRef<LabelProgress[]>([]);
  const labelMapRef = useRef<Map<string, number>>(new Map());
  const orderedIdsRef = useRef<string[]>([]);
  const focusRangeRef = useRef(0.18);
  const lastHoverRef = useRef<string | null>(null);
  const lastSelectedRef = useRef<string | null>(null);
  const lastFocusedRef = useRef(false);
  const lastStrengthRef = useRef(0);
  const lastNearestRef = useRef<string | null>(null);
  const lastDistanceRef = useRef(1);
  const lastVelocityRef = useRef(0);
  const isFastScrollRef = useRef(false);
  const fastScrollAlphaRef = useRef(0);
  const fastScrollTweenRef = useRef<gsap.core.Tween | null>(null);
  const isSettlingRef = useRef(false);
  const settleTweenRef = useRef<gsap.core.Tween | null>(null);

  const hoverProject = useOrbStore((state) => state.hoverProject);
  const selectProject = useOrbStore((state) => state.selectProject);
  const setFocused = useOrbStore((state) => state.setFocused);
  const setFocusStrength = useOrbStore((state) => state.setFocusStrength);
  const prefersReducedMotion = usePrefersReducedMotion();

  const zoomTargets = useMemo(
    () => (isMobile ? zoomSettings.mobile : zoomSettings.desktop),
    [isMobile]
  );

  const updateFocusState = useCallback(
    (id: string | null, strength: number) => {
      const clampedStrength = Math.max(0, Math.min(1, strength));
      const nextSelected =
        id && clampedStrength > focusThresholds.show ? id : null;
      const nextFocused = clampedStrength > focusThresholds.focused;

      if (id !== lastHoverRef.current) {
        hoverProject(id);
        lastHoverRef.current = id;
      }

      if (nextSelected !== lastSelectedRef.current) {
        selectProject(nextSelected);
        lastSelectedRef.current = nextSelected;
      }

      if (nextFocused !== lastFocusedRef.current) {
        setFocused(nextFocused);
        lastFocusedRef.current = nextFocused;
      }

      if (Math.abs(clampedStrength - lastStrengthRef.current) > 0.01) {
        setFocusStrength(clampedStrength);
        lastStrengthRef.current = clampedStrength;
      }
    },
    [hoverProject, selectProject, setFocusStrength, setFocused]
  );

  useEffect(() => {
    const group = groupRef.current;
    if (!group || projects.length === 0) {
      return;
    }

    lastHoverRef.current = null;
    lastSelectedRef.current = null;
    lastFocusedRef.current = false;
    lastStrengthRef.current = -1;
    labelProgressRef.current = [];
    labelMapRef.current = new Map();
    lastNearestRef.current = null;
    lastDistanceRef.current = 1;
    lastVelocityRef.current = 0;
    isFastScrollRef.current = false;
    fastScrollAlphaRef.current = 0;
    fastScrollTweenRef.current?.kill();
    fastScrollTweenRef.current = null;
    isSettlingRef.current = false;
    settleTweenRef.current?.kill();
    settleTweenRef.current = null;

    const { baseZ, focusZ } = zoomTargets;

    if (prefersReducedMotion) {
      const firstProject = projects[0];
      const rotation = firstProject
        ? getProjectRotation(firstProject)
        : defaultRotation;
      gsap.set(group.rotation, rotation);
      gsap.set(camera.position, { z: baseZ });
      camera.lookAt(0, 0, 0);
      updateFocusState(null, 0);
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: "power2.inOut" },
      });

      gsap.set(group.rotation, defaultRotation);
      gsap.set(camera.position, { z: baseZ });
      camera.lookAt(0, 0, 0);

      const rotations = projects.map((project) => ({
        id: project.id,
        rotation: getProjectRotation(project),
      }));

      const setFastScrollState = (isFast: boolean) => {
        if (isFastScrollRef.current === isFast) {
          return;
        }

        isFastScrollRef.current = isFast;
        fastScrollTweenRef.current?.kill();
        fastScrollTweenRef.current = gsap.to(fastScrollAlphaRef, {
          current: isFast ? 1 : 0,
          duration: isFast ? 0.18 : 0.28,
          ease: "power2.out",
        });
      };

      rotations.forEach((entry, index) => {
        if (index > 0) {
          timeline.to(camera.position, {
            z: baseZ,
            duration: timelineDurations.zoomOut,
          });
        }

        timeline.to(
          group.rotation,
          {
            ...entry.rotation,
            duration: timelineDurations.rotate,
          },
          index === 0 ? ">" : "<"
        );

        timeline.to(
          camera.position,
          { z: focusZ, duration: timelineDurations.zoomIn },
          "<"
        );
        timeline.addLabel(entry.id, timeline.duration());
      });

      timelineRef.current = timeline;

      const labelProgresses = getLabelProgresses(timeline);
      labelProgressRef.current = labelProgresses;
      labelMapRef.current = new Map(
        labelProgresses.map((entry) => [entry.id, entry.progress])
      );
      orderedIdsRef.current = getOrderedIds(labelProgresses);
      focusRangeRef.current = getFocusRange(labelProgresses);

      const triggerElement = scrollRootSelector
        ? document.querySelector(scrollRootSelector) ?? document.body
        : document.body;

      const scrollTrigger = ScrollTrigger.create({
        animation: timeline,
        trigger: triggerElement,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.4,
        onUpdate: (self) => {
          const progress = timeline.progress();
          const nearest = findNearestLabel(
            labelProgressRef.current,
            progress
          );

          if (!nearest) {
            updateFocusState(null, 0);
            return;
          }

          const velocity = Math.abs(self.getVelocity());
          lastNearestRef.current = nearest.id;
          lastDistanceRef.current = nearest.distance;
          lastVelocityRef.current = velocity;

          const shouldFast = velocity > scrollSettle.suppressFocusVelocity;
          setFastScrollState(shouldFast);

          const fastAlpha = fastScrollAlphaRef.current;
          if (fastAlpha > 0.001) {
            const timelineZ = camera.position.z;
            camera.position.z = gsap.utils.interpolate(
              timelineZ,
              baseZ,
              fastAlpha
            );
          }

          if (shouldFast) {
            updateFocusState(null, 0);
            return;
          }

          const rawStrength = 1 - nearest.distance / focusRangeRef.current;
          const easedStrength = Math.pow(Math.max(0, rawStrength), 0.5);
          const adjustedStrength = easedStrength * (1 - fastAlpha);
          updateFocusState(nearest.id, adjustedStrength);
        },
        onScrubComplete: () => {
          if (isSettlingRef.current) {
            return;
          }

          setFastScrollState(false);

          const ids = orderedIdsRef.current;
          const currentId = lastNearestRef.current;
          const currentIndex = findIndex(ids, currentId);
          const direction = Math.sign(scrollTrigger.getVelocity()) || 1;

          if (
            lastVelocityRef.current < scrollSettle.velocity ||
            currentIndex === -1
          ) {
            return;
          }

          if (lastDistanceRef.current < scrollSettle.minDistance) {
            return;
          }

          const maxSkip =
            lastVelocityRef.current >= scrollSettle.jumpThreshold
              ? scrollSettle.maxSkip
              : 1;
          const targetIndex = clampIndex(
            currentIndex + direction * maxSkip,
            ids.length
          );
          const targetId = ids[targetIndex];
          const progress = targetId ? labelMapRef.current.get(targetId) : null;

          if (progress === null || progress === undefined) {
            return;
          }

          settleTweenRef.current?.kill();
          settleTweenRef.current = gsap.delayedCall(scrollSettle.delay, () => {
            isSettlingRef.current = true;
            const targetScroll =
              scrollTrigger.start +
              (scrollTrigger.end - scrollTrigger.start) * progress;
            window.scrollTo({
              top: targetScroll,
              behavior: prefersReducedMotion ? "auto" : "smooth",
            });
            settleTweenRef.current = gsap.delayedCall(
              scrollSettle.cooldown,
              () => {
                isSettlingRef.current = false;
              }
            );
          });
        },
      });

      scrollTriggerRef.current = scrollTrigger;
      updateFocusState(null, 0);

      return () => {
        fastScrollTweenRef.current?.kill();
        settleTweenRef.current?.kill();
        scrollTrigger.kill();
        timeline.kill();
      };
    });

    return () => {
      ctx.revert();
      scrollTriggerRef.current = null;
      timelineRef.current = null;
    };
  }, [
    camera,
    groupRef,
    prefersReducedMotion,
    projects,
    scrollRootSelector,
    updateFocusState,
    zoomTargets,
  ]);

  const focusOnProject = useCallback(
    (id: string) => {
      const progress = labelMapRef.current.get(id);
      if (progress === undefined) {
        return;
      }

      const scrollTrigger = scrollTriggerRef.current;

      if (scrollTrigger) {
        const targetScroll =
          scrollTrigger.start + (scrollTrigger.end - scrollTrigger.start) * progress;
        window.scrollTo({
          top: targetScroll,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
        return;
      }

      if (timelineRef.current) {
        timelineRef.current.progress(progress);
      }
    },
    [prefersReducedMotion]
  );

  return { focusOnProject };
}

