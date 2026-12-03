"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { gsap } from "gsap";
import { usePathname } from "next/navigation";
import { Component, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import type { RefObject } from "react";
import type { Group } from "three";
import { Quaternion } from "three";
import Orb from "@/components/Orb";
import { OrbSoundContext } from "@/components/OrbAudio";
import { useIsMobile } from "@/lib/useIsMobile";
import ProjectMarker from "@/components/ProjectMarker";
import { projects } from "@/data/projects";
import { useOrbDrag } from "@/lib/useOrbDrag";
import { useOrbFocus } from "@/lib/useOrbFocus";
import { useOrbIdleRotation } from "@/lib/useOrbIdleRotation";
import { useOrbNodeProjections } from "@/lib/useOrbNodeProjections";
import { useOrbStore } from "@/lib/useOrbStore";
import { useOrbTimeline } from "@/lib/useOrbTimeline";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const CAMERA_FOV = 45;
const HALF_VERTICAL_FOV = (CAMERA_FOV * Math.PI) / 360;
const ORB_CLEARANCE = (19 * Math.PI) / 180;
const ABOUT_TURN_SECONDS = 0.95;
const ORB_RETURN_FADE_DELAY_MS = ABOUT_TURN_SECONDS * 1000 - 250;
const ORB_RETURN_FADE_DURATION_MS = 2000;

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

type SceneContentsProps = {
  isAbout: boolean;
  onRotationSpeed?: (radiansPerSecond: number) => void;
};

function AboutCamera({ isAbout, isClosing, reducedMotion }: { isAbout: boolean; isClosing: boolean; reducedMotion: boolean }) {
  const turnTowardAbout = isAbout && !isClosing;
  const pan = useRef({ progress: turnTowardAbout ? 1 : 0 });

  useLayoutEffect(() => {
    const tween = gsap.to(pan.current, {
      progress: turnTowardAbout ? 1 : 0,
      duration: reducedMotion ? 0 : ABOUT_TURN_SECONDS,
      ease: "power2.inOut",
    });
    return () => { tween.kill(); };
  }, [turnTowardAbout, reducedMotion]);

  useFrame(({ camera, size }) => {
    if (!size.width || !size.height) return;

    const isMobile = size.width < 768;
    const halfHorizontalFov = Math.atan(Math.tan(HALF_VERTICAL_FOV) * (size.width / size.height));
    // Turn past the edge of the frustum by enough to clear the whole orb.
    const pitch = isMobile ? -pan.current.progress * (HALF_VERTICAL_FOV + ORB_CLEARANCE) : 0;
    const yaw = isMobile ? 0 : -pan.current.progress * (halfHorizontalFov + ORB_CLEARANCE);
    if (camera.rotation.x === pitch && camera.rotation.y === yaw) return;

    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld();
  }, -1);

  return null;
}

function OrbRotationAudio({
  groupRef,
  onRotationSpeed,
}: {
  groupRef: RefObject<Group | null>;
  onRotationSpeed: (radiansPerSecond: number) => void;
}) {
  const rotation = useMemo(
    () => ({ current: new Quaternion(), previous: new Quaternion(), view: new Quaternion() }),
    [],
  );
  const hasSample = useRef(false);

  useFrame(({ camera }, delta) => {
    const group = groupRef.current;
    if (!group) return;

    // Use the orb's orientation in view space so camera turns also drive the movement layer.
    group.getWorldQuaternion(rotation.current);
    rotation.current.premultiply(rotation.view.copy(camera.quaternion).invert());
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

function SceneContents({ isAbout, onRotationSpeed }: SceneContentsProps) {
  const scrollGroupRef = useRef<Group | null>(null);
  const idleGroupRef = useRef<Group | null>(null);
  const dragGroupRef = useRef<Group | null>(null);
  const focusGroupRef = useRef<Group | null>(null);
  const { size, camera } = useThree();
  const isMobile = size.width < 768;
  const prefersReducedMotion = usePrefersReducedMotion();
  const isAboutClosing = useOrbStore((state) => state.isAboutClosing);

  useOrbTimeline({
    groupRef: scrollGroupRef,
    rotationStartSectionId: "intro",
    enabled: !isAbout,
  });
  const isDragging = useOrbDrag({ groupRef: dragGroupRef });
  useOrbIdleRotation({
    groupRef: idleGroupRef,
    isDragging,
    enabled: !isAbout && !prefersReducedMotion,
  });
  useOrbFocus({ focusRef: focusGroupRef, camera, isMobile, projects, enabled: !isAbout });
  useOrbNodeProjections({ worldRef: focusGroupRef, projects });

  return (
    <group ref={scrollGroupRef}>
      <AboutCamera isAbout={isAbout} isClosing={isAboutClosing} reducedMotion={prefersReducedMotion} />
      <group ref={idleGroupRef}>
        <group ref={dragGroupRef}>
          <group ref={focusGroupRef}>
            <Orb />
            {onRotationSpeed && !prefersReducedMotion && (
              <OrbRotationAudio groupRef={focusGroupRef} onRotationSpeed={onRotationSpeed} />
            )}
            {!isAbout && projects.map((project) => (
              <ProjectMarker key={project.id} project={project} />
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

export default function OrbScene() {
  const pathname = usePathname();
  const isAbout = pathname === "/about";
  const isProjectPage = projects.some(
    ({ id, detail }) => detail && pathname === `/projects/${id}`
  );
  const isImmersivePage = isAbout || isProjectPage;
  const previousPathname = useRef(pathname);
  const sceneRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const onRotationSpeed = useContext(OrbSoundContext)?.updateRotationSpeed;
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

  useLayoutEffect(() => {
    const scene = sceneRef.current;
    const enteredFromHome = isImmersivePage && previousPathname.current === "/";
    const returnedToHome =
      pathname === "/" &&
      (previousPathname.current === "/about" ||
        projects.some(({ id, detail }) => detail && previousPathname.current === `/projects/${id}`));
    previousPathname.current = pathname;
    if (!scene || (!enteredFromHome && !returnedToHome)) return;

    if (prefersReducedMotion) return;

    scene.setAttribute("data-about-turn", "");
    if (returnedToHome) scene.setAttribute("data-orb-return", "");
    if (isAbout && enteredFromHome) scene.setAttribute("data-about-enter", "");
    const finishTurn = window.setTimeout(
      () => scene.removeAttribute("data-about-turn"),
      returnedToHome ? ORB_RETURN_FADE_DELAY_MS : ABOUT_TURN_SECONDS * 1000
    );
    const finishReturnFade = returnedToHome
      ? window.setTimeout(
          () => scene.removeAttribute("data-orb-return"),
          ORB_RETURN_FADE_DELAY_MS + ORB_RETURN_FADE_DURATION_MS
        )
      : null;
    return () => {
      window.clearTimeout(finishTurn);
      if (finishReturnFade !== null) window.clearTimeout(finishReturnFade);
      scene.removeAttribute("data-about-turn");
      scene.removeAttribute("data-about-enter");
      scene.removeAttribute("data-orb-return");
    };
  }, [isAbout, isImmersivePage, pathname, prefersReducedMotion]);

  useEffect(() => {
    if (!isImmersivePage) return;

    const orb = useOrbStore.getState();
    if (orb.selectedProjectId) orb.selectProject(null);
    if (orb.hoveredProjectId) orb.hoverProject(null);
  }, [isImmersivePage]);

  if (pathname !== "/" && !isImmersivePage) return null;

  return (
    <div ref={sceneRef} aria-hidden="true" className="fixed inset-0 bg-[#05080f]">
      <div className="pointer-events-none absolute -left-32 top-8 h-[420px] w-[420px] rounded-full bg-cyan-400/20 blur-[140px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[480px] w-[480px] rounded-full bg-sky-500/20 blur-[160px]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_transparent_45%)]" />
      <SceneErrorBoundary>
        <Canvas
          className={isImmersivePage ? "h-full w-full" : "h-full w-full cursor-grab active:cursor-grabbing"}
          style={{ pointerEvents: isImmersivePage ? "none" : "auto" }}
          dpr={deviceDpr}
          gl={glSettings}
          camera={{ position: [0, 0, 11.2], fov: CAMERA_FOV }}
        >
          <ambientLight intensity={0.6} />
          <directionalLight position={[4, 3, 5]} intensity={1.2} />
          <directionalLight position={[-3, -2, -6]} intensity={0.5} color="#6fd2ff" />
          <Suspense fallback={null}>
            <SceneContents isAbout={isImmersivePage} onRotationSpeed={onRotationSpeed} />
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}
