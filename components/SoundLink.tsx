"use client";

import Link from "next/link";
import { useContext } from "react";
import type { ComponentProps, ReactNode } from "react";
import { getSoundHoverHandlers, OrbSoundContext } from "@/components/OrbAudio";

type SoundLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  target?: "_blank";
  cue?: "confirm" | "close";
  onNavigate?: ComponentProps<typeof Link>["onNavigate"];
};

export default function SoundLink({ href, children, className, target, cue = "confirm", onNavigate }: SoundLinkProps) {
  const playCue = useContext(OrbSoundContext)?.playCue;

  return (
    <Link
      href={href}
      className={className}
      target={target}
      rel={target === "_blank" ? "noreferrer" : undefined}
      {...getSoundHoverHandlers(playCue)}
      onClick={() => playCue?.(cue)}
      onNavigate={onNavigate}
    >
      {children}
    </Link>
  );
}
