"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";
import SoundLink from "@/components/SoundLink";
import { useOrbStore } from "@/lib/useOrbStore";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import styles from "./page.module.css";

const EXIT_DURATION_MS = 700;

export default function AboutPanel() {
  const router = useRouter();
  const prefersReducedMotion = usePrefersReducedMotion();
  const isClosing = useOrbStore((state) => state.isAboutClosing);
  const setAboutClosing = useOrbStore((state) => state.setAboutClosing);
  const closeTimer = useRef<number | null>(null);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => () => {
    if (closeTimer.current === null) return;
    window.clearTimeout(closeTimer.current);
    setAboutClosing(false);
  }, [setAboutClosing]);

  const handleNavigate: NonNullable<ComponentProps<typeof SoundLink>["onNavigate"]> = (event) => {
    const scroll = useOrbStore.getState().homeScrollY === null;
    if (prefersReducedMotion && scroll) return;

    event.preventDefault();
    if (prefersReducedMotion) {
      router.push("/", { scroll });
      return;
    }

    if (closeTimer.current !== null) return;

    setAboutClosing(true);
    closeTimer.current = window.setTimeout(() => router.push("/", { scroll }), EXIT_DURATION_MS);
  };

  return (
    <article
      data-closing={isClosing || undefined}
      data-entered={hasEntered || undefined}
      inert={isClosing}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setHasEntered(true);
      }}
      onFocus={() => setHasEntered(true)}
      className={`${styles.panel} pointer-events-auto w-full max-w-xl p-6 sm:p-9 lg:p-12`}
    >
      <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl xl:text-6xl">
        I&apos;m Ian Hudicourt.
      </h1>
      <p className="mt-5 max-w-md text-base leading-relaxed text-white/80 sm:text-lg">
        I&apos;m a software engineer focused on full-stack web development.
        My projects include a cloud audio player and a tool that helps
        flight crews review their rotations and bid on schedules.
      </p>
      <SoundLink
        className="mt-6 inline-flex min-h-11 items-center gap-3 rounded-full border border-white/25 bg-white/[0.04] px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-cyan-100 transition-colors hover:border-cyan-100/70 hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
        href="/"
        cue="close"
        onNavigate={handleNavigate}
      >
        <span aria-hidden="true">←</span>
        Back to work
      </SoundLink>
    </article>
  );
}
