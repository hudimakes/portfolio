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
  themeColor: string;
  thumbnail?: string;
  links: ProjectLink[];
  panelOffset?: { x: number; y: number };
  tagSide?: "left" | "right";
};

export const projects: Project[] = [
  {
    id: "about",
    title: "About",
    lat: 18,
    lon: -40,
    description:
      "Ian Hudicourt is a software engineer specializing in full-stack web development",
    themeColor: "#7fe8ff",
    links: [

    ],
    panelOffset: { x: -260, y: -180 },
    tagSide: "left",
  },
  {
    id: "streamstress",
    title: "Streamstress",
    lat: -12,
    lon: 70,
    description:
      "Full-stack cloud audio player",
    themeColor: "#FF8EC7",
    thumbnail: "/projects/streamstress.png",
    links: [

      { label: "Live", href: "https://streamstress.up.railway.app" },
    ],
    panelOffset: { x: 250, y: -120 },
    tagSide: "right",
  },
  {
    id: "biddyfly",
    title: "Biddyfly",
    lat: 32,
    lon: 180,
    description:
      "Tool for flight crews to view pairing rotations and facilitate schedule bidding.",
    themeColor: "#4F46E5",
    thumbnail: "/projects/biddyfly.png",
    links: [
      { label: "Live", href: "https://dev.biddyfly.com" },
    ],
    panelOffset: { x: -230, y: 190 },
    tagSide: "left",
  },
  // {
  //   id: "lumen-arc",
  //   title: "Lumen Arc",
  //   lat: -36,
  //   lon: 250,
  //   description:
  //     "Prototype suite for a modular design system and adaptive product UI toolkit.",
  //   links: [
  //     { label: "Case Study", href: "https://example.com" },
  //     { label: "Live", href: "https://example.com" },
  //   ],
  //   panelOffset: { x: 250, y: 190 },
  //   tagSide: "right",
  // },
];
