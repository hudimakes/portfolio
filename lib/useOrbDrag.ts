"use client";

import type { RefObject } from "react";
import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import type { Group } from "three";
import { useOrbStore } from "@/lib/useOrbStore";

type UseOrbDragOptions = {
  groupRef: RefObject<Group | null>;
  sensitivity?: number;
  clampX?: readonly [number, number];
};

const DEFAULT_CLAMP_X = [-1.25, 1.25] as const;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function useOrbDrag({
  groupRef,
  sensitivity = 0.0055,
  clampX = DEFAULT_CLAMP_X,
}: UseOrbDragOptions) {
  const element = useThree((state) => state.gl.domElement);
  const isLocked = useOrbStore((state) => Boolean(state.selectedProjectId) || state.focusStrength > 0.05);
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const stopDragging = () => {
      isDraggingRef.current = false;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (isLocked) return;
      if (event.pointerType !== "mouse") return;

      const group = groupRef.current;
      if (!group) return;

      isDraggingRef.current = true;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      element.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isDraggingRef.current) return;
      if (isLocked) {
        stopDragging();
        return;
      }

      const group = groupRef.current;
      if (!group) return;

      const dx = event.clientX - lastPointerRef.current.x;
      const dy = event.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };

      group.rotation.y += dx * sensitivity;
      group.rotation.x = clamp(
        group.rotation.x + dy * sensitivity,
        clampX[0],
        clampX[1]
      );
    };

    const handlePointerUp = (event: PointerEvent) => {
      stopDragging();
      if (element.hasPointerCapture(event.pointerId)) {
        element.releasePointerCapture(event.pointerId);
      }
    };

    element.addEventListener("pointerdown", handlePointerDown);
    element.addEventListener("pointermove", handlePointerMove);
    element.addEventListener("pointerup", handlePointerUp);
    element.addEventListener("pointercancel", handlePointerUp);
    element.addEventListener("lostpointercapture", stopDragging);

    return () => {
      stopDragging();
      element.removeEventListener("pointerdown", handlePointerDown);
      element.removeEventListener("pointermove", handlePointerMove);
      element.removeEventListener("pointerup", handlePointerUp);
      element.removeEventListener("pointercancel", handlePointerUp);
      element.removeEventListener("lostpointercapture", stopDragging);
    };
  }, [clampX, element, groupRef, isLocked, sensitivity]);

  return isDraggingRef;
}
