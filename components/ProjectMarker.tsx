"use client";

import { Billboard } from "@react-three/drei";
import { useMemo } from "react";
import type { Project } from "@/data/projects";
import { latLonToVector3 } from "@/lib/latLonToVector3";
import { useOrbStore } from "@/lib/useOrbStore";

type ProjectMarkerProps = {
  project: Project;
  radius?: number;
  onSelect?: (id: string) => void;
};

export default function ProjectMarker({
  project,
  radius = 1.08,
  onSelect,
}: ProjectMarkerProps) {
  const position = useMemo(
    () => latLonToVector3(project.lat, project.lon, radius),
    [project.lat, project.lon, radius]
  );

  const hoveredProjectId = useOrbStore((state) => state.hoveredProjectId);
  const selectedProjectId = useOrbStore((state) => state.selectedProjectId);
  const hoverProject = useOrbStore((state) => state.hoverProject);

  const isActive =
    hoveredProjectId === project.id || selectedProjectId === project.id;

  return (
    <group position={position}>
      <Billboard>
        <group
          onPointerOver={(event) => {
            event.stopPropagation();
            hoverProject(project.id);
          }}
          onPointerOut={(event) => {
            event.stopPropagation();
            hoverProject(null);
          }}
          onClick={(event) => {
            event.stopPropagation();
            onSelect?.(project.id);
          }}
          scale={isActive ? 1.2 : 1}
        >
          <mesh>
            <sphereGeometry args={[0.03, 18, 18]} />
            <meshStandardMaterial
              color={isActive ? "#e9fbff" : "#f8fbff"}
              emissive={isActive ? "#7fe8ff" : "#3aa6ff"}
              emissiveIntensity={isActive ? 1.6 : 0.6}
              roughness={0.3}
              metalness={0.2}
            />
          </mesh>
          <mesh>
            <ringGeometry args={[0.05, 0.08, 32]} />
            <meshBasicMaterial
              color={isActive ? "#7fe8ff" : "#77bff5"}
              transparent
              opacity={isActive ? 0.8 : 0.35}
              depthWrite={false}
            />
          </mesh>
        </group>
      </Billboard>
    </group>
  );
}
