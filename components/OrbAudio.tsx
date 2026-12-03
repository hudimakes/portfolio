"use client";

import { createContext, useCallback, useEffect, useRef, useState } from "react";
import type { FocusEvent, PointerEvent, ReactNode } from "react";
import { createOrbAudio } from "@/lib/orbAudio";
import { useOrbStore } from "@/lib/useOrbStore";

type SoundCue = "hover" | "confirm" | "close";
type PlayCue = (cue: SoundCue) => void;

export const OrbSoundContext = createContext<{
  playCue: PlayCue;
  updateRotationSpeed: (radiansPerSecond: number) => void;
} | undefined>(undefined);

export function getSoundHoverHandlers(playCue: PlayCue | undefined) {
  return {
    onPointerEnter(event: PointerEvent<HTMLElement>) {
      if (event.pointerType !== "touch") playCue?.("hover");
    },
    onFocus(event: FocusEvent<HTMLElement>) {
      if (event.currentTarget.matches(":focus-visible")) playCue?.("hover");
    },
  };
}

export default function OrbAudio({ children }: { children: ReactNode }) {
  const selectedProjectId = useOrbStore((state) => state.selectedProjectId);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundUnavailable, setSoundUnavailable] = useState(false);
  const audioRef = useRef<ReturnType<typeof createOrbAudio> | null>(null);

  const updateRotationSpeed = useCallback((radiansPerSecond: number) => {
    if (!document.hidden) audioRef.current?.setRotationSpeed(radiansPerSecond);
  }, []);

  const playCue = useCallback<PlayCue>((cue) => {
    const audio = audioRef.current;
    if (!audio || document.hidden) return;

    if (cue === "hover") audio.playHover();
    else if (cue === "confirm") audio.playConfirm();
    else audio.playClose();
  }, []);

  useEffect(() => {
    if (!soundEnabled) return;

    return useOrbStore.subscribe((state, previous) => {
      const selectionChanged = state.selectedProjectId !== previous.selectedProjectId;
      const newHover =
        !state.selectedProjectId &&
        state.hoveredProjectId &&
        state.hoveredProjectId !== previous.hoveredProjectId;
      if (selectionChanged) {
        playCue(state.selectedProjectId ? "confirm" : "close");
      } else if (newHover) {
        playCue("hover");
      }
    });
  }, [playCue, soundEnabled]);

  useEffect(() => {
    const syncVisibility = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.hidden) audio.setRotationSpeed(0);
      const change = document.hidden ? audio.context.suspend() : audio.context.resume();
      void change.catch(() => {});
    };

    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      document.removeEventListener("visibilitychange", syncVisibility);
      const audio = audioRef.current;
      audioRef.current = null;
      if (audio) void audio.close().catch(() => {});
    };
  }, []);

  async function toggleSound() {
    const current = audioRef.current;
    if (current) {
      audioRef.current = null;
      setSoundEnabled(false);
      await current.close().catch(() => {});
      return;
    }

    setSoundUnavailable(false);
    let audio: ReturnType<typeof createOrbAudio> | undefined;
    try {
      audio = createOrbAudio();
      audioRef.current = audio;
      await audio.context.resume();
      if (audioRef.current === audio) {
        setSoundEnabled(true);
        playCue("confirm");
        void audio.startMusic();
      }
    } catch {
      if (audio && audioRef.current !== audio) return;
      audioRef.current = null;
      setSoundUnavailable(true);
      if (audio) void audio.close().catch(() => {});
    }
  }

  return (
    <OrbSoundContext.Provider value={soundEnabled ? { playCue, updateRotationSpeed } : undefined}>
      {children}
      <button
        type="button"
        inert={Boolean(selectedProjectId)}
        aria-label="Sound"
        aria-pressed={soundEnabled}
        onPointerEnter={(event) => {
          if (soundEnabled && event.pointerType !== "touch") playCue("hover");
        }}
        onFocus={(event) => {
          if (soundEnabled && event.currentTarget.matches(":focus-visible")) playCue("hover");
        }}
        onClick={toggleSound}
        className={`fixed z-[60] inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-[#05080f]/90 px-4 text-xs uppercase tracking-[0.18em] text-white/75 transition-colors hover:border-white/45 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200 ${
          selectedProjectId
            ? "right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))]"
            : "bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            soundEnabled ? "bg-cyan-200 shadow-[0_0_10px_#7fe8ff]" : "bg-white/35"
          }`}
        />
        Sound <span className={soundEnabled ? "text-cyan-200" : "text-white/60"}>{soundEnabled ? "On" : "Off"}</span>
      </button>
      {soundUnavailable && (
        <p role="status" className="fixed bottom-16 right-4 z-[60] rounded-md bg-[#05080f] px-3 py-2 text-sm text-white/85">
          Sound could not start.
        </p>
      )}
    </OrbSoundContext.Provider>
  );
}
