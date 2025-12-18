"use client";

import { useGLTF } from "@react-three/drei";

type OrbProps = {
  scale?: number;
};

export default function Orb({ scale = 0.65 }: OrbProps) {
  const { scene } = useGLTF("/models/orb.glb");

  return <primitive object={scene} scale={scale} />;
}

useGLTF.preload("/models/orb.glb");
