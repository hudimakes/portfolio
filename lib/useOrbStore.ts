import { create } from "zustand";

export type OrbNodeProjection = {
  x: number;
  y: number;
  depth: number;
  isBehind: boolean;
};

export type OrbCanvasSize = {
  width: number;
  height: number;
};

export type OrbTagRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type OrbTagMorph = {
  projectId: string;
  rect: OrbTagRect;
  direction: { x: number; y: number };
};

type OrbState = {
  selectedProjectId: string | null;
  lastSelectedProjectId: string | null;
  hoveredProjectId: string | null;
  isFocused: boolean;
  focusStrength: number;
  revealProgress: number;
  tagMorph: OrbTagMorph | null;
  nodeProjections: Record<string, OrbNodeProjection>;
  canvasSize: OrbCanvasSize | null;
  selectProject: (id: string | null) => void;
  hoverProject: (id: string | null) => void;
  setFocused: (focused: boolean) => void;
  setFocusStrength: (strength: number) => void;
  setRevealProgress: (progress: number) => void;
  setTagMorph: (morph: OrbTagMorph | null) => void;
  setNodeProjections: (projections: Record<string, OrbNodeProjection>) => void;
  setCanvasSize: (size: OrbCanvasSize) => void;
};

export const useOrbStore = create<OrbState>((set) => ({
  selectedProjectId: null,
  lastSelectedProjectId: null,
  hoveredProjectId: null,
  isFocused: false,
  focusStrength: 0,
  revealProgress: 0,
  tagMorph: null,
  nodeProjections: {},
  canvasSize: null,
  selectProject: (id) =>
    set((state) => ({
      selectedProjectId: id,
      lastSelectedProjectId: id ?? state.lastSelectedProjectId,
    })),
  hoverProject: (id) => set({ hoveredProjectId: id }),
  setFocused: (isFocused) => set({ isFocused }),
  setFocusStrength: (focusStrength) => set({ focusStrength }),
  setRevealProgress: (revealProgress) => set({ revealProgress }),
  setTagMorph: (tagMorph) => set({ tagMorph }),
  setNodeProjections: (nodeProjections) => set({ nodeProjections }),
  setCanvasSize: (canvasSize) => set({ canvasSize }),
}));
