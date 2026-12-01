"use client";

import { createContext, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createOrbAudio } from "@/lib/orbAudio";
import { useOrbStore } from "@/lib/useOrbStore";

export const OrbMovementSoundContext = createContext<
  ((radiansPerSecond: number) => void) | undefined
>(undefined);

export default function OrbAudio({ children }: { children: ReactNode }) {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundUnavailable, setSoundUnavailable] = useState(false);
  const audioRef = useRef<ReturnType<typeof createOrbAudio> | null>(null);

  const updateRotationSpeed = useCallback((radiansPerSecond: number) => {
    if (!document.hidden) audioRef.current?.setRotationSpeed(radiansPerSecond);
  }, []);

  useEffect(() => {
    if (!soundEnabled) return;

    return useOrbStore.subscribe((state, previous) => {
      const selectionChanged = state.selectedProjectId !== previous.selectedProjectId;
      const newHover =
        !state.selectedProjectId &&
        state.hoveredProjectId &&
        state.hoveredProjectId !== previous.hoveredProjectId;
      if ((!selectionChanged && !newHover) || document.hidden) return;

      const audio = audioRef.current;
      if (selectionChanged) {
        if (state.selectedProjectId) audio?.playConfirm();
        else audio?.playClose();
      } else {
        audio?.playHover();
      }
    });
  }, [soundEnabled]);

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
    <OrbMovementSoundContext.Provider value={soundEnabled ? updateRotationSpeed : undefined}>
      {children}
      <button
        type="button"
        aria-label="Sound"
        aria-pressed={soundEnabled}
        onClick={toggleSound}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-[60] inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-[#05080f]/80 px-4 text-xs uppercase tracking-[0.18em] text-white/75 transition-colors hover:border-white/45 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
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
    </OrbMovementSoundContext.Provider>
  );
}
