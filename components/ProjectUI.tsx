"use client";

import Image from "next/image";
import type { ComponentProps, CSSProperties } from "react";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getSoundHoverHandlers, OrbSoundContext } from "@/components/OrbAudio";
import SoundLink from "@/components/SoundLink";
import { projects } from "@/data/projects";
import { useIsMobile } from "@/lib/useIsMobile";
import { useOrbStore } from "@/lib/useOrbStore";

type Size = { width: number; height: number };
type Point = { x: number; y: number };
type ProjectExitMotion = {
  projectId: string;
  startCenter: Point;
  startOrbCenter: Point;
};

type Rgba = { r: number; g: number; b: number; a: number };

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function clamp01(value: number) {
  return clamp(value, 0, 1);
}

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t;
}

function smoothstep(t: number) {
  const clamped = clamp01(t);
  return clamped * clamped * (3 - 2 * clamped);
}

function mixRgba(from: Rgba, to: Rgba, t: number) {
  const clamped = clamp01(t);
  const r = Math.round(lerp(from.r, to.r, clamped));
  const g = Math.round(lerp(from.g, to.g, clamped));
  const b = Math.round(lerp(from.b, to.b, clamped));
  const a = lerp(from.a, to.a, clamped);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function hexToRgb(hex: string | null | undefined): { r: number; g: number; b: number } | null {
  if (!hex) return null;
  const cleaned = hex.replace("#", "").trim();
  if (cleaned.length === 3) {
    const [r, g, b] = cleaned.split("");
    return {
      r: parseInt(r + r, 16),
      g: parseInt(g + g, 16),
      b: parseInt(b + b, 16),
    };
  }
  if (cleaned.length !== 6) return null;
  const value = parseInt(cleaned, 16);
  if (Number.isNaN(value)) return null;
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

const defaultAccent: Rgba = { r: 127, g: 232, b: 255, a: 1 };

export default function ProjectUI() {
  const playCue = useContext(OrbSoundContext)?.playCue;
  const selectedProjectId = useOrbStore((state) => state.selectedProjectId);
  const lastSelectedProjectId = useOrbStore(
    (state) => state.lastSelectedProjectId
  );
  const focusStrength = useOrbStore((state) => state.focusStrength);
  const selectProject = useOrbStore((state) => state.selectProject);
  const orbCenterProjection = useOrbStore((state) => state.orbCenterProjection);
  const tagMorph = useOrbStore((state) => state.tagMorph);
  const canvasSize = useOrbStore((state) => state.canvasSize);
  const setHomeReturnFocusId = useOrbStore((state) => state.setHomeReturnFocusId);
  const isMobile = useIsMobile();

  const displayProjectId = selectedProjectId ?? lastSelectedProjectId;
  const nodeProjection = useOrbStore((state) =>
    displayProjectId ? state.nodeProjections[displayProjectId] : null
  );
  const displayProject = useMemo(
    () => projects.find((item) => item.id === displayProjectId) ?? null,
    [displayProjectId]
  );

  const normalizedStrength = clamp01(focusStrength);
  const panelOpacity = Math.pow(normalizedStrength, 1.15);
  const isBlocking = normalizedStrength > 0.05;
  const isPanelVisible = Boolean(
    displayProjectId && (selectedProjectId || normalizedStrength > 0.05)
  );
  const isInteractive = normalizedStrength > 0.55;

  const cardRef = useRef<HTMLDivElement | null>(null);
  const [frozenCenter, setFrozenCenter] = useState<{ x: number; y: number } | null>(null);
  const [projectExitMotion, setProjectExitMotion] = useState<ProjectExitMotion | null>(null);
  const [panelSize, setPanelSize] = useState<Size>({ width: 0, height: 0 });
  const [clientViewport, setClientViewport] = useState<Size | null>(null);

  const accent = useMemo<Rgba>(() => {
    const rgb = hexToRgb(displayProject?.themeColor);
    if (!rgb) return defaultAccent;
    return { ...rgb, a: 1 };
  }, [displayProject?.themeColor]);

  const accentCss = `${accent.r}, ${accent.g}, ${accent.b}`;
  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateViewport = () => {
      setClientViewport({ width: window.innerWidth, height: window.innerHeight });
    };

    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => {
      window.removeEventListener("resize", updateViewport);
    };
  }, []);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const measure = () => {
      const nextWidth = card.offsetWidth;
      const nextHeight = card.offsetHeight;
      if (!nextWidth || !nextHeight) return;

      setPanelSize((previous) => {
        if (
          Math.abs(previous.width - nextWidth) < 1 &&
          Math.abs(previous.height - nextHeight) < 1
        ) {
          return previous;
        }

        return { width: nextWidth, height: nextHeight };
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    return () => observer.disconnect();
  }, [displayProjectId, isInteractive, isMobile]);

  const viewportWidth = canvasSize?.width ?? clientViewport?.width ?? 0;
  const viewportHeight = canvasSize?.height ?? clientViewport?.height ?? 0;
  const viewportCenterX = viewportWidth / 2;
  const viewportCenterY = viewportHeight / 2;

  const computedCenter = useMemo(() => {
    if (!viewportWidth || !viewportHeight) {
      return { x: 0, y: 0 };
    }

    if (!displayProjectId) {
      return { x: viewportCenterX, y: viewportCenterY };
    }

    if (isMobile) {
      return {
        x: viewportCenterX,
        y: viewportHeight - Math.min(672, viewportHeight * 0.76) / 2 - 12,
      };
    }

    const baseX = nodeProjection?.x ?? viewportCenterX;
    const baseY = nodeProjection?.y ?? viewportCenterY;

    let direction = tagMorph?.projectId === displayProjectId ? tagMorph.direction : null;
    if (!direction) {
      const vx = baseX - viewportCenterX;
      const vy = baseY - viewportCenterY;
      const length = Math.hypot(vx, vy);
      direction =
        length > 0.0001 ? { x: vx / length, y: vy / length } : { x: 1, y: 0 };
    }

    const offsetDistance = 190;
    let x = baseX + direction.x * offsetDistance;
    let y = baseY + direction.y * offsetDistance;

    const fineOffset = displayProject?.panelOffset ?? { x: 0, y: 0 };
    const fineOffsetFactor = 0.25;
    x += fineOffset.x * fineOffsetFactor;
    y += fineOffset.y * fineOffsetFactor;

    const estimatedWidth = isMobile
      ? Math.min(360, viewportWidth * 0.86)
      : Math.min(760, viewportWidth * 0.86);
    const estimatedHeight = Math.min(isMobile ? 600 : 520, Math.max(320, viewportHeight * 0.76));
    const targetWidth = Math.min(panelSize.width || estimatedWidth, estimatedWidth);
    const maxPanelHeight = Math.min(672, viewportHeight * 0.76);
    const targetHeight = Math.min(panelSize.height || estimatedHeight, maxPanelHeight);
    const safeMargin = 16;
    const halfWidth = targetWidth / 2;
    const halfHeight = targetHeight / 2;
    const minX = safeMargin + halfWidth;
    const maxX = Math.max(minX, viewportWidth - safeMargin - halfWidth);
    const minY = safeMargin + halfHeight;
    const maxY = Math.max(minY, viewportHeight - safeMargin - halfHeight);

    return { x: clamp(x, minX, maxX), y: clamp(y, minY, maxY) };
  }, [
    displayProject,
    displayProjectId,
    isMobile,
    nodeProjection,
    panelSize.height,
    panelSize.width,
    tagMorph,
    viewportCenterX,
    viewportCenterY,
    viewportHeight,
    viewportWidth,
  ]);

  const targetCenter = selectedProjectId
    ? computedCenter
    : projectExitMotion?.projectId === displayProjectId && orbCenterProjection
      ? {
          x: projectExitMotion.startCenter.x + orbCenterProjection.x - projectExitMotion.startOrbCenter.x,
          y: projectExitMotion.startCenter.y + orbCenterProjection.y - projectExitMotion.startOrbCenter.y,
        }
      : frozenCenter ?? computedCenter;

  const morphSource =
    selectedProjectId && tagMorph?.projectId === selectedProjectId ? tagMorph : null;
  const morphProgress = morphSource ? smoothstep(normalizedStrength) : 1;
  const faceProgress = isPanelVisible ? smoothstep(normalizedStrength) : 0;
  const tagFaceOpacity = 1 - faceProgress;
  const panelFaceOpacity = faceProgress;

  const cardOpacity = selectedProjectId ? 1 : panelOpacity;

  const cardStyle = useMemo<CSSProperties>(() => {
    const baseStyle: CSSProperties = {
      left: targetCenter.x,
      top: targetCenter.y,
      opacity: cardOpacity,
      transform: "translate(-50%, -50%)",
    };
    if (isPanelVisible) {
      baseStyle.display = "flex";
      baseStyle.flexDirection = "column";
      baseStyle.maxHeight = "min(76dvh, 42rem)";
    }

    if (!displayProjectId || !viewportWidth || !viewportHeight) {
      return baseStyle;
    }

    const estimatedWidth = isMobile
      ? Math.min(360, viewportWidth * 0.86)
      : Math.min(760, viewportWidth * 0.86);
    const estimatedHeight = Math.min(isMobile ? 600 : 520, Math.max(320, viewportHeight * 0.76));
    const targetWidth = Math.min(panelSize.width || estimatedWidth, estimatedWidth);
    const targetHeight = Math.min(
      panelSize.height || estimatedHeight,
      Math.min(672, viewportHeight * 0.76)
    );

    let scaleX0 = 1;
    let scaleY0 = 1;
    let deltaX0 = 0;
    let deltaY0 = 0;

    if (morphSource && targetWidth && targetHeight) {
      scaleX0 = morphSource.rect.width / targetWidth;
      scaleY0 = morphSource.rect.height / targetHeight;

      const fromCenterX = morphSource.rect.left + morphSource.rect.width / 2;
      const fromCenterY = morphSource.rect.top + morphSource.rect.height / 2;
      deltaX0 = fromCenterX - targetCenter.x;
      deltaY0 = fromCenterY - targetCenter.y;
    }

    const inv = 1 - morphProgress;
    const scaleX = lerp(scaleX0, 1, morphProgress);
    const scaleY = lerp(scaleY0, 1, morphProgress);
    const deltaX = deltaX0 * inv;
    const deltaY = deltaY0 * inv;

    const radiusEnd = 24;
    const radiusStart = morphSource ? targetHeight / 2 : radiusEnd;
    const radius = lerp(radiusStart, radiusEnd, morphProgress);

    const glowStrength = morphSource ? 1 - morphProgress : 0;
    const borderColor = mixRgba(
      { ...accent, a: 0.7 },
      { r: 255, g: 255, b: 255, a: 0.16 },
      morphProgress
    );
    const backgroundColor = mixRgba(
      { r: 22, g: 26, b: 34, a: 0.85 },
      { ...accent, a: 0.18 },
      morphProgress
    );

    return {
      ...baseStyle,
      transform: `translate(-50%, -50%) translate(${deltaX}px, ${deltaY}px) scale(${scaleX}, ${scaleY})`,
      borderRadius: `${radius}px`,
      borderColor,
      backgroundColor,
      boxShadow: `0 0 0 1px rgba(${accentCss},${0.45 * glowStrength}), 0 0 30px rgba(${accentCss},${0.18 * glowStrength}), 0 20px 80px rgba(0,0,0,0.35)`,
      outline: `1px solid rgba(${accentCss},0.32)`,
      outlineOffset: 3,
      transformOrigin: "center",
      willChange: "transform, opacity",
    };
  }, [
    accent,
    accentCss,
    cardOpacity,
    displayProjectId,
    isPanelVisible,
    isMobile,
    morphProgress,
    morphSource,
    panelSize.height,
    panelSize.width,
    targetCenter.x,
    targetCenter.y,
    viewportHeight,
    viewportWidth,
  ]);

  const overlayStyle = useMemo<CSSProperties>(() => {
    const blurStrength = isMobile ? 0 : Math.pow(normalizedStrength, 0.8);
    const blurValue = blurStrength * 12;

    return {
      backgroundColor: `rgba(0, 0, 0, ${0.45 * normalizedStrength})`,
      backdropFilter: blurValue > 0 ? `blur(${blurValue}px)` : undefined,
    };
  }, [isMobile, normalizedStrength]);

  const closePanel = () => {
    setProjectExitMotion(null);
    setFrozenCenter(computedCenter);
    if (selectedProjectId) setHomeReturnFocusId(selectedProjectId);
    selectProject(null);
  };

  const handleViewProject: NonNullable<ComponentProps<typeof SoundLink>["onNavigate"]> = () => {
    if (!displayProject) return;

    const currentOrbCenter = useOrbStore.getState().orbCenterProjection;
    setProjectExitMotion({
      projectId: displayProject.id,
      startCenter: computedCenter,
      startOrbCenter: currentOrbCenter ?? computedCenter,
    });
    setFrozenCenter(null);
    useOrbStore.getState().setHomeScrollY(window.scrollY);
    setHomeReturnFocusId(displayProject.id);
    selectProject(null);
  };

  useEffect(() => {
    if (!selectedProjectId || !isInteractive) return;
    const frame = window.requestAnimationFrame(() => {
      cardRef.current?.querySelector<HTMLElement>("button[aria-label='Close project panel']")?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isInteractive, selectedProjectId]);

  return (
    <>
      <div
        className={`fixed inset-0 z-40 ${
          isBlocking ? "pointer-events-auto" : "pointer-events-none"
        }`}
        style={overlayStyle}
        onClick={() => {
          if (!selectedProjectId) {
            return;
          }
          closePanel();
        }}
      />
      <div
        ref={cardRef}
        inert={!isInteractive || !selectedProjectId}
        role={selectedProjectId ? "dialog" : undefined}
        aria-modal={selectedProjectId ? true : undefined}
        aria-labelledby={selectedProjectId ? "project-preview-title" : undefined}
        tabIndex={selectedProjectId ? -1 : undefined}
        onKeyDown={(event) => {
          if (!selectedProjectId || !isInteractive) return;
          if (event.key === "Escape") {
            event.preventDefault();
            closePanel();
            return;
          }
          if (event.key !== "Tab") return;
          const controls = cardRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
          if (!controls?.length) return;
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
        className={`fixed z-50 w-[min(760px,calc(100vw-2rem))] overflow-hidden border backdrop-blur-xl ${
          isInteractive ? "pointer-events-auto" : "pointer-events-none"
        }`}
        style={cardStyle}
      >
        <div
          className="absolute inset-0 flex items-center justify-between px-4"
          style={{ opacity: tagFaceOpacity }}
        >
          <span className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-white">
            <span
              aria-hidden
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: `rgb(${accentCss})`,
                boxShadow: `0 0 18px rgba(${accentCss},0.65)`,
              }}
            />
            <span className="leading-none">
              {displayProject?.title ?? "Orb Portfolio"}
            </span>
          </span>

          <span
            aria-hidden
            className="h-6 w-6 rounded-full border bg-[rgba(255,255,255,0.06)]"
            style={{
              borderColor: `rgba(${accentCss},0.26)`,
              boxShadow: `0 0 18px rgba(${accentCss},0.25)`,
            }}
          />
        </div>
        {isPanelVisible ? (
          <header className="relative z-20 flex items-start justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-7" style={{ opacity: panelFaceOpacity }}>
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.24em] text-white/55">
                {displayProject?.detail?.category ?? "Project"}
              </p>
              {displayProject ? <h2 id="project-preview-title" className="mt-2 text-2xl font-semibold text-white sm:text-3xl">{displayProject.title}</h2> : null}
            </div>
            <button
              type="button"
              {...getSoundHoverHandlers(playCue)}
              onClick={closePanel}
              aria-label="Close project panel"
              className="min-h-11 min-w-11 shrink-0 rounded-full border border-white/20 bg-[#101721]/90 px-3 text-xs uppercase tracking-wider text-white/70 transition hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
            >
              Close
            </button>
          </header>
        ) : null}

        <div
          className={`relative grid max-h-[min(76dvh,42rem)] gap-6 overflow-y-auto p-5 sm:p-7 md:grid-cols-2 md:items-center ${isPanelVisible ? "pt-3 sm:pt-4" : ""}`}
          style={{
            opacity: panelFaceOpacity,
            maxHeight: isPanelVisible ? "none" : undefined,
            flex: isPanelVisible ? "1 1 auto" : undefined,
            minHeight: isPanelVisible ? 0 : undefined,
          }}
        >
          <div className="min-w-0">
            {displayProject ? <p className="mt-4 text-sm leading-6 text-white/75">{displayProject.detail?.overview ?? displayProject.description}</p> : null}
            {displayProject?.detail && selectedProjectId ? (
              <SoundLink
                href={`/projects/${displayProject.id}`}
                onNavigate={handleViewProject}
                className="mt-5 inline-flex min-h-11 items-center rounded-full border border-white/35 bg-white/[0.08] px-4 text-xs font-medium uppercase tracking-[0.16em] text-white transition hover:border-white/60 hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
              >
                View project <span className="ml-2" aria-hidden="true">→</span>
              </SoundLink>
            ) : null}
            {displayProject && displayProject.links.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-3">
                {displayProject.links.map((link) => (
                  <SoundLink key={link.label} href={link.href} target="_blank" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-xs uppercase tracking-widest text-white/75 transition hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200">
                    {link.label === "Live" ? "Play / Visit" : link.label}
                  </SoundLink>
                ))}
              </div>
            ) : null}
          </div>
          {displayProject?.thumbnail ? (
            <div
              className="min-w-0 overflow-hidden rounded-xl border"
              style={{ borderColor: `rgba(${accentCss},0.25)`, backgroundColor: `rgba(${accentCss},0.05)`, boxShadow: `0 12px 40px rgba(${accentCss},0.12)` }}
            >
              <div className="relative aspect-[4/3] md:aspect-[5/4]">
                <Image
                  src={displayProject.thumbnail}
                  alt={`${displayProject.title} thumbnail`}
                  fill
                  className="object-contain"
                  sizes="(max-width: 767px) 86vw, 360px"
                  priority={false}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
