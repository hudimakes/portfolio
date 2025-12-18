export type ProjectLink = {
  label: string;
  href: string;
};

export type Project = {
  id: string;
  title: string;
  lat: number;
  lon: number;
  description: string;
  links: ProjectLink[];
  panelOffset?: { x: number; y: number };
  tagSide?: "left" | "right";
};

export const projects: Project[] = [
  {
    id: "echo-forge",
    title: "Echo Forge",
    lat: 18,
    lon: -40,
    description:
      "Realtime 3D identity system that visualizes project milestones as living artifacts.",
    links: [
      { label: "Case Study", href: "https://example.com" },
      { label: "Live", href: "https://example.com" },
    ],
    panelOffset: { x: -260, y: -180 },
    tagSide: "left",
  },
  {
    id: "veil-vista",
    title: "Veil Vista",
    lat: -12,
    lon: 70,
    description:
      "Immersive narrative microsite for a product launch with scroll-driven storytelling.",
    links: [
      { label: "Case Study", href: "https://example.com" },
      { label: "Live", href: "https://example.com" },
    ],
    panelOffset: { x: 250, y: -120 },
    tagSide: "right",
  },
  {
    id: "signal-drift",
    title: "Signal Drift",
    lat: 32,
    lon: 180,
    description:
      "Interactive data mural that turns streaming analytics into cinematic motion design.",
    links: [
      { label: "Case Study", href: "https://example.com" },
      { label: "Live", href: "https://example.com" },
    ],
    panelOffset: { x: -230, y: 190 },
    tagSide: "left",
  },
  {
    id: "lumen-arc",
    title: "Lumen Arc",
    lat: -36,
    lon: 250,
    description:
      "Prototype suite for a modular design system and adaptive product UI toolkit.",
    links: [
      { label: "Case Study", href: "https://example.com" },
      { label: "Live", href: "https://example.com" },
    ],
    panelOffset: { x: 250, y: 190 },
    tagSide: "right",
  },
];
