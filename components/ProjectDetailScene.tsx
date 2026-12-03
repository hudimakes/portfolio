"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { gsap } from "gsap";
import SoundLink from "@/components/SoundLink";
import ProjectGallery from "@/components/ProjectGallery";
import { projects } from "@/data/projects";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import BackToWork from "@/app/projects/[slug]/BackToWork";
import styles from "@/app/projects/[slug]/page.module.css";

const PANEL_ENTER_DURATION_MS = 1150;
const PANEL_EXIT_DURATION_MS = 700;
const PANEL_VERTICAL_TRAVEL_PX = 64;

type Project = (typeof projects)[number];

export default function ProjectDetailScene() {
  const pathname = usePathname() ?? "/";
  const prefersReducedMotion = usePrefersReducedMotion();
  const panelRef = useRef<HTMLElement | null>(null);
  const [routeTransition, setRouteTransition] = useState({
    pathname,
    exitingProjectId: null as string | null,
    enteringProjectId: null as string | null,
  });

  let exitingProjectId = routeTransition.exitingProjectId;
  let enteringProjectId = routeTransition.enteringProjectId;
  if (routeTransition.pathname !== pathname) {
    const previousProject = projects.find(
      ({ id, detail }) => detail && routeTransition.pathname === `/projects/${id}`
    );
    const nextProject = projects.find(
      ({ id, detail }) => detail && pathname === `/projects/${id}`
    );
    exitingProjectId = pathname === "/" ? previousProject?.id ?? null : null;
    enteringProjectId = nextProject?.id ?? null;
    setRouteTransition({ pathname, exitingProjectId, enteringProjectId });
  }

  useLayoutEffect(() => {
    if (pathname !== "/" || !exitingProjectId) return;

    const focused = document.activeElement;
    if (!focused || focused === document.body || panelRef.current?.contains(focused)) {
      // The project tag can take focus once it becomes available again.
      document.getElementById("orb-scroll")?.focus({ preventScroll: true });
    }
  }, [exitingProjectId, pathname]);

  useEffect(() => {
    if (pathname !== "/" || !exitingProjectId) return;

    const finish = window.setTimeout(() => {
      setRouteTransition((current) =>
        current.pathname === pathname && current.exitingProjectId === exitingProjectId
          ? { ...current, exitingProjectId: null, enteringProjectId: null }
          : current
      );
    }, PANEL_EXIT_DURATION_MS);

    return () => window.clearTimeout(finish);
  }, [exitingProjectId, pathname]);

  const activeProject = projects.find(
    ({ id, detail }) => detail && pathname === `/projects/${id}`
  );
  const project = activeProject ?? (prefersReducedMotion
    ? undefined
    : projects.find(({ id }) => id === exitingProjectId));
  if (!project?.detail) return null;

  return (
    <ProjectDetailPanel
      key={project.id}
      panelRef={panelRef}
      project={project}
      isExiting={!activeProject && Boolean(exitingProjectId)}
      isEntering={activeProject === project && enteringProjectId === project.id}
      prefersReducedMotion={prefersReducedMotion}
    />
  );
}

function ProjectDetailPanel({
  panelRef,
  project,
  isExiting,
  isEntering,
  prefersReducedMotion,
}: {
  panelRef: RefObject<HTMLElement | null>;
  project: Project;
  isExiting: boolean;
  isEntering: boolean;
  prefersReducedMotion: boolean;
}) {
  const detail = project.detail;
  const externalLink = project.links[0];
  const frameRef = useRef<HTMLDivElement | null>(null);
  const animationRef = useRef<gsap.core.Tween | null>(null);
  const hasMountedRef = useRef(false);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    animationRef.current?.kill();
    const shouldReduceMotion =
      prefersReducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (shouldReduceMotion) {
      gsap.set(frame, { clearProps: "transform,opacity" });
      return;
    }

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (!isEntering) return;
      gsap.set(frame, { y: PANEL_VERTICAL_TRAVEL_PX, scale: 0.985, opacity: 0 });
    }

    animationRef.current = gsap.to(frame, {
      y: isExiting ? PANEL_VERTICAL_TRAVEL_PX : 0,
      scale: isExiting ? 0.985 : 1,
      opacity: isExiting ? 0 : 1,
      duration:
        (isExiting ? PANEL_EXIT_DURATION_MS : PANEL_ENTER_DURATION_MS) / 1000,
      ease: "power2.inOut",
      overwrite: "auto",
    });

    return () => {
      animationRef.current?.kill();
    };
  }, [isEntering, isExiting, prefersReducedMotion]);

  if (!detail) return null;

  return (
    <main
      ref={panelRef}
      inert={isExiting}
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden p-3 text-white sm:p-5 lg:p-6"
    >
      <div
        ref={frameRef}
        data-transition-state={isExiting ? "exiting" : "entering"}
        className={`pointer-events-auto mx-auto h-full w-full max-w-6xl overflow-hidden rounded-3xl border border-white/10 bg-[#07101a]/85 shadow-[0_24px_90px_rgba(0,0,0,0.45)] backdrop-blur-xl ${styles.projectFrame}`}
      >
        <article className={`h-full overflow-y-auto overscroll-contain p-5 sm:p-8 lg:p-12 ${styles.projectArticle}`}>
          <header className="flex flex-wrap items-center justify-between gap-4">
            <BackToWork />
            <p className="text-xs uppercase tracking-[0.24em] text-white/55">{detail.category}</p>
          </header>

          <div className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-12">
            <div>
              <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">{project.title}</h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75 sm:text-xl">{detail.overview}</p>
              {externalLink ? (
                <SoundLink
                  href={externalLink.href}
                  target="_blank"
                  className="mt-7 inline-flex min-h-11 items-center gap-3 rounded-full border border-cyan-100/40 bg-cyan-100/10 px-5 text-sm font-medium text-cyan-50 transition-colors hover:border-cyan-100 hover:bg-cyan-100/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
                >
                  {externalLink.label === "Live" ? "Try the project" : externalLink.label}
                  <span aria-hidden="true">↗</span>
                </SoundLink>
              ) : null}
            </div>
            {detail.gallery.length > 0 ? <ProjectGallery gallery={detail.gallery} /> : null}
          </div>

          <div className="mt-14 grid gap-12 border-t border-white/10 pt-10 lg:mt-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
            <div className="space-y-10">
              {detail.sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="text-xl font-semibold sm:text-2xl">{section.heading}</h2>
                  <div className="mt-4 space-y-4 text-base leading-7 text-white/70">
                    {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  </div>
                </section>
              ))}
              <section>
                <h2 className="text-xl font-semibold sm:text-2xl">How it’s built</h2>
                <p className="mt-4 max-w-prose text-base leading-7 text-white/70">{detail.architecture}</p>
              </section>
            </div>
            <aside className="space-y-8 lg:border-l lg:border-white/10 lg:pl-8">
              {detail.stack.length > 0 ? (
                <section>
                  <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-white/55">Built with</h2>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {detail.stack.map((technology) => (
                      <li key={technology} className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white/80">{technology}</li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {detail.credits ? <p className="text-sm leading-6 text-white/50">{detail.credits}</p> : null}
              <BackToWork />
            </aside>
          </div>
        </article>
      </div>
    </main>
  );
}
