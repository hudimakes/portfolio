"use client";

import type { CSSProperties } from "react";
import { useMemo } from "react";
import { projects } from "@/data/projects";
import { useIsMobile } from "@/lib/useIsMobile";
import { useOrbStore } from "@/lib/useOrbStore";

export default function ProjectUI() {
  const selectedProjectId = useOrbStore((state) => state.selectedProjectId);
  const lastSelectedProjectId = useOrbStore(
    (state) => state.lastSelectedProjectId
  );
  const focusStrength = useOrbStore((state) => state.focusStrength);
  const selectProject = useOrbStore((state) => state.selectProject);
  const isMobile = useIsMobile();

  const displayProjectId = selectedProjectId ?? lastSelectedProjectId;
  const displayProject = useMemo(
    () => projects.find((item) => item.id === displayProjectId) ?? null,
    [displayProjectId]
  );
  const offset = displayProject?.panelOffset ?? { x: 0, y: 0 };
  const scaledOffset = {
    x: offset.x * (isMobile ? 0.55 : 1),
    y: offset.y * (isMobile ? 0.55 : 1),
  };
  const normalizedStrength = Math.max(0, Math.min(1, focusStrength));
  const panelOpacity = Math.pow(normalizedStrength, 1.15);
  const panelScale = 0.96 + panelOpacity * 0.04;
  const isBlocking = normalizedStrength > 0.05;
  const isInteractive = normalizedStrength > 0.55;
  const panelStyle = useMemo<CSSProperties>(
    () => ({
      transform: `translate(-50%, -50%) translate(${scaledOffset.x}px, ${scaledOffset.y}px) scale(${panelScale})`,
      opacity: panelOpacity,
    }),
    [panelOpacity, panelScale, scaledOffset.x, scaledOffset.y]
  );
  const overlayStyle = useMemo<CSSProperties>(() => {
    const blurStrength = Math.pow(normalizedStrength, 0.8);

    return {
      backgroundColor: `rgba(0, 0, 0, ${0.45 * normalizedStrength})`,
      backdropFilter: `blur(${blurStrength * 12}px)`,
    };
  }, [normalizedStrength]);

  const closePanel = () => {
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
        className="pointer-events-none fixed left-1/2 top-1/2 z-50 w-[min(360px,86vw)]"
        style={panelStyle}
      >
        <div
          className={`rounded-3xl border border-white/15 bg-white/10 p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl transition duration-300 ${
            isInteractive ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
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
