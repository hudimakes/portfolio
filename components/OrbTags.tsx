"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects } from "@/data/projects";
import { useOrbReveal } from "@/lib/useOrbReveal";
import { useOrbStore } from "@/lib/useOrbStore";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type TagItem = {
  id: string;
  title: string;
  latitude: number;
  depth: number;
  nodeX: number;
  nodeY: number;
  tagX: number;
  tagY: number;
  color: { r: number; g: number; b: number };
};

const layoutSettings = {
  tagWidthDesktop: 224,
  tagWidthMobile: 190,
  tagHeightDesktop: 48,
  tagHeightMobile: 48,
  lineLengthDesktop: 128,
  lineLengthMobile: 104,
  orbitPaddingDesktop: 72,
  orbitPaddingMobile: 56,
  safeMargin: 16,
  lineInset: 2,
  tagGap: 8,
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(t: number) {
  return t * t * (3 - 2 * t);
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

const defaultAccent = { r: 127, g: 232, b: 255 };

function getEstimatedOrbRadius({
  height,
  isMobile,
  sphereRadius = 1.08,
  fovDegrees = 45,
}: {
  height: number;
  isMobile: boolean;
  sphereRadius?: number;
  fovDegrees?: number;
}) {
  const cameraZ = isMobile ? 10 : 6.4;
  const halfFov = (fovDegrees * Math.PI) / 360;
  const tanHalfFov = Math.tan(halfFov) || 1;
  return (sphereRadius / cameraZ / tanHalfFov) * (height / 2);
}

export default function OrbTags() {
  const selectedProjectId = useOrbStore((state) => state.selectedProjectId);
  const hoveredProjectId = useOrbStore((state) => state.hoveredProjectId);
  const focusStrength = useOrbStore((state) => state.focusStrength);
  const tagMorph = useOrbStore((state) => state.tagMorph);
  const nodeProjections = useOrbStore((state) => state.nodeProjections);
  const canvasSize = useOrbStore((state) => state.canvasSize);
  const hoverProject = useOrbStore((state) => state.hoverProject);
  const selectProject = useOrbStore((state) => state.selectProject);
  const setTagMorph = useOrbStore((state) => state.setTagMorph);
  const homeReturnFocusId = useOrbStore((state) => state.homeReturnFocusId);
  const setHomeReturnFocusId = useOrbStore((state) => state.setHomeReturnFocusId);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [tagRevealProgress, setTagRevealProgress] = useState(0);

  useOrbReveal({ revealEndSectionId: projects[0]?.id });

  const width = canvasSize?.width ?? 0;
  const height = canvasSize?.height ?? 0;
  const isMobile = width > 0 ? width < 768 : false;
  const tagWidth = isMobile
    ? layoutSettings.tagWidthMobile
    : layoutSettings.tagWidthDesktop;
  const tagHeight = isMobile
    ? layoutSettings.tagHeightMobile
    : layoutSettings.tagHeightDesktop;
  const lineLength = isMobile
    ? layoutSettings.lineLengthMobile
    : layoutSettings.lineLengthDesktop;
  const orbitPadding = isMobile
    ? layoutSettings.orbitPaddingMobile
    : layoutSettings.orbitPaddingDesktop;
  const safeMargin = layoutSettings.safeMargin;
  const tagBlurClass = isMobile ? "backdrop-blur-sm" : "backdrop-blur-xl";

  const items = useMemo<TagItem[]>(() => {
    if (!width || !height) {
      return [];
    }

    const centerX = width / 2;
    const centerY = height / 2;
    const orbRadius = getEstimatedOrbRadius({ height, isMobile });
    const minOrbitRadius = orbRadius + orbitPadding;
    const halfTagWidth = tagWidth / 2;
    const halfTagHeight = tagHeight / 2;
    const minX = safeMargin + halfTagWidth;
    const maxX = Math.max(minX, width - safeMargin - halfTagWidth);
    const minY = safeMargin + halfTagHeight;
    const maxY = Math.max(minY, height - safeMargin - halfTagHeight);

    const tags = projects.flatMap((project) => {
      const projection = nodeProjections[project.id];
      if (!projection) {
        return [];
      }

      const vx = projection.x - centerX;
      const vy = projection.y - centerY;
      const length = Math.hypot(vx, vy) || 1;
      const ux = vx / length;
      const uy = vy / length;

      const depth = projection.depth;
      const extra = (1 - depth) * (isMobile ? 14 : 20);
      const nodeRadius = length;
      let tetherLength = lineLength + extra;
      if (nodeRadius + tetherLength < minOrbitRadius) {
        tetherLength = minOrbitRadius - nodeRadius;
      }

      const desiredTagX = projection.x + ux * tetherLength;
      const desiredTagY = projection.y + uy * tetherLength;
      const tagX = clamp(desiredTagX, minX, maxX);
      const tagY = clamp(desiredTagY, minY, maxY);
      const color = hexToRgb(project.themeColor) ?? defaultAccent;

      return {
        id: project.id,
        title: project.title,
        latitude: project.lat,
        depth,
        nodeX: projection.x,
        nodeY: projection.y,
        tagX,
        tagY,
        color,
      };
    });

    if (tags.length < 2) return tags;

    // Keep vertical order stable as the projected positions cross during a turn.
    const byHeight = [...tags].sort((first, second) => second.latitude - first.latitude);
    const spacing = Math.min(tagHeight + layoutSettings.tagGap, (maxY - minY) / (tags.length - 1));
    let nextY = minY;
    byHeight.forEach((tag, index) => {
      const lastAvailableY = maxY - (byHeight.length - index - 1) * spacing;
      tag.tagY = clamp(tag.tagY, nextY, lastAvailableY);
      nextY = tag.tagY + spacing;
    });

    return tags;
  }, [
    height,
    isMobile,
    lineLength,
    nodeProjections,
    orbitPadding,
    safeMargin,
    tagHeight,
    tagWidth,
    width,
  ]);

  const normalizedFocus = clamp(focusStrength, 0, 1);
  const resolvedTagRevealProgress = prefersReducedMotion ? 1 : tagRevealProgress;
  const tagRevealExponent = isMobile ? 2.35 : 2.15;
  const tagReveal = Math.pow(
    smoothstep(clamp(resolvedTagRevealProgress, 0, 1)),
    tagRevealExponent
  );
  const wrapperOpacity = tagReveal * (1 - normalizedFocus);
  const isClickable = normalizedFocus < 0.05 && tagReveal > 0.55;
  const buttonPointerClass = isClickable ? "pointer-events-auto" : "pointer-events-none";

  useEffect(() => {
    if (!homeReturnFocusId || !isClickable) return;
    const trigger = document.querySelector<HTMLButtonElement>(
      `[data-project-trigger-id="${homeReturnFocusId}"]`
    );
    if (!trigger) return;
    trigger.focus({ preventScroll: true });
    setHomeReturnFocusId(null);
  }, [homeReturnFocusId, isClickable, setHomeReturnFocusId]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    if (prefersReducedMotion) {
      return;
    }

    const triggerElement = document.querySelector("#orb-scroll") ?? document.body;

    const getHeroEndDistance = () => {
      const firstId = projects[0]?.id;
      if (firstId) {
        const endSection = document.querySelector(`[data-orb-section="${firstId}"]`);
        if (endSection instanceof HTMLElement) {
          return endSection.offsetTop;
        }
      }

      const hasFixedHero = window.matchMedia("(min-width: 64rem) and (orientation: landscape)").matches;
      return Math.round(window.innerHeight * (hasFixedHero ? 0.56 : 0.72));
    };

    const syncReveal = (trigger: ScrollTrigger) => {
      const heroEnd = getHeroEndDistance();
      const startScroll = trigger.start + heroEnd * 0.5;
      const endScroll = trigger.start + heroEnd;
      const progress = clamp(
        (trigger.scroll() - startScroll) / Math.max(1, endScroll - startScroll),
        0,
        1
      );

      setTagRevealProgress((previous) =>
        Math.abs(previous - progress) < 0.001 ? previous : progress
      );
    };

    const scrollTrigger = ScrollTrigger.create({
      trigger: triggerElement,
      start: "top top",
      end: "bottom bottom",
      onUpdate: syncReveal,
      onRefresh: syncReveal,
    });

    syncReveal(scrollTrigger);

    return () => {
      scrollTrigger.kill();
    };
  }, [prefersReducedMotion]);

  const lines = useMemo(() => {
    return items.map((item) => {
      const isActive = selectedProjectId === item.id || hoveredProjectId === item.id;
      const alpha = 0.35 + item.depth * 0.55;
      const strokeWidth = isActive ? 1.7 : 1.2;
      const colorCss = `${item.color.r}, ${item.color.g}, ${item.color.b}`;

      const dx = item.nodeX - item.tagX;
      const dy = item.nodeY - item.tagY;
      const distance = Math.hypot(dx, dy) || 1;
      const dirX = dx / distance;
      const dirY = dy / distance;
      const depthScale = 0.78 + item.depth * 0.22;
      const rx = (tagWidth * depthScale) / 2;
      const ry = (tagHeight * depthScale) / 2;
      const ellipseDenominator =
        Math.sqrt((dirX * dirX) / (rx * rx) + (dirY * dirY) / (ry * ry)) || 1;
      const edgeDistance = Math.max(0, 1 / ellipseDenominator - layoutSettings.lineInset);
      const tagEdgeX = item.tagX + dirX * edgeDistance;
      const tagEdgeY = item.tagY + dirY * edgeDistance;

      const gradientId = `orb-tag-line-${item.id}`;
      const stopBright = isActive ? alpha : alpha * 0.85;
      const stopDim = alpha * 0.12;

      return {
        id: item.id,
        gradientId,
        x1: tagEdgeX,
        y1: tagEdgeY,
        x2: item.nodeX,
        y2: item.nodeY,
        strokeWidth,
        stopBright,
        stopDim,
        colorCss,
      };
    });
  }, [hoveredProjectId, items, selectedProjectId, tagHeight, tagWidth]);

  return (
    <div
      data-orb-tags
      inert={!isClickable}
      className="pointer-events-none fixed inset-0 z-30"
      style={{
        opacity: wrapperOpacity,
        transition: "opacity 240ms ease-out",
        "--orb-return-opacity": wrapperOpacity,
      } as CSSProperties}
    >
      <svg
        className="pointer-events-none absolute inset-0"
        viewBox={width && height ? `0 0 ${width} ${height}` : undefined}
        preserveAspectRatio="none"
      >
        <defs>
          {lines.map((line) => (
            <linearGradient
              key={line.id}
              id={line.gradientId}
              gradientUnits="userSpaceOnUse"
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
            >
              <stop
                offset="0%"
                stopColor={`rgb(${line.colorCss})`}
                stopOpacity={line.stopBright}
              />
              <stop
                offset="60%"
                stopColor={`rgb(${line.colorCss})`}
                stopOpacity={line.stopDim}
              />
              <stop offset="100%" stopColor={`rgb(${line.colorCss})`} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>

        {lines.map((line) => (
          <g key={line.id}>
            <path
              d={`M ${line.x1} ${line.y1} L ${line.x2} ${line.y2}`}
              fill="none"
              stroke={`url(#${line.gradientId})`}
              strokeWidth={line.strokeWidth}
              strokeLinecap="round"
              style={{
                filter: isMobile
                  ? undefined
                  : `drop-shadow(0 0 10px rgba(${line.colorCss},0.28)) drop-shadow(0 0 22px rgba(${line.colorCss},0.16))`,
              }}
            />
            <circle
              cx={line.x2}
              cy={line.y2}
              r={2.2}
              fill={`rgb(${line.colorCss})`}
              fillOpacity={0.65}
              style={{
                filter: isMobile
                  ? undefined
                  : `drop-shadow(0 0 10px rgba(${line.colorCss},0.55))`,
              }}
            />
          </g>
        ))}
      </svg>

      {items.map((item) => {
        const depthScale = 0.78 + item.depth * 0.22;
        const depthOpacity = 0.42 + item.depth * 0.58;
        const isActive = selectedProjectId === item.id;
        const isHovered = hoveredProjectId === item.id;
        const shouldHideTag = Boolean(isActive && tagMorph?.projectId === item.id);
        const accentCss = `${item.color.r}, ${item.color.g}, ${item.color.b}`;
        const borderColor = `rgba(${accentCss},${isActive || isHovered ? 0.6 : 0.32})`;
        const bgColor =
          isActive || isHovered ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.08)";
        const shadow = isActive || isHovered
          ? `0 0 0 1px rgba(${accentCss},0.45),0 0 30px rgba(${accentCss},0.12),0 18px 55px rgba(0,0,0,0.35)`
          : `0 0 0 1px rgba(${accentCss},0.12),0 12px 40px rgba(0,0,0,0.25)`;

        return (
          <button
            key={item.id}
            data-project-trigger-id={item.id}
            type="button"
            className={`group absolute flex items-center justify-between gap-3 rounded-full border px-4 py-3 text-left text-[11px] uppercase tracking-[0.32em] ${tagBlurClass} transition duration-200 ${buttonPointerClass} ${
              isActive || isHovered ? "text-white" : "text-[rgba(255,255,255,0.85)] hover:text-white"
            }`}
            style={{
              top: item.tagY,
              left: item.tagX,
              width: tagWidth,
              height: tagHeight,
              transform: `translate(-50%, -50%) scale(${depthScale})`,
              opacity: shouldHideTag ? 0 : depthOpacity,
              pointerEvents: shouldHideTag ? "none" : undefined,
              filter: !isMobile && item.depth < 0.45 ? "blur(0.35px)" : "none",
              borderColor,
              backgroundColor: bgColor,
              boxShadow: shadow,
            }}
            onPointerEnter={() => hoverProject(item.id)}
            onPointerLeave={() => hoverProject(null)}
            onFocus={() => hoverProject(item.id)}
            onBlur={() => hoverProject(null)}
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const centerX = rect.left + rect.width / 2;
              const centerY = rect.top + rect.height / 2;
              const viewportCenterX = window.innerWidth / 2;
              const viewportCenterY = window.innerHeight / 2;
              const vx = centerX - viewportCenterX;
              const vy = centerY - viewportCenterY;
              const length = Math.hypot(vx, vy) || 1;

              setTagMorph({
                projectId: item.id,
                rect: {
                  left: rect.left,
                  top: rect.top,
                  width: rect.width,
                  height: rect.height,
                },
                direction: { x: vx / length, y: vy / length },
              });
              selectProject(item.id);
            }}
            aria-label={`Open ${item.title}`}
          >
            <span className="relative flex items-center gap-3">
              <span
                aria-hidden
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: isActive || isHovered
                    ? `rgb(${accentCss})`
                    : `rgba(${accentCss},0.65)`,
                  boxShadow:
                    isActive || isHovered
                      ? `0 0 18px rgba(${accentCss},0.65)`
                      : `0 0 12px rgba(${accentCss},0.18)`,
                }}
              />
              <span className="leading-none">{item.title}</span>
            </span>

            <span
              aria-hidden
              className="h-6 w-6 rounded-full border bg-[rgba(255,255,255,0.06)]"
              style={{
                borderColor: `rgba(${accentCss},0.26)`,
                boxShadow:
                  isActive || isHovered
                    ? `0 0 18px rgba(${accentCss},0.25)`
                    : `0 0 18px rgba(${accentCss},0.12)`,
              }}
            />
          </button>
        );
      })}
    </div>
  );
}
