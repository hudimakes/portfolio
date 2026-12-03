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

export type OrbScreenPoint = {
  x: number;
  y: number;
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
  orbCenterProjection: OrbScreenPoint | null;
  canvasSize: OrbCanvasSize | null;
  isAboutClosing: boolean;
  homeScrollY: number | null;
  homeReturnFocusId: string | null;
  selectProject: (id: string | null) => void;
  hoverProject: (id: string | null) => void;
  setFocused: (focused: boolean) => void;
  setFocusStrength: (strength: number) => void;
  setRevealProgress: (progress: number) => void;
  setTagMorph: (morph: OrbTagMorph | null) => void;
  setNodeProjections: (
    projections: Record<string, OrbNodeProjection>,
    orbCenterProjection: OrbScreenPoint
  ) => void;
  setCanvasSize: (size: OrbCanvasSize) => void;
  setAboutClosing: (closing: boolean) => void;
  setHomeScrollY: (scrollY: number) => void;
  setHomeReturnFocusId: (projectId: string | null) => void;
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
  orbCenterProjection: null,
  canvasSize: null,
  isAboutClosing: false,
  homeScrollY: null,
  homeReturnFocusId: null,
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
  setNodeProjections: (nodeProjections, orbCenterProjection) =>
    set((state) => {
      const previousProjections = state.nodeProjections;
      const previousIds = Object.keys(previousProjections);
      const nextIds = Object.keys(nodeProjections);
      const sameProjections =
        previousIds.length === nextIds.length &&
        nextIds.every((id) => {
          const previous = previousProjections[id];
          const next = nodeProjections[id];
          return (
            previous &&
            previous.x === next.x &&
            previous.y === next.y &&
            previous.depth === next.depth &&
            previous.isBehind === next.isBehind
          );
        });
      const previousCenter = state.orbCenterProjection;
      const sameCenter =
        previousCenter &&
        previousCenter.x === orbCenterProjection.x &&
        previousCenter.y === orbCenterProjection.y;

      if (sameProjections && sameCenter) return state;

      return {
        ...(sameProjections ? {} : { nodeProjections }),
        ...(sameCenter ? {} : { orbCenterProjection }),
      };
    }),
  setCanvasSize: (canvasSize) => set({ canvasSize }),
  setAboutClosing: (isAboutClosing) => set({ isAboutClosing }),
  setHomeScrollY: (homeScrollY) => set({ homeScrollY }),
  setHomeReturnFocusId: (homeReturnFocusId) => set({ homeReturnFocusId }),
}));
