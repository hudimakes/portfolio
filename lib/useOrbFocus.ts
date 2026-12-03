"use client";

import type { RefObject } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import type { Camera, Group, Quaternion } from "three";
import { Quaternion as ThreeQuaternion, Vector3 } from "three";
import type { Project } from "@/data/projects";
import { latLonToVector3 } from "@/lib/latLonToVector3";
import { useOrbStore } from "@/lib/useOrbStore";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type UseOrbFocusOptions = {
  focusRef: RefObject<Group | null>;
  camera: Camera;
  isMobile: boolean;
  projects: Project[];
  enabled?: boolean;
  radius?: number;
};

const zoomSettings = {
  desktop: { introZ: 11.2, baseZ: 6.4, focusZ: 4.6 },
  mobile: { introZ: 10, baseZ: 10, focusZ: 7.3 },
};

const focusDurations = {
  zoom: 0.85,
  rotation: 0.95,
  strength: 0.95,
};

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function getIdentityQuaternion() {
  return new ThreeQuaternion(0, 0, 0, 1);
}

export function useOrbFocus({
  focusRef,
  camera,
  isMobile,
  projects,
  enabled = true,
  radius = 1.08,
}: UseOrbFocusOptions) {
  const selectedProjectId = useOrbStore((state) => state.selectedProjectId);
  const focusStrength = useOrbStore((state) => state.focusStrength);
  const isScrollLocked = enabled && focusStrength > 0.05;
  const revealProgress = useOrbStore((state) => state.revealProgress);
  const setFocused = useOrbStore((state) => state.setFocused);
  const setFocusStrength = useOrbStore((state) => state.setFocusStrength);
  const prefersReducedMotion = usePrefersReducedMotion();

  const zoomTargets = useMemo(
    () => (isMobile ? zoomSettings.mobile : zoomSettings.desktop),
    [isMobile]
  );
  const restZ = useMemo(() => {
    const clampedReveal = clamp01(revealProgress);
    return zoomTargets.introZ + (zoomTargets.baseZ - zoomTargets.introZ) * clampedReveal;
  }, [revealProgress, zoomTargets.baseZ, zoomTargets.introZ]);

  const localVectors = useMemo(() => {
    const map = new Map<string, Vector3>();
    for (const project of projects) {
      map.set(project.id, latLonToVector3(project.lat, project.lon, radius).normalize());
    }
    return map;
  }, [projects, radius]);

  const zoomTweenRef = useRef<gsap.core.Tween | null>(null);
  const focusTweenRef = useRef<gsap.core.Tween | null>(null);
  const strengthTweenRef = useRef<gsap.core.Tween | null>(null);
  const strengthRef = useRef({ value: 0 });
  const didInitRef = useRef(false);

  const parentQuat = useMemo(() => new ThreeQuaternion(), []);
  const invParentQuat = useMemo(() => new ThreeQuaternion(), []);
  const cameraDir = useMemo(() => new Vector3(), []);
  const targetDirParent = useMemo(() => new Vector3(), []);
  const targetQuat = useMemo(() => new ThreeQuaternion(), []);
  const startQuat = useMemo(() => new ThreeQuaternion(), []);

  useLayoutEffect(() => {
    if (didInitRef.current) {
      return;
    }

    didInitRef.current = true;
    strengthRef.current.value = 0;
    setFocusStrength(0);
    setFocused(false);
    gsap.set(camera.position, { z: restZ });
  }, [camera.position, setFocusStrength, setFocused, restZ]);

  useEffect(() => {
    return () => {
      zoomTweenRef.current?.kill();
      focusTweenRef.current?.kill();
      strengthTweenRef.current?.kill();
    };
  }, []);

  useEffect(() => {
    const focused = Boolean(selectedProjectId);
    setFocused(focused);

    const nextZ = focused ? zoomTargets.focusZ : restZ;

    zoomTweenRef.current?.kill();
    zoomTweenRef.current = gsap.to(camera.position, {
      z: nextZ,
      duration: prefersReducedMotion ? 0 : focusDurations.zoom,
      ease: "power2.inOut",
    });

    strengthTweenRef.current?.kill();
    const nextStrength = focused ? 1 : 0;
    strengthTweenRef.current = gsap.to(strengthRef.current, {
      value: nextStrength,
      duration: prefersReducedMotion ? 0 : focusDurations.strength,
      ease: "power2.inOut",
      onUpdate: () => {
        setFocusStrength(clamp01(strengthRef.current.value));
      },
    });

    const focusGroup = focusRef.current;
    if (!focusGroup) {
      return;
    }

    focusTweenRef.current?.kill();

    if (!selectedProjectId || prefersReducedMotion) {
      if (prefersReducedMotion) {
        focusGroup.quaternion.copy(getIdentityQuaternion());
      } else {
        focusTweenRef.current = gsap.to(focusGroup.quaternion, {
          x: 0,
          y: 0,
          z: 0,
          w: 1,
          duration: focusDurations.rotation,
          ease: "power2.inOut",
          onUpdate: () => {
            focusGroup.quaternion.normalize();
          },
        });
      }

      return;
    }

    const localVector = localVectors.get(selectedProjectId);
    if (!localVector) {
      return;
    }

    cameraDir.copy(camera.position).normalize();
    focusGroup.parent?.getWorldQuaternion(parentQuat as Quaternion);
    invParentQuat.copy(parentQuat).invert();
    targetDirParent.copy(cameraDir).applyQuaternion(invParentQuat).normalize();

    targetQuat.setFromUnitVectors(localVector, targetDirParent).normalize();
    startQuat.copy(focusGroup.quaternion);

    const tweenProgress = { t: 0 };
    focusTweenRef.current = gsap.to(tweenProgress, {
      t: 1,
      duration: focusDurations.rotation,
      ease: "power2.inOut",
      onUpdate: () => {
        focusGroup.quaternion.slerpQuaternions(startQuat, targetQuat, tweenProgress.t);
      },
    });
  }, [
    cameraDir,
    camera.position,
    focusRef,
    invParentQuat,
    localVectors,
    parentQuat,
    prefersReducedMotion,
    selectedProjectId,
    restZ,
    setFocusStrength,
    setFocused,
    startQuat,
    targetDirParent,
    targetQuat,
    zoomTargets.focusZ,
  ]);

  useEffect(() => {
    if (selectedProjectId) {
      return;
    }

    const zoomTween = zoomTweenRef.current;
    if (zoomTween && zoomTween.totalProgress() < 1) {
      return;
    }

    gsap.set(camera.position, { z: restZ });
  }, [camera.position, restZ, selectedProjectId]);

  useEffect(() => {
    if (!isScrollLocked) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [enabled, isScrollLocked]);
}
