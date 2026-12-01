"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useContext, useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import type { Group } from "three";
import { Quaternion } from "three";
import Orb from "@/components/Orb";
import { OrbMovementSoundContext } from "@/components/OrbAudio";
import { useIsMobile } from "@/lib/useIsMobile";
import ProjectMarker from "@/components/ProjectMarker";
import { projects } from "@/data/projects";
import { useOrbDrag } from "@/lib/useOrbDrag";
import { useOrbFocus } from "@/lib/useOrbFocus";
import { useOrbNodeProjections } from "@/lib/useOrbNodeProjections";
import { useOrbTimeline } from "@/lib/useOrbTimeline";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type OrbSceneProps = {
  scrollRootSelector?: string;
};

type SceneContentsProps = {
  scrollRootSelector?: string;
  onRotationSpeed?: (radiansPerSecond: number) => void;
};

function OrbRotationAudio({
  groupRef,
  onRotationSpeed,
}: {
  groupRef: RefObject<Group | null>;
  onRotationSpeed: (radiansPerSecond: number) => void;
}) {
  const rotation = useMemo(
    () => ({ current: new Quaternion(), previous: new Quaternion() }),
    [],
  );
  const hasSample = useRef(false);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    // The world orientation combines the scroll and project-focus turns.
    group.getWorldQuaternion(rotation.current);
    const speed =
      hasSample.current && delta > 0 && delta < 0.25
        ? rotation.previous.angleTo(rotation.current) / delta
        : 0;
    rotation.previous.copy(rotation.current);
    hasSample.current = true;
    onRotationSpeed(speed);
  });

  useEffect(() => () => onRotationSpeed(0), [onRotationSpeed]);
  return null;
}

function SceneContents({ scrollRootSelector, onRotationSpeed }: SceneContentsProps) {
  const scrollGroupRef = useRef<Group | null>(null);
  const dragGroupRef = useRef<Group | null>(null);
  const focusGroupRef = useRef<Group | null>(null);
  const { size, camera } = useThree();
  const isMobile = size.width < 768;
  const prefersReducedMotion = usePrefersReducedMotion();

  useOrbTimeline({
    groupRef: scrollGroupRef,
    scrollRootSelector,
    rotationStartSectionId: "intro",
  });
  useOrbDrag({ groupRef: dragGroupRef });
  useOrbFocus({ focusRef: focusGroupRef, camera, isMobile, projects });
  useOrbNodeProjections({ worldRef: focusGroupRef, projects });

  return (
    <group ref={scrollGroupRef}>
      <group ref={dragGroupRef}>
        <group ref={focusGroupRef}>
          <Orb />
          {onRotationSpeed && !prefersReducedMotion && (
            <OrbRotationAudio groupRef={focusGroupRef} onRotationSpeed={onRotationSpeed} />
          )}
          {projects.map((project) => (
            <ProjectMarker key={project.id} project={project} />
          ))}
        </group>
      </group>
    </group>
  );
}

export default function OrbScene({ scrollRootSelector }: OrbSceneProps) {
  const isMobile = useIsMobile();
  const onRotationSpeed = useContext(OrbMovementSoundContext);
  const rawDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  const mobileDprCap = 1.35;
  const deviceDpr: [number, number] = isMobile
    ? [1, Math.max(1, Math.min(mobileDprCap, rawDpr))]
    : [1, 1.5];
  const glSettings = {
    antialias: true,
    alpha: true,
    powerPreference: "high-performance" as const,
  };

  return (
    <Canvas
      className="h-full w-full cursor-grab active:cursor-grabbing"
      dpr={deviceDpr}
      gl={glSettings}
      camera={{ position: [0, 0, 11.2], fov: 45 }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 3, 5]} intensity={1.2} />
      <directionalLight position={[-3, -2, -6]} intensity={0.5} color="#6fd2ff" />
      <Suspense fallback={null}>
        <SceneContents
          scrollRootSelector={scrollRootSelector}
          onRotationSpeed={onRotationSpeed}
        />
      </Suspense>
    </Canvas>
  );
}
