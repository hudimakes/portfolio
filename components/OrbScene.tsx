"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useRef } from "react";
import type { Group } from "three";
import Orb from "@/components/Orb";
import { useIsMobile } from "@/lib/useIsMobile";
import ProjectMarker from "@/components/ProjectMarker";
import { projects } from "@/data/projects";
import { useOrbDrag } from "@/lib/useOrbDrag";
import { useOrbFocus } from "@/lib/useOrbFocus";
import { useOrbNodeProjections } from "@/lib/useOrbNodeProjections";
import { useOrbTimeline } from "@/lib/useOrbTimeline";

type OrbSceneProps = {
  scrollRootSelector?: string;
};

type SceneContentsProps = {
  scrollRootSelector?: string;
};

function SceneContents({ scrollRootSelector }: SceneContentsProps) {
  const scrollGroupRef = useRef<Group | null>(null);
  const dragGroupRef = useRef<Group | null>(null);
  const focusGroupRef = useRef<Group | null>(null);
  const { size, camera } = useThree();
  const isMobile = size.width < 768;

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
        <SceneContents scrollRootSelector={scrollRootSelector} />
      </Suspense>
    </Canvas>
  );
}
