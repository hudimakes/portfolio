"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import SoundLink from "@/components/SoundLink";
import { useOrbStore } from "@/lib/useOrbStore";

export default function BackToWork() {
  const router = useRouter();
  const onNavigate: NonNullable<ComponentProps<typeof SoundLink>["onNavigate"]> = (event) => {
    const homeScrollY = useOrbStore.getState().homeScrollY;
    if (homeScrollY === null) return;

    event.preventDefault();
    router.push("/", { scroll: false });
  };

  return (
    <SoundLink
      href="/"
      cue="close"
      onNavigate={onNavigate}
      className="inline-flex min-h-11 items-center gap-3 rounded-full border border-white/25 bg-white/[0.04] px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-cyan-100 transition-colors hover:border-cyan-100/70 hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
    >
      <span aria-hidden="true">←</span>
      Back to work
    </SoundLink>
  );
}
