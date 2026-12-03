"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import { useOrbStore } from "@/lib/useOrbStore";

const IDLE_DELAY_SECONDS = 1.5;
const RAMP_SECONDS = 1.25;
const RADIANS_PER_SECOND = Math.PI / 90;
const FULL_TURN = 2 * Math.PI;
const MAX_FRAME_GAP_SECONDS = 0.25;

type Options = {
  groupRef: RefObject<Group | null>;
  isDragging: RefObject<boolean>;
  enabled: boolean;
};

export function useOrbIdleRotation({ groupRef, isDragging, enabled }: Options) {
  const elapsed = useRef(0);
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    const reset = () => { elapsed.current = 0; };
    reset();
    if (!enabled) return;

    window.addEventListener("scroll", reset, { passive: true });
    window.addEventListener("wheel", reset, { passive: true });
    canvas.addEventListener("pointerdown", reset, { passive: true });
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("scroll", reset);
      window.removeEventListener("wheel", reset);
      canvas.removeEventListener("pointerdown", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [canvas, enabled]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!enabled || !group) return;

    const { selectedProjectId, focusStrength } = useOrbStore.getState();
    if (
      document.hidden ||
      delta > MAX_FRAME_GAP_SECONDS ||
      isDragging.current ||
      selectedProjectId ||
      focusStrength > 0.05
    ) {
      elapsed.current = 0;
      return;
    }

    elapsed.current += delta;
    const idleTime = elapsed.current - IDLE_DELAY_SECONDS;
    if (idleTime <= 0) return;

    const speedScale = Math.min(idleTime / RAMP_SECONDS, 1);
    const step = Math.min(delta, 0.05) * RADIANS_PER_SECOND * speedScale;
    group.rotation.y = (group.rotation.y - step) % FULL_TURN;
  }, -0.5);
}
