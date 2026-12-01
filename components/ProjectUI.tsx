"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { projects } from "@/data/projects";
import { useIsMobile } from "@/lib/useIsMobile";
import { useOrbStore } from "@/lib/useOrbStore";

type Size = { width: number; height: number };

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
  const selectedProjectId = useOrbStore((state) => state.selectedProjectId);
  const lastSelectedProjectId = useOrbStore(
    (state) => state.lastSelectedProjectId
  );
  const focusStrength = useOrbStore((state) => state.focusStrength);
  const selectProject = useOrbStore((state) => state.selectProject);
  const tagMorph = useOrbStore((state) => state.tagMorph);
  const canvasSize = useOrbStore((state) => state.canvasSize);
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
  const isInteractive = normalizedStrength > 0.55;

  const cardRef = useRef<HTMLDivElement | null>(null);
  const [frozenCenter, setFrozenCenter] = useState<{ x: number; y: number } | null>(null);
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
  }, [displayProjectId, isMobile]);

  const viewportWidth = canvasSize?.width ?? clientViewport?.width ?? 0;
  const viewportHeight = canvasSize?.height ?? clientViewport?.height ?? 0;
  const viewportCenterX = viewportWidth / 2;
  const viewportCenterY = viewportHeight / 2;

  const computedCenter = useMemo(() => {
    if (!viewportWidth || !viewportHeight) {
      return { x: 0, y: 0 };
    }

    if (!displayProjectId || isMobile) {
      return { x: viewportCenterX, y: viewportCenterY };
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

    const estimatedWidth = Math.min(360, viewportWidth * 0.86);
    const estimatedHeight = Math.min(460, Math.max(260, viewportHeight * 0.65));
    const targetWidth = panelSize.width || estimatedWidth;
    const targetHeight = panelSize.height || estimatedHeight;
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

  const targetCenter = selectedProjectId ? computedCenter : frozenCenter ?? computedCenter;

  const morphSource =
    selectedProjectId && tagMorph?.projectId === selectedProjectId ? tagMorph : null;
  const morphProgress = morphSource ? smoothstep(normalizedStrength) : 1;
  const faceProgress = selectedProjectId ? smoothstep(normalizedStrength) : 1;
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

    if (!displayProjectId || !viewportWidth || !viewportHeight) {
      return baseStyle;
    }

    const estimatedWidth = Math.min(360, viewportWidth * 0.86);
    const estimatedHeight = Math.min(460, Math.max(260, viewportHeight * 0.65));
    const targetWidth = panelSize.width || estimatedWidth;
    const targetHeight = panelSize.height || estimatedHeight;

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
    setFrozenCenter(computedCenter);
    selectProject(null);
  };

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
        className={`fixed z-50 w-[min(360px,86vw)] overflow-hidden border backdrop-blur-xl ${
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

        <div className="relative p-6" style={{ opacity: panelFaceOpacity }}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-white/60">
                Orb Portfolio
              </p>
              {displayProject ? (
                <h2 className="mt-2 text-2xl font-semibold text-white">
                  {displayProject.title}
                </h2>
              ) : null}
            </div>
            {isInteractive && selectedProjectId ? (
              <button
                type="button"
                onClick={closePanel}
                aria-label="Close project panel"
                className="rounded-full border border-white/20 px-3 py-1 text-xs uppercase tracking-wider text-white/70 transition hover:border-white/40 hover:text-white"
              >
                Close
              </button>
            ) : null}
          </div>
          {displayProject ? (
            <p className="mt-4 text-sm leading-6 text-white/70">
              {displayProject.description}
            </p>
          ) : null}
          {displayProject ? (
            <div
              className="mt-5 overflow-hidden rounded-xl border"
              style={{
                borderColor: `rgba(${accentCss},0.25)`,
                backgroundColor: `rgba(${accentCss},0.05)`,
                boxShadow: `0 12px 40px rgba(${accentCss},0.12)`,
              }}
            >
              {displayProject.thumbnail ? (
                <div className="relative aspect-[4/3]">
                  <Image
                    src={displayProject.thumbnail}
                    alt={`${displayProject.title} thumbnail`}
                    fill
                    className="object-cover"
                    sizes="360px"
                    priority={false}
                  />
                </div>
              ) : (
                <div
                  className="aspect-[4/3]"
                  style={{
                    background: `radial-gradient(circle at 22% 28%, rgba(${accentCss},0.35), rgba(${accentCss},0.12) 42%, rgba(${accentCss},0.05) 70%), linear-gradient(135deg, rgba(${accentCss},0.18), rgba(255,255,255,0.04))`,
                  }}
                />
              )}
            </div>
          ) : null}
          {displayProject ? (
            <div className="mt-6 flex flex-wrap gap-3">
              {displayProject.links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-white/25 px-4 py-2 text-xs uppercase tracking-widest text-white transition hover:border-white/60 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
