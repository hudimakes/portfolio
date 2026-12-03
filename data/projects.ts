export type ProjectLink = {
  label: string;
  href: string;
};

export type ProjectDetail = {
  category: string;
  overview: string;
  sections: { heading: string; paragraphs: string[] }[];
  architecture: string;
  stack: string[];
  gallery: { src: string; alt: string; caption?: string; width: number; height: number }[];
  credits?: string;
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
  detail?: ProjectDetail;
  status?: "ready" | "placeholder";
  panelOffset?: { x: number; y: number };
  tagSide?: "left" | "right";
};

export const projects: Project[] = [
  {
    id: "streamstress",
    title: "Streamstress",
    lat: -12,
    lon: 70,
    description:
      "A cloud audio player for discovering, organizing, and listening to music.",
    detail: {
      category: "Cloud audio player",
      overview: "Play featured tracks without an account, or sign in to upload music, build playlists, and keep listening across sessions.",
      sections: [
        {
          heading: "How it works",
          paragraphs: [
            "The public homepage is a working guest player, so visitors can listen before creating an account.",
            "Registered users can manage a music library and playlists, while playback state is saved and restored between visits.",
          ],
        },
      ],
      architecture: "Guest playback is served from a featured catalog, while the account library, playlists, and saved playback state use PostgreSQL. Audio files live in S3-compatible object storage.",
      stack: ["Next.js", "Prisma", "PostgreSQL", "S3-compatible storage"],
      gallery: [{ src: "/projects/streamstress.png", alt: "Streamstress music player interface", width: 1126, height: 1229 }],
      credits: "Concept, design, and development by Ian Hudicourt.",
    },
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
    detail: {
      category: "Airline crew pairing planner",
      overview: "Explore trips from a bid packet, compare pairing start dates, and preview how selected trips fit across a schedule.",
      sections: [
        {
          heading: "How it works",
          paragraphs: [
            "Pairing information is parsed from PDF bid packets and presented in a searchable viewer with filters and trip details.",
            "The schedule preview lays selected trips across their dates and checks for overlaps and baseline scheduling warnings.",
          ],
        },
      ],
      architecture: "Bid packet PDFs are parsed into pairing data, then shown in a React and Inertia viewer. Date-specific pairings feed a schedule preview that checks selected trips for overlaps and baseline warnings.",
      stack: ["AdonisJS", "React", "Inertia", "PostgreSQL"],
      gallery: [{ src: "/projects/biddyfly.png", alt: "Biddyfly crew pairing viewer", width: 1284, height: 1214 }],
      credits: "Concept, design, and development by Ian Hudicourt.",
    },
    themeColor: "#4F46E5",
    thumbnail: "/projects/biddyfly.png",
    links: [
      { label: "Live", href: "https://demo-web-production-e97caba2.up.railway.app/demo" },
    ],
    panelOffset: { x: -230, y: 190 },
    tagSide: "left",
  },
  {
    id: "country-sort",
    title: "Country Sort",
    lat: -36,
    lon: 260,
    description:
      "Arcade challenge to sort countries by land area, largest to smallest.",
    detail: {
      category: "Geography arcade game",
      overview: "Sort countries by land area, population, or name. Get the order right sooner to score more across up to ten rounds.",
      sections: [
        {
          heading: "How it plays",
          paragraphs: [
            "Choose from three sorting modes and three difficulty levels, then place country cards using touch, mouse, or keyboard.",
            "The game checks each submission, calculates the score, and tracks eligible results on mode and difficulty leaderboards.",
          ],
        },
      ],
      architecture: "Country data is fetched and cached on the server. Submitted country orders are validated and scored server-side, with active games and eligible scores stored in PostgreSQL.",
      stack: ["Next.js", "PostgreSQL"],
      gallery: [{ src: "/projects/country-sort.png", alt: "Country Sort geography arcade game", width: 1842, height: 1089 }],
      credits: "Concept, design, and development by Ian Hudicourt.",
    },
    themeColor: "#F9B861",
    thumbnail: "/projects/country-sort.png",
    links: [
      { label: "Live", href: "https://country-sort-production.up.railway.app/" },
    ],
  },
  {
    id: "afterimage",
    title: "Afterimage",
    lat: 18,
    lon: 330,
    description: "Project details coming soon.",
    status: "placeholder",
    themeColor: "#7FE8FF",
    links: [],
  },
];
