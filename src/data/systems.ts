import type { System } from "@/types/content";
import { destinations } from "@/data/contacts";

export const systems: System[] = [
  {
    id: "overnetting",
    name: "OverNetting",
    category: "OSINT bot",
    description: "A Telegram bot that maps links between digital traces.",
    detail:
      "An OSINT bot for collecting and comparing information associated with usernames, phone numbers, email addresses, and IPs. A relationship graph helps organise the connections for further investigation.",
    features: [
      "Username, phone, email, and IP search",
      "Cross-platform analysis",
      "Built-in AI assistant",
      "Maltego-style relationship graph",
    ],
    href: "/systems/overnetting",
    external: destinations.overnetting,
    status: "active",
  },
  {
    id: "shkolodrive",
    name: "ShkoloDrive",
    category: "OSINT education",
    description: "Case studies on geolocation, timelines and social media.",
    detail:
      "An educational OSINT channel built around real investigations and practical methods. Case breakdowns walk through the search process, from the initial question to the sources used to check a result.",
    features: [
      "GEOINT: geospatial research",
      "Temporal OSINT: behaviour over time",
      "SOCMINT: social-media research",
      "Step-by-step search algorithms and complex case breakdowns",
    ],
    href: "/systems/shkolodrive",
    external: destinations.shkolodrive,
    secondary: destinations.shkolodriveChannel,
    status: "active",
  },
  {
    id: "over-adapter",
    name: "OVER Adapter",
    category: "Community infrastructure",
    description: "A directory of my community and Telegram channels.",
    detail:
      "I use OVER Adapter to keep the links to my Telegram channels and community in one place. Start here if you want to join a discussion or find a project.",
    features: [
      "Telegram channel infrastructure",
      "Routing between projects and channels",
      "Management of data flows",
      "A starting point for the OVER community",
    ],
    href: "/systems/over-adapter",
    external: destinations.adapter,
    status: "active",
  },
  {
    id: "cislog",
    name: "CISLOG",
    category: "User protection",
    description: "A free project for flagging scams in the CIS.",
    detail:
      "CISLOG helped people in the CIS flag suspected scams and warn others about threats. People could add the project’s handle to their Telegram bio.",
    features: [
      "Scam and threat labelling",
      "CIS-focused user protection",
      "Public guidance through @cislog",
      "Free for users",
    ],
    href: "/systems/cislog",
    external: destinations.cislog,
    status: "archive",
    linkNote:
      "The original @cislog address now points to a VPN service. I don’t have a verified replacement link for this project.",
  },
];

export const postsPath = "/systems/shkolodrive/posts";
export const getSystem = (id?: string) => systems.find((system) => system.id === id);
export const systemNeighbours = (id: string) => {
  const index = systems.findIndex((system) => system.id === id);
  return index < 0
    ? {}
    : {
        prev: systems[(index + systems.length - 1) % systems.length],
        next: systems[(index + 1) % systems.length],
      };
};
