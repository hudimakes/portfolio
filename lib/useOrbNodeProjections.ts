"use client";

import type { RefObject } from "react";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import { Vector3 } from "three";
import type { Project } from "@/data/projects";
import { latLonToVector3 } from "@/lib/latLonToVector3";
import { useOrbStore } from "@/lib/useOrbStore";

type UseOrbNodeProjectionsOptions = {
  worldRef: RefObject<Group | null>;
  projects: Project[];
  radius?: number;
};

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function useOrbNodeProjections({
  worldRef,
  projects,
  radius = 1.08,
}: UseOrbNodeProjectionsOptions) {
  const setNodeProjections = useOrbStore((state) => state.setNodeProjections);
  const setCanvasSize = useOrbStore((state) => state.setCanvasSize);
  const { camera, size } = useThree();

  const localPositions = useMemo(() => {
    const positions = new Map<string, Vector3>();

    for (const project of projects) {
      positions.set(project.id, latLonToVector3(project.lat, project.lon, radius));
    }

    return positions;
  }, [projects, radius]);

  const lastSizeRef = useRef({ width: 0, height: 0 });
  const worldPosition = useMemo(() => new Vector3(), []);
  const projected = useMemo(() => new Vector3(), []);
  const centerProjected = useMemo(() => new Vector3(), []);
  const cameraDir = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const world = worldRef.current;
    if (!world) {
      return;
    }

    const nextWidth = Math.round(size.width);
    const nextHeight = Math.round(size.height);
    if (
      nextWidth !== lastSizeRef.current.width ||
      nextHeight !== lastSizeRef.current.height
    ) {
      lastSizeRef.current = { width: nextWidth, height: nextHeight };
      setCanvasSize({ width: nextWidth, height: nextHeight });
    }

    cameraDir.copy(camera.position).normalize();

    const nextProjections: Record<
      string,
      { x: number; y: number; depth: number; isBehind: boolean }
    > = {};

    centerProjected.set(0, 0, 0).project(camera);
    const orbCenterProjection = {
      x: (centerProjected.x * 0.5 + 0.5) * nextWidth,
      y: (-centerProjected.y * 0.5 + 0.5) * nextHeight,
    };

    for (const project of projects) {
      const localPosition = localPositions.get(project.id);
      if (!localPosition) continue;

      worldPosition.copy(localPosition).applyMatrix4(world.matrixWorld);
      projected.copy(worldPosition).project(camera);

      const x = (projected.x * 0.5 + 0.5) * nextWidth;
      const y = (-projected.y * 0.5 + 0.5) * nextHeight;

      const facing = worldPosition.dot(cameraDir) / (worldPosition.length() || 1);
      const depth = clamp01((facing + 1) * 0.5);

      nextProjections[project.id] = {
        x,
        y,
        depth,
        isBehind: facing < 0,
      };
    }

    setNodeProjections(nextProjections, orbCenterProjection);
  });
}
